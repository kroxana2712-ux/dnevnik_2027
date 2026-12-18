import React, { useMemo } from 'react';
import { getMorningPhraseForDate } from '../data/morningPhrases2027';
import { isDayEntryMeaningful } from '../storage/diaryStorage';
import { BirthdayEntry, DateKey2027, DayEntry } from '../types/diary';
import {
  formatRussianFullDate,
  getAllDates2027,
  getDayOfYear2027,
  getWeekdayName,
  parseDateKey,
} from '../utils/dates2027';

export interface PrintConfig {
  mode: 'day' | 'range';
  startDate: DateKey2027;
  endDate: DateKey2027;
  onlyFilled: boolean;
}

interface PrintBookViewProps {
  config: PrintConfig;
  days: Record<DateKey2027, DayEntry>;
  birthdays: BirthdayEntry[];
}

export const PrintBookView: React.FC<PrintBookViewProps> = ({
  config,
  days,
  birthdays,
}) => {
  const datesToPrint = useMemo(() => {
    if (config.mode === 'day') {
      return [config.startDate];
    }
    const all = getAllDates2027().filter(
      (d) => d >= config.startDate && d <= config.endDate
    );
    if (!config.onlyFilled) {
      return all;
    }
    const filtered = all.filter((d) => {
      const { month, day } = parseDateKey(d);
      const hasBday = birthdays.some((b) => b.month === month && b.day === day);
      return hasBday || isDayEntryMeaningful(days[d]);
    });
    return filtered.length > 0 ? filtered : all.slice(0, 1);
  }, [config, days, birthdays]);

  return (
    <div className="print-only text-[#3D2923]">
      {datesToPrint.map((dateKey, idx) => {
        const entry = days[dateKey];
        const { month, day } = parseDateKey(dateKey);
        const dayBirthdays = birthdays.filter((b) => b.month === month && b.day === day);
        const phrase = getMorningPhraseForDate(dateKey);
        const doy = getDayOfYear2027(dateKey);
        const filledGratitudes = (entry?.gratitudes ?? []).filter(
          (g) => g.text.trim().length > 0
        );
        const sortedTasks = [...(entry?.tasks ?? [])].sort((a, b) => a.order - b.order);

        return (
          <article
            key={dateKey}
            className={`py-4 ${idx < datesToPrint.length - 1 ? 'print-page-break' : ''}`}
          >
            <div className="border-b border-[#4B3832]/25 pb-3 flex items-baseline justify-between">
              <div>
                <p className="text-[10pt] tracking-widest uppercase text-[#4B3832]/70">
                  КОД • ОК | Координаты души · 2027
                </p>
                <h1 className="font-display text-3xl font-medium mt-1">
                  {formatRussianFullDate(dateKey)}
                </h1>
                <p className="text-sm text-[#4B3832]/75 capitalize">
                  {getWeekdayName(dateKey)} · День {doy} из 365
                </p>
              </div>
            </div>

            <div className="mt-5 print-avoid-break">
              <p className="text-xs uppercase tracking-widest text-[#4B3832]/60">
                Утреннее вдохновение
              </p>
              <p className="mt-1 font-display text-xl italic">«{phrase}»</p>
            </div>

            {sortedTasks.length > 0 && (
              <div className="mt-5 print-avoid-break">
                <h2 className="font-display text-xl font-medium border-b border-[#4B3832]/15 pb-1">
                  Мои дела
                </h2>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {sortedTasks.map((t) => (
                    <li key={t.id} className={t.completed ? 'line-through opacity-60' : ''}>
                      {t.completed ? '☑' : '☐'} {t.time ? `[${t.time}] ` : ''}
                      {t.important ? '★ ' : ''}
                      {t.text}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {dayBirthdays.length > 0 && (
              <div className="mt-5 print-avoid-break">
                <h2 className="font-display text-xl font-medium border-b border-[#4B3832]/15 pb-1">
                  Сегодня день рождения у…
                </h2>
                <ul className="mt-2 space-y-1 text-sm">
                  {dayBirthdays.map((b) => (
                    <li key={b.id}>
                      • <strong>{b.name}</strong>
                      {b.note ? ` — ${b.note}` : ''}
                      {b.congratulated2027 ? ' (Поздравила)' : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {entry?.thought.trim() && (
              <div className="mt-5 print-avoid-break">
                <h2 className="font-display text-xl font-medium border-b border-[#4B3832]/15 pb-1">
                  Мысль моего дня {entry.thoughtFavorite ? '♥' : ''}
                </h2>
                <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">
                  {entry.thought}
                </p>
              </div>
            )}

            {(entry?.secretNote?.trim() || (entry?.secretPhotos?.length ?? 0) > 0) && (
              <div className="mt-5 print-avoid-break">
                <h2 className="font-display text-xl font-medium border-b border-[#4B3832]/15 pb-1">
                  Сокровенное и невысказанное
                </h2>
                {entry?.secretNote?.trim() && (
                  <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap">
                    {entry.secretNote}
                  </p>
                )}
                {entry?.secretPhotos && entry.secretPhotos.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    {entry.secretPhotos.map((photo, pIdx) => (
                      <figure key={photo.id} className="print-avoid-break">
                        <img
                          src={photo.dataUrl}
                          alt={photo.caption || `Рукописная страница ${pIdx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full max-h-80 object-contain rounded border border-[#4B3832]/15"
                        />
                        {photo.caption && (
                          <figcaption className="mt-1 text-xs text-[#4B3832]/70">
                            {photo.caption}
                          </figcaption>
                        )}
                      </figure>
                    ))}
                  </div>
                )}
              </div>
            )}

            {filledGratitudes.length > 0 && (
              <div className="mt-5 print-avoid-break">
                <h2 className="font-display text-xl font-medium border-b border-[#4B3832]/15 pb-1">
                  Благодарю этот день за…
                </h2>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {filledGratitudes.map((g) => (
                    <li key={g.id}>• {g.text}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="mt-8 text-xs italic text-[#4B3832]/65 text-center">
              Каждый прожитый день — часть моего пути · КОД • ОК
            </p>
          </article>
        );
      })}
    </div>
  );
};
