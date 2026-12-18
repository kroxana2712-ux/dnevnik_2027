import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Sparkles, Trash2, X } from 'lucide-react';
import { DreamItem } from '../types/diary';
import { ConfirmDialog } from './ConfirmDialog';

interface DreamsViewProps {
  dreams: DreamItem[];
  onAdd: (input: { title: string; note: string }) => void;
  onUpdate: (
    id: string,
    patch: Partial<Pick<DreamItem, 'title' | 'note' | 'fulfilled'>>
  ) => void;
  onDelete: (id: string) => void;
}

export const DreamsView: React.FC<DreamsViewProps> = ({
  dreams,
  onAdd,
  onUpdate,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'fulfilled'>('all');
  const [search, setSearch] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNote, setEditNote] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredDreams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dreams
      .filter((d) => {
        if (filter === 'active') return !d.fulfilled;
        if (filter === 'fulfilled') return d.fulfilled;
        return true;
      })
      .filter((d) => {
        if (!q) return true;
        return (
          d.title.toLowerCase().includes(q) || d.note.toLowerCase().includes(q)
        );
      });
  }, [dreams, filter, search]);

  const fulfilledCount = useMemo(
    () => dreams.filter((d) => d.fulfilled).length,
    [dreams]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({
      title: title.trim(),
      note: note.trim(),
    });
    setTitle('');
    setNote('');
  };

  const startEdit = (item: DreamItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditNote(item.note);
  };

  const saveEdit = () => {
    if (!editingId || !editTitle.trim()) return;
    onUpdate(editingId, {
      title: editTitle.trim(),
      note: editNote.trim(),
    });
    setEditingId(null);
  };

  return (
    <div className="py-6 sm:py-8 animate-page-fade">
      <div className="pb-5 border-b border-[var(--diary-border)]">
        <p className="text-xs tracking-[0.14em] uppercase text-[var(--diary-ink-muted)]">
          Пространство желаний
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-medium text-[var(--diary-ink)]">
          Мои мечты
        </h1>
        <p className="mt-1.5 text-sm text-[var(--diary-ink-muted)] tabular-nums">
          {dreams.length > 0
            ? `Всего в списке: ${dreams.length} · Сбылось: ${fulfilledCount}`
            : 'Место для искренних желаний, маршрутов и тихих намерений без давления и сроков.'}
        </p>
      </div>

      {/* Add dream form */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-2xl bg-[var(--diary-tint-b)] border border-[var(--diary-tint-b-border)] p-5 sm:p-6 space-y-3.5"
      >
        <h2 className="font-display text-2xl font-medium text-[var(--diary-ink)]">
          Доверить бумаге новую мечту
        </h2>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="О чём мечтает моё сердце…"
          required
          className="w-full min-h-[44px] rounded-xl border border-[var(--diary-tint-b-border)] bg-[var(--diary-card)] px-4 py-2.5 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)]"
        />
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Почему это важно или маленький тихий шаг навстречу (необязательно)"
            className="flex-1 min-h-[44px] rounded-xl border border-[var(--diary-tint-b-border)] bg-[var(--diary-card)] px-4 py-2.5 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)]"
          />
          <button
            type="submit"
            disabled={!title.trim()}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--diary-accent)] px-5 py-2.5 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Сохранить</span>
          </button>
        </div>
      </form>

      {/* Filter & search */}
      {dreams.length > 0 && (
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--diary-card)] border border-[var(--diary-border)] self-start">
            {(
              [
                { id: 'all', label: 'Все' },
                { id: 'active', label: 'В сердце' },
                { id: 'fulfilled', label: 'Сбылись' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap border ${
                  filter === opt.id
                    ? 'bg-[var(--diary-tint-b)] border-[var(--diary-tint-b-border)] text-[var(--diary-ink)]'
                    : 'border-transparent text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <Search className="h-4 w-4 text-[var(--diary-ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск мечты…"
              className="w-full min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] pl-10 pr-3.5 py-2 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)]"
            />
          </div>
        </div>
      )}

      {/* Dreams list */}
      {filteredDreams.length > 0 ? (
        <ul className="mt-5 space-y-3.5">
          {filteredDreams.map((dream) => {
            const isEditing = editingId === dream.id;
            return (
              <li
                key={dream.id}
                className={`rounded-2xl border p-5 sm:p-6 transition-colors ${
                  dream.fulfilled
                    ? 'bg-[var(--diary-tint-a)] border-[var(--diary-tint-a-border)]'
                    : 'bg-[var(--diary-card)] border-[var(--diary-border)]'
                }`}
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[var(--diary-tint-b-border)] bg-[var(--diary-soft)] px-3.5 py-2 text-sm text-[var(--diary-ink)]"
                    />
                    <textarea
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="Заметка или маленький шаг"
                      rows={2}
                      className="w-full rounded-xl border border-[var(--diary-border)] bg-[var(--diary-soft)] px-3.5 py-2 text-sm text-[var(--diary-ink)]"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="min-h-[40px] px-3 py-1.5 text-sm text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]"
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
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[var(--diary-ink-muted)]">
                        <Sparkles
                          className={`h-3.5 w-3.5 ${
                            dream.fulfilled
                              ? 'text-[var(--diary-tint-a-solid)]'
                              : 'text-[var(--diary-tint-b-solid)]'
                          }`}
                          aria-hidden="true"
                        />
                        <span>{dream.fulfilled ? 'Сбылось' : 'В сердце'}</span>
                      </div>

                      <h3 className="mt-1.5 font-display text-2xl font-medium text-[var(--diary-ink)] leading-snug">
                        {dream.title}
                      </h3>

                      {dream.note && (
                        <p className="mt-2 text-sm leading-relaxed text-[var(--diary-ink-muted)] whitespace-pre-wrap">
                          {dream.note}
                        </p>
                      )}

                      <div className="mt-4">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdate(dream.id, { fulfilled: !dream.fulfilled })
                          }
                          className={`min-h-[40px] inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
                            dream.fulfilled
                              ? 'bg-[var(--diary-card)] border border-[var(--diary-tint-a-border)] text-[var(--diary-ink)]'
                              : 'border border-[var(--diary-border)] bg-[var(--diary-soft)] text-[var(--diary-ink)] hover:bg-[var(--diary-card)]'
                          }`}
                        >
                          <span>
                            {dream.fulfilled ? 'Сбылось · Вернуть в список' : 'Отметить как сбывшуюся'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(dream)}
                        aria-label="Редактировать мечту"
                        className="min-h-[40px] min-w-[38px] flex items-center justify-center rounded-lg text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(dream.id)}
                        aria-label="Удалить мечту"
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
      ) : (
        <div className="mt-8 rounded-2xl border border-[var(--diary-border)] bg-[var(--diary-card)] p-8 text-center">
          <p className="font-display text-2xl text-[var(--diary-ink)]">
            {dreams.length === 0 ? 'Здесь живут ваши мечты' : 'Ничего не найдено'}
          </p>
          <p className="mt-2 text-sm text-[var(--diary-ink-muted)] max-w-md mx-auto">
            {dreams.length === 0
              ? 'Запишите то, что хочется прожить, увидеть или создать — пусть эти желания тихо освещают ваш год.'
              : 'Попробуйте изменить фильтр или поисковый запрос.'}
          </p>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteId !== null}
        title="Удалить эту мечту?"
        description="Запись будет удалена из раздела «Мои мечты»."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) onDelete(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
};
