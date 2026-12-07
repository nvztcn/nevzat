export type AttendanceStatus = 'present' | 'absent' | 'excused';

export interface HomeworkItem {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface GradeItem {
  id: string;
  title: string;
  score: number;
  date: string;
}

export interface StudentNote {
  id: string;
  text: string;
  createdAt: string;
}

export interface Student {
  id: string;
  fullName: string;
  classroom: string;
  studentNumber: string;
  attendanceByDate: Record<string, AttendanceStatus>;
  homeworks: HomeworkItem[];
  grades: GradeItem[];
  notes: StudentNote[];
}

export interface QuickLinkConfig {
  label: string;
  url: string;
  updatedAt?: string;
}

export interface CalendarNoteItem {
  id: string;
  time: string;
  text: string;
}

export type CalendarNotesMap = Record<string, CalendarNoteItem[]>;

export interface PhotoFolder {
  id: string;
  name: string;
  createdAt: string;
}

export interface PhotoRecord {
  id: string;
  folderId: string;
  name: string;
  mimeType: string;
  size: number;
  createdAt: string;
  blob: Blob;
}
