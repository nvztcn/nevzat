import React, { useEffect, useState } from 'react';
import { AlertCircle, ExternalLink, Link2, Pencil, X } from 'lucide-react';
import { QuickLinkConfig } from '../types';
import { normalizeAndValidateUrl } from '../lib/storage';

interface QuickLinkBarProps {
  quickLink: QuickLinkConfig;
  isModalOpen: boolean;
  onOpenModal: () => void;
  onCloseModal: () => void;
  onSaveLink: (next: QuickLinkConfig) => void;
}

export function QuickLinkBar({
  quickLink,
  isModalOpen,
  onOpenModal,
  onCloseModal,
  onSaveLink,
}: QuickLinkBarProps) {
  const [label, setLabel] = useState(quickLink.label);
  const [urlInput, setUrlInput] = useState(quickLink.url);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isModalOpen) {
      setLabel(quickLink.label || 'Özel Bağlantı');
      setUrlInput(quickLink.url || '');
      setError(null);
    }
  }, [isModalOpen, quickLink]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = normalizeAndValidateUrl(urlInput);
    if (!validation.valid || !validation.normalizedUrl) {
      setError(validation.error ?? 'Geçerli bir bağlantı girin.');
      return;
    }

    onSaveLink({
      label: label.trim() || 'Özel Bağlantı',
      url: validation.normalizedUrl,
      updatedAt: new Date().toISOString(),
    });
    onCloseModal();
  };

  const handleClearLink = () => {
    onSaveLink({
      label: 'Özel Bağlantı',
      url: '',
      updatedAt: new Date().toISOString(),
    });
    onCloseModal();
  };

  const hasUrl = Boolean(quickLink.url.trim());

  return (
    <>
      <section
        aria-label="Özel Bağlantı Yönetimi"
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">
            Hızlı Erişim Bağlantısı
          </p>
          <h2 className="mt-0.5 text-base font-bold text-slate-900 truncate">
            {hasUrl ? quickLink.label : 'Bağlantı henüz tanımlanmadı'}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 truncate">
            {hasUrl
              ? quickLink.url
              : 'Ders sayfası, e-Okul veya istediğiniz herhangi bir adresi ekleyip tek tıkla açabilirsiniz.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{hasUrl ? 'Linki Düzenle' : 'Link Ekle'}</span>
          </button>

          {hasUrl ? (
            <a
              href={quickLink.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Bağlantıyı Aç</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          ) : (
            <button
              type="button"
              onClick={onOpenModal}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Link Tanımla</span>
            </button>
          )}
        </div>
      </section>

      {/* Link Editor Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="link-modal-title"
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-6 shadow-lg">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3
                id="link-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                Özel Bağlantıyı Ayarla
              </h3>
              <button
                type="button"
                onClick={onCloseModal}
                aria-label="Pencereyi kapat"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="custom-link-label"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Buton Başlığı
                </label>
                <input
                  id="custom-link-label"
                  type="text"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="Örn. e-Okul, Ders Materyali"
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-link-url"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Web Adresi (URL)
                </label>
                <input
                  id="custom-link-url"
                  type="text"
                  autoFocus
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="https://ornek-adres.com"
                  className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 focus:border-[#1D4ED8]"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-[#DC2626]"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-2">
                {hasUrl ? (
                  <button
                    type="button"
                    onClick={handleClearLink}
                    className="px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  >
                    Bağlantıyı Kaldır
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onCloseModal}
                    className="px-4 py-2 min-h-[40px] text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                  >
                    İptal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 min-h-[40px] text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors cursor-pointer"
                  >
                    Kaydet
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
