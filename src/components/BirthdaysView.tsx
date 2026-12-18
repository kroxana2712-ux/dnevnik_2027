import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { BirthdayEntry, DateKey2027 } from '../types/diary';
import {
  DAYS_IN_MONTH_2027,
  formatDateKey,
  getBirthdayDaysUntil,
  MONTHS_GENITIVE,
  MONTHS_NOMINATIVE,
  YEAR_2027,
} from '../utils/dates2027';
import { getSeasonMetaForMonth } from '../utils/seasons2027';
import { ConfirmDialog } from './ConfirmDialog';

interface BirthdaysViewProps {
  birthdays: BirthdayEntry[];
  effectiveToday: DateKey2027;
  onAddBirthday: (input: { name: string; month: number; day: number; note: string }) => void;
  onUpdateBirthday: (
    id: string,
    patch: Partial<Pick<BirthdayEntry, 'name' | 'month' | 'day' | 'note' | 'congratulated2027'>>
  ) => void;
  onDeleteBirthday: (id: string) => void;
  onOpenDate: (date: DateKey2027) => void;
}

export const BirthdaysView: React.FC<BirthdaysViewProps> = ({
  birthdays,
  effectiveToday,
  onAddBirthday,
  onUpdateBirthday,
  onDeleteBirthday,
  onOpenDate,
}) => {
  const [name, setName] = useState('');
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState(1);
  const [note, setNote] = useState('');
  const [search, setSearch] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editMonth, setEditMonth] = useState(1);
  const [editDay, setEditDay] = useState(1);
  const [editNote, setEditNote] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const upcomingList = useMemo(() => {
    return birthdays
      .map((entry) => ({
        entry,
        daysUntil: getBirthdayDaysUntil(entry.month, entry.day, effectiveToday),
      }))
      .filter((item) => item.daysUntil <= 30)
      .sort((a, b) => a.daysUntil - b.daysUntil);
  }, [birthdays, effectiveToday]);

  const filteredByMonth = useMemo(() => {
    const q = search.trim().toLowerCase();
    const groups = new Map<number, BirthdayEntry[]>();

    const matching = birthdays.filter((b) => {
      if (!q) return true;
      const dateStr = `${b.day} ${MONTHS_GENITIVE[b.month - 1]}`.toLowerCase();
      return (
        b.name.toLowerCase().includes(q) ||
        b.note.toLowerCase().includes(q) ||
        dateStr.includes(q)
      );
    });

    for (const item of matching) {
      const list = groups.get(item.month) ?? [];
      list.push(item);
      groups.set(item.month, list);
    }

    for (const [m, list] of groups.entries()) {
      list.sort((a, b) => a.day - b.day || a.name.localeCompare(b.name, 'ru'));
      groups.set(m, list);
    }

    return Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
  }, [birthdays, search]);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const clampedDay = Math.max(1, Math.min(DAYS_IN_MONTH_2027[month - 1], day));
    onAddBirthday({
      name: name.trim(),
      month,
      day: clampedDay,
      note: note.trim(),
    });
    setName('');
    setNote('');
  };

  const startEdit = (item: BirthdayEntry) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditMonth(item.month);
    setEditDay(item.day);
    setEditNote(item.note);
  };

  const saveEdit = () => {
    if (!editingId || !editName.trim()) return;
    const clampedDay = Math.max(1, Math.min(DAYS_IN_MONTH_2027[editMonth - 1], editDay));
    onUpdateBirthday(editingId, {
      name: editName.trim(),
      month: editMonth,
      day: clampedDay,
      note: editNote.trim(),
    });
    setEditingId(null);
  };

  return (
    <div className="py-6 sm:py-8 animate-page-fade">
      <div className="pb-5 border-b border-[var(--diary-border)]">
        <p className="text-xs tracking-[0.14em] uppercase text-[var(--diary-ink-muted)]">
          Тёплые даты года
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-medium text-[var(--diary-ink)]">
          Дни рождения
        </h1>
        <p className="mt-1.5 text-sm text-[var(--diary-ink-muted)]">
          Вносите важные даты заранее — они автоматически появятся на странице дня.
        </p>
      </div>

      {/* Add new birthday */}
      <form
        onSubmit={handleAddSubmit}
        className="mt-6 rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-border)] p-5 sm:p-6 space-y-3.5"
      >
        <h2 className="font-display text-2xl font-medium text-[var(--diary-ink)]">
          Добавить день рождения
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Имя и фамилия"
            required
            className="sm:col-span-5 min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-3.5 py-2 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)] focus:bg-[var(--diary-card)]"
          />
          <div className="sm:col-span-4 flex items-center gap-2">
            <select
              value={day}
              onChange={(e) => setDay(Number(e.target.value))}
              aria-label="День"
              className="w-20 min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-2.5 py-2 text-sm text-[var(--diary-ink)] tabular-nums focus:outline-none focus:border-[var(--diary-accent)]"
            >
              {Array.from({ length: DAYS_IN_MONTH_2027[month - 1] }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select
              value={month}
              onChange={(e) => {
                const m = Number(e.target.value);
                setMonth(m);
                if (day > DAYS_IN_MONTH_2027[m - 1]) {
                  setDay(DAYS_IN_MONTH_2027[m - 1]);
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
          <button
            type="submit"
            disabled={!name.trim()}
            className="sm:col-span-3 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--diary-accent)] px-4 py-2 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Добавить</span>
          </button>
        </div>

        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Заметка или идея подарка (необязательно)"
          className="w-full min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-3.5 py-2 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)] focus:bg-[var(--diary-card)]"
        />
      </form>

      {/* Upcoming birthdays */}
      {upcomingList.length > 0 && (
        <section
          aria-labelledby="upcoming-birthdays-heading"
          className="mt-6 rounded-2xl bg-[var(--diary-tint-b)] border border-[var(--diary-tint-b-border)] p-5 sm:p-6"
        >
          <h2 id="upcoming-birthdays-heading" className="font-display text-2xl font-medium text-[var(--diary-ink)]">
            Ближайшие дни рождения
          </h2>
          <ul className="mt-3 divide-y divide-[var(--diary-border)]">
            {upcomingList.map(({ entry, daysUntil }) => {
              const targetDate = formatDateKey(YEAR_2027, entry.month, entry.day);
              return (
                <li
                  key={`up-${entry.id}`}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <span className="text-sm sm:text-[15px] font-medium text-[var(--diary-ink)]">
                      {entry.name}
                    </span>
                    {entry.note && (
                      <span className="ml-2.5 text-xs text-[var(--diary-ink-muted)]">— {entry.note}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDate(targetDate)}
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--diary-ink-muted)] hover:text-[var(--diary-accent)] tabular-nums"
                  >
                    <span>
                      {entry.day} {MONTHS_GENITIVE[entry.month - 1]} ·{' '}
                      {daysUntil === 0
                        ? 'сегодня'
                        : `через ${daysUntil} ${
                            daysUntil === 1 ? 'день' : daysUntil < 5 ? 'дня' : 'дней'
                          }`}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Search */}
      {birthdays.length > 0 && (
        <div className="mt-6 relative max-w-md">
          <Search className="h-4 w-4 text-[var(--diary-ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Поиск по имени, месяцу или заметке…"
            className="w-full min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] pl-10 pr-3.5 py-2 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)]"
          />
        </div>
      )}

      {/* Monthly list */}
      {filteredByMonth.length > 0 ? (
        <div className="mt-6 space-y-5">
          {filteredByMonth.map(([mNum, items]) => {
            const seasonMeta = getSeasonMetaForMonth(mNum);
            return (
              <section
                key={mNum}
                className={`${seasonMeta.className} rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-tint-a-border)] p-5 sm:p-6`}
              >
                <div className="flex items-baseline justify-between pb-3 border-b border-[var(--diary-border)]">
                  <h2 className="font-display text-2xl font-medium text-[var(--diary-ink)]">
                    {MONTHS_NOMINATIVE[mNum - 1]}
                  </h2>
                  <span className="text-xs font-medium text-[var(--diary-accent)]">
                    {seasonMeta.label}
                  </span>
                </div>

                <ul className="mt-2 divide-y divide-[var(--diary-border)]">
                  {items.map((item) => {
                    const isEditing = editingId === item.id;
                    const targetDate = formatDateKey(YEAR_2027, item.month, item.day);

                    return (
                      <li key={item.id} className="py-3 first:pt-2 last:pb-1">
                        {isEditing ? (
                          <div className="space-y-2.5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              <input
                                type="text"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-3 py-2 text-sm text-[var(--diary-ink)]"
                              />
                              <div className="flex items-center gap-2">
                                <select
                                  value={editDay}
                                  onChange={(e) => setEditDay(Number(e.target.value))}
                                  className="w-20 min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-2.5 py-2 text-sm text-[var(--diary-ink)] tabular-nums"
                                >
                                  {Array.from(
                                    { length: DAYS_IN_MONTH_2027[editMonth - 1] },
                                    (_, i) => i + 1
                                  ).map((d) => (
                                    <option key={d} value={d}>
                                      {d}
                                    </option>
                                  ))}
                                </select>
                                <select
                                  value={editMonth}
                                  onChange={(e) => {
                                    const nextM = Number(e.target.value);
                                    setEditMonth(nextM);
                                    if (editDay > DAYS_IN_MONTH_2027[nextM - 1]) {
                                      setEditDay(DAYS_IN_MONTH_2027[nextM - 1]);
                                    }
                                  }}
                                  className="flex-1 min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-3 py-2 text-sm text-[var(--diary-ink)]"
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
                              value={editNote}
                              onChange={(e) => setEditNote(e.target.value)}
                              placeholder="Заметка или идея подарка"
                              className="w-full min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-3 py-2 text-sm text-[var(--diary-ink)]"
                            />
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="min-h-[40px] px-3 py-1.5 text-sm text-[var(--diary-ink-muted)]"
                              >
                                <X className="h-4 w-4 inline mr-1" />
                                Отмена
                              </button>
                              <button
                                type="button"
                                onClick={saveEdit}
                                className="min-h-[40px] rounded-xl bg-[var(--diary-accent)] px-4 py-1.5 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] transition-colors"
                              >
                                Сохранить
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 flex-1 min-w-0">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateBirthday(item.id, {
                                    congratulated2027: !item.congratulated2027,
                                  })
                                }
                                aria-label={
                                  item.congratulated2027
                                    ? `Снять отметку «Поздравила» для ${item.name}`
                                    : `Отметить «Поздравила» для ${item.name}`
                                }
                                className="min-h-[44px] min-w-[44px] -ml-2 -my-1.5 flex items-center justify-center shrink-0"
                              >
                                <span
                                  className={`h-5 w-5 rounded-md border flex items-center justify-center transition-colors ${
                                    item.congratulated2027
                                      ? 'bg-[var(--diary-accent)] border-[var(--diary-accent)] text-[#FFFDF9]'
                                      : 'border-[var(--diary-ink-soft)] bg-[var(--diary-card)]'
                                  }`}
                                >
                                  {item.congratulated2027 && (
                                    <Check className="h-3.5 w-3.5 stroke-[2.2]" />
                                  )}
                                </span>
                              </button>

                              <div className="pt-1 min-w-0">
                                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                                  <button
                                    type="button"
                                    onClick={() => onOpenDate(targetDate)}
                                    className="text-xs font-medium text-[var(--diary-accent)] hover:underline tabular-nums whitespace-nowrap"
                                  >
                                    {item.day} {MONTHS_GENITIVE[item.month - 1]}
                                  </button>
                                  <span className="text-[15px] font-medium text-[var(--diary-ink)]">
                                    {item.name}
                                  </span>
                                  {item.congratulated2027 && (
                                    <span className="text-xs text-[var(--diary-ink-muted)]">· Поздравила</span>
                                  )}
                                </div>
                                {item.note && (
                                  <p className="mt-1 text-xs sm:text-sm text-[var(--diary-ink-muted)]">
                                    {item.note}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => startEdit(item)}
                                aria-label="Редактировать"
                                className="min-h-[40px] min-w-[38px] flex items-center justify-center rounded-lg text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(item.id)}
                                aria-label="Удалить"
                                className="min-h-[40px] min-w-[38px] flex items-center justify-center rounded-lg text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="mt-8 rounded-2xl border border-[var(--diary-border)] bg-[var(--diary-card)] p-8 text-center">
          <p className="font-display text-2xl text-[var(--diary-ink)]">
            Список дней рождения пока пуст
          </p>
          <p className="mt-2 text-sm text-[var(--diary-ink-muted)] max-w-md mx-auto">
            Добавьте важные даты близких и друзей с помощью формы выше, чтобы ничего не упустить в течение 2027 года.
          </p>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteId !== null}
        title="Удалить день рождения?"
        description="Эта дата будет удалена из списка именинников."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) onDeleteBirthday(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
};
