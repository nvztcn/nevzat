import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Folder,
  FolderPlus,
  ImagePlus,
  Maximize2,
  Pencil,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PhotoFolder, PhotoRecord } from '../types';
import {
  addPhotosToFolder,
  countPhotosPerFolder,
  createFolder,
  deleteFolder,
  deletePhoto,
  listFolders,
  listPhotosByFolder,
  renameFolder,
  renamePhoto,
} from '../lib/photoDb';

interface PhotoWithUrl extends PhotoRecord {
  objectUrl: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('tr-TR');
}

export function PhotoFolderPanel() {
  const [folders, setFolders] = useState<PhotoFolder[]>([]);
  const [folderCounts, setFolderCounts] = useState<Record<string, number>>({});
  const [activeFolderId, setActiveFolderId] = useState<string>('');
  const [photos, setPhotos] = useState<PhotoWithUrl[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Folder create / rename / delete states
  const [showNewFolderInput, setShowNewFolderInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
  const [renameFolderValue, setRenameFolderValue] = useState('');
  const [confirmDeleteFolderId, setConfirmDeleteFolderId] = useState<string | null>(null);

  // Photo rename / delete / lightbox states
  const [renamingPhotoId, setRenamingPhotoId] = useState<string | null>(null);
  const [renamePhotoValue, setRenamePhotoValue] = useState('');
  const [confirmDeletePhotoId, setConfirmDeletePhotoId] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlsRef = useRef<string[]>([]);

  const revokeCurrentUrls = useCallback(() => {
    for (const url of objectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    objectUrlsRef.current = [];
  }, []);

  const loadPhotosForFolder = useCallback(
    async (folderId: string) => {
      if (!folderId) {
        revokeCurrentUrls();
        setPhotos([]);
        return;
      }
      try {
        const records = await listPhotosByFolder(folderId);
        revokeCurrentUrls();
        const withUrls: PhotoWithUrl[] = records.map((rec) => {
          const url = URL.createObjectURL(rec.blob);
          objectUrlsRef.current.push(url);
          return { ...rec, objectUrl: url };
        });
        setPhotos(withUrls);
      } catch {
        setErrorMsg('Görseller tarayıcı deposundan yüklenemedi.');
      }
    },
    [revokeCurrentUrls]
  );

  const refreshFoldersAndCounts = useCallback(
    async (preferredFolderId?: string) => {
      try {
        const [loadedFolders, counts] = await Promise.all([
          listFolders(),
          countPhotosPerFolder(),
        ]);
        setFolders(loadedFolders);
        setFolderCounts(counts);
        const targetId =
          preferredFolderId && loadedFolders.some((f) => f.id === preferredFolderId)
            ? preferredFolderId
            : loadedFolders[0]?.id ?? '';
        setActiveFolderId(targetId);
        await loadPhotosForFolder(targetId);
      } catch {
        setErrorMsg('Resim klasörleri yüklenirken bir hata oluştu.');
      } finally {
        setLoading(false);
      }
    },
    [loadPhotosForFolder]
  );

  useEffect(() => {
    refreshFoldersAndCounts();
    return () => {
      revokeCurrentUrls();
    };
  }, [refreshFoldersAndCounts, revokeCurrentUrls]);

  const handleSelectFolder = async (folderId: string) => {
    setActiveFolderId(folderId);
    setConfirmDeleteFolderId(null);
    setConfirmDeletePhotoId(null);
    setLightboxIndex(null);
    await loadPhotosForFolder(folderId);
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    try {
      const created = await createFolder(newFolderName.trim());
      setNewFolderName('');
      setShowNewFolderInput(false);
      await refreshFoldersAndCounts(created.id);
    } catch {
      setErrorMsg('Yeni klasör oluşturulamadı.');
    }
  };

  const handleRenameFolderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingFolderId || !renameFolderValue.trim()) return;
    try {
      await renameFolder(renamingFolderId, renameFolderValue.trim());
      setRenamingFolderId(null);
      await refreshFoldersAndCounts(activeFolderId);
    } catch {
      setErrorMsg('Klasör adı güncellenemedi.');
    }
  };

  const handleDeleteFolder = async (folderId: string) => {
    try {
      await deleteFolder(folderId);
      setConfirmDeleteFolderId(null);
      await refreshFoldersAndCounts();
    } catch {
      setErrorMsg('Klasör silinemedi.');
    }
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    if (!activeFolderId) return;
    const files = Array.from(fileList);
    const imageFiles = files.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      setErrorMsg('Lütfen yalnızca resim dosyaları (PNG, JPG, WEBP vb.) yükleyin.');
      return;
    }

    setErrorMsg(null);
    setUploading(true);
    try {
      await addPhotosToFolder(activeFolderId, imageFiles);
      const counts = await countPhotosPerFolder();
      setFolderCounts(counts);
      await loadPhotosForFolder(activeFolderId);
    } catch {
      setErrorMsg('Görseller kaydedilirken bir sorun oluştu.');
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await handleUploadFiles(e.dataTransfer.files);
    }
  };

  const handleRenamePhotoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renamingPhotoId || !renamePhotoValue.trim()) return;
    try {
      await renamePhoto(renamingPhotoId, renamePhotoValue.trim());
      setRenamingPhotoId(null);
      await loadPhotosForFolder(activeFolderId);
    } catch {
      setErrorMsg('Görsel adı güncellenemedi.');
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    try {
      await deletePhoto(photoId);
      setConfirmDeletePhotoId(null);
      setLightboxIndex(null);
      const counts = await countPhotosPerFolder();
      setFolderCounts(counts);
      await loadPhotosForFolder(activeFolderId);
    } catch {
      setErrorMsg('Görsel silinemedi.');
    }
  };

  const activeFolder = useMemo(
    () => folders.find((f) => f.id === activeFolderId) ?? null,
    [folders, activeFolderId]
  );

  const totalPhotosCount = useMemo(
    () => Object.values(folderCounts).reduce((sum, count) => sum + count, 0),
    [folderCounts]
  );

  const lightboxPhoto =
    lightboxIndex !== null && photos[lightboxIndex] ? photos[lightboxIndex] : null;

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % Math.max(photos.length, 1)
        );
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % Math.max(photos.length, 1)
        );
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, photos.length]);

  return (
    <section
      id="resim-klasoru"
      aria-label="Resim Klasörü ve Galeri"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`bg-white border rounded-xl overflow-hidden transition-colors ${
        isDragging ? 'border-[#1D4ED8] bg-blue-50/30' : 'border-slate-200'
      }`}
    >
      {/* Header */}
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Resim Klasörü
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums flex items-center gap-1.5">
            <span>{folders.length} klasör</span>
            <span aria-hidden="true">·</span>
            <span>Toplam {totalPhotosCount} görsel</span>
            <span aria-hidden="true">·</span>
            <span>Bu tarayıcıda yerel saklanır</span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowNewFolderInput((prev) => !prev);
              setNewFolderName('');
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
            <span>Yeni Klasör</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                handleUploadFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            disabled={!activeFolderId || uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
            <span>{uploading ? 'Yükleniyor...' : 'Resim Yükle'}</span>
          </button>
        </div>
      </div>

      {/* New Folder Form */}
      {showNewFolderInput && (
        <form
          onSubmit={handleCreateFolder}
          className="px-5 py-3.5 bg-[#F8FAFC] border-b border-slate-200 flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            autoFocus
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder="Yeni klasör adı (ör. 23 Nisan Etkinliği)"
            className="flex-1 px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-2 min-h-[38px] text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              Klasör Oluştur
            </button>
            <button
              type="button"
              onClick={() => setShowNewFolderInput(false)}
              className="px-3 py-2 min-h-[38px] text-xs font-medium text-slate-600 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
            >
              İptal
            </button>
          </div>
        </form>
      )}

      {/* Folder Tabs Strip */}
      <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFC]/60">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Resim klasörleri">
          {folders.map((folder) => {
            const isActive = folder.id === activeFolderId;
            const count = folderCounts[folder.id] ?? 0;

            if (renamingFolderId === folder.id) {
              return (
                <form
                  key={folder.id}
                  onSubmit={handleRenameFolderSubmit}
                  className="inline-flex items-center gap-1 bg-white border border-[#1D4ED8] rounded-lg px-2 py-1"
                >
                  <input
                    type="text"
                    autoFocus
                    value={renameFolderValue}
                    onChange={(e) => setRenameFolderValue(e.target.value)}
                    className="w-36 text-xs text-slate-900 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Klasör adını kaydet"
                    className="p-1 text-[#16A34A] hover:bg-emerald-50 rounded cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenamingFolderId(null)}
                    aria-label="İptal"
                    className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </form>
              );
            }

            return (
              <button
                key={folder.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSelectFolder(folder.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#1D4ED8] border-slate-300 shadow-xs font-semibold'
                    : 'bg-transparent text-slate-600 border-transparent hover:bg-white hover:border-slate-200 hover:text-slate-900'
                }`}
              >
                <Folder className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{folder.name}</span>
                <span className="tabular-nums text-slate-400 font-normal">
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Folder Management Actions */}
        {activeFolder && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setRenamingFolderId(activeFolder.id);
                setRenameFolderValue(activeFolder.name);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Adı Düzenle</span>
            </button>

            {folders.length > 1 && (
              confirmDeleteFolderId === activeFolder.id ? (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleDeleteFolder(activeFolder.id)}
                    className="px-2.5 py-1 text-xs font-semibold text-white bg-[#DC2626] rounded-md cursor-pointer"
                  >
                    Klasörü Sil
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteFolderId(null)}
                    className="px-2 py-1 text-xs text-slate-600 hover:bg-white rounded-md cursor-pointer"
                  >
                    Vazgeç
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteFolderId(activeFolder.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-500 hover:text-[#DC2626] hover:bg-white rounded-md transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sil</span>
                </button>
              )
            )}
          </div>
        )}
      </div>

      {/* Error Message */}
      {errorMsg && (
        <div className="mx-5 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626] flex items-center justify-between gap-2">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-[#DC2626] hover:underline font-medium cursor-pointer"
          >
            Kapat
          </button>
        </div>
      )}

      {/* Photos Grid / Drop Zone */}
      <div className="p-5">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="aspect-[4/3] rounded-lg bg-slate-100 animate-pulse"
              />
            ))}
          </div>
        ) : photos.length === 0 ? (
          <div className="border border-dashed border-slate-300 rounded-xl p-10 text-center bg-[#F8FAFC]/50">
            <Upload
              className="w-8 h-8 text-slate-400 mx-auto mb-3"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-slate-800">
              {activeFolder?.name} klasörü henüz boş
            </p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
              Sınıf etkinlik fotoğraflarını, çalışma kağıdı veya belge görsellerini buraya sürükleyip bırakabilir ya da bilgisayarınızdan seçebilirsiniz.
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" aria-hidden="true" />
              <span>Bilgisayardan Resim Seç</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {photos.map((photo, index) => (
              <article
                key={photo.id}
                className="border border-slate-200 rounded-lg overflow-hidden bg-white flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden group">
                  <img
                    src={photo.objectUrl}
                    alt={photo.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(index)}
                    aria-label={`${photo.name} görselini büyüt`}
                    className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/35 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900/80 rounded-lg">
                      <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Önizle</span>
                    </span>
                  </button>
                </div>

                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  {renamingPhotoId === photo.id ? (
                    <form onSubmit={handleRenamePhotoSubmit} className="flex items-center gap-1">
                      <input
                        type="text"
                        autoFocus
                        value={renamePhotoValue}
                        onChange={(e) => setRenamePhotoValue(e.target.value)}
                        className="flex-1 min-w-0 px-2 py-1 text-xs border border-[#1D4ED8] rounded focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="Görsel adını kaydet"
                        className="p-1 text-[#16A34A] hover:bg-emerald-50 rounded cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingPhotoId(null)}
                        aria-label="İptal"
                        className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </form>
                  ) : (
                    <div>
                      <p className="text-sm font-semibold text-slate-900 truncate" title={photo.name}>
                        {photo.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums flex items-center gap-1.5">
                        <span>{formatFileSize(photo.size)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatShortDate(photo.createdAt)}</span>
                      </p>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingPhotoId(photo.id);
                          setRenamePhotoValue(photo.name);
                        }}
                        aria-label={`${photo.name} adını değiştir`}
                        className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <a
                        href={photo.objectUrl}
                        download={`${photo.name}.jpg`}
                        aria-label={`${photo.name} görselini indir`}
                        className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>

                    {confirmDeletePhotoId === photo.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(photo.id)}
                          className="px-2 py-1 text-xs font-semibold text-white bg-[#DC2626] rounded cursor-pointer"
                        >
                          Sil
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePhotoId(null)}
                          className="px-2 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                        >
                          Vazgeç
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeletePhotoId(photo.id)}
                        aria-label={`${photo.name} görselini sil`}
                        className="p-1.5 text-slate-400 hover:text-[#DC2626] hover:bg-red-50 rounded transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxPhoto && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxPhoto.name}
          className="fixed inset-0 z-50 bg-slate-950/85 flex flex-col justify-between p-4 sm:p-6"
        >
          <div className="flex items-center justify-between gap-4 text-white">
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{lightboxPhoto.name}</p>
              <p className="text-xs text-slate-300 tabular-nums">
                {lightboxIndex + 1} / {photos.length} · {formatFileSize(lightboxPhoto.size)}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={lightboxPhoto.objectUrl}
                download={lightboxPhoto.name}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>İndir</span>
              </a>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Önizlemeyi kapat"
                className="p-2 text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="relative flex-1 flex items-center justify-center my-4 overflow-hidden">
            {photos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((lightboxIndex - 1 + photos.length) % photos.length)
                }
                aria-label="Önceki görsel"
                className="absolute left-2 p-2.5 text-white bg-slate-900/70 hover:bg-slate-900 rounded-lg transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
            )}

            <img
              src={lightboxPhoto.objectUrl}
              alt={lightboxPhoto.name}
              referrerPolicy="no-referrer"
              className="max-h-full max-w-full object-contain rounded-lg"
            />

            {photos.length > 1 && (
              <button
                type="button"
                onClick={() => setLightboxIndex((lightboxIndex + 1) % photos.length)}
                aria-label="Sonraki görsel"
                className="absolute right-2 p-2.5 text-white bg-slate-900/70 hover:bg-slate-900 rounded-lg transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
