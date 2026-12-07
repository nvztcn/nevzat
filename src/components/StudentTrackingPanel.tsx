import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Clock,
  FileText,
  GraduationCap,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { AttendanceStatus, Student } from '../types';
import { createId, getTodayDateKey } from '../lib/storage';

interface StudentTrackingPanelProps {
  students: Student[];
  onChangeStudents: (next: Student[]) => void;
}

type DetailTab = 'homework' | 'grades' | 'notes';

const ATTENDANCE_LABELS: Record<AttendanceStatus, { label: string; activeClass: string }> = {
  present: {
    label: 'Geldi',
    activeClass: 'bg-emerald-50 text-[#16A34A] border-emerald-300 font-semibold',
  },
  excused: {
    label: 'İzinli',
    activeClass: 'bg-amber-50 text-[#D97706] border-amber-300 font-semibold',
  },
  absent: {
    label: 'Gelmedi',
    activeClass: 'bg-red-50 text-[#DC2626] border-red-300 font-semibold',
  },
};

export function StudentTrackingPanel({
  students,
  onChangeStudents,
}: StudentTrackingPanelProps) {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateKey());
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<DetailTab>('homework');

  // Add student form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [newClassroom, setNewClassroom] = useState('6-A');
  const [newNumber, setNewNumber] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  // Confirm student delete inline
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Detail sub-forms
  const [hwTitle, setHwTitle] = useState('');
  const [hwDueDate, setHwDueDate] = useState(getTodayDateKey());
  const [gradeTitle, setGradeTitle] = useState('');
  const [gradeScore, setGradeScore] = useState('');
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');

  const classrooms = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) {
      if (s.classroom.trim()) set.add(s.classroom.trim());
    }
    return Array.from(set).sort();
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr');
    return students.filter((student) => {
      if (classFilter !== 'ALL' && student.classroom !== classFilter) {
        return false;
      }
      if (!q) return true;
      return (
        student.fullName.toLocaleLowerCase('tr').includes(q) ||
        student.studentNumber.toLocaleLowerCase('tr').includes(q) ||
        student.classroom.toLocaleLowerCase('tr').includes(q)
      );
    });
  }, [students, classFilter, searchQuery]);

  const attendanceSummary = useMemo(() => {
    let present = 0;
    let excused = 0;
    let absent = 0;
    for (const s of students) {
      const status = s.attendanceByDate[selectedDate];
      if (status === 'present') present += 1;
      else if (status === 'excused') excused += 1;
      else if (status === 'absent') absent += 1;
    }
    return { present, excused, absent };
  }, [students, selectedDate]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  const handleSetAttendance = (studentId: string, status: AttendanceStatus) => {
    const updated = students.map((s) => {
      if (s.id !== studentId) return s;
      return {
        ...s,
        attendanceByDate: {
          ...s.attendanceByDate,
          [selectedDate]: status,
        },
      };
    });
    onChangeStudents(updated);
  };

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim()) {
      setAddError('Öğrenci adı ve soyadı boş bırakılamaz.');
      return;
    }
    const created: Student = {
      id: createId('stu'),
      fullName: newFullName.trim(),
      classroom: newClassroom.trim() || 'Genel',
      studentNumber: newNumber.trim() || '-',
      attendanceByDate: { [selectedDate]: 'present' },
      homeworks: [],
      grades: [],
      notes: [],
    };
    onChangeStudents([created, ...students]);
    setNewFullName('');
    setNewNumber('');
    setAddError(null);
    setShowAddForm(false);
  };

  const handleDeleteStudent = (studentId: string) => {
    onChangeStudents(students.filter((s) => s.id !== studentId));
    if (selectedStudentId === studentId) {
      setSelectedStudentId(null);
    }
    setConfirmDeleteId(null);
  };

  const handleAddHomework = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !hwTitle.trim()) return;
    const updated = students.map((s) => {
      if (s.id !== selectedStudent.id) return s;
      return {
        ...s,
        homeworks: [
          {
            id: createId('hw'),
            title: hwTitle.trim(),
            dueDate: hwDueDate || getTodayDateKey(),
            completed: false,
          },
          ...s.homeworks,
        ],
      };
    });
    onChangeStudents(updated);
    setHwTitle('');
  };

  const handleToggleHomework = (homeworkId: string) => {
    if (!selectedStudent) return;
    const updated = students.map((s) => {
      if (s.id !== selectedStudent.id) return s;
      return {
        ...s,
        homeworks: s.homeworks.map((hw) =>
          hw.id === homeworkId ? { ...hw, completed: !hw.completed } : hw
        ),
      };
    });
    onChangeStudents(updated);
  };

  const handleDeleteHomework = (homeworkId: string) => {
    if (!selectedStudent) return;
    const updated = students.map((s) => {
      if (s.id !== selectedStudent.id) return s;
      return {
        ...s,
        homeworks: s.homeworks.filter((hw) => hw.id !== homeworkId),
      };
    });
    onChangeStudents(updated);
  };

  const handleAddGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    const numScore = Number(gradeScore);
    if (!gradeTitle.trim() || Number.isNaN(numScore) || numScore < 0 || numScore > 100) {
      setGradeError('Lütfen başlık ve 0–100 arasında geçerli bir puan girin.');
      return;
    }
    const updated = students.map((s) => {
      if (s.id !== selectedStudent.id) return s;
      return {
        ...s,
        grades: [
          {
            id: createId('gr'),
            title: gradeTitle.trim(),
            score: Math.round(numScore),
            date: getTodayDateKey(),
          },
          ...s.grades,
        ],
      };
    });
    onChangeStudents(updated);
    setGradeTitle('');
    setGradeScore('');
    setGradeError(null);
  };

  const handleDeleteGrade = (gradeId: string) => {
    if (!selectedStudent) return;
    const updated = students.map((s) => {
      if (s.id !== selectedStudent.id) return s;
      return {
        ...s,
        grades: s.grades.filter((g) => g.id !== gradeId),
      };
    });
    onChangeStudents(updated);
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !noteText.trim()) return;
    const updated = students.map((s) => {
      if (s.id !== selectedStudent.id) return s;
      return {
        ...s,
        notes: [
          {
            id: createId('nt'),
            text: noteText.trim(),
            createdAt: getTodayDateKey(),
          },
          ...s.notes,
        ],
      };
    });
    onChangeStudents(updated);
    setNoteText('');
  };

  const handleDeleteNote = (noteId: string) => {
    if (!selectedStudent) return;
    const updated = students.map((s) => {
      if (s.id !== selectedStudent.id) return s;
      return {
        ...s,
        notes: s.notes.filter((n) => n.id !== noteId),
      };
    });
    onChangeStudents(updated);
  };

  const computeAverage = (student: Student): string => {
    if (student.grades.length === 0) return '—';
    const sum = student.grades.reduce((acc, item) => acc + item.score, 0);
    return (sum / student.grades.length).toFixed(1);
  };

  return (
    <section
      id="ogrenci-takibi"
      aria-label="Öğrenci Takip Paneli"
      className="bg-white border border-slate-200 rounded-xl flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="p-5 border-b border-slate-200">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Öğrenci Takip Alanı
            </h2>
            <p className="mt-1 text-xs text-slate-500 tabular-nums flex flex-wrap items-center gap-1.5">
              <span>{students.length} öğrenci</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#16A34A] font-medium">
                {attendanceSummary.present} geldi
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#D97706] font-medium">
                {attendanceSummary.excused} izinli
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#DC2626] font-medium">
                {attendanceSummary.absent} gelmedi
              </span>
            </p>
          </div>

          {!selectedStudent && (
            <button
              type="button"
              onClick={() => {
                setShowAddForm((prev) => !prev);
                setAddError(null);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showAddForm ? (
                <>
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Vazgeç</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Öğrenci Ekle</span>
                </>
              )}
            </button>
          )}
        </div>

        {/* Add Student Drawer */}
        {showAddForm && !selectedStudent && (
          <form
            onSubmit={handleAddStudent}
            className="mt-4 pt-4 border-t border-slate-200 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-6">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Ad Soyad
                </label>
                <input
                  type="text"
                  value={newFullName}
                  onChange={(e) => {
                    setNewFullName(e.target.value);
                    if (addError) setAddError(null);
                  }}
                  placeholder="Örn. Ayşe Demir"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Sınıf
                </label>
                <input
                  type="text"
                  value={newClassroom}
                  onChange={(e) => setNewClassroom(e.target.value)}
                  placeholder="6-A"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Okul No
                </label>
                <input
                  type="text"
                  value={newNumber}
                  onChange={(e) => setNewNumber(e.target.value)}
                  placeholder="108"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                />
              </div>
            </div>
            {addError && (
              <p className="text-xs text-[#DC2626]" role="alert">
                {addError}
              </p>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Listeye Kaydet</span>
              </button>
            </div>
          </form>
        )}

        {/* Search, Date & Class Filter */}
        {!selectedStudent && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Öğrenci adı veya numara ara..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
                />
              </div>
              <div className="shrink-0">
                <label htmlFor="attendance-date" className="sr-only">
                  Yoklama Tarihi
                </label>
                <input
                  id="attendance-date"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full sm:w-auto px-3 py-2 text-sm text-slate-700 bg-[#F8FAFC] border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            {classrooms.length > 0 && (
              <div
                role="tablist"
                aria-label="Sınıf filtresi"
                className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={classFilter === 'ALL'}
                  onClick={() => setClassFilter('ALL')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    classFilter === 'ALL'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tüm Sınıflar
                </button>
                {classrooms.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    role="tab"
                    aria-selected={classFilter === cls}
                    onClick={() => setClassFilter(cls)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      classFilter === cls
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cls}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Body: Either Student List OR Selected Student Detail View */}
      {selectedStudent ? (
        <div className="p-5 space-y-5">
          {/* Student Detail Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <button
                type="button"
                onClick={() => setSelectedStudentId(null)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:underline mb-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Öğrenci Listesine Dön</span>
              </button>
              <h3 className="text-lg font-bold text-slate-900">
                {selectedStudent.fullName}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums flex items-center gap-1.5">
                <span>Sınıf: {selectedStudent.classroom}</span>
                <span aria-hidden="true">·</span>
                <span>No: {selectedStudent.studentNumber}</span>
                <span aria-hidden="true">·</span>
                <span>Not Ortalaması: {computeAverage(selectedStudent)}</span>
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {(['present', 'excused', 'absent'] as AttendanceStatus[]).map((status) => {
                const isActive = selectedStudent.attendanceByDate[selectedDate] === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => handleSetAttendance(selectedStudent.id, status)}
                    className={`px-2.5 py-1.5 min-h-[34px] text-xs rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? ATTENDANCE_LABELS[status].activeClass
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {ATTENDANCE_LABELS[status].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail Segmented Tabs */}
          <div
            role="tablist"
            aria-label="Öğrenci detay sekmeleri"
            className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={detailTab === 'homework'}
              onClick={() => setDetailTab('homework')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                detailTab === 'homework'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ödevler ({selectedStudent.homeworks.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={detailTab === 'grades'}
              onClick={() => setDetailTab('grades')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                detailTab === 'grades'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Notlar ({selectedStudent.grades.length})</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={detailTab === 'notes'}
              onClick={() => setDetailTab('notes')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                detailTab === 'notes'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Gelişim ({selectedStudent.notes.length})</span>
            </button>
          </div>

          {/* Tab 1: Homework */}
          {detailTab === 'homework' && (
            <div className="space-y-4">
              <form onSubmit={handleAddHomework} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={hwTitle}
                  onChange={(e) => setHwTitle(e.target.value)}
                  placeholder="Yeni ödev başlığı ekle..."
                  className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                />
                <input
                  type="date"
                  value={hwDueDate}
                  onChange={(e) => setHwDueDate(e.target.value)}
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 min-h-[38px] text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ekle
                </button>
              </form>

              {selectedStudent.homeworks.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Bu öğrenci için henüz ödev kaydı eklenmedi.
                </p>
              ) : (
                <ul className="divide-y divide-slate-200 border-t border-b border-slate-200">
                  {selectedStudent.homeworks.map((hw) => (
                    <li
                      key={hw.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleHomework(hw.id)}
                        className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer group"
                      >
                        <span
                          className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                            hw.completed
                              ? 'bg-[#16A34A] border-[#16A34A] text-white'
                              : 'bg-white border-slate-300 group-hover:border-[#1D4ED8]'
                          }`}
                        >
                          {hw.completed && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium ${
                              hw.completed ? 'line-through text-slate-400' : 'text-slate-900'
                            }`}
                          >
                            {hw.title}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums mt-0.5 flex items-center gap-1.5">
                            <span>Teslim: {hw.dueDate}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                hw.completed ? 'text-[#16A34A] font-medium' : 'text-[#D97706] font-medium'
                              }
                            >
                              {hw.completed ? 'Tamamlandı' : 'Bekliyor'}
                            </span>
                          </p>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteHomework(hw.id)}
                        aria-label={`${hw.title} ödevini sil`}
                        className="p-2 text-slate-400 hover:text-[#DC2626] rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Tab 2: Grades */}
          {detailTab === 'grades' && (
            <div className="space-y-4">
              <form onSubmit={handleAddGrade} className="space-y-2">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={gradeTitle}
                    onChange={(e) => {
                      setGradeTitle(e.target.value);
                      if (gradeError) setGradeError(null);
                    }}
                    placeholder="Sınav veya etkinlik adı (ör. 2. Yazılı)"
                    className="flex-1 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                  />
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={gradeScore}
                    onChange={(e) => {
                      setGradeScore(e.target.value);
                      if (gradeError) setGradeError(null);
                    }}
                    placeholder="Puan (0-100)"
                    className="w-full sm:w-32 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:border-[#1D4ED8]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 min-h-[38px] text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Not Ekle
                  </button>
                </div>
                {gradeError && (
                  <p className="text-xs text-[#DC2626]" role="alert">
                    {gradeError}
                  </p>
                )}
              </form>

              {selectedStudent.grades.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Henüz sınav veya performans notu girilmedi.
                </p>
              ) : (
                <div className="border-t border-b border-slate-200 divide-y divide-slate-200">
                  {selectedStudent.grades.map((grade) => (
                    <div
                      key={grade.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900">{grade.title}</p>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                          Tarih: {grade.date}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                          {grade.score} / 100
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteGrade(grade.id)}
                          aria-label={`${grade.title} notunu sil`}
                          className="p-2 text-slate-400 hover:text-[#DC2626] rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Development Notes */}
          {detailTab === 'notes' && (
            <div className="space-y-4">
              <form onSubmit={handleAddNote} className="space-y-2">
                <textarea
                  rows={3}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Öğrenci gelişimi, sınıf içi gözlem veya veli görüşmesi notu yazın..."
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8] resize-y"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 min-h-[38px] text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                  >
                    Gelişim Notu Kaydet
                  </button>
                </div>
              </form>

              {selectedStudent.notes.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  Bu öğrenci için henüz gelişim notu kaydedilmedi.
                </p>
              ) : (
                <ul className="divide-y divide-slate-200 border-t border-b border-slate-200">
                  {selectedStudent.notes.map((note) => (
                    <li key={note.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                          {note.text}
                        </p>
                        <p className="mt-1.5 text-xs text-slate-500 tabular-nums flex items-center gap-1">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          <span>{note.createdAt}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(note.id)}
                        aria-label="Gelişim notunu sil"
                        className="p-2 text-slate-400 hover:text-[#DC2626] rounded-md transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Student List */
        <div className="divide-y divide-slate-200 max-h-[760px] overflow-y-auto">
          {filteredStudents.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-800">
                {students.length === 0
                  ? 'Henüz öğrenci kaydı bulunmuyor'
                  : 'Aramanızla eşleşen öğrenci bulunamadı'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {students.length === 0
                  ? 'Yoklama, ödev ve gelişim takibi için ilk öğrencinizi ekleyin.'
                  : 'Farklı bir isim, numara veya sınıf filtresi deneyin.'}
              </p>
              {students.length === 0 && (
                <button
                  type="button"
                  onClick={() => setShowAddForm(true)}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>İlk Öğrenciyi Ekle</span>
                </button>
              )}
            </div>
          ) : (
            filteredStudents.map((student) => {
              const todayStatus = student.attendanceByDate[selectedDate];
              const completedHw = student.homeworks.filter((h) => h.completed).length;
              const totalHw = student.homeworks.length;
              const avg = computeAverage(student);

              return (
                <div
                  key={student.id}
                  className="p-4 hover:bg-[#F8FAFC] transition-colors space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStudentId(student.id);
                        setDetailTab('homework');
                      }}
                      className="text-left min-w-0 flex-1 group cursor-pointer"
                    >
                      <p className="text-sm font-semibold text-slate-900 group-hover:text-[#1D4ED8] transition-colors truncate">
                        {student.fullName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 tabular-nums flex flex-wrap items-center gap-1.5">
                        <span>{student.classroom}</span>
                        <span aria-hidden="true">·</span>
                        <span>No: {student.studentNumber}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          Ödev: {completedHw}/{totalHw}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Ort: {avg}</span>
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStudentId(student.id);
                          setDetailTab('homework');
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] hover:bg-blue-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Detay
                      </button>

                      {confirmDeleteId === student.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleDeleteStudent(student.id)}
                            className="px-2 py-1 text-xs font-semibold text-white bg-[#DC2626] rounded-md cursor-pointer"
                          >
                            Sil
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-md cursor-pointer"
                          >
                            İptal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(student.id)}
                          aria-label={`${student.fullName} kaydını sil`}
                          className="p-1.5 text-slate-400 hover:text-[#DC2626] rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Quick Daily Attendance Buttons */}
                  <div className="flex items-center gap-1.5">
                    {(['present', 'excused', 'absent'] as AttendanceStatus[]).map((status) => {
                      const active = todayStatus === status;
                      return (
                        <button
                          key={status}
                          type="button"
                          onClick={() => handleSetAttendance(student.id, status)}
                          className={`flex-1 py-1.5 px-2.5 min-h-[34px] text-xs rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? ATTENDANCE_LABELS[status].activeClass
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {ATTENDANCE_LABELS[status].label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </section>
  );
}
