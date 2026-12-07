import { ExternalLink, Link2 } from 'lucide-react';
import { QuickLinkConfig } from '../types';

interface TopBarProps {
  quickLink: QuickLinkConfig;
  onOpenLinkEditor: () => void;
  onLogout: () => void;
}

export function TopBar({ quickLink, onOpenLinkEditor, onLogout }: TopBarProps) {
  const hasUrl = Boolean(quickLink.url.trim());

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
        >
          Nevzat Öğretmen
        </a>

        <nav
          aria-label="Ana gezinme"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#ogrenci-takibi"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Öğrenci Takibi
          </a>
          <a
            href="#saat-takvim"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Saat ve Takvim
          </a>
          <a
            href="#resim-klasoru"
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Resim Klasörü
          </a>
          <button
            type="button"
            onClick={onLogout}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Çıkış Yap
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {hasUrl ? (
            <a
              href={quickLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[220px]"
            >
              <span className="truncate">{quickLink.label || 'Özel Bağlantı'}</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          ) : (
            <button
              type="button"
              onClick={onOpenLinkEditor}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Link2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Özel Bağlantı Ekle</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
