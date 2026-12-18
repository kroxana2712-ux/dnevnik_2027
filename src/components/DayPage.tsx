import React, { useEffect, useRef, useState } from 'react';
import { Camera, ChevronLeft, ChevronRight, Heart, Plus, Trash2, X } from 'lucide-react';
import { getClosingHookForDate } from '../data/closingHooks2027';
import { getMorningPhraseForDate } from '../data/morningPhrases2027';
import { BirthdayEntry, DateKey2027, DayEntry, TaskItem } from '../types/diary';
import { getDayOfYear2027, LAST_DAY_2027 } from '../utils/dates2027';
import { compressHandwrittenPhoto } from '../utils/imageCompression';
import { ButterflyLogo } from './ButterflyLogo';
import { ConfirmDialog } from './ConfirmDialog';
import { DayHeader } from './DayHeader';
import { TasksBlock } from './TasksBlock';
import { TodayBirthdaysBlock } from './TodayBirthdaysBlock';

interface DayPageProps {
  currentDate: DateKey2027;
  effectiveToday: DateKey2027;
  dayEntry: DayEntry;
  birthdays: BirthdayEntry[];
  pageDirection: 'next' | 'prev' | 'fade';
  onPrevDay: () => void;
  onNextDay: () => void;
  onGoToday: () => void;
  onOpenCalendar: () => void;
  onOpenWelcome?: () => void;
  onOpenBirthdaysSection: () => void;
  onAddTask: (text: string, time?: string, important?: boolean) => void;
  onUpdateTask: (
    taskId: string,
    patch: Partial<Pick<TaskItem, 'text' | 'time' | 'completed' | 'important'>>
  ) => void;
  onDeleteTask: (taskId: string) => void;
  onMoveTaskOrder: (taskId: string, direction: 'up' | 'down') => void;
  onTransferTask: (taskId: string, targetDate: DateKey2027) => void;
  onTransferAllIncomplete: (targetDate: DateKey2027) => number;
  onSetThought: (text: string) => void;
  onToggleThoughtFavorite: () => void;
  onTogglePhraseFavorite: () => void;
  onSetSecretNote: (text: string) => void;
  onAddSecretPhotos: (dataUrls: string[]) => void;
  onUpdateSecretPhotoCaption: (photoId: string, caption: string) => void;
  onDeleteSecretPhoto: (photoId: string) => void;
  onSetGratitudeText: (id: string, text: string) => void;
  onAddGratitudeField: () => void;
  onRemoveGratitudeField: (id: string) => void;
  onAddBirthday: (input: { name: string; month: number; day: number; note: string }) => void;
  onToggleBirthdayCongratulated: (id: string, nextValue: boolean) => void;
  onUpdateBirthdayNote: (id: string, note: string) => void;
  onDeleteBirthday: (id: string) => void;
}

export const DayPage: React.FC<DayPageProps> = ({
  currentDate,
  effectiveToday,
  dayEntry,
  birthdays,
  pageDirection,
  onPrevDay,
  onNextDay,
  onGoToday,
  onOpenCalendar,
  onOpenWelcome,
  onOpenBirthdaysSection,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onMoveTaskOrder,
  onTransferTask,
  onTransferAllIncomplete,
  onSetThought,
  onToggleThoughtFavorite,
  onTogglePhraseFavorite,
  onSetSecretNote,
  onAddSecretPhotos,
  onUpdateSecretPhotoCaption,
  onDeleteSecretPhoto,
  onSetGratitudeText,
  onAddGratitudeField,
  onRemoveGratitudeField,
  onAddBirthday,
  onToggleBirthdayCongratulated,
  onUpdateBirthdayNote,
  onDeleteBirthday,
}) => {
  const morningPhrase = getMorningPhraseForDate(currentDate);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const thoughtTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const secretTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const [confirmClearThought, setConfirmClearThought] = useState(false);
  const [confirmClearSecret, setConfirmClearSecret] = useState(false);
  const [confirmDeletePhotoId, setConfirmDeletePhotoId] = useState<string | null>(null);
  const [confirmRemoveGratitudeId, setConfirmRemoveGratitudeId] = useState<string | null>(null);

  const [isProcessingPhotos, setIsProcessingPhotos] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [lightboxPhotoId, setLightboxPhotoId] = useState<string | null>(null);

  const secretPhotos = dayEntry.secretPhotos ?? [];
  const lightboxIndex = lightboxPhotoId
    ? secretPhotos.findIndex((p) => p.id === lightboxPhotoId)
    : -1;
  const lightboxPhoto = lightboxIndex >= 0 ? secretPhotos[lightboxIndex] : null;

  // Auto-resize thought textarea smoothly
  useEffect(() => {
    const el = thoughtTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(112, el.scrollHeight)}px`;
  }, [dayEntry.thought, currentDate]);

  // Auto-resize secret note textarea smoothly
  useEffect(() => {
    const el = secretTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(120, el.scrollHeight)}px`;
  }, [dayEntry.secretNote, currentDate]);

  // Keyboard arrow navigation between days (or lightbox escape/navigation)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxPhotoId) {
        if (e.key === 'Escape') {
          setLightboxPhotoId(null);
        } else if (e.key === 'ArrowLeft' && lightboxIndex > 0) {
          setLightboxPhotoId(secretPhotos[lightboxIndex - 1].id);
        } else if (e.key === 'ArrowRight' && lightboxIndex < secretPhotos.length - 1) {
          setLightboxPhotoId(secretPhotos[lightboxIndex + 1].id);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        onPrevDay();
      } else if (e.key === 'ArrowRight') {
        onNextDay();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onPrevDay, onNextDay, lightboxPhotoId, lightboxIndex, secretPhotos]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setPhotoError(null);
    setIsProcessingPhotos(true);
    try {
      const compressed: string[] = [];
      for (const file of Array.from(files)) {
        const dataUrl = await compressHandwrittenPhoto(file);
        compressed.push(dataUrl);
      }
      onAddSecretPhotos(compressed);
    } catch (err) {
      setPhotoError(
        err instanceof Error
          ? err.message
          : 'Не удалось прикрепить фотографию. Попробуйте другой файл.'
      );
    } finally {
      setIsProcessingPhotos(false);
      e.target.value = '';
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
      touchStartRef.current = null;
      return;
    }
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) {
        onNextDay();
      } else {
        onPrevDay();
      }
    }
  };

  const animationClass =
    pageDirection === 'next'
      ? 'animate-page-next'
      : pageDirection === 'prev'
        ? 'animate-page-prev'
        : 'animate-page-fade';

  return (
    <div onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
      <DayHeader
        currentDate={currentDate}
        effectiveToday={effectiveToday}
        onPrevDay={onPrevDay}
        onNextDay={onNextDay}
        onGoToday={onGoToday}
        onOpenCalendar={onOpenCalendar}
        onOpenWelcome={onOpenWelcome}
      />

      <div key={currentDate} className={`mt-8 space-y-7 sm:space-y-9 ${animationClass}`}>
        {/* 1. Утреннее вдохновение */}
        <section
          aria-labelledby="inspiration-heading"
          className="py-2 sm:py-3"
        >
          <div className="flex items-center justify-between gap-4">
            <h2
              id="inspiration-heading"
              className="text-xs tracking-[0.14em] uppercase text-[var(--diary-ink-muted)] font-medium"
            >
              Утреннее вдохновение
            </h2>
            <button
              type="button"
              onClick={onTogglePhraseFavorite}
              aria-label={
                dayEntry.phraseFavorite
                  ? 'Убрать утреннюю фразу из избранного'
                  : 'Сохранить утреннюю фразу в избранное'
              }
              title={dayEntry.phraseFavorite ? 'В избранном' : 'Сохранить фразу в избранное'}
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl transition-colors ${
                dayEntry.phraseFavorite
                  ? 'text-[var(--diary-accent)]'
                  : 'text-[var(--diary-ink-soft)] hover:text-[var(--diary-accent)]'
              }`}
            >
              <Heart
                className="h-4 w-4"
                fill={dayEntry.phraseFavorite ? 'var(--diary-tint-b-solid)' : 'none'}
              />
            </button>
          </div>
          <blockquote className="mt-3 font-display text-2xl sm:text-[30px] italic font-normal leading-[1.35] text-[var(--diary-ink)] max-w-2xl text-balance">
            «{morningPhrase}»
          </blockquote>
        </section>

        <div className="h-px bg-[var(--diary-border)]" />

        {/* 2. Мои дела */}
        <TasksBlock
          dateKey={currentDate}
          tasks={dayEntry.tasks}
          onAddTask={onAddTask}
          onUpdateTask={onUpdateTask}
          onDeleteTask={onDeleteTask}
          onMoveOrder={onMoveTaskOrder}
          onTransferTask={onTransferTask}
          onTransferAllIncomplete={onTransferAllIncomplete}
        />

        {/* 3. Сегодня день рождения у… */}
        <TodayBirthdaysBlock
          currentDate={currentDate}
          birthdays={birthdays}
          onAddBirthday={onAddBirthday}
          onToggleCongratulated={onToggleBirthdayCongratulated}
          onUpdateBirthdayNote={onUpdateBirthdayNote}
          onDeleteBirthday={onDeleteBirthday}
          onOpenBirthdaysSection={onOpenBirthdaysSection}
        />

        {/* 4. Мысль моего дня */}
        <section
          aria-labelledby="thought-heading"
          className="rounded-2xl bg-[var(--diary-tint-b)] border border-[var(--diary-tint-b-border)] p-5 sm:p-7"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="thought-heading" className="font-display text-2xl sm:text-[26px] font-medium text-[var(--diary-ink)]">
              Мысль моего дня
            </h2>

            <div className="flex items-center gap-1">
              {dayEntry.thought.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmClearThought(true)}
                  aria-label="Очистить мысль дня"
                  title="Очистить запись"
                  className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)] transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onToggleThoughtFavorite}
                aria-label={
                  dayEntry.thoughtFavorite
                    ? 'Убрать мысль из избранного'
                    : 'Добавить мысль в избранное'
                }
                title={dayEntry.thoughtFavorite ? 'В избранном' : 'В избранное'}
                className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors ${
                  dayEntry.thoughtFavorite
                    ? 'text-[var(--diary-accent)]'
                    : 'text-[var(--diary-ink-soft)] hover:text-[var(--diary-accent)]'
                }`}
              >
                <Heart
                  className="h-5 w-5"
                  fill={dayEntry.thoughtFavorite ? 'var(--diary-tint-b-solid)' : 'none'}
                  stroke={dayEntry.thoughtFavorite ? 'var(--diary-ink)' : 'currentColor'}
                />
              </button>
            </div>
          </div>

          <textarea
            ref={thoughtTextareaRef}
            value={dayEntry.thought}
            onChange={(e) => onSetThought(e.target.value)}
            placeholder="Что сегодня откликнулось в моей душе?"
            rows={4}
            className="mt-3 w-full resize-none rounded-xl border border-[var(--diary-tint-b-border)] bg-[var(--diary-card)] px-4 py-3.5 text-[15px] leading-relaxed text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)] transition-colors"
          />
          {dayEntry.thoughtFavorite && (
            <p className="mt-2 text-xs text-[var(--diary-ink-muted)]">
              Сохранено в избранном
            </p>
          )}
        </section>

        {/* 5. Сокровенное и невысказанное */}
        <section
          aria-labelledby="secret-heading"
          className="rounded-2xl bg-[var(--diary-tint-c)] border border-[var(--diary-tint-c-border)] p-5 sm:p-7"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="secret-heading" className="font-display text-2xl sm:text-[26px] font-medium text-[var(--diary-ink)]">
              Сокровенное и невысказанное
            </h2>

            {(dayEntry.secretNote ?? '').trim().length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClearSecret(true)}
                aria-label="Очистить запись «Сокровенное и невысказанное»"
                title="Очистить запись"
                className="min-h-[44px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)] transition-colors"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          <textarea
            ref={secretTextareaRef}
            value={dayEntry.secretNote ?? ''}
            onChange={(e) => onSetSecretNote(e.target.value)}
            placeholder="Здесь можно быть собой. Пиши всё, что просится наружу. Без правил, без оценок, без необходимости что-либо объяснять…"
            rows={4}
            className="mt-3 w-full resize-none rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] px-4 py-3.5 text-[15px] leading-relaxed text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)] transition-colors"
          />

          {/* Handwritten pages photo attachment */}
          <div className="mt-4 pt-4 border-t border-[var(--diary-border)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                disabled={isProcessingPhotos}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--diary-ink)] hover:bg-[var(--diary-soft)] transition-colors disabled:opacity-50"
              >
                <Camera className="h-4 w-4 text-[var(--diary-accent)] shrink-0" />
                <span>
                  {isProcessingPhotos
                    ? 'Сохраняем фото…'
                    : 'Прикрепить фото рукописной страницы'}
                </span>
              </button>

              {secretPhotos.length > 0 && (
                <span className="text-xs text-[var(--diary-ink-muted)] tabular-nums">
                  Страниц: {secretPhotos.length}
                </span>
              )}
            </div>

            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoSelect}
              className="hidden"
            />

            {photoError && (
              <p className="mt-2.5 text-xs sm:text-sm text-[var(--diary-ink)] bg-[var(--diary-accent-soft)] border border-[var(--diary-border)] rounded-xl px-3.5 py-2">
                {photoError}
              </p>
            )}

            {secretPhotos.length > 0 && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {secretPhotos.map((photo, index) => (
                  <div
                    key={photo.id}
                    className="group rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] overflow-hidden"
                  >
                    <div className="relative aspect-[3/4] bg-[var(--diary-soft)]">
                      <button
                        type="button"
                        onClick={() => setLightboxPhotoId(photo.id)}
                        className="w-full h-full block focus:outline-none"
                        aria-label={`Открыть фото рукописной страницы ${index + 1}`}
                      >
                        <img
                          src={photo.dataUrl}
                          alt={photo.caption || `Рукописная страница ${index + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeletePhotoId(photo.id)}
                        aria-label="Удалить фото страницы"
                        title="Удалить фото"
                        className="absolute top-2 right-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-[var(--diary-card)]/90 border border-[var(--diary-border)] text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)] hover:bg-white transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="p-2">
                      <input
                        type="text"
                        value={photo.caption ?? ''}
                        onChange={(e) => onUpdateSecretPhotoCaption(photo.id, e.target.value)}
                        placeholder={`Страница ${index + 1}`}
                        className="w-full rounded-lg bg-transparent px-2 py-1 text-xs text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:bg-[var(--diary-soft)] focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 6. Вечерняя благодарность */}
        <section
          aria-labelledby="gratitude-heading"
          className="rounded-2xl bg-[var(--diary-tint-d)] border border-[var(--diary-tint-d-border)] p-5 sm:p-7"
        >
          <div className="pb-4 border-b border-[var(--diary-border)]">
            <h2 id="gratitude-heading" className="font-display text-2xl sm:text-[26px] font-medium text-[var(--diary-ink)]">
              Благодарю этот день за…
            </h2>
          </div>

          <div className="mt-5 space-y-4">
            {dayEntry.gratitudes.map((item, index) => (
              <div key={item.id} className="group">
                <div className="flex items-start gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor={`gratitude-${item.id}`}
                      className="block text-xs text-[var(--diary-ink-muted)] mb-1.5"
                    >
                      {item.prompt || `Благодарность ${index + 1}`}
                    </label>
                    <textarea
                      id={`gratitude-${item.id}`}
                      value={item.text}
                      onChange={(e) => onSetGratitudeText(item.id, e.target.value)}
                      placeholder="Напишите несколько тёплых слов по желанию…"
                      rows={2}
                      className="w-full resize-y rounded-xl border border-[var(--diary-tint-d-border)] bg-[var(--diary-card)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--diary-ink)] placeholder:text-[var(--diary-ink-soft)] focus:outline-none focus:border-[var(--diary-accent)] transition-colors"
                    />
                  </div>
                  {(index >= 3 || item.text.trim().length > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (item.text.trim().length > 0) {
                          setConfirmRemoveGratitudeId(item.id);
                        } else {
                          onRemoveGratitudeField(item.id);
                        }
                      }}
                      aria-label="Удалить поле благодарности"
                      title={index < 3 ? 'Очистить поле' : 'Удалить поле'}
                      className="mt-6 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--diary-ink-soft)] hover:text-[var(--diary-ink)] transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onAddGratitudeField}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--diary-tint-d-border)] bg-[var(--diary-card)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--diary-ink)] hover:bg-[var(--diary-soft)] transition-colors"
          >
            <Plus className="h-4 w-4 text-[var(--diary-accent)]" />
            <span>Добавить ещё благодарность</span>
          </button>
        </section>

        {/* Closing signature butterfly + daily intriguing hook */}
        <div className="pt-4 pb-2">
          <div className="rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-border)] px-6 py-6 text-center">
            <div className="flex justify-center">
              <ButterflyLogo size={34} className="opacity-95" />
            </div>
            <p className="mt-3 font-display text-xl sm:text-[22px] italic leading-snug text-[var(--diary-ink)] max-w-lg mx-auto text-balance">
              {getClosingHookForDate(currentDate)}
            </p>
            {currentDate !== LAST_DAY_2027 && (
              <button
                type="button"
                onClick={onNextDay}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--diary-accent)] hover:text-[var(--diary-accent-hover)] underline underline-offset-4 transition-colors"
              >
                <span>Страница {getDayOfYear2027(currentDate) + 1} уже ждёт впереди</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClearThought}
        title="Очистить мысль дня?"
        description="Текст размышления за этот день будет удалён."
        confirmLabel="Очистить"
        onCancel={() => setConfirmClearThought(false)}
        onConfirm={() => {
          onSetThought('');
          setConfirmClearThought(false);
        }}
      />

      <ConfirmDialog
        open={confirmClearSecret}
        title="Очистить «Сокровенное и невысказанное»?"
        description="Эта личная запись за выбранный день будет удалена."
        confirmLabel="Очистить"
        onCancel={() => setConfirmClearSecret(false)}
        onConfirm={() => {
          onSetSecretNote('');
          setConfirmClearSecret(false);
        }}
      />

      <ConfirmDialog
        open={confirmDeletePhotoId !== null}
        title="Удалить фото страницы?"
        description="Прикреплённая фотография будет удалена со страницы этого дня."
        onCancel={() => setConfirmDeletePhotoId(null)}
        onConfirm={() => {
          if (confirmDeletePhotoId) {
            if (lightboxPhotoId === confirmDeletePhotoId) {
              setLightboxPhotoId(null);
            }
            onDeleteSecretPhoto(confirmDeletePhotoId);
          }
          setConfirmDeletePhotoId(null);
        }}
      />

      {/* Fullscreen lightbox for reading handwritten pages */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-[#2C1E1A]/85 backdrop-blur-sm flex flex-col justify-between p-4 sm:p-6 animate-page-fade"
          role="dialog"
          aria-modal="true"
          aria-label="Просмотр рукописной страницы"
          onClick={() => setLightboxPhotoId(null)}
        >
          <div
            className="flex items-center justify-between gap-4 text-[#FAF7F2]"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-sm font-medium truncate">
              {lightboxPhoto.caption || `Рукописная страница ${lightboxIndex + 1} из ${secretPhotos.length}`}
            </span>
            <button
              type="button"
              onClick={() => setLightboxPhotoId(null)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-[#FAF7F2] transition-colors"
              aria-label="Закрыть просмотр"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div
            className="relative flex-1 flex items-center justify-center my-3 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {lightboxIndex > 0 && (
              <button
                type="button"
                onClick={() => setLightboxPhotoId(secretPhotos[lightboxIndex - 1].id)}
                aria-label="Предыдущая страница"
                className="absolute left-1 sm:left-3 z-10 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#FAF7F2]/85 text-[#4B3832] hover:bg-white transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <img
              src={lightboxPhoto.dataUrl}
              alt={lightboxPhoto.caption || 'Рукописная страница'}
              referrerPolicy="no-referrer"
              className="max-h-[78dvh] max-w-full rounded-xl object-contain"
            />

            {lightboxIndex < secretPhotos.length - 1 && (
              <button
                type="button"
                onClick={() => setLightboxPhotoId(secretPhotos[lightboxIndex + 1].id)}
                aria-label="Следующая страница"
                className="absolute right-1 sm:right-3 z-10 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#FAF7F2]/85 text-[#4B3832] hover:bg-white transition-colors"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>

          <div
            className="max-w-md w-full mx-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              value={lightboxPhoto.caption ?? ''}
              onChange={(e) => onUpdateSecretPhotoCaption(lightboxPhoto.id, e.target.value)}
              placeholder="Добавить подпись к странице…"
              className="w-full min-h-[42px] rounded-xl bg-white/12 border border-white/20 px-4 py-2 text-sm text-[#FAF7F2] placeholder:text-[#FAF7F2]/55 focus:outline-none focus:bg-white/18"
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmRemoveGratitudeId !== null}
        title="Удалить благодарность?"
        description="Эта запись благодарности будет удалена."
        onCancel={() => setConfirmRemoveGratitudeId(null)}
        onConfirm={() => {
          if (confirmRemoveGratitudeId) {
            onRemoveGratitudeField(confirmRemoveGratitudeId);
          }
          setConfirmRemoveGratitudeId(null);
        }}
      />
    </div>
  );
};
