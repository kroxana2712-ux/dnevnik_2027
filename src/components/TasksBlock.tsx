import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  Clock,
  Pencil,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { DateKey2027, TaskItem } from '../types/diary';
import {
  addDays2027,
  FIRST_DAY_2027,
  formatRussianShortDate,
  isValidDateKey2027,
  LAST_DAY_2027,
} from '../utils/dates2027';
import { ConfirmDialog } from './ConfirmDialog';

interface TasksBlockProps {
  dateKey: DateKey2027;
  tasks: TaskItem[];
  onAddTask: (text: string, time?: string, important?: boolean) => void;
  onUpdateTask: (
    taskId: string,
    patch: Partial<Pick<TaskItem, 'text' | 'time' | 'completed' | 'important'>>
  ) => void;
  onDeleteTask: (taskId: string) => void;
  onMoveOrder: (taskId: string, direction: 'up' | 'down') => void;
  onTransferTask: (taskId: string, targetDate: DateKey2027) => void;
  onTransferAllIncomplete: (targetDate: DateKey2027) => number;
}

export const TasksBlock: React.FC<TasksBlockProps> = ({
  dateKey,
  tasks,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onMoveOrder,
  onTransferTask,
  onTransferAllIncomplete,
}) => {
  const [newText, setNewText] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newImportant, setNewImportant] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [editTime, setEditTime] = useState('');

  const [transferTaskId, setTransferTaskId] = useState<string | null>(null);
  const [bulkTransferOpen, setBulkTransferOpen] = useState(false);
  const defaultNextDate = addDays2027(dateKey, 1) ?? dateKey;
  const [targetDate, setTargetDate] = useState<DateKey2027>(defaultNextDate);
  const [transferFeedback, setTransferFeedback] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedTasks = [...tasks].sort((a, b) => a.order - b.order);
  const completedCount = sortedTasks.filter((t) => t.completed).length;
  const incompleteCount = sortedTasks.length - completedCount;

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    onAddTask(newText, newTime, newImportant);
    setNewText('');
    setNewTime('');
    setNewImportant(false);
  };

  const startEdit = (task: TaskItem) => {
    setEditingId(task.id);
    setEditText(task.text);
    setEditTime(task.time ?? '');
  };

  const saveEdit = () => {
    if (!editingId) return;
    const trimmed = editText.trim();
    if (trimmed) {
      onUpdateTask(editingId, {
        text: trimmed,
        time: editTime.trim() ? editTime.trim() : undefined,
      });
    }
    setEditingId(null);
  };

  const handleOpenSingleTransfer = (taskId: string) => {
    setTargetDate(addDays2027(dateKey, 1) ?? FIRST_DAY_2027);
    setTransferTaskId(taskId);
    setBulkTransferOpen(false);
  };

  const handleConfirmSingleTransfer = () => {
    if (!transferTaskId || !isValidDateKey2027(targetDate) || targetDate === dateKey) return;
    onTransferTask(transferTaskId, targetDate);
    setTransferTaskId(null);
    setTransferFeedback(`Дело перенесено на ${formatRussianShortDate(targetDate)}`);
    window.setTimeout(() => setTransferFeedback(null), 3000);
  };

  const handleConfirmBulkTransfer = () => {
    if (!isValidDateKey2027(targetDate) || targetDate === dateKey) return;
    const moved = onTransferAllIncomplete(targetDate);
    setBulkTransferOpen(false);
    if (moved > 0) {
      setTransferFeedback(`Перенесено дел (${moved}) на ${formatRussianShortDate(targetDate)}`);
      window.setTimeout(() => setTransferFeedback(null), 3200);
    }
  };

  return (
    <section
      aria-labelledby="tasks-heading"
      className="rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-tint-a-border)] p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-[var(--diary-border)]">
        <div>
          <h2 id="tasks-heading" className="font-display text-2xl sm:text-[26px] font-medium text-[var(--diary-ink)]">
            Мои дела
          </h2>
        </div>

        <div className="flex items-center gap-3 text-xs sm:text-sm text-[var(--diary-ink-muted)]">
          {sortedTasks.length > 0 && (
            <span className="tabular-nums">
              Выполнено {completedCount} из {sortedTasks.length}
            </span>
          )}
          {incompleteCount > 0 && (
            <button
              type="button"
              onClick={() => {
                setTargetDate(addDays2027(dateKey, 1) ?? FIRST_DAY_2027);
                setBulkTransferOpen((prev) => !prev);
                setTransferTaskId(null);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--diary-tint-a-border)] bg-[var(--diary-tint-a)] px-3 py-1 text-xs font-medium text-[var(--diary-ink)] hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              <span>Перенести невыполненные</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Bulk transfer inline panel */}
      {bulkTransferOpen && (
        <div className="mt-4 rounded-xl border border-[var(--diary-tint-a-border)] bg-[var(--diary-tint-a)] p-4 animate-page-fade">
          <p className="text-xs sm:text-sm text-[var(--diary-ink)]">
            Выберите дату 2027 года, на которую перенести невыполненные дела ({incompleteCount}):
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2.5">
            <input
              type="date"
              min={FIRST_DAY_2027}
              max={LAST_DAY_2027}
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] px-3 py-2 text-sm text-[var(--diary-ink)] focus:outline-none focus:border-[var(--diary-accent)]"
            />
            <button
              type="button"
              onClick={handleConfirmBulkTransfer}
              disabled={!isValidDateKey2027(targetDate) || targetDate === dateKey}
              className="min-h-[44px] rounded-xl bg-[var(--diary-accent)] px-4 py-2 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              Перенести
            </button>
            <button
              type="button"
              onClick={() => setBulkTransferOpen(false)}
              className="min-h-[44px] rounded-xl px-3 py-2 text-sm text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]"
            >
              Отмена
            </button>
          </div>
        </div>
      )}

      {transferFeedback && (
        <p className="mt-3 text-xs sm:text-sm text-[var(--diary-ink-muted)] animate-page-fade" role="status">
          {transferFeedback}
        </p>
      )}

      {/* Task list */}
      {sortedTasks.length > 0 ? (
        <ul className="mt-3 divide-y divide-[var(--diary-border)]">
          {sortedTasks.map((task, idx) => {
            const isEditing = editingId === task.id;
            const isTransferring = transferTaskId === task.id;

            return (
              <li key={task.id} className="py-3 first:pt-2 last:pb-1">
                {isEditing ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <input
                      type="text"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit();
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      className="flex-1 min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-soft)] px-3.5 py-2 text-sm text-[var(--diary-ink)] focus:outline-none focus:border-[var(--diary-accent)]"
                      placeholder="Название дела"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        value={editTime}
                        onChange={(e) => setEditTime(e.target.value)}
                        className="min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-soft)] px-3 py-2 text-sm text-[var(--diary-ink)] tabular-nums focus:outline-none focus:border-[var(--diary-accent)]"
                        aria-label="Время выполнения"
                      />
                      <button
                        type="button"
                        onClick={saveEdit}
                        className="min-h-[44px] rounded-xl bg-[var(--diary-accent)] px-4 py-2 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] transition-colors"
                      >
                        Сохранить
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[var(--diary-ink-muted)] hover:bg-[var(--diary-soft)]"
                        aria-label="Отменить редактирование"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3">
                    {/* Completion checkbox */}
                    <button
                      type="button"
                      onClick={() => onUpdateTask(task.id, { completed: !task.completed })}
                      aria-label={task.completed ? 'Снять отметку о выполнении' : 'Отметить как выполненное'}
                      className="min-h-[44px] min-w-[44px] -ml-2 -my-1.5 flex items-center justify-center shrink-0 group"
                    >
                      <span
                        className={`h-5 w-5 rounded-md border flex items-center justify-center transition-colors ${
                          task.completed
                            ? 'bg-[var(--diary-tint-a-solid)] border-[var(--diary-tint-a-border)] text-[var(--diary-ink)]'
                            : 'border-[var(--diary-ink-soft)] bg-[var(--diary-card)] group-hover:border-[var(--diary-accent)]'
                        }`}
                      >
                        {task.completed && <Check className="h-3.5 w-3.5 stroke-[2.2]" />}
                      </span>
                    </button>

                    {/* Task content */}
                    <div className="flex-1 min-w-0 pt-1">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                        {task.time && (
                          <span
                            className={`inline-flex items-center gap-1 text-xs tabular-nums ${
                              task.completed ? 'text-[var(--diary-ink-soft)]' : 'text-[var(--diary-accent)] font-medium'
                            }`}
                          >
                            <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>{task.time}</span>
                          </span>
                        )}
                        <span
                          className={`text-[15px] leading-relaxed break-words transition-colors ${
                            task.completed
                              ? 'line-through decoration-[var(--diary-ink-soft)] text-[var(--diary-ink-soft)]'
                              : task.important
                                ? 'text-[var(--diary-ink)] font-medium'
                                : 'text-[var(--diary-ink)]'
                          }`}
                        >
                          {task.text}
                        </span>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-0.5 shrink-0 -mr-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateTask(task.id, { important: !task.important })}
                        aria-label={task.important ? 'Убрать отметку важного дела' : 'Отметить как важное дело'}
                        title={task.important ? 'Важное дело' : 'Отметить как важное'}
                        className={`min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors ${
                          task.important
                            ? 'text-[var(--diary-accent)]'
                            : 'text-[var(--diary-ink-soft)] hover:text-[var(--diary-accent)]'
                        }`}
                      >
                        <Star
                          className="h-4 w-4"
                          fill={task.important ? 'var(--diary-accent)' : 'none'}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onMoveOrder(task.id, 'up')}
                        disabled={idx === 0}
                        aria-label="Переместить выше"
                        title="Выше"
                        className="hidden sm:flex min-h-[40px] min-w-[34px] items-center justify-center rounded-lg text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)] disabled:opacity-25 transition-colors"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveOrder(task.id, 'down')}
                        disabled={idx === sortedTasks.length - 1}
                        aria-label="Переместить ниже"
                        title="Ниже"
                        className="hidden sm:flex min-h-[40px] min-w-[34px] items-center justify-center rounded-lg text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)] disabled:opacity-25 transition-colors"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => startEdit(task)}
                        aria-label="Редактировать дело"
                        title="Редактировать"
                        className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)] transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      {!task.completed && (
                        <button
                          type="button"
                          onClick={() => handleOpenSingleTransfer(task.id)}
                          aria-label="Перенести на другую дату"
                          title="Перенести на другую дату"
                          className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)] transition-colors"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(task.id)}
                        aria-label="Удалить дело"
                        title="Удалить"
                        className="min-h-[40px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)] transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Mobile reorder + single-task transfer inline */}
                {!isEditing && sortedTasks.length > 1 && (
                  <div className="mt-1 flex sm:hidden items-center gap-3 pl-9 text-xs text-[var(--diary-ink-soft)]">
                    <button
                      type="button"
                      onClick={() => onMoveOrder(task.id, 'up')}
                      disabled={idx === 0}
                      className="py-1 disabled:opacity-30"
                    >
                      ↑ Выше
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveOrder(task.id, 'down')}
                      disabled={idx === sortedTasks.length - 1}
                      className="py-1 disabled:opacity-30"
                    >
                      ↓ Ниже
                    </button>
                  </div>
                )}

                {isTransferring && (
                  <div className="mt-3 ml-0 sm:ml-9 rounded-xl border border-[var(--diary-tint-a-border)] bg-[var(--diary-tint-a)] p-3.5 animate-page-fade">
                    <p className="text-xs text-[var(--diary-ink)]">Перенести дело на дату:</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <input
                        type="date"
                        min={FIRST_DAY_2027}
                        max={LAST_DAY_2027}
                        value={targetDate}
                        onChange={(e) => setTargetDate(e.target.value)}
                        className="min-h-[40px] rounded-lg border border-[var(--diary-border)] bg-[var(--diary-card)] px-3 py-1.5 text-xs text-[var(--diary-ink)]"
                      />
                      <button
                        type="button"
                        onClick={handleConfirmSingleTransfer}
                        disabled={!isValidDateKey2027(targetDate) || targetDate === dateKey}
                        className="min-h-[40px] rounded-lg bg-[var(--diary-accent)] px-3.5 py-1.5 text-xs font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] disabled:opacity-45 transition-colors"
                      >
                        Перенести
                      </button>
                      <button
                        type="button"
                        onClick={() => setTransferTaskId(null)}
                        className="min-h-[40px] px-2.5 py-1.5 text-xs text-[var(--diary-ink-muted)]"
                      >
                        Отмена
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-[var(--diary-ink-muted)]">
          На этот день пока ничего не запланировано. Добавьте дела, если хочется наметить ориентиры.
        </p>
      )}

      {/* Add new task form */}
      <form onSubmit={handleAddSubmit} className="mt-5 pt-4 border-t border-[var(--diary-border)]">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Добавить дело на этот день…"
            className="flex-1 min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-4 py-2.5 text-sm text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)] focus:bg-[var(--diary-card)] transition-colors"
          />
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              aria-label="Время выполнения (необязательно)"
              title="Время (необязательно)"
              className="min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-bg)] px-3 py-2 text-sm text-[var(--diary-ink)] tabular-nums focus:outline-none focus:border-[var(--diary-accent)]"
            />
            <button
              type="button"
              onClick={() => setNewImportant((prev) => !prev)}
              aria-label={newImportant ? 'Снять важность' : 'Отметить как важное'}
              title="Важное дело"
              className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors ${
                newImportant
                  ? 'border-[var(--diary-accent)] bg-[var(--diary-accent-soft)] text-[var(--diary-accent)]'
                  : 'border-[var(--diary-border)] bg-[var(--diary-bg)] text-[var(--diary-ink-soft)] hover:text-[var(--diary-accent)]'
              }`}
            >
              <Star className="h-4 w-4" fill={newImportant ? 'var(--diary-accent)' : 'none'} />
            </button>
            <button
              type="submit"
              disabled={!newText.trim()}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[var(--diary-accent)] px-4 py-2.5 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Добавить</span>
            </button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmDeleteId !== null}
        title="Удалить это дело?"
        description="Запись будет удалена со страницы этого дня."
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) {
            onDeleteTask(confirmDeleteId);
          }
          setConfirmDeleteId(null);
        }}
      />
    </section>
  );
};
