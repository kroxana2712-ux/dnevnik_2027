import React from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { DateKey2027 } from '../types/diary';
import {
  DAYS_IN_2027,
  FIRST_DAY_2027,
  formatRussianFullDate,
  getDayOfYear2027,
  getWeekdayName,
  LAST_DAY_2027,
} from '../utils/dates2027';
import { getSeasonMetaForDate } from '../utils/seasons2027';
import { ButterflyLogo } from './ButterflyLogo';

interface DayHeaderProps {
  currentDate: DateKey2027;
  effectiveToday: DateKey2027;
  onPrevDay: () => void;
  onNextDay: () => void;
  onGoToday: () => void;
  onOpenCalendar: () => void;
  onOpenWelcome?: () => void;
}

export const DayHeader: React.FC<DayHeaderProps> = ({
  currentDate,
  effectiveToday,
  onPrevDay,
  onNextDay,
  onGoToday,
  onOpenCalendar,
  onOpenWelcome,
}) => {
  const dayOfYear = getDayOfYear2027(currentDate);
  const yearProgress = (dayOfYear / DAYS_IN_2027) * 100;
  const weekday = getWeekdayName(currentDate);
  const formattedDate = formatRussianFullDate(currentDate);
  const seasonMeta = getSeasonMetaForDate(currentDate);
  const isFirst = currentDate === FIRST_DAY_2027;
  const isLast = currentDate === LAST_DAY_2027;
  const isEffectiveToday = currentDate === effectiveToday;

  return (
    <header className="pt-6 pb-5 sm:pt-8 sm:pb-6 border-b border-[var(--diary-border)]">
      {/* Brand row */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onOpenWelcome}
          className="flex items-center gap-2 min-w-0 text-left hover:opacity-85 transition-opacity"
          title="Вернуться в предисловие дневника"
        >
          <ButterflyLogo size={38} className="shrink-0" />
          <div className="min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <span className="font-display text-2xl sm:text-[26px] font-semibold tracking-wide text-[var(--diary-ink)] whitespace-nowrap">
                КОД • ОК
              </span>
              <span className="text-xs sm:text-sm text-[var(--diary-ink-muted)] whitespace-nowrap">
                Координаты души
              </span>
            </div>
            <p className="text-xs text-[var(--diary-ink-muted)] tracking-wide">
              365 дней моей жизни • 2027
            </p>
          </div>
        </button>

        {/* Quick actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onGoToday}
            disabled={isEffectiveToday}
            className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap border ${
              isEffectiveToday
                ? 'text-[var(--diary-ink-soft)] border-[var(--diary-border)] cursor-default'
                : 'text-[var(--diary-ink)] border-[var(--diary-accent)]/50 bg-[var(--diary-card)] hover:bg-[var(--diary-soft)]'
            }`}
            title="Перейти к сегодняшнему дню"
          >
            Сегодня
          </button>
          <button
            type="button"
            onClick={onOpenCalendar}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] text-[var(--diary-ink)] hover:bg-[var(--diary-soft)] transition-colors"
            aria-label="Открыть календарь"
            title="Открыть календарь"
          >
            <CalendarDays className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
          </button>
        </div>
      </div>

      {/* Date and navigation row */}
      <div className="mt-7 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-medium leading-[1.12] text-[var(--diary-ink)] text-balance">
            {formattedDate}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm text-[var(--diary-ink-muted)]">
            <span className="capitalize">{weekday}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              День {dayOfYear} из {DAYS_IN_2027}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[var(--diary-accent)]">
              {seasonMeta.label}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onPrevDay}
            disabled={isFirst}
            aria-label="Предыдущий день"
            title="Предыдущий день"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] text-[var(--diary-ink)] hover:bg-[var(--diary-soft)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onNextDay}
            disabled={isLast}
            aria-label="Следующий день"
            title="Следующий день"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] text-[var(--diary-ink)] hover:bg-[var(--diary-soft)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Thin year progress bar in seasonal gradient */}
      <div className="mt-5">
        <div
          className="h-[3px] w-full overflow-hidden rounded-full bg-[var(--diary-border)]"
          role="progressbar"
          aria-valuenow={dayOfYear}
          aria-valuemin={1}
          aria-valuemax={DAYS_IN_2027}
          aria-label={`Прогресс года: день ${dayOfYear} из ${DAYS_IN_2027}`}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[var(--diary-progress-from)] to-[var(--diary-progress-to)] transition-all duration-300"
            style={{ width: `${yearProgress.toFixed(2)}%` }}
          />
        </div>
      </div>
    </header>
  );
};
