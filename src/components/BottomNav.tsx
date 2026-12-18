import React, { useState } from 'react';
import {
  BookOpen,
  Cake,
  CalendarDays,
  CloudMoon,
  Film,
  HeartHandshake,
  MoreHorizontal,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { ActiveTab } from '../types/diary';
import { ButterflyLogo } from './ButterflyLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenWelcome: () => void;
}

const ALL_TABS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
  [
    { id: 'today', label: 'Сегодня', icon: BookOpen },
    { id: 'calendar', label: 'Календарь', icon: CalendarDays },
    { id: 'thoughts', label: 'Мысли', icon: Sparkles },
    { id: 'gratitudes', label: 'Благодарности', icon: HeartHandshake },
    { id: 'media', label: 'Фильмы и книги', icon: Film },
    { id: 'dreams', label: 'Мечты', icon: CloudMoon },
    { id: 'birthdays', label: 'Дни рождения', icon: Cake },
    { id: 'settings', label: 'Настройки', icon: Settings },
  ];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenWelcome,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);

  const compactPrimary = ALL_TABS.slice(0, 4);
  const compactSecondary = ALL_TABS.slice(4);
  const isSecondaryActive =
    activeTab === 'media' ||
    activeTab === 'dreams' ||
    activeTab === 'birthdays' ||
    activeTab === 'settings';

  return (
    <>
      {/* Mobile & compact-tablet "Ещё" drawer */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#4B3832]/25 backdrop-blur-[2px] flex items-end justify-center"
          onClick={() => setMoreOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Дополнительные разделы"
        >
          <div
            className="w-full max-w-xl rounded-t-3xl bg-[var(--diary-bg)] border-t border-[var(--diary-border)] px-5 pt-3 pb-safe-drawer shadow-sm animate-page-fade"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[var(--diary-border)] mx-auto mb-3" />
            <div className="flex items-center justify-between pb-3 border-b border-[var(--diary-border)]">
              <span className="font-display text-2xl font-medium text-[var(--diary-ink)]">
                Разделы дневника
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--diary-ink-muted)]"
                aria-label="Закрыть меню"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 space-y-2">
              {compactSecondary.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setMoreOpen(false);
                    }}
                    className={`w-full min-h-[48px] flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[var(--diary-accent-soft)] text-[var(--diary-ink)]'
                        : 'bg-[var(--diary-card)] text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 text-[var(--diary-accent)]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onOpenWelcome();
                }}
                className="w-full min-h-[48px] flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors border border-[var(--diary-border)] bg-[var(--diary-card)] text-[var(--diary-ink)] hover:bg-[var(--diary-soft)]"
              >
                <ButterflyLogo size={20} className="shrink-0" />
                <span>Предисловие дневника</span>
              </button>

              <div className="pt-1">
                <PWAInstallButton variant="inline" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fixed bottom navigation */}
      <nav
        aria-label="Основная навигация"
        className="no-print fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--diary-border)] bg-[var(--diary-bg)]/94 backdrop-blur-md pb-safe transition-colors duration-300"
      >
        {/* Desktop (>= lg): all 8 sections in one clean single-line bar */}
        <div className="hidden lg:flex max-w-6xl mx-auto px-4 h-16 items-center justify-center gap-1.5">
          {ALL_TABS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[44px] flex items-center gap-1.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-[var(--diary-ink)] bg-[var(--diary-accent-soft)]'
                    : 'text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)] hover:bg-[var(--diary-card)]'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-[var(--diary-accent)]' : 'text-[var(--diary-ink-soft)]'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
          <span
            aria-hidden="true"
            className="mx-1 h-5 w-px bg-[var(--diary-border)] shrink-0"
          />
          <button
            type="button"
            onClick={onOpenWelcome}
            title="Вернуться в предисловие"
            aria-label="Вернуться в предисловие"
            className="min-h-[44px] flex items-center gap-1.5 rounded-xl px-2.5 xl:px-3 py-2 text-[13px] font-medium text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)] hover:bg-[var(--diary-card)] transition-colors whitespace-nowrap shrink-0"
          >
            <ButterflyLogo size={18} className="shrink-0" />
            <span className="hidden xl:inline">Предисловие</span>
          </button>
        </div>

        {/* Mobile & Tablet (< lg): 4 primary + Ещё */}
        <div className="grid grid-cols-5 lg:hidden h-16 items-center px-1 max-w-2xl mx-auto">
          {compactPrimary.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setMoreOpen(false);
                }}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 py-1 transition-colors ${
                  active ? 'text-[var(--diary-ink)]' : 'text-[var(--diary-ink-soft)]'
                }`}
              >
                <Icon
                  className={`h-[19px] w-[19px] ${
                    active ? 'text-[var(--diary-accent)]' : 'text-[var(--diary-ink-soft)]'
                  }`}
                />
                <span className="text-[10px] sm:text-xs font-medium tracking-tight truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen((prev) => !prev)}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-1 px-1 py-1 transition-colors ${
              isSecondaryActive || moreOpen ? 'text-[var(--diary-ink)]' : 'text-[var(--diary-ink-soft)]'
            }`}
          >
            <MoreHorizontal
              className={`h-[19px] w-[19px] ${
                isSecondaryActive || moreOpen ? 'text-[var(--diary-accent)]' : 'text-[var(--diary-ink-soft)]'
              }`}
            />
            <span className="text-[10px] sm:text-xs font-medium tracking-tight">Ещё</span>
          </button>
        </div>
      </nav>
    </>
  );
};
