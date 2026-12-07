import { useEffect, useState } from 'react';
import { LoginScreen } from './components/LoginScreen';
import { TopBar } from './components/TopBar';
import { StudentTrackingPanel } from './components/StudentTrackingPanel';
import { QuickLinkBar } from './components/QuickLinkBar';
import { ClockCalendarWidget } from './components/ClockCalendarWidget';
import { PhotoFolderPanel } from './components/PhotoFolderPanel';
import { CalendarNotesMap, QuickLinkConfig, Student } from './types';
import {
  clearAuthSession,
  getSavedAuth,
  loadCalendarNotes,
  loadQuickLink,
  loadStudents,
  saveAuthSession,
  saveCalendarNotes,
  saveQuickLink,
  saveStudents,
} from './lib/storage';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => getSavedAuth());
  const [students, setStudents] = useState<Student[]>(() => loadStudents());
  const [quickLink, setQuickLink] = useState<QuickLinkConfig>(() => loadQuickLink());
  const [calendarNotes, setCalendarNotes] = useState<CalendarNotesMap>(() =>
    loadCalendarNotes()
  );
  const [isLinkModalOpen, setIsLinkModalOpen] = useState(false);

  useEffect(() => {
    saveStudents(students);
  }, [students]);

  useEffect(() => {
    saveQuickLink(quickLink);
  }, [quickLink]);

  useEffect(() => {
    saveCalendarNotes(calendarNotes);
  }, [calendarNotes]);

  const handleLoginSuccess = (rememberMe: boolean) => {
    saveAuthSession(rememberMe);
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    clearAuthSession();
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div id="top" className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <TopBar
        quickLink={quickLink}
        onOpenLinkEditor={() => setIsLinkModalOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Student Tracking */}
          <div className="lg:col-span-5">
            <StudentTrackingPanel
              students={students}
              onChangeStudents={setStudents}
            />
          </div>

          {/* Right Column: Custom Link + Live Clock & Calendar + Photo Folder */}
          <div className="lg:col-span-7 space-y-6">
            <QuickLinkBar
              quickLink={quickLink}
              isModalOpen={isLinkModalOpen}
              onOpenModal={() => setIsLinkModalOpen(true)}
              onCloseModal={() => setIsLinkModalOpen(false)}
              onSaveLink={setQuickLink}
            />

            <ClockCalendarWidget
              calendarNotes={calendarNotes}
              onChangeCalendarNotes={setCalendarNotes}
            />

            <PhotoFolderPanel />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4 text-xs text-slate-500">
          <span>Nevzat Öğretmen Çalışma Paneli · Veriler bu tarayıcıda yerel saklanır</span>
          <button
            type="button"
            onClick={handleLogout}
            className="font-medium text-slate-600 hover:text-slate-900 hover:underline cursor-pointer whitespace-nowrap"
          >
            Çıkış Yap
          </button>
        </div>
      </footer>
    </div>
  );
}
