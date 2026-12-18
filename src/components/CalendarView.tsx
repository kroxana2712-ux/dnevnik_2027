import React, { useMemo, useState } from 'react';
import { Cake, FileText, ListChecks } from 'lucide-react';
import { BirthdayEntry, DateKey2027, DayEntry } from '../types/diary';
import {
  formatRussianFullDate,
  getMonthGrid2027,
  MONTHS_NOMINATIVE,
  parseDateKey,
  WEEKDAYS_SHORT_MON_FIRST,
} from '../utils/dates2027';
import {
  getSeasonForMonth,
  getSeasonMetaForMonth,
  SeasonId,
  SEASONS_META,
  SEASONS_ORDER,
} from '../utils/seasons2027';

interface CalendarViewProps {
  selectedDate: DateKey2027;
  effectiveToday: DateKey2027;
  days: Record<DateKey2027, DayEntry>;
  birthdays: BirthdayEntry[];
  onSelectDate: (date: DateKey2027) => void;
}

type CalendarFilter =
  | { kind: 'all' }
  | { kind: 'season'; season: SeasonId }
  | { kind: 'month'; month: number };

export const CalendarView: React.FC<CalendarViewProps> = ({
  selectedDate,
  effectiveToday,
  days,
  birthdays,
  onSelectDate,
}) => {
  const { month: selectedMonth } = parseDateKey(selectedDate);
  const [filter, setFilter] = useState<CalendarFilter>({ kind: 'all' });

  const birthdayLookup = useMemo(() => {
    const map = new Map<string, BirthdayEntry[]>();
    for (const b of birthdays) {
      const key = `${b.month}-${b.day}`;
      const list = map.get(key) ?? [];
      list.push(b);
      map.set(key, list);
    }
    return map;
  }, [birthdays]);

  const monthsToRender = useMemo(() => {
    const all = Array.from({ length: 12 }, (_, i) => i + 1);
    if (filter.kind === 'all') return all;
    if (filter.kind === 'month') return [filter.month];
    return all.filter((m) => getSeasonForMonth(m) === filter.season);
  }, [filter]);

  return (
    <div className="py-6 sm:py-8 animate-page-fade">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-[var(--diary-border)]">
        <div>
          <p className="text-xs tracking-[0.14em] uppercase text-[var(--diary-ink-muted)]">
            КОД • ОК · 2027
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-medium text-[var(--diary-ink)]">
            Календарь года
          </h1>
          <p className="mt-1.5 text-sm text-[var(--diary-ink-muted)]">
            Выбранный день: {formatRussianFullDate(selectedDate)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onSelectDate(effectiveToday)}
          className="min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] px-4 py-2 text-sm font-medium text-[var(--diary-ink)] hover:bg-[var(--diary-soft)] transition-colors whitespace-nowrap"
        >
          Вернуться в «Сегодня»
        </button>
      </div>

      {/* Season filter row */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter({ kind: 'all' })}
          className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap border ${
            filter.kind === 'all'
              ? 'bg-[var(--diary-accent)] border-[var(--diary-accent)] text-[#FFFDF9]'
              : 'border-[var(--diary-border)] bg-[var(--diary-card)] text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]'
          }`}
        >
          Весь год
        </button>
        {SEASONS_ORDER.map((seasonId) => {
          const meta = SEASONS_META[seasonId];
          const isActive = filter.kind === 'season' && filter.season === seasonId;
          return (
            <button
              key={seasonId}
              type="button"
              onClick={() => setFilter({ kind: 'season', season: seasonId })}
              className={`${meta.className} min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap border ${
                isActive
                  ? 'bg-[var(--diary-accent)] border-[var(--diary-accent)] text-[#FFFDF9]'
                  : 'bg-[var(--diary-tint-a)] border-[var(--diary-tint-a-border)] text-[var(--diary-ink)] hover:opacity-85'
              }`}
            >
              {meta.label}
            </button>
          );
        })}
      </div>

      {/* Month quick ribbon */}
      <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-2">
        {MONTHS_NOMINATIVE.map((name, idx) => {
          const m = idx + 1;
          const seasonMeta = getSeasonMetaForMonth(m);
          const isActiveMonth = filter.kind === 'month' && filter.month === m;
          const isInActiveSeason =
            filter.kind === 'season' && filter.season === seasonMeta.id;
          const hasSelected = m === selectedMonth && filter.kind === 'all';
          return (
            <button
              key={name}
              type="button"
              onClick={() => setFilter({ kind: 'month', month: m })}
              className={`${seasonMeta.className} min-h-[38px] rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 border ${
                isActiveMonth
                  ? 'bg-[var(--diary-accent)] border-[var(--diary-accent)] text-[#FFFDF9]'
                  : isInActiveSeason || hasSelected
                    ? 'bg-[var(--diary-tint-a)] border-[var(--diary-tint-a-border)] text-[var(--diary-ink)]'
                    : 'border-transparent bg-[var(--diary-card)] text-[var(--diary-ink-muted)] hover:bg-[var(--diary-soft)] hover:text-[var(--diary-ink)]'
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>

      {/* Subtle legend with icons + colors */}
      <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--diary-ink-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--diary-tint-a-solid)]" aria-hidden="true" />
          <ListChecks className="h-3.5 w-3.5 text-[var(--diary-ink-soft)]" aria-hidden="true" />
          <span>Есть дела</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--diary-tint-b-solid)]" aria-hidden="true" />
          <FileText className="h-3.5 w-3.5 text-[var(--diary-ink-soft)]" aria-hidden="true" />
          <span>Мысль или благодарность</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[var(--diary-accent)]" aria-hidden="true" />
          <Cake className="h-3.5 w-3.5 text-[var(--diary-ink-soft)]" aria-hidden="true" />
          <span>День рождения</span>
        </span>
      </div>

      {/* Months grid with seasonal palettes */}
      <div
        className={`mt-6 grid gap-5 ${
          monthsToRender.length === 1
            ? 'grid-cols-1 max-w-xl'
            : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
        }`}
      >
        {monthsToRender.map((monthNum) => {
          const cells = getMonthGrid2027(monthNum);
          const seasonMeta = getSeasonMetaForMonth(monthNum);

          return (
            <section
              key={monthNum}
              aria-label={`${MONTHS_NOMINATIVE[monthNum - 1]} 2027 — ${seasonMeta.label}`}
              className={`${seasonMeta.className} rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-tint-a-border)] p-4 sm:p-5`}
            >
              <div className="flex items-baseline justify-between mb-3 rounded-xl bg-[var(--diary-tint-a)] px-3.5 py-2.5">
                <h2 className="font-display text-2xl font-medium text-[var(--diary-ink)]">
                  {MONTHS_NOMINATIVE[monthNum - 1]}
                </h2>
                <span className="text-xs font-medium text-[var(--diary-accent)] tabular-nums">
                  {seasonMeta.label} · 2027
                </span>
              </div>

              {/* Weekday headers */}
              <div className="grid grid-cols-7 gap-1 mb-1">
                {WEEKDAYS_SHORT_MON_FIRST.map((wd) => (
                  <div
                    key={wd}
                    className="py-1 text-center text-[11px] font-medium text-[var(--diary-ink-soft)]"
                  >
                    {wd}
                  </div>
                ))}
              </div>

              {/* Day cells */}
              <div className="grid grid-cols-7 gap-1">
                {cells.map((dateKey, cellIdx) => {
                  if (!dateKey) {
                    return <div key={`empty-${monthNum}-${cellIdx}`} className="h-11" />;
                  }

                  const { day } = parseDateKey(dateKey);
                  const entry = days[dateKey];
                  const hasTasks = Boolean(entry && entry.tasks.length > 0);
                  const hasWriting = Boolean(
                    entry &&
                      (entry.thought.trim().length > 0 ||
                        (entry.secretNote ?? '').trim().length > 0 ||
                        (entry.secretPhotos?.length ?? 0) > 0 ||
                        entry.gratitudes.some((g) => g.text.trim().length > 0))
                  );
                  const hasBirthday = birthdayLookup.has(`${monthNum}-${day}`);

                  const isSelected = dateKey === selectedDate;
                  const isToday = dateKey === effectiveToday;

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      onClick={() => onSelectDate(dateKey)}
                      aria-label={formatRussianFullDate(dateKey)}
                      className={`relative h-11 rounded-xl flex flex-col items-center justify-center transition-colors ${
                        isSelected
                          ? 'bg-[var(--diary-accent)] text-[#FFFDF9]'
                          : isToday
                            ? 'bg-[var(--diary-tint-a)] text-[var(--diary-ink)] border border-[var(--diary-accent)] font-semibold'
                            : 'hover:bg-[var(--diary-soft)] text-[var(--diary-ink)]'
                      }`}
                    >
                      <span className="text-xs sm:text-sm tabular-nums leading-none">
                        {day}
                      </span>
                      {(hasTasks || hasWriting || hasBirthday) && (
                        <span className="mt-1 flex items-center gap-0.5" aria-hidden="true">
                          {hasTasks && (
                            <span
                              className={`h-1 w-1 rounded-full ${
                                isSelected ? 'bg-[#FFFDF9]/85' : 'bg-[var(--diary-tint-a-solid)]'
                              }`}
                            />
                          )}
                          {hasWriting && (
                            <span
                              className={`h-1 w-1 rounded-full ${
                                isSelected ? 'bg-[#FFFDF9]/85' : 'bg-[var(--diary-tint-b-solid)]'
                              }`}
                            />
                          )}
                          {hasBirthday && (
                            <span
                              className={`h-1 w-1 rounded-full ${
                                isSelected ? 'bg-[#FFFDF9]' : 'bg-[var(--diary-accent)]'
                              }`}
                            />
                          )}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
