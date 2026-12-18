import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search, Trash2 } from 'lucide-react';
import { DateKey2027, DayEntry } from '../types/diary';
import {
  formatRussianFullDate,
  getWeekdayName,
  MONTHS_NOMINATIVE,
  parseDateKey,
} from '../utils/dates2027';
import { getSeasonMetaForMonth } from '../utils/seasons2027';
import { ConfirmDialog } from './ConfirmDialog';

interface GratitudesViewProps {
  days: Record<DateKey2027, DayEntry>;
  onOpenDate: (date: DateKey2027) => void;
  onRemoveGratitude: (date: DateKey2027, gratitudeId: string) => void;
}

export const GratitudesView: React.FC<GratitudesViewProps> = ({
  days,
  onOpenDate,
  onRemoveGratitude,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>('all');
  const [search, setSearch] = useState('');
  const [pendingDelete, setPendingDelete] = useState<{ date: DateKey2027; id: string } | null>(
    null
  );

  const entries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.values(days)
      .map((entry) => ({
        date: entry.date,
        month: parseDateKey(entry.date).month,
        items: entry.gratitudes.filter((g) => g.text.trim().length > 0),
      }))
      .filter((day) => day.items.length > 0)
      .filter((day) => (selectedMonth === 'all' ? true : day.month === selectedMonth))
      .filter((day) => {
        if (!q) return true;
        const formatted = formatRussianFullDate(day.date).toLowerCase();
        return (
          formatted.includes(q) || day.items.some((i) => i.text.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [days, selectedMonth, search]);

  return (
    <div className="py-6 sm:py-8 animate-page-fade">
      <div className="pb-5 border-b border-[var(--diary-border)]">
        <p className="text-xs tracking-[0.14em] uppercase text-[var(--diary-ink-muted)]">
          Тепло прожитых дней
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-medium text-[var(--diary-ink)]">
          Благодарности
        </h1>
        <p className="mt-1.5 text-sm text-[var(--diary-ink-muted)]">
          Все тёплые моменты 2027 года, сохранённые в разделе «Благодарю этот день за…».
        </p>
      </div>

      {/* Month filter & search */}
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedMonth('all')}
            className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 border ${
              selectedMonth === 'all'
                ? 'bg-[var(--diary-accent)] border-[var(--diary-accent)] text-[#FFFDF9]'
                : 'border-transparent bg-[var(--diary-card)] text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]'
            }`}
          >
            Все месяцы
          </button>
          {MONTHS_NOMINATIVE.map((name, idx) => {
            const m = idx + 1;
            const seasonMeta = getSeasonMetaForMonth(m);
            return (
              <button
                key={name}
                type="button"
                onClick={() => setSelectedMonth(m)}
                className={`${seasonMeta.className} min-h-[40px] rounded-xl px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 border ${
                  selectedMonth === m
                    ? 'bg-[var(--diary-accent)] border-[var(--diary-accent)] text-[#FFFDF9]'
                    : 'border-transparent bg-[var(--diary-card)] text-[var(--diary-ink-muted)] hover:bg-[var(--diary-tint-a)] hover:text-[var(--diary-ink)]'
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>

        <div className="relative sm:w-64 shrink-0">
          <Search className="h-4 w-4 text-[var(--diary-ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Найти благодарность…"
            className="w-full min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] pl-10 pr-3.5 py-2 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)]"
          />
        </div>
      </div>

      {/* Archive list */}
      {entries.length > 0 ? (
        <div className="mt-6 space-y-4">
          {entries.map((day) => {
            const seasonMeta = getSeasonMetaForMonth(day.month);
            return (
              <article
                key={day.date}
                className={`${seasonMeta.className} rounded-2xl bg-[var(--diary-tint-d)] border border-[var(--diary-tint-d-border)] p-5 sm:p-6`}
              >
                <div className="pb-3 border-b border-[var(--diary-border)] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => onOpenDate(day.date)}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--diary-ink)] hover:text-[var(--diary-accent)] transition-colors"
                  >
                    <span>{formatRussianFullDate(day.date)}</span>
                    <span className="text-[var(--diary-ink-muted)]">· {getWeekdayName(day.date)}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-65" />
                  </button>
                </div>

                <ul className="mt-3 divide-y divide-[var(--diary-border)]">
                  {day.items.map((item) => (
                    <li key={item.id} className="py-2.5 first:pt-1 last:pb-0 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        {item.prompt && (
                          <p className="text-xs text-[var(--diary-ink-muted)] mb-1">{item.prompt}</p>
                        )}
                        <p className="text-[15px] leading-relaxed text-[var(--diary-ink)] whitespace-pre-wrap">
                          {item.text}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPendingDelete({ date: day.date, id: item.id })}
                        aria-label="Удалить благодарность"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)] transition-colors shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-[var(--diary-border)] bg-[var(--diary-card)] p-8 text-center">
          <p className="font-display text-2xl text-[var(--diary-ink)]">
            Записей благодарности пока нет
          </p>
          <p className="mt-2 text-sm text-[var(--diary-ink-muted)] max-w-md mx-auto">
            Вечером на странице дня можно отметить всё светлое, что принесло радость. Каждая запись бережно сохранится в этом архиве.
          </p>
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Удалить эту благодарность?"
        description="Текст благодарности будет удалён со страницы дня."
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            onRemoveGratitude(pendingDelete.date, pendingDelete.id);
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
};
