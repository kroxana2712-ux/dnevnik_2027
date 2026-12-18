import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Heart, Search, Trash2 } from 'lucide-react';
import { getMorningPhraseForDate } from '../data/morningPhrases2027';
import { DateKey2027, DayEntry } from '../types/diary';
import { formatRussianFullDate, getAllDates2027, getWeekdayName } from '../utils/dates2027';
import { getSeasonMetaForDate } from '../utils/seasons2027';
import { ConfirmDialog } from './ConfirmDialog';

interface ThoughtsViewProps {
  days: Record<DateKey2027, DayEntry>;
  onOpenDate: (date: DateKey2027) => void;
  onToggleThoughtFavorite: (date: DateKey2027) => void;
  onTogglePhraseFavorite: (date: DateKey2027) => void;
  onDeleteThought: (date: DateKey2027) => void;
}

export const ThoughtsView: React.FC<ThoughtsViewProps> = ({
  days,
  onOpenDate,
  onToggleThoughtFavorite,
  onTogglePhraseFavorite,
  onDeleteThought,
}) => {
  const [sourceMode, setSourceMode] = useState<'personal' | 'phrases'>('personal');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [search, setSearch] = useState('');
  const [confirmDeleteDate, setConfirmDeleteDate] = useState<DateKey2027 | null>(null);

  const allDates = useMemo(() => getAllDates2027(), []);

  const personalThoughts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.values(days)
      .filter((entry) => entry.thought.trim().length > 0)
      .filter((entry) => (!onlyFavorites ? true : entry.thoughtFavorite))
      .filter((entry) => {
        if (!q) return true;
        const formatted = formatRussianFullDate(entry.date).toLowerCase();
        return entry.thought.toLowerCase().includes(q) || formatted.includes(q);
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [days, onlyFavorites, search]);

  const morningPhrases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allDates
      .map((date) => ({
        date,
        phrase: getMorningPhraseForDate(date),
        favorite: Boolean(days[date]?.phraseFavorite),
      }))
      .filter((item) => (!onlyFavorites ? true : item.favorite))
      .filter((item) => {
        if (!q) return true;
        const formatted = formatRussianFullDate(item.date).toLowerCase();
        return item.phrase.toLowerCase().includes(q) || formatted.includes(q);
      });
  }, [allDates, days, onlyFavorites, search]);

  return (
    <div className="py-6 sm:py-8 animate-page-fade">
      <div className="pb-5 border-b border-[var(--diary-border)]">
        <p className="text-xs tracking-[0.14em] uppercase text-[var(--diary-ink-muted)]">
          Архив размышлений
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-medium text-[var(--diary-ink)]">
          Мысли и вдохновение
        </h1>
        <p className="mt-1.5 text-sm text-[var(--diary-ink-muted)]">
          Личные записи «Мысль моего дня» и утренние философские фразы 2027 года.
        </p>
      </div>

      {/* Controls */}
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--diary-card)] border border-[var(--diary-border)] self-start">
          <button
            type="button"
            onClick={() => setSourceMode('personal')}
            className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap border ${
              sourceMode === 'personal'
                ? 'bg-[var(--diary-tint-b)] border-[var(--diary-tint-b-border)] text-[var(--diary-ink)]'
                : 'border-transparent text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]'
            }`}
          >
            Мои мысли
          </button>
          <button
            type="button"
            onClick={() => setSourceMode('phrases')}
            className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap border ${
              sourceMode === 'phrases'
                ? 'bg-[var(--diary-tint-b)] border-[var(--diary-tint-b-border)] text-[var(--diary-ink)]'
                : 'border-transparent text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]'
            }`}
          >
            Утренние фразы (365)
          </button>
        </div>

        <div className="flex items-center gap-2.5 flex-1 sm:max-w-md justify-end">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[var(--diary-ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по тексту или дате…"
              className="w-full min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] pl-10 pr-3.5 py-2 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)]"
            />
          </div>

          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            aria-pressed={onlyFavorites}
            className={`min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap ${
              onlyFavorites
                ? 'border-[var(--diary-tint-b-border)] bg-[var(--diary-tint-b)] text-[var(--diary-ink)]'
                : 'border-[var(--diary-border)] bg-[var(--diary-card)] text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]'
            }`}
          >
            <Heart
              className="h-4 w-4"
              fill={onlyFavorites ? 'var(--diary-tint-b-solid)' : 'none'}
            />
            <span>Избранное</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {sourceMode === 'personal' ? (
        personalThoughts.length > 0 ? (
          <div className="mt-6 space-y-4">
            {personalThoughts.map((entry) => {
              const seasonMeta = getSeasonMetaForDate(entry.date);
              return (
                <article
                  key={entry.date}
                  className={`${seasonMeta.className} rounded-2xl bg-[var(--diary-tint-b)] border border-[var(--diary-tint-b-border)] p-5 sm:p-6`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--diary-border)]">
                    <button
                      type="button"
                      onClick={() => onOpenDate(entry.date)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--diary-ink)] hover:text-[var(--diary-accent)] transition-colors text-left"
                    >
                      <span>{formatRussianFullDate(entry.date)}</span>
                      <span className="text-[var(--diary-ink-muted)]">· {getWeekdayName(entry.date)}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 opacity-65" />
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onToggleThoughtFavorite(entry.date)}
                        aria-label={
                          entry.thoughtFavorite
                            ? 'Убрать из избранного'
                            : 'Сохранить в избранное'
                        }
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--diary-ink-muted)] hover:bg-[var(--diary-card)] transition-colors"
                      >
                        <Heart
                          className="h-4 w-4"
                          fill={entry.thoughtFavorite ? 'var(--diary-tint-b-solid)' : 'none'}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteDate(entry.date)}
                        aria-label="Удалить мысль"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)] transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-3.5 text-[15px] leading-relaxed text-[var(--diary-ink)] whitespace-pre-wrap">
                    {entry.thought}
                  </p>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-10 rounded-2xl border border-[var(--diary-border)] bg-[var(--diary-card)] p-8 text-center">
            <p className="font-display text-2xl text-[var(--diary-ink)]">
              {onlyFavorites ? 'В избранном пока нет мыслей' : 'Здесь появятся ваши мысли'}
            </p>
            <p className="mt-2 text-sm text-[var(--diary-ink-muted)] max-w-md mx-auto">
              {onlyFavorites
                ? 'Отмечайте сердечком особенно важные записи на странице дня, чтобы быстро находить их здесь.'
                : 'Запишите то, что откликнулось в душе на странице любого дня — все заметки соберутся в хронологическую книгу.'}
            </p>
          </div>
        )
      ) : morningPhrases.length > 0 ? (
        <div className="mt-6 space-y-3">
          {morningPhrases.map((item) => {
            const seasonMeta = getSeasonMetaForDate(item.date);
            return (
              <article
                key={item.date}
                className={`${seasonMeta.className} rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-tint-a-border)] p-4 sm:p-5 flex items-start justify-between gap-4`}
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenDate(item.date)}
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--diary-ink-muted)] hover:text-[var(--diary-accent)] transition-colors"
                  >
                    <span>{formatRussianFullDate(item.date)}</span>
                    <span className="text-[var(--diary-accent)]">· {seasonMeta.label}</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                  <p className="mt-1.5 font-display text-xl sm:text-2xl italic text-[var(--diary-ink)] leading-snug">
                    «{item.phrase}»
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onTogglePhraseFavorite(item.date)}
                  aria-label={item.favorite ? 'Убрать фразу из избранного' : 'Сохранить фразу в избранное'}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--diary-ink-muted)] hover:bg-[var(--diary-soft)] transition-colors shrink-0"
                >
                  <Heart className="h-4 w-4" fill={item.favorite ? 'var(--diary-tint-b-solid)' : 'none'} />
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-[var(--diary-border)] bg-[var(--diary-card)] p-8 text-center">
          <p className="font-display text-2xl text-[var(--diary-ink)]">Фразы не найдены</p>
          <p className="mt-2 text-sm text-[var(--diary-ink-muted)]">
            Попробуйте изменить запрос или снять фильтр «Избранное».
          </p>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteDate !== null}
        title="Удалить мысль этого дня?"
        description="Запись будет удалена без возможности восстановления, если нет резервной копии."
        onCancel={() => setConfirmDeleteDate(null)}
        onConfirm={() => {
          if (confirmDeleteDate) {
            onDeleteThought(confirmDeleteDate);
          }
          setConfirmDeleteDate(null);
        }}
      />
    </div>
  );
};
