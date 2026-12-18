import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Film, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { MediaItem, MediaType } from '../types/diary';
import { ConfirmDialog } from './ConfirmDialog';

interface MediaLibraryViewProps {
  items: MediaItem[];
  onAdd: (input: { type: MediaType; title: string; creator: string; note: string }) => void;
  onUpdate: (
    id: string,
    patch: Partial<Pick<MediaItem, 'type' | 'title' | 'creator' | 'note' | 'completed'>>
  ) => void;
  onDelete: (id: string) => void;
}

const DRAFT_STORAGE_KEY = 'kod_ok_2027_media_draft_v1';

interface MediaDraft {
  type: MediaType;
  title: string;
  creator: string;
  note: string;
}

function loadDraft(): MediaDraft {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return { type: 'movie', title: '', creator: '', note: '' };
    const parsed = JSON.parse(raw) as Partial<MediaDraft>;
    return {
      type: parsed.type === 'book' ? 'book' : 'movie',
      title: typeof parsed.title === 'string' ? parsed.title : '',
      creator: typeof parsed.creator === 'string' ? parsed.creator : '',
      note: typeof parsed.note === 'string' ? parsed.note : '',
    };
  } catch {
    return { type: 'movie', title: '', creator: '', note: '' };
  }
}

export const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({
  items,
  onAdd,
  onUpdate,
  onDelete,
}) => {
  const initialDraft = useMemo(() => loadDraft(), []);
  const [newType, setNewType] = useState<MediaType>(initialDraft.type);
  const [newTitle, setNewTitle] = useState(initialDraft.title);
  const [newCreator, setNewCreator] = useState(initialDraft.creator);
  const [newNote, setNewNote] = useState(initialDraft.note);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState<'all' | MediaType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [search, setSearch] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editType, setEditType] = useState<MediaType>('movie');
  const [editTitle, setEditTitle] = useState('');
  const [editCreator, setEditCreator] = useState('');
  const [editNote, setEditNote] = useState('');

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          type: newType,
          title: newTitle,
          creator: newCreator,
          note: newNote,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [newType, newTitle, newCreator, newNote]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((item) => (typeFilter === 'all' ? true : item.type === typeFilter))
      .filter((item) => {
        if (statusFilter === 'pending') return !item.completed;
        if (statusFilter === 'done') return item.completed;
        return true;
      })
      .filter((item) => {
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.creator.toLowerCase().includes(q) ||
          item.note.toLowerCase().includes(q)
        );
      });
  }, [items, typeFilter, statusFilter, search]);

  const stats = useMemo(() => {
    const movies = items.filter((i) => i.type === 'movie');
    const books = items.filter((i) => i.type === 'book');
    return {
      moviesTotal: movies.length,
      moviesDone: movies.filter((m) => m.completed).length,
      booksTotal: books.length,
      booksDone: books.filter((b) => b.completed).length,
    };
  }, [items]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = newTitle.trim();
    if (!trimmedTitle) return;
    onAdd({
      type: newType,
      title: trimmedTitle,
      creator: newCreator.trim(),
      note: newNote.trim(),
    });
    setNewTitle('');
    setNewCreator('');
    setNewNote('');
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setSavedFeedback(
      `${newType === 'movie' ? 'Фильм' : 'Книга'} «${trimmedTitle}» сохранён в библиотеку`
    );
    window.setTimeout(() => setSavedFeedback(null), 3200);
  };

  const startEdit = (item: MediaItem) => {
    setEditingId(item.id);
    setEditType(item.type);
    setEditTitle(item.title);
    setEditCreator(item.creator);
    setEditNote(item.note);
  };

  const saveEdit = () => {
    if (!editingId || !editTitle.trim()) return;
    onUpdate(editingId, {
      type: editType,
      title: editTitle.trim(),
      creator: editCreator.trim(),
      note: editNote.trim(),
    });
    setEditingId(null);
  };

  return (
    <div className="py-6 sm:py-8 animate-page-fade">
      <div className="pb-5 border-b border-[var(--diary-border)]">
        <p className="text-xs tracking-[0.14em] uppercase text-[var(--diary-ink-muted)]">
          То, что люблю
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-medium text-[var(--diary-ink)]">
          Фильмы и книги
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-[var(--diary-ink-muted)] tabular-nums">
          <span>
            Фильмы: {stats.moviesDone} из {stats.moviesTotal} просмотрено
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Книги: {stats.booksDone} из {stats.booksTotal} прочитано
          </span>
        </div>
      </div>

      {/* Add movie / book form */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-tint-a-border)] p-5 sm:p-6 space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-medium text-[var(--diary-ink)]">
            Добавить в библиотеку
          </h2>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--diary-soft)] border border-[var(--diary-border)]">
            <button
              type="button"
              onClick={() => setNewType('movie')}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors border whitespace-nowrap ${
                newType === 'movie'
                  ? 'bg-[var(--diary-accent-soft)] border-[var(--diary-accent)]/45 text-[var(--diary-ink)]'
                  : 'border-transparent text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]'
              }`}
            >
              <Film className="h-3.5 w-3.5 text-[var(--diary-accent)]" />
              <span>Фильм</span>
            </button>
            <button
              type="button"
              onClick={() => setNewType('book')}
              className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-colors border whitespace-nowrap ${
                newType === 'book'
                  ? 'bg-[var(--diary-tint-a)] border-[var(--diary-tint-a-border)] text-[var(--diary-ink)]'
                  : 'border-transparent text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5 text-[var(--diary-tint-a-solid)]" />
              <span>Книга</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder={newType === 'movie' ? 'Название фильма' : 'Название книги'}
            required
            className="min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-soft)] px-3.5 py-2 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)] focus:bg-[var(--diary-card)]"
          />
          <input
            type="text"
            value={newCreator}
            onChange={(e) => setNewCreator(e.target.value)}
            placeholder={newType === 'movie' ? 'Режиссёр или год (необязательно)' : 'Автор (необязательно)'}
            className="min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-soft)] px-3.5 py-2 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)] focus:bg-[var(--diary-card)]"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Впечатление, цитата или кто посоветовал (необязательно)"
            className="flex-1 min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-soft)] px-3.5 py-2 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)] focus:bg-[var(--diary-card)]"
          />
          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--diary-accent)] px-5 py-2 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] disabled:opacity-45 transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Добавить</span>
          </button>
        </div>

        {savedFeedback && (
          <p className="text-xs sm:text-sm text-[var(--diary-ink)] bg-[var(--diary-tint-a)] border border-[var(--diary-tint-a-border)] rounded-xl px-3.5 py-2 animate-page-fade" role="status">
            {savedFeedback}
          </p>
        )}
      </form>

      {/* Filters & search */}
      {items.length > 0 && (
        <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--diary-card)] border border-[var(--diary-border)]">
              {(
                [
                  { id: 'all', label: 'Все' },
                  { id: 'movie', label: 'Фильмы' },
                  { id: 'book', label: 'Книги' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTypeFilter(opt.id)}
                  className={`min-h-[36px] rounded-lg px-3 py-1 text-xs sm:text-sm font-medium transition-colors border whitespace-nowrap ${
                    typeFilter === opt.id
                      ? 'bg-[var(--diary-accent-soft)] border-[var(--diary-accent)]/45 text-[var(--diary-ink)]'
                      : 'border-transparent text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--diary-card)] border border-[var(--diary-border)]">
              {(
                [
                  { id: 'all', label: 'Все статусы' },
                  { id: 'pending', label: 'В планах' },
                  { id: 'done', label: 'Готово' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStatusFilter(opt.id)}
                  className={`min-h-[36px] rounded-lg px-3 py-1 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap border ${
                    statusFilter === opt.id
                      ? 'bg-[var(--diary-tint-a)] border-[var(--diary-tint-a-border)] text-[var(--diary-ink)]'
                      : 'border-transparent text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative lg:w-64">
            <Search className="h-4 w-4 text-[var(--diary-ink-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Поиск по названию…"
              className="w-full min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] pl-10 pr-3.5 py-2 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)]"
            />
          </div>
        </div>
      )}

      {/* List */}
      {filteredItems.length > 0 ? (
        <ul className="mt-5 space-y-3">
          {filteredItems.map((item) => {
            const isEditing = editingId === item.id;
            const doneLabel = item.type === 'movie' ? 'Просмотрено' : 'Прочитано';
            const pendingLabel =
              item.type === 'movie' ? 'Хочу посмотреть' : 'Хочу прочитать';

            return (
              <li
                key={item.id}
                className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                  item.completed
                    ? 'bg-[var(--diary-tint-a)] border-[var(--diary-tint-a-border)]'
                    : 'bg-[var(--diary-card)] border-[var(--diary-border)]'
                }`}
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditType('movie')}
                        className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium border ${
                          editType === 'movie'
                            ? 'bg-[var(--diary-accent-soft)] text-[var(--diary-ink)] border-[var(--diary-accent)]/45'
                            : 'border-[var(--diary-border)] text-[var(--diary-ink-muted)]'
                        }`}
                      >
                        Фильм
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditType('book')}
                        className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-medium border ${
                          editType === 'book'
                            ? 'bg-[var(--diary-tint-a)] text-[var(--diary-ink)] border-[var(--diary-tint-a-border)]'
                            : 'border-[var(--diary-border)] text-[var(--diary-ink-muted)]'
                        }`}
                      >
                        Книга
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Название"
                        className="min-h-[44px] rounded-xl border border-[var(--diary-accent)]/45 bg-[var(--diary-soft)] px-3.5 py-2 text-sm text-[var(--diary-ink)]"
                      />
                      <input
                        type="text"
                        value={editCreator}
                        onChange={(e) => setEditCreator(e.target.value)}
                        placeholder={editType === 'movie' ? 'Режиссёр / год' : 'Автор'}
                        className="min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-soft)] px-3.5 py-2 text-sm text-[var(--diary-ink)]"
                      />
                    </div>
                    <textarea
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="Впечатление или заметка"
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
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => onUpdate(item.id, { completed: !item.completed })}
                        aria-label={
                          item.completed
                            ? `Снять отметку «${doneLabel}»`
                            : `Отметить «${doneLabel}»`
                        }
                        className="min-h-[44px] min-w-[44px] -ml-2 -my-1.5 flex items-center justify-center shrink-0 group"
                      >
                        <span
                          className={`h-5 w-5 rounded-md border flex items-center justify-center transition-colors ${
                            item.completed
                              ? 'bg-[var(--diary-tint-a-solid)] border-[var(--diary-tint-a-solid)] text-[#FFFDF9]'
                              : 'border-[var(--diary-ink-soft)] bg-[var(--diary-card)] group-hover:border-[var(--diary-accent)]'
                          }`}
                        >
                          {item.completed && <Check className="h-3.5 w-3.5 stroke-[2.2]" />}
                        </span>
                      </button>

                      <div className="flex-1 min-w-0 pt-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-[var(--diary-ink-muted)]">
                          <span className="inline-flex items-center gap-1 font-medium text-[var(--diary-accent)]">
                            {item.type === 'movie' ? (
                              <Film className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            <span>{item.type === 'movie' ? 'Фильм' : 'Книга'}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{item.completed ? doneLabel : pendingLabel}</span>
                        </div>

                        <h3
                          className={`mt-1 font-display text-xl sm:text-2xl font-medium leading-snug ${
                            item.completed
                              ? 'text-[var(--diary-ink-muted)] line-through decoration-[var(--diary-ink-soft)]'
                              : 'text-[var(--diary-ink)]'
                          }`}
                        >
                          {item.title}
                        </h3>

                        {item.creator && (
                          <p className="text-xs sm:text-sm text-[var(--diary-ink-muted)] mt-0.5">
                            {item.creator}
                          </p>
                        )}
                        {item.note && (
                          <p className="mt-2 text-sm leading-relaxed text-[var(--diary-ink-muted)] whitespace-pre-wrap">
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
      ) : (
        <div className="mt-8 rounded-2xl border border-[var(--diary-border)] bg-[var(--diary-card)] p-8 text-center">
          <p className="font-display text-2xl text-[var(--diary-ink)]">
            {items.length === 0 ? 'Список фильмов и книг пока пуст' : 'Ничего не найдено'}
          </p>
          <p className="mt-2 text-sm text-[var(--diary-ink-muted)] max-w-md mx-auto">
            {items.length === 0
              ? 'Сохраняйте фильмы, которые хочется посмотреть, и книги, которые откликаются душе, отмечая просмотренное и прочитанное.'
              : 'Попробуйте изменить фильтр или поисковый запрос.'}
          </p>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteId !== null}
        title="Удалить запись?"
        description="Фильм или книга будет удалена из вашего списка."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) onDelete(confirmDeleteId);
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
};
