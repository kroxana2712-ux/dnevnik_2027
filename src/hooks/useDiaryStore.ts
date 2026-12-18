import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BirthdayEntry,
  DateKey2027,
  DayEntry,
  DiaryBackupPayload,
  DreamItem,
  GratitudeItem,
  MediaItem,
  MediaType,
  SecretPhoto,
  TaskItem,
} from '../types/diary';
import {
  createDefaultGratitudes,
  createEmptyDayEntry,
  DEFAULT_GRATITUDE_PROMPTS,
  generateId,
  isDayEntryMeaningful,
  loadDiaryState,
  PersistedDiaryState,
  saveDiaryStateToIDB,
  writeLocalMirrorSync,
} from '../storage/diaryStorage';

export function useDiaryStore() {
  const [state, setState] = useState<PersistedDiaryState>({
    days: {},
    birthdays: [],
    mediaItems: [],
    dreams: [],
    updatedAt: '',
  });
  const [isLoaded, setIsLoaded] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    let mounted = true;
    loadDiaryState().then((loaded) => {
      if (mounted) {
        stateRef.current = loaded;
        setState(loaded);
        setIsLoaded(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const commitState = useCallback(
    (updater: (prev: PersistedDiaryState) => PersistedDiaryState) => {
      const next = updater(stateRef.current);
      const withTimestamp: PersistedDiaryState = {
        ...next,
        updatedAt: new Date().toISOString(),
      };
      stateRef.current = withTimestamp;
      writeLocalMirrorSync(withTimestamp);
      void saveDiaryStateToIDB(withTimestamp);
      setState(withTimestamp);
    },
    []
  );

  const getDayEntry = useCallback(
    (date: DateKey2027): DayEntry => {
      return state.days[date] ?? createEmptyDayEntry(date);
    },
    [state.days]
  );

  const updateDayEntry = useCallback(
    (date: DateKey2027, updater: (current: DayEntry) => DayEntry) => {
      commitState((prev) => {
        const existing = prev.days[date] ?? createEmptyDayEntry(date);
        const updated = {
          ...updater(existing),
          date,
          updatedAt: new Date().toISOString(),
        };
        const nextDays = { ...prev.days };
        if (isDayEntryMeaningful(updated)) {
          nextDays[date] = updated;
        } else {
          delete nextDays[date];
        }
        return {
          ...prev,
          days: nextDays,
        };
      });
    },
    [commitState]
  );

  // Tasks
  const addTask = useCallback(
    (date: DateKey2027, text: string, time?: string, important = false) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      updateDayEntry(date, (day) => {
        const maxOrder = day.tasks.reduce((max, t) => Math.max(max, t.order), -1);
        const newTask: TaskItem = {
          id: generateId('task'),
          text: trimmed,
          time: time?.trim() ? time.trim() : undefined,
          completed: false,
          important,
          order: maxOrder + 1,
          createdAt: new Date().toISOString(),
        };
        return { ...day, tasks: [...day.tasks, newTask] };
      });
    },
    [updateDayEntry]
  );

  const updateTask = useCallback(
    (date: DateKey2027, taskId: string, patch: Partial<Pick<TaskItem, 'text' | 'time' | 'completed' | 'important'>>) => {
      updateDayEntry(date, (day) => ({
        ...day,
        tasks: day.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
      }));
    },
    [updateDayEntry]
  );

  const deleteTask = useCallback(
    (date: DateKey2027, taskId: string) => {
      updateDayEntry(date, (day) => ({
        ...day,
        tasks: day.tasks.filter((t) => t.id !== taskId),
      }));
    },
    [updateDayEntry]
  );

  const moveTaskOrder = useCallback(
    (date: DateKey2027, taskId: string, direction: 'up' | 'down') => {
      updateDayEntry(date, (day) => {
        const sorted = [...day.tasks].sort((a, b) => a.order - b.order);
        const index = sorted.findIndex((t) => t.id === taskId);
        if (index === -1) return day;
        const targetIndex = direction === 'up' ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= sorted.length) return day;
        const copy = [...sorted];
        const [item] = copy.splice(index, 1);
        copy.splice(targetIndex, 0, item);
        return {
          ...day,
          tasks: copy.map((t, idx) => ({ ...t, order: idx })),
        };
      });
    },
    [updateDayEntry]
  );

  const transferTaskToDate = useCallback(
    (fromDate: DateKey2027, taskId: string, toDate: DateKey2027) => {
      if (fromDate === toDate) return;
      commitState((prev) => {
        const sourceDay = prev.days[fromDate] ?? createEmptyDayEntry(fromDate);
        const task = sourceDay.tasks.find((t) => t.id === taskId);
        if (!task) return prev;

        const nextSourceTasks = sourceDay.tasks.filter((t) => t.id !== taskId);
        const updatedSource: DayEntry = {
          ...sourceDay,
          tasks: nextSourceTasks,
          updatedAt: new Date().toISOString(),
        };

        const targetDay = prev.days[toDate] ?? createEmptyDayEntry(toDate);
        const maxOrder = targetDay.tasks.reduce((max, t) => Math.max(max, t.order), -1);
        const movedTask: TaskItem = {
          ...task,
          order: maxOrder + 1,
        };
        const updatedTarget: DayEntry = {
          ...targetDay,
          tasks: [...targetDay.tasks, movedTask],
          updatedAt: new Date().toISOString(),
        };

        const nextDays = { ...prev.days };
        if (isDayEntryMeaningful(updatedSource)) {
          nextDays[fromDate] = updatedSource;
        } else {
          delete nextDays[fromDate];
        }
        nextDays[toDate] = updatedTarget;

        return { ...prev, days: nextDays };
      });
    },
    [commitState]
  );

  const transferIncompleteTasksToDate = useCallback(
    (fromDate: DateKey2027, toDate: DateKey2027): number => {
      if (fromDate === toDate) return 0;
      let movedCount = 0;
      commitState((prev) => {
        const sourceDay = prev.days[fromDate] ?? createEmptyDayEntry(fromDate);
        const incomplete = sourceDay.tasks
          .filter((t) => !t.completed)
          .sort((a, b) => a.order - b.order);
        if (incomplete.length === 0) return prev;
        movedCount = incomplete.length;

        const remaining = sourceDay.tasks.filter((t) => t.completed);
        const updatedSource: DayEntry = {
          ...sourceDay,
          tasks: remaining,
          updatedAt: new Date().toISOString(),
        };

        const targetDay = prev.days[toDate] ?? createEmptyDayEntry(toDate);
        let maxOrder = targetDay.tasks.reduce((max, t) => Math.max(max, t.order), -1);
        const appended = incomplete.map((t) => {
          maxOrder += 1;
          return { ...t, order: maxOrder };
        });

        const updatedTarget: DayEntry = {
          ...targetDay,
          tasks: [...targetDay.tasks, ...appended],
          updatedAt: new Date().toISOString(),
        };

        const nextDays = { ...prev.days };
        if (isDayEntryMeaningful(updatedSource)) {
          nextDays[fromDate] = updatedSource;
        } else {
          delete nextDays[fromDate];
        }
        nextDays[toDate] = updatedTarget;

        return { ...prev, days: nextDays };
      });
      return movedCount;
    },
    [commitState]
  );

  // Thoughts
  const setThought = useCallback(
    (date: DateKey2027, thought: string) => {
      updateDayEntry(date, (day) => ({
        ...day,
        thought,
        thoughtFavorite: thought.trim().length === 0 ? false : day.thoughtFavorite,
      }));
    },
    [updateDayEntry]
  );

  const toggleThoughtFavorite = useCallback(
    (date: DateKey2027) => {
      updateDayEntry(date, (day) => ({
        ...day,
        thoughtFavorite: !day.thoughtFavorite,
      }));
    },
    [updateDayEntry]
  );

  const togglePhraseFavorite = useCallback(
    (date: DateKey2027) => {
      updateDayEntry(date, (day) => ({
        ...day,
        phraseFavorite: !day.phraseFavorite,
      }));
    },
    [updateDayEntry]
  );

  const setSecretNote = useCallback(
    (date: DateKey2027, secretNote: string) => {
      updateDayEntry(date, (day) => ({
        ...day,
        secretNote,
      }));
    },
    [updateDayEntry]
  );

  const addSecretPhotos = useCallback(
    (date: DateKey2027, dataUrls: string[]) => {
      if (dataUrls.length === 0) return;
      updateDayEntry(date, (day) => {
        const current = day.secretPhotos ?? [];
        const appended: SecretPhoto[] = dataUrls.map((dataUrl) => ({
          id: generateId('photo'),
          dataUrl,
          createdAt: new Date().toISOString(),
        }));
        return {
          ...day,
          secretPhotos: [...current, ...appended],
        };
      });
    },
    [updateDayEntry]
  );

  const updateSecretPhotoCaption = useCallback(
    (date: DateKey2027, photoId: string, caption: string) => {
      updateDayEntry(date, (day) => ({
        ...day,
        secretPhotos: (day.secretPhotos ?? []).map((p) =>
          p.id === photoId ? { ...p, caption } : p
        ),
      }));
    },
    [updateDayEntry]
  );

  const deleteSecretPhoto = useCallback(
    (date: DateKey2027, photoId: string) => {
      updateDayEntry(date, (day) => ({
        ...day,
        secretPhotos: (day.secretPhotos ?? []).filter((p) => p.id !== photoId),
      }));
    },
    [updateDayEntry]
  );

  // Gratitudes
  const setGratitudeText = useCallback(
    (date: DateKey2027, gratitudeId: string, text: string) => {
      updateDayEntry(date, (day) => {
        const current = day.gratitudes.length > 0 ? day.gratitudes : createDefaultGratitudes();
        return {
          ...day,
          gratitudes: current.map((g) => (g.id === gratitudeId ? { ...g, text } : g)),
        };
      });
    },
    [updateDayEntry]
  );

  const addGratitudeField = useCallback(
    (date: DateKey2027) => {
      updateDayEntry(date, (day) => {
        const current = day.gratitudes.length > 0 ? day.gratitudes : createDefaultGratitudes();
        const extra: GratitudeItem = {
          id: generateId('grat'),
          text: '',
          prompt: 'Ещё один тёплый момент этого дня…',
        };
        return {
          ...day,
          gratitudes: [...current, extra],
        };
      });
    },
    [updateDayEntry]
  );

  const removeGratitudeField = useCallback(
    (date: DateKey2027, gratitudeId: string) => {
      updateDayEntry(date, (day) => {
        const current = day.gratitudes.length > 0 ? day.gratitudes : createDefaultGratitudes();
        if (current.length <= DEFAULT_GRATITUDE_PROMPTS.length) {
          // For initial 3 prompts, clear text rather than deleting the prompt slot
          return {
            ...day,
            gratitudes: current.map((g) => (g.id === gratitudeId ? { ...g, text: '' } : g)),
          };
        }
        return {
          ...day,
          gratitudes: current.filter((g) => g.id !== gratitudeId),
        };
      });
    },
    [updateDayEntry]
  );

  // Birthdays
  const addBirthday = useCallback(
    (input: { name: string; month: number; day: number; note: string }) => {
      const name = input.name.trim();
      if (!name) return;
      commitState((prev) => ({
        ...prev,
        birthdays: [
          ...prev.birthdays,
          {
            id: generateId('bday'),
            name,
            month: input.month,
            day: input.day,
            note: input.note.trim(),
            congratulated2027: false,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
    },
    [commitState]
  );

  const updateBirthday = useCallback(
    (
      id: string,
      patch: Partial<Pick<BirthdayEntry, 'name' | 'month' | 'day' | 'note' | 'congratulated2027'>>
    ) => {
      commitState((prev) => ({
        ...prev,
        birthdays: prev.birthdays.map((b) => (b.id === id ? { ...b, ...patch } : b)),
      }));
    },
    [commitState]
  );

  const deleteBirthday = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        birthdays: prev.birthdays.filter((b) => b.id !== id),
      }));
    },
    [commitState]
  );

  // Media Library (Movies & Books)
  const addMediaItem = useCallback(
    (input: { type: MediaType; title: string; creator: string; note: string }) => {
      const title = input.title.trim();
      if (!title) return;
      commitState((prev) => ({
        ...prev,
        mediaItems: [
          {
            id: generateId('media'),
            type: input.type,
            title,
            creator: input.creator.trim(),
            note: input.note.trim(),
            completed: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.mediaItems,
        ],
      }));
    },
    [commitState]
  );

  const updateMediaItem = useCallback(
    (
      id: string,
      patch: Partial<Pick<MediaItem, 'type' | 'title' | 'creator' | 'note' | 'completed'>>
    ) => {
      commitState((prev) => ({
        ...prev,
        mediaItems: prev.mediaItems.map((m) => {
          if (m.id !== id) return m;
          const nextCompleted =
            patch.completed !== undefined ? patch.completed : m.completed;
          return {
            ...m,
            ...patch,
            completedAt:
              patch.completed !== undefined
                ? nextCompleted
                  ? new Date().toISOString()
                  : undefined
                : m.completedAt,
          };
        }),
      }));
    },
    [commitState]
  );

  const deleteMediaItem = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        mediaItems: prev.mediaItems.filter((m) => m.id !== id),
      }));
    },
    [commitState]
  );

  // Dreams
  const addDream = useCallback(
    (input: { title: string; note: string }) => {
      const title = input.title.trim();
      if (!title) return;
      commitState((prev) => ({
        ...prev,
        dreams: [
          {
            id: generateId('dream'),
            title,
            note: input.note.trim(),
            fulfilled: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.dreams,
        ],
      }));
    },
    [commitState]
  );

  const updateDream = useCallback(
    (
      id: string,
      patch: Partial<Pick<DreamItem, 'title' | 'note' | 'fulfilled'>>
    ) => {
      commitState((prev) => ({
        ...prev,
        dreams: prev.dreams.map((d) => {
          if (d.id !== id) return d;
          const nextFulfilled =
            patch.fulfilled !== undefined ? patch.fulfilled : d.fulfilled;
          return {
            ...d,
            ...patch,
            fulfilledAt:
              patch.fulfilled !== undefined
                ? nextFulfilled
                  ? new Date().toISOString()
                  : undefined
                : d.fulfilledAt,
          };
        }),
      }));
    },
    [commitState]
  );

  const deleteDream = useCallback(
    (id: string) => {
      commitState((prev) => ({
        ...prev,
        dreams: prev.dreams.filter((d) => d.id !== id),
      }));
    },
    [commitState]
  );

  // Restore / Reset
  const restoreFromBackup = useCallback(
    (payload: DiaryBackupPayload, mode: 'replace' | 'merge') => {
      commitState((prev) => {
        const incomingMedia = Array.isArray(payload.mediaItems) ? payload.mediaItems : [];
        const incomingDreams = Array.isArray(payload.dreams) ? payload.dreams : [];

        if (mode === 'replace') {
          return {
            days: payload.days,
            birthdays: payload.birthdays,
            mediaItems: incomingMedia,
            dreams: incomingDreams,
            updatedAt: new Date().toISOString(),
          };
        }

        // Merge mode: combine non-conflicting and enrich existing days
        const mergedDays: Record<DateKey2027, DayEntry> = { ...prev.days };
        for (const [dateKey, incomingDay] of Object.entries(payload.days)) {
          const existing = mergedDays[dateKey];
          if (!existing) {
            mergedDays[dateKey] = incomingDay;
          } else {
            const existingTaskIds = new Set(existing.tasks.map((t) => t.id));
            const mergedTasks = [
              ...existing.tasks,
              ...incomingDay.tasks.filter((t) => !existingTaskIds.has(t.id)),
            ];

            const mergedThought =
              existing.thought.trim().length > 0
                ? incomingDay.thought.trim().length > 0 && incomingDay.thought !== existing.thought
                  ? `${existing.thought}\n\n${incomingDay.thought}`
                  : existing.thought
                : incomingDay.thought;

            const existingGratMap = new Map(existing.gratitudes.map((g) => [g.id, g]));
            for (const g of incomingDay.gratitudes) {
              const cur = existingGratMap.get(g.id);
              if (!cur) {
                existingGratMap.set(g.id, g);
              } else if (!cur.text.trim() && g.text.trim()) {
                existingGratMap.set(g.id, { ...cur, text: g.text });
              }
            }

            const existingSecret = existing.secretNote ?? '';
            const incomingSecret = incomingDay.secretNote ?? '';
            const mergedSecret =
              existingSecret.trim().length > 0
                ? incomingSecret.trim().length > 0 && incomingSecret !== existingSecret
                  ? `${existingSecret}\n\n${incomingSecret}`
                  : existingSecret
                : incomingSecret;

            const existingPhotos = existing.secretPhotos ?? [];
            const existingPhotoIds = new Set(existingPhotos.map((p) => p.id));
            const mergedPhotos = [
              ...existingPhotos,
              ...(incomingDay.secretPhotos ?? []).filter((p) => !existingPhotoIds.has(p.id)),
            ];

            mergedDays[dateKey] = {
              date: dateKey,
              tasks: mergedTasks,
              thought: mergedThought,
              thoughtFavorite: existing.thoughtFavorite || incomingDay.thoughtFavorite,
              phraseFavorite: existing.phraseFavorite || incomingDay.phraseFavorite,
              secretNote: mergedSecret,
              secretPhotos: mergedPhotos,
              gratitudes: Array.from(existingGratMap.values()),
              updatedAt: new Date().toISOString(),
            };
          }
        }

        const existingBdayMap = new Map(
          prev.birthdays.map((b) => [`${b.name.toLowerCase()}|${b.month}|${b.day}`, b])
        );
        for (const b of payload.birthdays) {
          const sig = `${b.name.toLowerCase()}|${b.month}|${b.day}`;
          if (!existingBdayMap.has(sig)) {
            existingBdayMap.set(sig, b);
          }
        }

        const existingMediaMap = new Map(
          prev.mediaItems.map((m) => [`${m.type}|${m.title.toLowerCase()}`, m])
        );
        for (const m of incomingMedia) {
          const sig = `${m.type}|${m.title.toLowerCase()}`;
          if (!existingMediaMap.has(sig)) {
            existingMediaMap.set(sig, m);
          }
        }

        const existingDreamMap = new Map(
          prev.dreams.map((d) => [d.title.toLowerCase(), d])
        );
        for (const d of incomingDreams) {
          const sig = d.title.toLowerCase();
          if (!existingDreamMap.has(sig)) {
            existingDreamMap.set(sig, d);
          }
        }

        return {
          days: mergedDays,
          birthdays: Array.from(existingBdayMap.values()),
          mediaItems: Array.from(existingMediaMap.values()),
          dreams: Array.from(existingDreamMap.values()),
          updatedAt: new Date().toISOString(),
        };
      });
    },
    [commitState]
  );

  const clearAllDiaryData = useCallback(() => {
    try {
      sessionStorage.removeItem('kod_ok_2027_media_draft_v1');
    } catch {
      // Ignore
    }
    commitState(() => ({
      days: {},
      birthdays: [],
      mediaItems: [],
      dreams: [],
      updatedAt: new Date().toISOString(),
    }));
  }, [commitState]);

  return {
    state,
    isLoaded,
    getDayEntry,
    addTask,
    updateTask,
    deleteTask,
    moveTaskOrder,
    transferTaskToDate,
    transferIncompleteTasksToDate,
    setThought,
    toggleThoughtFavorite,
    togglePhraseFavorite,
    setSecretNote,
    addSecretPhotos,
    updateSecretPhotoCaption,
    deleteSecretPhoto,
    setGratitudeText,
    addGratitudeField,
    removeGratitudeField,
    addBirthday,
    updateBirthday,
    deleteBirthday,
    addMediaItem,
    updateMediaItem,
    deleteMediaItem,
    addDream,
    updateDream,
    deleteDream,
    restoreFromBackup,
    clearAllDiaryData,
  };
}
