import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, Plus, Trash2 } from 'lucide-react';
import { CalendarNotesMap } from '../types';
import { createId, getTodayDateKey } from '../lib/storage';

interface ClockCalendarWidgetProps {
  calendarNotes: CalendarNotesMap;
  onChangeCalendarNotes: (next: CalendarNotesMap) => void;
}

const TURKISH_MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

const TURKISH_WEEKDAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const TURKISH_WEEKDAYS_FULL = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

function formatDateKey(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function ClockCalendarWidget({
  calendarNotes,
  onChangeCalendarNotes,
}: ClockCalendarWidgetProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const todayKey = getTodayDateKey();

  const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => new Date().getMonth());
  const [selectedDayKey, setSelectedDayKey] = useState<string>(todayKey);

  const [noteTime, setNoteTime] = useState('09:00');
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const formattedClock = useMemo(() => {
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
  }, [now]);

  const formattedTodayLabel = useMemo(() => {
    const day = now.getDate();
    const monthName = TURKISH_MONTHS[now.getMonth()];
    const year = now.getFullYear();
    const weekday = TURKISH_WEEKDAYS_FULL[now.getDay()];
    return `${day} ${monthName} ${year}, ${weekday}`;
  }, [now]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Convert Sunday=0..Saturday=6 into Monday=0..Sunday=6
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: Array<{ day: number | null; dateKey: string | null }> = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push({ day: null, dateKey: null });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push({
        day,
        dateKey: formatDateKey(viewYear, viewMonth, day),
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const d = new Date();
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDayKey(getTodayDateKey());
  };

  const selectedDayNotes = calendarNotes[selectedDayKey] ?? [];

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    const existing = calendarNotes[selectedDayKey] ?? [];
    const nextNotes = [
      ...existing,
      {
        id: createId('cn'),
        time: noteTime || '09:00',
        text: noteText.trim(),
      },
    ].sort((a, b) => a.time.localeCompare(b.time));

    onChangeCalendarNotes({
      ...calendarNotes,
      [selectedDayKey]: nextNotes,
    });
    setNoteText('');
  };

  const handleDeleteNote = (noteId: string) => {
    const existing = calendarNotes[selectedDayKey] ?? [];
    const filtered = existing.filter((n) => n.id !== noteId);
    const next = { ...calendarNotes };
    if (filtered.length === 0) {
      delete next[selectedDayKey];
    } else {
      next[selectedDayKey] = filtered;
    }
    onChangeCalendarNotes(next);
  };

  const selectedDayHuman = useMemo(() => {
    const [y, m, d] = selectedDayKey.split('-').map(Number);
    if (!y || !m || !d) return selectedDayKey;
    return `${d} ${TURKISH_MONTHS[m - 1]} ${y}`;
  }, [selectedDayKey]);

  return (
    <section
      id="saat-takvim"
      aria-label="Canlı Saat ve Etkileşimli Takvim"
      className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
    >
      {/* Live Clock & Selected Day Agenda */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
              <span>Canlı Saat</span>
            </span>
            <span>Yerel Saat</span>
          </div>

          <div className="mt-3 pb-4 border-b border-slate-200">
            <p className="font-mono text-4xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {formattedClock}
            </p>
            <p className="mt-1.5 text-sm font-medium text-slate-600">
              {formattedTodayLabel}
            </p>
          </div>
        </div>

        {/* Selected Day Notes */}
        <div className="mt-4 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h3 className="text-sm font-bold text-slate-900 tabular-nums">
                {selectedDayHuman} Notları
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {selectedDayNotes.length} kayıt
              </span>
            </div>

            {selectedDayNotes.length === 0 ? (
              <p className="py-4 text-xs text-slate-500">
                Seçili gün için ders hatırlatması veya not bulunmuyor.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 max-h-40 overflow-y-auto pr-1">
                {selectedDayNotes.map((item) => (
                  <li
                    key={item.id}
                    className="py-2 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0 flex items-start gap-2">
                      <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums shrink-0 mt-0.5">
                        {item.time}
                      </span>
                      <p className="text-xs text-slate-700 leading-relaxed break-words">
                        {item.text}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteNote(item.id)}
                      aria-label="Takvim notunu sil"
                      className="p-1 text-slate-400 hover:text-[#DC2626] rounded transition-colors shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form onSubmit={handleAddNote} className="mt-3 pt-3 border-t border-slate-200 flex gap-2">
            <input
              type="time"
              value={noteTime}
              onChange={(e) => setNoteTime(e.target.value)}
              aria-label="Saat"
              className="w-24 px-2 py-1.5 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
            />
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Güne not ekle..."
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-[#F8FAFC] border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
            />
            <button
              type="submit"
              aria-label="Not ekle"
              className="inline-flex items-center justify-center px-2.5 py-1.5 min-h-[34px] text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>

      {/* Interactive Monthly Calendar */}
      <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-900 tabular-nums">
              {TURKISH_MONTHS[viewMonth]} {viewYear}
            </h3>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-[#F8FAFC] border border-slate-200 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
            >
              Bugün
            </button>
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Önceki ay"
              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Sonraki ay"
              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
          {TURKISH_WEEKDAYS_SHORT.map((dayName) => (
            <div
              key={dayName}
              className="py-1 text-xs font-medium text-slate-500"
            >
              {dayName}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-1 flex-1">
          {calendarCells.map((cell, idx) => {
            if (!cell.day || !cell.dateKey) {
              return <div key={`empty_${idx}`} className="min-h-[42px]" />;
            }

            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === selectedDayKey;
            const noteCount = (calendarNotes[cell.dateKey] ?? []).length;

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => setSelectedDayKey(cell.dateKey!)}
                className={`min-h-[42px] rounded-lg border text-sm tabular-nums flex flex-col items-center justify-center transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] font-semibold'
                    : isToday
                    ? 'bg-blue-50 text-[#1D4ED8] border-blue-200 font-semibold'
                    : 'bg-white text-slate-700 border-transparent hover:bg-[#F8FAFC] hover:border-slate-200'
                }`}
              >
                <span>{cell.day}</span>
                {noteCount > 0 && (
                  <span
                    className={`text-[10px] leading-none mt-0.5 ${
                      isSelected ? 'text-blue-100' : 'text-[#1D4ED8] font-medium'
                    }`}
                  >
                    {noteCount} not
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
