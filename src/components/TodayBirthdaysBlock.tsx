import React, { useMemo, useState } from 'react';
import { Cake, Check, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { BirthdayEntry, DateKey2027 } from '../types/diary';
import {
  DAYS_IN_MONTH_2027,
  getBirthdayDaysUntil,
  MONTHS_GENITIVE,
  MONTHS_NOMINATIVE,
  parseDateKey,
} from '../utils/dates2027';
import { ConfirmDialog } from './ConfirmDialog';

interface TodayBirthdaysBlockProps {
  currentDate: DateKey2027;
  birthdays: BirthdayEntry[];
  onAddBirthday: (input: { name: string; month: number; day: number; note: string }) => void;
  onToggleCongratulated: (id: string, nextValue: boolean) => void;
  onUpdateBirthdayNote: (id: string, note: string) => void;
  onDeleteBirthday: (id: string) => void;
  onOpenBirthdaysSection: () => void;
}

export const TodayBirthdaysBlock: React.FC<TodayBirthdaysBlockProps> = ({
  currentDate,
  birthdays,
  onAddBirthday,
  onToggleCongratulated,
  onUpdateBirthdayNote,
  onDeleteBirthday,
  onOpenBirthdaysSection,
}) => {
  const { month: currentMonth, day: currentDay } = parseDateKey(currentDate);

  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [targetMonth, setTargetMonth] = useState(currentMonth);
  const [targetDay, setTargetDay] = useState(currentDay);
  const [showUpcoming, setShowUpcoming] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const todaysBirthdays = useMemo(
    () => birthdays.filter((b) => b.month === currentMonth && b.day === currentDay),
    [birthdays, currentMonth, currentDay]
  );

  const upcomingBirthdays = useMemo(() => {
    return birthdays
      .map((b) => ({
        entry: b,
        daysUntil: getBirthdayDaysUntil(b.month, b.day, currentDate),
      }))
      .filter((item) => item.daysUntil > 0 && item.daysUntil <= 14)
      .sort((a, b) => a.daysUntil - b.daysUntil);
  }, [birthdays, currentDate]);

  const maxDayInTargetMonth = DAYS_IN_MONTH_2027[targetMonth - 1];

  const handleOpenForm = () => {
    setTargetMonth(currentMonth);
    setTargetDay(currentDay);
    setIsAdding(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const clampedDay = Math.max(1, Math.min(DAYS_IN_MONTH_2027[targetMonth - 1], targetDay));
    onAddBirthday({
      name: name.trim(),
      month: targetMonth,
      day: clampedDay,
      note: note.trim(),
    });
    setName('');
    setNote('');
    setIsAdding(false);
  };

  return (
    <section
      aria-labelledby="birthdays-block-heading"
      className="rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-border)] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Cake className="h-4 w-4 text-[var(--diary-accent)] shrink-0" aria-hidden="true" />
          <h2 id="birthdays-block-heading" className="font-display text-xl sm:text-2xl font-medium text-[var(--diary-ink)]">
            Сегодня день рождения у…
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {!isAdding && (
            <button
              type="button"
              onClick={handleOpenForm}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-3 py-1.5 text-xs font-medium text-[var(--diary-ink)] hover:bg-[var(--diary-soft)] transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5 text-[var(--diary-accent)]" />
              <span>Добавить</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenBirthdaysSection}
            className="min-h-[40px] px-2.5 py-1.5 text-xs text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)] underline underline-offset-4 whitespace-nowrap"
          >
            Все даты
          </button>
        </div>
      </div>

      {/* Today's birthdays list */}
      {todaysBirthdays.length > 0 ? (
        <ul className="mt-4 divide-y divide-[var(--diary-border)]">
          {todaysBirthdays.map((person) => (
            <li key={person.id} className="py-3 first:pt-1 last:pb-1">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => onToggleCongratulated(person.id, !person.congratulated2027)}
                    className="min-h-[44px] min-w-[44px] -ml-2 -my-1.5 flex items-center justify-center shrink-0"
                    aria-label={
                      person.congratulated2027
                        ? `Снять отметку «Поздравила» для ${person.name}`
                        : `Отметить «Поздравила» для ${person.name}`
                    }
                  >
                    <span
                      className={`h-5 w-5 rounded-md border flex items-center justify-center transition-colors ${
                        person.congratulated2027
                          ? 'bg-[var(--diary-accent)] border-[var(--diary-accent)] text-[#FFFDF9]'
                          : 'border-[var(--diary-ink-soft)] bg-[var(--diary-card)]'
                      }`}
                    >
                      {person.congratulated2027 && <Check className="h-3.5 w-3.5 stroke-[2.2]" />}
                    </span>
                  </button>

                  <div className="flex-1 min-w-0 pt-1">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <span className="text-[15px] font-medium text-[var(--diary-ink)]">
                        {person.name}
                      </span>
                      <span className="text-xs text-[var(--diary-ink-muted)]">
                        {person.congratulated2027 ? 'Поздравила' : 'Не забыть поздравить'}
                      </span>
                    </div>
                    <input
                      type="text"
                      value={person.note}
                      onChange={(e) => onUpdateBirthdayNote(person.id, e.target.value)}
                      placeholder="Заметка или идея подарка…"
                      className="mt-1.5 w-full rounded-lg border border-transparent bg-transparent px-0 py-1 text-xs sm:text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] hover:border-[var(--diary-border)] focus:border-[var(--diary-accent)] focus:bg-[var(--diary-bg)] focus:px-2.5 focus:outline-none transition-all"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(person.id)}
                  aria-label={`Удалить день рождения: ${person.name}`}
                  className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)] transition-colors shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-[var(--diary-ink-muted)]">
          На эту дату дни рождения пока не добавлены.
        </p>
      )}

      {/* Upcoming birthdays collapsible notice */}
      {upcomingBirthdays.length > 0 && (
        <div className="mt-4 pt-3 border-t border-[var(--diary-border)]">
          <button
            type="button"
            onClick={() => setShowUpcoming((prev) => !prev)}
            className="flex w-full items-center justify-between text-xs text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)] py-1"
          >
            <span>
              Ближайшие дни рождения в течение 14 дней ({upcomingBirthdays.length})
            </span>
            {showUpcoming ? (
              <ChevronUp className="h-4 w-4 shrink-0" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0" />
            )}
          </button>
          {showUpcoming && (
            <ul className="mt-2 space-y-1.5 text-xs sm:text-sm text-[var(--diary-ink)] animate-page-fade">
              {upcomingBirthdays.map(({ entry, daysUntil }) => (
                <li key={entry.id} className="flex items-baseline justify-between gap-3 py-1">
                  <span className="font-medium text-[var(--diary-ink)]">{entry.name}</span>
                  <span className="text-xs text-[var(--diary-ink-muted)] tabular-nums whitespace-nowrap">
                    {entry.day} {MONTHS_GENITIVE[entry.month - 1]} · через {daysUntil}{' '}
                    {daysUntil === 1 ? 'день' : daysUntil < 5 ? 'дня' : 'дней'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Add birthday form */}
      {isAdding && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 pt-4 border-t border-[var(--diary-border)] space-y-3 animate-page-fade"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Имя и фамилия"
              required
              autoFocus
              className="min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-3.5 py-2 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)]"
            />
            <div className="flex items-center gap-2">
              <select
                value={targetDay}
                onChange={(e) => setTargetDay(Number(e.target.value))}
                aria-label="Число"
                className="w-20 min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-2.5 py-2 text-sm text-[var(--diary-ink)] tabular-nums focus:outline-none focus:border-[var(--diary-accent)]"
              >
                {Array.from({ length: maxDayInTargetMonth }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                value={targetMonth}
                onChange={(e) => {
                  const m = Number(e.target.value);
                  setTargetMonth(m);
                  if (targetDay > DAYS_IN_MONTH_2027[m - 1]) {
                    setTargetDay(DAYS_IN_MONTH_2027[m - 1]);
                  }
                }}
                aria-label="Месяц"
                className="flex-1 min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-3 py-2 text-sm text-[var(--diary-ink)] focus:outline-none focus:border-[var(--diary-accent)]"
              >
                {MONTHS_NOMINATIVE.map((mName, idx) => (
                  <option key={mName} value={idx + 1}>
                    {mName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Небольшая заметка или идея подарка (необязательно)"
            className="w-full min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-3.5 py-2 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)]"
          />

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAdding(false)}
              className="min-h-[44px] rounded-xl px-4 py-2 text-sm text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="min-h-[44px] rounded-xl bg-[var(--diary-accent)] px-5 py-2 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] disabled:opacity-45 transition-colors"
            >
              Сохранить дату
            </button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={confirmDeleteId !== null}
        title="Удалить день рождения?"
        description="Запись об этом имениннике будет удалена из дневника."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) onDeleteBirthday(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </section>
  );
};
