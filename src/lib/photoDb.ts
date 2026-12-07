import { PhotoFolder, PhotoRecord } from '../types';
import { createId } from './storage';

const DB_NAME = 'nevzat_photo_archive_db';
const DB_VERSION = 1;
const FOLDERS_STORE = 'folders';
const PHOTOS_STORE = 'photos';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FOLDERS_STORE)) {
        db.createObjectStore(FOLDERS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(PHOTOS_STORE)) {
        const photoStore = db.createObjectStore(PHOTOS_STORE, { keyPath: 'id' });
        photoStore.createIndex('by_folder', 'folderId', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Veritabanı açılamadı.'));
  });
}

async function seedDefaultFoldersIfEmpty(db: IDBDatabase): Promise<PhotoFolder[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(FOLDERS_STORE, 'readwrite');
    const store = tx.objectStore(FOLDERS_STORE);
    const getAllReq = store.getAll();

    getAllReq.onsuccess = () => {
      const existing = getAllReq.result as PhotoFolder[];
      if (existing.length > 0) {
        existing.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        resolve(existing);
        return;
      }

      const now = Date.now();
      const defaults: PhotoFolder[] = [
        { id: 'fld_etkinlik', name: 'Sınıf Etkinlikleri', createdAt: new Date(now).toISOString() },
        { id: 'fld_odev', name: 'Ödev ve Proje Örnekleri', createdAt: new Date(now + 10).toISOString() },
        { id: 'fld_belge', name: 'Pano ve Belgeler', createdAt: new Date(now + 20).toISOString() },
      ];

      for (const folder of defaults) {
        store.put(folder);
      }

      tx.oncomplete = () => resolve(defaults);
      tx.onerror = () => reject(tx.error ?? new Error('Varsayılan klasörler oluşturulamadı.'));
    };

    getAllReq.onerror = () => reject(getAllReq.error ?? new Error('Klasörler okunamadı.'));
  });
}

export async function listFolders(): Promise<PhotoFolder[]> {
  const db = await openDb();
  try {
    return await seedDefaultFoldersIfEmpty(db);
  } finally {
    db.close();
  }
}

export async function createFolder(name: string): Promise<PhotoFolder> {
  const db = await openDb();
  const folder: PhotoFolder = {
    id: createId('fld'),
    name: name.trim(),
    createdAt: new Date().toISOString(),
  };

  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FOLDERS_STORE, 'readwrite');
      tx.objectStore(FOLDERS_STORE).put(folder);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Klasör eklenemedi.'));
    });
    return folder;
  } finally {
    db.close();
  }
}

export async function renameFolder(id: string, name: string): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(FOLDERS_STORE, 'readwrite');
      const store = tx.objectStore(FOLDERS_STORE);
      const req = store.get(id);
      req.onsuccess = () => {
        const existing = req.result as PhotoFolder | undefined;
        if (existing) {
          store.put({ ...existing, name: name.trim() });
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Klasör adı güncellenemedi.'));
    });
  } finally {
    db.close();
  }
}

export async function deleteFolder(folderId: string): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([FOLDERS_STORE, PHOTOS_STORE], 'readwrite');
      tx.objectStore(FOLDERS_STORE).delete(folderId);
      const photoStore = tx.objectStore(PHOTOS_STORE);
      const index = photoStore.index('by_folder');
      const cursorReq = index.openCursor(IDBKeyRange.only(folderId));
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (cursor) {
          cursor.delete();
          cursor.continue();
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Klasör silinemedi.'));
    });
  } finally {
    db.close();
  }
}

export async function listPhotosByFolder(folderId: string): Promise<PhotoRecord[]> {
  const db = await openDb();
  try {
    return await new Promise<PhotoRecord[]>((resolve, reject) => {
      const tx = db.transaction(PHOTOS_STORE, 'readonly');
      const index = tx.objectStore(PHOTOS_STORE).index('by_folder');
      const req = index.getAll(IDBKeyRange.only(folderId));
      req.onsuccess = () => {
        const items = (req.result as PhotoRecord[]) ?? [];
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        resolve(items);
      };
      req.onerror = () => reject(req.error ?? new Error('Resimler yüklenemedi.'));
    });
  } finally {
    db.close();
  }
}

export async function countPhotosPerFolder(): Promise<Record<string, number>> {
  const db = await openDb();
  try {
    return await new Promise<Record<string, number>>((resolve, reject) => {
      const tx = db.transaction(PHOTOS_STORE, 'readonly');
      const req = tx.objectStore(PHOTOS_STORE).getAll();
      req.onsuccess = () => {
        const counts: Record<string, number> = {};
        const items = (req.result as PhotoRecord[]) ?? [];
        for (const item of items) {
          counts[item.folderId] = (counts[item.folderId] ?? 0) + 1;
        }
        resolve(counts);
      };
      req.onerror = () => reject(req.error ?? new Error('Klasör sayıları okunamadı.'));
    });
  } finally {
    db.close();
  }
}

export async function addPhotosToFolder(folderId: string, files: File[]): Promise<PhotoRecord[]> {
  const validFiles = files.filter((file) => file.type.startsWith('image/'));
  if (validFiles.length === 0) {
    return [];
  }

  const db = await openDb();
  const baseTime = Date.now();
  const records: PhotoRecord[] = validFiles.map((file, index) => ({
    id: createId('img'),
    folderId,
    name: file.name.replace(/\.[^.]+$/, '') || `Görsel ${index + 1}`,
    mimeType: file.type,
    size: file.size,
    createdAt: new Date(baseTime + index).toISOString(),
    blob: file,
  }));

  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PHOTOS_STORE, 'readwrite');
      const store = tx.objectStore(PHOTOS_STORE);
      for (const rec of records) {
        store.put(rec);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Görseller kaydedilemedi.'));
    });
    return records;
  } finally {
    db.close();
  }
}

export async function renamePhoto(photoId: string, newName: string): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PHOTOS_STORE, 'readwrite');
      const store = tx.objectStore(PHOTOS_STORE);
      const req = store.get(photoId);
      req.onsuccess = () => {
        const existing = req.result as PhotoRecord | undefined;
        if (existing) {
          store.put({ ...existing, name: newName.trim() });
        }
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Görsel adı güncellenemedi.'));
    });
  } finally {
    db.close();
  }
}

export async function deletePhoto(photoId: string): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PHOTOS_STORE, 'readwrite');
      tx.objectStore(PHOTOS_STORE).delete(photoId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Görsel silinemedi.'));
    });
  } finally {
    db.close();
  }
}
