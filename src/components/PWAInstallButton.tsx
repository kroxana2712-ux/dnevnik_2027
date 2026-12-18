import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ButterflyLogo } from './ButterflyLogo';

interface PWAInstallButtonProps {
  variant?: 'inline' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'inline' }) => {
  const { isInstallable, isInstalled, isIOS, isMobile, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <p className="text-sm text-[var(--diary-ink-muted)]">
          Дневник уже установлен на устройство и открывается с ярлыка-бабочки как самостоятельное приложение.
        </p>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--diary-accent)] px-4 py-2.5 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] transition-colors whitespace-nowrap"
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Установить ярлык на экран</span>
      </button>
    );
  }

  if (isIOS || isMobile || variant === 'card') {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] px-4 py-2.5 text-sm font-medium text-[var(--diary-ink)] hover:bg-[var(--diary-soft)] transition-colors whitespace-nowrap"
        >
          <Smartphone className="h-4 w-4 shrink-0 text-[var(--diary-accent)]" />
          <span>Ярлык на экран телефона</span>
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#4B3832]/25 backdrop-blur-[2px] p-4"
            role="dialog"
            aria-modal="true"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl bg-[var(--diary-bg)] border border-[var(--diary-border)] p-6 shadow-sm animate-page-fade text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-border)] flex items-center justify-center shrink-0">
                    <ButterflyLogo size={36} />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-medium text-[var(--diary-ink)] leading-tight">
                      Ярлык на главный экран
                    </h3>
                    <p className="text-xs text-[var(--diary-ink-muted)] mt-0.5">
                      КОД • ОК · значок-бабочка
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-[var(--diary-ink-muted)] hover:bg-[var(--diary-soft)]"
                  aria-label="Закрыть инструкцию"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 space-y-3 text-sm leading-relaxed text-[var(--diary-ink-muted)]">
                <p>
                  <strong className="font-semibold text-[var(--diary-ink)]">На iPhone или iPad (Safari):</strong>
                  <br />
                  1. Откройте ссылку дневника именно в браузере Safari.
                  <br />
                  2. Нажмите кнопку «Поделиться» (квадрат со стрелкой вверх).
                  <br />
                  3. Прокрутите вниз и выберите «На экран «Домой»» → «Добавить».
                </p>
                <p>
                  <strong className="font-semibold text-[var(--diary-ink)]">На Android (Chrome, Яндекс, Samsung):</strong>
                  <br />
                  1. Откройте меню браузера (три точки в углу экрана).
                  <br />
                  2. Выберите «Добавить на главный экран» или «Установить приложение».
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-6 w-full min-h-[44px] rounded-xl bg-[var(--diary-accent)] py-2.5 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] transition-colors"
              >
                Понятно
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
