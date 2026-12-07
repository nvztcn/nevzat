import { CalendarNotesMap, QuickLinkConfig, Student } from '../types';

const AUTH_PERSIST_KEY = 'nevzat_panel_auth_local';
const AUTH_SESSION_KEY = 'nevzat_panel_auth_session';
const STUDENTS_KEY = 'nevzat_panel_students_v1';
const QUICK_LINK_KEY = 'nevzat_panel_quick_link_v1';
const CALENDAR_NOTES_KEY = 'nevzat_panel_calendar_notes_v1';

export function getTodayDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createId(prefix = 'item'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function getSavedAuth(): boolean {
  try {
    return (
      localStorage.getItem(AUTH_PERSIST_KEY) === 'Nevzat' ||
      sessionStorage.getItem(AUTH_SESSION_KEY) === 'Nevzat'
    );
  } catch {
    return false;
  }
}

export function verifyCredentials(username: string, password: string): boolean {
  return username.trim() === 'Nevzat' && password === '12345';
}

export function saveAuthSession(rememberMe: boolean): void {
  try {
    if (rememberMe) {
      localStorage.setItem(AUTH_PERSIST_KEY, 'Nevzat');
      sessionStorage.removeItem(AUTH_SESSION_KEY);
    } else {
      sessionStorage.setItem(AUTH_SESSION_KEY, 'Nevzat');
      localStorage.removeItem(AUTH_PERSIST_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(AUTH_PERSIST_KEY);
    sessionStorage.removeItem(AUTH_SESSION_KEY);
  } catch {
    // Ignore
  }
}

function getInitialStudents(): Student[] {
  const today = getTodayDateKey();
  return [
    {
      id: 'stu_1',
      fullName: 'Elif Yılmaz',
      classroom: '6-A',
      studentNumber: '104',
      attendanceByDate: { [today]: 'present' },
      homeworks: [
        { id: 'hw_1', title: 'Kesirler Çalışma Kağıdı', dueDate: today, completed: true },
        { id: 'hw_2', title: 'Okuma Özeti Defteri', dueDate: today, completed: true },
      ],
      grades: [
        { id: 'gr_1', title: '1. Yazılı Sınav', score: 92, date: today },
      ],
      notes: [
        { id: 'nt_1', text: 'Derse katılımı düzenli, grup çalışmasında arkadaşlarına destek oluyor.', createdAt: today },
      ],
    },
    {
      id: 'stu_2',
      fullName: 'Kerem Demir',
      classroom: '6-A',
      studentNumber: '112',
      attendanceByDate: { [today]: 'present' },
      homeworks: [
        { id: 'hw_3', title: 'Kesirler Çalışma Kağıdı', dueDate: today, completed: false },
        { id: 'hw_4', title: 'Okuma Özeti Defteri', dueDate: today, completed: true },
      ],
      grades: [
        { id: 'gr_2', title: '1. Yazılı Sınav', score: 78, date: today },
      ],
      notes: [
        { id: 'nt_2', text: 'Problem çözme hızı arttı; ödev teslim tarihleri tekrar hatırlatılacak.', createdAt: today },
      ],
    },
    {
      id: 'stu_3',
      fullName: 'Zeynep Kaya',
      classroom: '6-B',
      studentNumber: '207',
      attendanceByDate: { [today]: 'excused' },
      homeworks: [
        { id: 'hw_5', title: 'Fen Deney Raporu', dueDate: today, completed: true },
      ],
      grades: [
        { id: 'gr_3', title: '1. Yazılı Sınav', score: 88, date: today },
      ],
      notes: [
        { id: 'nt_3', text: 'Sağlık raporu ile izinli, telafi çalışma kağıdı iletildi.', createdAt: today },
      ],
    },
    {
      id: 'stu_4',
      fullName: 'Mert Çelik',
      classroom: '6-B',
      studentNumber: '215',
      attendanceByDate: { [today]: 'present' },
      homeworks: [
        { id: 'hw_6', title: 'Fen Deney Raporu', dueDate: today, completed: true },
        { id: 'hw_7', title: 'Okuma Özeti Defteri', dueDate: today, completed: false },
      ],
      grades: [
        { id: 'gr_4', title: '1. Yazılı Sınav', score: 84, date: today },
      ],
      notes: [],
    },
  ];
}

export function loadStudents(): Student[] {
  try {
    const raw = localStorage.getItem(STUDENTS_KEY);
    if (!raw) {
      const initial = getInitialStudents();
      localStorage.setItem(STUDENTS_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : getInitialStudents();
  } catch {
    return getInitialStudents();
  }
}

export function saveStudents(students: Student[]): void {
  try {
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(students));
  } catch {
    // Ignore quota errors
  }
}

export function loadQuickLink(): QuickLinkConfig {
  try {
    const raw = localStorage.getItem(QUICK_LINK_KEY);
    if (!raw) {
      return { label: 'Özel Bağlantı', url: '' };
    }
    const parsed = JSON.parse(raw) as Partial<QuickLinkConfig>;
    return {
      label: typeof parsed.label === 'string' && parsed.label.trim() ? parsed.label : 'Özel Bağlantı',
      url: typeof parsed.url === 'string' ? parsed.url : '',
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return { label: 'Özel Bağlantı', url: '' };
  }
}

export function saveQuickLink(config: QuickLinkConfig): void {
  try {
    localStorage.setItem(QUICK_LINK_KEY, JSON.stringify(config));
  } catch {
    // Ignore
  }
}

export function normalizeAndValidateUrl(rawUrl: string): {
  valid: boolean;
  normalizedUrl?: string;
  error?: string;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Lütfen açılacak bir web adresi girin.' };
  }

  const lower = trimmed.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return { valid: false, error: 'Güvenlik nedeniyle yalnızca http:// veya https:// bağlantıları desteklenir.' };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'Geçerli bir http:// veya https:// bağlantısı girin.' };
    }
    if (!parsed.hostname || (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')) {
      return { valid: false, error: 'Lütfen geçerli bir alan adı girin (ör. https://ornek.com).' };
    }
    return { valid: true, normalizedUrl: parsed.toString() };
  } catch {
    return { valid: false, error: 'Bağlantı biçimi geçersiz görünüyor.' };
  }
}

export function loadCalendarNotes(): CalendarNotesMap {
  try {
    const raw = localStorage.getItem(CALENDAR_NOTES_KEY);
    if (!raw) {
      const today = getTodayDateKey();
      const seed: CalendarNotesMap = {
        [today]: [
          { id: 'cn_1', time: '09:00', text: '6-A Matematik ders başlangıcı ve ödev kontrolü' },
        ],
      };
      localStorage.setItem(CALENDAR_NOTES_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveCalendarNotes(notes: CalendarNotesMap): void {
  try {
    localStorage.setItem(CALENDAR_NOTES_KEY, JSON.stringify(notes));
  } catch {
    // Ignore
  }
}
