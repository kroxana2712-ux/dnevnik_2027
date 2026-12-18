import {
  BirthdayEntry,
  DateKey2027,
  DayEntry,
  DiaryBackupPayload,
  DreamItem,
  GratitudeItem,
  MediaItem,
  SecretPhoto,
} from '../types/diary';
import { isValidDateKey2027 } from '../utils/dates2027';

const DB_NAME = 'kod_ok_diary_2027_db';
const DB_VERSION = 1;
const STORE_STATE = 'diary_state';
const STATE_KEY = 'root_v1';

// Dedicated localStorage keys so large photos never block saving mediaItems, dreams, birthdays, or text days
const LOCAL_MIRROR_KEY = 'kod_ok_diary_2027_mirror_v1';
const LOCAL_MEDIA_KEY = 'kod_ok_2027_media_v1';
const LOCAL_DREAMS_KEY = 'kod_ok_2027_dreams_v1';
const LOCAL_BIRTHDAYS_KEY = 'kod_ok_2027_birthdays_v1';
const LOCAL_DAYS_LITE_KEY = 'kod_ok_2027_days_lite_v1';
const LOCAL_UPDATED_AT_KEY = 'kod_ok_2027_updated_at_v1';

export const DEFAULT_GRATITUDE_PROMPTS = [
  'Что сегодня принесло мне радость?',
  'Какой момент хочется сохранить?',
  'За что я благодарна себе, людям или жизни?',
] as const;

export interface PersistedDiaryState {
  days: Record<DateKey2027, DayEntry>;
  birthdays: BirthdayEntry[];
  mediaItems: MediaItem[];
  dreams: DreamItem[];
  updatedAt: string;
}

export function createDefaultGratitudes(): GratitudeItem[] {
  return DEFAULT_GRATITUDE_PROMPTS.map((prompt, index) => ({
    id: `grat-default-${index + 1}`,
    text: '',
    prompt,
  }));
}

export function createEmptyDayEntry(date: DateKey2027): DayEntry {
  return {
    date,
    tasks: [],
    thought: '',
    thoughtFavorite: false,
    phraseFavorite: false,
    secretNote: '',
    secretPhotos: [],
    gratitudes: createDefaultGratitudes(),
    updatedAt: '',
  };
}

export function isDayEntryMeaningful(entry: DayEntry | undefined): boolean {
  if (!entry) return false;
  if (entry.tasks.length > 0) return true;
  if (entry.thought.trim().length > 0) return true;
  if (entry.secretNote && entry.secretNote.trim().length > 0) return true;
  if (entry.secretPhotos && entry.secretPhotos.length > 0) return true;
  if (entry.thoughtFavorite || entry.phraseFavorite) return true;
  if (entry.gratitudes.some((g) => g.text.trim().length > 0)) return true;
  if (entry.gratitudes.length > DEFAULT_GRATITUDE_PROMPTS.length) return true;
  return false;
}

function openDiaryDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
  });
}

function safeParseJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function readLocalMirror(): PersistedDiaryState | null {
  try {
    const updatedAtSplit = localStorage.getItem(LOCAL_UPDATED_AT_KEY);
    const hasSplitKeys =
      updatedAtSplit !== null ||
      localStorage.getItem(LOCAL_MEDIA_KEY) !== null ||
      localStorage.getItem(LOCAL_DREAMS_KEY) !== null ||
      localStorage.getItem(LOCAL_BIRTHDAYS_KEY) !== null ||
      localStorage.getItem(LOCAL_DAYS_LITE_KEY) !== null;

    const legacyRaw = localStorage.getItem(LOCAL_MIRROR_KEY);
    const legacy = legacyRaw ? (JSON.parse(legacyRaw) as Partial<PersistedDiaryState>) : null;

    if (hasSplitKeys) {
      const splitDays = safeParseJson<Record<DateKey2027, DayEntry>>(LOCAL_DAYS_LITE_KEY, {});
      const splitBirthdays = safeParseJson<BirthdayEntry[]>(LOCAL_BIRTHDAYS_KEY, []);
      const splitMedia = safeParseJson<MediaItem[]>(LOCAL_MEDIA_KEY, []);
      const splitDreams = safeParseJson<DreamItem[]>(LOCAL_DREAMS_KEY, []);

      // Restore photos from legacy mirror if present and splitDays lacks them
      if (legacy?.days) {
        for (const [dKey, lEntry] of Object.entries(legacy.days)) {
          if (lEntry?.secretPhotos?.length && splitDays[dKey] && !splitDays[dKey].secretPhotos?.length) {
            splitDays[dKey].secretPhotos = lEntry.secretPhotos;
          }
        }
      }

      return {
        days: splitDays,
        birthdays: Array.isArray(splitBirthdays) ? splitBirthdays : [],
        mediaItems: Array.isArray(splitMedia) ? splitMedia : [],
        dreams: Array.isArray(splitDreams) ? splitDreams : [],
        updatedAt: updatedAtSplit ?? '',
      };
    }

    if (legacy && typeof legacy === 'object' && legacy.days && Array.isArray(legacy.birthdays)) {
      return {
        days: legacy.days,
        birthdays: legacy.birthdays,
        mediaItems: Array.isArray(legacy.mediaItems) ? legacy.mediaItems : [],
        dreams: Array.isArray(legacy.dreams) ? legacy.dreams : [],
        updatedAt: typeof legacy.updatedAt === 'string' ? legacy.updatedAt : '',
      };
    }
  } catch {
    // Ignore corrupt local mirror
  }
  return null;
}

export function writeLocalMirrorSync(state: PersistedDiaryState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    // 1. Always persist lightweight collections in dedicated keys so they never get blocked by photo size
    localStorage.setItem(LOCAL_MEDIA_KEY, JSON.stringify(state.mediaItems));
    localStorage.setItem(LOCAL_DREAMS_KEY, JSON.stringify(state.dreams));
    localStorage.setItem(LOCAL_BIRTHDAYS_KEY, JSON.stringify(state.birthdays));

    const liteDays: Record<DateKey2027, DayEntry> = {};
    for (const [k, entry] of Object.entries(state.days)) {
      liteDays[k] = {
        ...entry,
        secretPhotos: [],
      };
    }
    localStorage.setItem(LOCAL_DAYS_LITE_KEY, JSON.stringify(liteDays));
    localStorage.setItem(LOCAL_UPDATED_AT_KEY, state.updatedAt);
  } catch {
    // Ignore localStorage failures in restricted modes
  }

  try {
    // 2. Also attempt full mirror (including photos when under quota)
    localStorage.setItem(LOCAL_MIRROR_KEY, JSON.stringify(state));
  } catch {
    // Quota exceeded due to photos; split keys + IndexedDB hold everything safely
  }
}

function normalizeState(s: Partial<PersistedDiaryState>): PersistedDiaryState {
  return {
    days: s.days ?? {},
    birthdays: Array.isArray(s.birthdays) ? s.birthdays : [],
    mediaItems: Array.isArray(s.mediaItems) ? s.mediaItems : [],
    dreams: Array.isArray(s.dreams) ? s.dreams : [],
    updatedAt: typeof s.updatedAt === 'string' ? s.updatedAt : '',
  };
}

export async function loadDiaryState(): Promise<PersistedDiaryState> {
  const mirror = readLocalMirror();
  try {
    const db = await openDiaryDB();
    const idbData = await new Promise<PersistedDiaryState | null>((resolve) => {
      const tx = db.transaction(STORE_STATE, 'readonly');
      const store = tx.objectStore(STORE_STATE);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve((req.result as PersistedDiaryState | undefined) ?? null);
      req.onerror = () => resolve(null);
    });
    db.close();

    if (idbData && mirror) {
      const normIdb = normalizeState(idbData);
      const normMirror = normalizeState(mirror);
      const idbTime = Date.parse(normIdb.updatedAt) || 0;
      const mirrorTime = Date.parse(normMirror.updatedAt) || 0;

      if (idbTime > mirrorTime) {
        return normIdb;
      }
      if (idbTime === mirrorTime && normIdb.updatedAt && normIdb.mediaItems.length >= normMirror.mediaItems.length) {
        return normIdb;
      }
      // Mirror is newer or ties with newer split collections; keep photos from IDB if mirror stripped them
      const mergedDays: Record<DateKey2027, DayEntry> = { ...normMirror.days };
      for (const [dKey, idbDay] of Object.entries(normIdb.days)) {
        if (idbDay.secretPhotos?.length) {
          if (mergedDays[dKey] && !mergedDays[dKey].secretPhotos?.length) {
            mergedDays[dKey] = {
              ...mergedDays[dKey],
              secretPhotos: idbDay.secretPhotos,
            };
          } else if (!mergedDays[dKey]) {
            mergedDays[dKey] = idbDay;
          }
        }
      }
      return {
        ...normMirror,
        days: mergedDays,
      };
    }
    if (idbData) return normalizeState(idbData);
    if (mirror) return normalizeState(mirror);
  } catch {
    if (mirror) return normalizeState(mirror);
  }

  return {
    days: {},
    birthdays: [],
    mediaItems: [],
    dreams: [],
    updatedAt: '',
  };
}

export async function saveDiaryStateToIDB(state: PersistedDiaryState): Promise<void> {
  writeLocalMirrorSync(state);
  try {
    const db = await openDiaryDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_STATE, 'readwrite');
      const store = tx.objectStore(STORE_STATE);
      store.put(state, STATE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IDB transaction error'));
      tx.onabort = () => reject(tx.error ?? new Error('IDB transaction aborted'));
    });
    db.close();
  } catch {
    // Dedicated localStorage keys already saved synchronously
  }
}

export function buildBackupPayload(state: PersistedDiaryState): DiaryBackupPayload {
  const cleanedDays: Record<DateKey2027, DayEntry> = {};
  for (const [dateKey, entry] of Object.entries(state.days)) {
    if (isDayEntryMeaningful(entry)) {
      cleanedDays[dateKey] = entry;
    }
  }
  return {
    app: 'KOD_OK_2027',
    version: 1,
    exportedAt: new Date().toISOString(),
    days: cleanedDays,
    birthdays: state.birthdays,
    mediaItems: state.mediaItems,
    dreams: state.dreams,
  };
}

export interface BackupInspection {
  payload: DiaryBackupPayload;
  daysCount: number;
  tasksCount: number;
  thoughtsCount: number;
  gratitudesCount: number;
  birthdaysCount: number;
  mediaCount: number;
  dreamsCount: number;
}

export function parseAndInspectBackup(rawJson: string): BackupInspection {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Файл не является корректным JSON-документом.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Некорректный формат резервной копии.');
  }

  const obj = parsed as Partial<DiaryBackupPayload>;
  if (obj.app !== 'KOD_OK_2027' || typeof obj.days !== 'object' || !Array.isArray(obj.birthdays)) {
    throw new Error('Этот файл не похож на резервную копию дневника «КОД • ОК 2027».');
  }

  const sanitizedDays: Record<DateKey2027, DayEntry> = {};
  let tasksCount = 0;
  let thoughtsCount = 0;
  let gratitudesCount = 0;

  for (const [key, rawEntry] of Object.entries(obj.days ?? {})) {
    if (!isValidDateKey2027(key) || !rawEntry || typeof rawEntry !== 'object') continue;
    const entry = rawEntry as Partial<DayEntry>;
    const tasks = Array.isArray(entry.tasks)
      ? entry.tasks
          .filter((t) => t && typeof t.text === 'string' && typeof t.id === 'string')
          .map((t, idx) => ({
            id: String(t.id),
            text: String(t.text),
            time: typeof t.time === 'string' ? t.time : undefined,
            completed: Boolean(t.completed),
            important: Boolean(t.important),
            order: typeof t.order === 'number' ? t.order : idx,
            createdAt: typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
          }))
      : [];

    const gratitudes = Array.isArray(entry.gratitudes)
      ? entry.gratitudes
          .filter((g) => g && typeof g.id === 'string' && typeof g.text === 'string')
          .map((g) => ({
            id: String(g.id),
            text: String(g.text),
            prompt: typeof g.prompt === 'string' ? g.prompt : undefined,
          }))
      : createDefaultGratitudes();

    const thought = typeof entry.thought === 'string' ? entry.thought : '';
    const secretNote = typeof entry.secretNote === 'string' ? entry.secretNote : '';
    const secretPhotos: SecretPhoto[] = Array.isArray(entry.secretPhotos)
      ? entry.secretPhotos
          .filter(
            (p) =>
              p &&
              typeof p.id === 'string' &&
              typeof p.dataUrl === 'string' &&
              p.dataUrl.startsWith('data:image/')
          )
          .map((p) => ({
            id: String(p.id),
            dataUrl: String(p.dataUrl),
            caption: typeof p.caption === 'string' ? p.caption : undefined,
            createdAt: typeof p.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
          }))
      : [];

    const dayEntry: DayEntry = {
      date: key,
      tasks,
      thought,
      thoughtFavorite: Boolean(entry.thoughtFavorite),
      phraseFavorite: Boolean(entry.phraseFavorite),
      secretNote,
      secretPhotos,
      gratitudes: gratitudes.length > 0 ? gratitudes : createDefaultGratitudes(),
      updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : new Date().toISOString(),
    };

    if (isDayEntryMeaningful(dayEntry)) {
      sanitizedDays[key] = dayEntry;
      tasksCount += tasks.length;
      if (thought.trim().length > 0) thoughtsCount += 1;
      gratitudesCount += gratitudes.filter((g) => g.text.trim().length > 0).length;
    }
  }

  const sanitizedBirthdays: BirthdayEntry[] = (obj.birthdays ?? [])
    .filter(
      (b) =>
        b &&
        typeof b.id === 'string' &&
        typeof b.name === 'string' &&
        b.name.trim().length > 0 &&
        typeof b.month === 'number' &&
        typeof b.day === 'number' &&
        b.month >= 1 &&
        b.month <= 12 &&
        b.day >= 1 &&
        b.day <= 31
    )
    .map((b) => ({
      id: String(b.id),
      name: String(b.name).trim(),
      month: b.month,
      day: b.day,
      note: typeof b.note === 'string' ? b.note : '',
      congratulated2027: Boolean(b.congratulated2027),
      createdAt: typeof b.createdAt === 'string' ? b.createdAt : new Date().toISOString(),
    }));

  const sanitizedMedia: MediaItem[] = Array.isArray(obj.mediaItems)
    ? obj.mediaItems
        .filter(
          (m) =>
            m &&
            typeof m.id === 'string' &&
            (m.type === 'movie' || m.type === 'book') &&
            typeof m.title === 'string' &&
            m.title.trim().length > 0
        )
        .map((m) => ({
          id: String(m.id),
          type: m.type,
          title: String(m.title).trim(),
          creator: typeof m.creator === 'string' ? m.creator.trim() : '',
          note: typeof m.note === 'string' ? m.note : '',
          completed: Boolean(m.completed),
          completedAt: typeof m.completedAt === 'string' ? m.completedAt : undefined,
          createdAt: typeof m.createdAt === 'string' ? m.createdAt : new Date().toISOString(),
        }))
    : [];

  const sanitizedDreams: DreamItem[] = Array.isArray(obj.dreams)
    ? obj.dreams
        .filter(
          (d) =>
            d &&
            typeof d.id === 'string' &&
            typeof d.title === 'string' &&
            d.title.trim().length > 0
        )
        .map((d) => ({
          id: String(d.id),
          title: String(d.title).trim(),
          note: typeof d.note === 'string' ? d.note : '',
          fulfilled: Boolean(d.fulfilled),
          fulfilledAt: typeof d.fulfilledAt === 'string' ? d.fulfilledAt : undefined,
          createdAt: typeof d.createdAt === 'string' ? d.createdAt : new Date().toISOString(),
        }))
    : [];

  const payload: DiaryBackupPayload = {
    app: 'KOD_OK_2027',
    version: 1,
    exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : new Date().toISOString(),
    days: sanitizedDays,
    birthdays: sanitizedBirthdays,
    mediaItems: sanitizedMedia,
    dreams: sanitizedDreams,
  };

  return {
    payload,
    daysCount: Object.keys(sanitizedDays).length,
    tasksCount,
    thoughtsCount,
    gratitudesCount,
    birthdaysCount: sanitizedBirthdays.length,
    mediaCount: sanitizedMedia.length,
    dreamsCount: sanitizedDreams.length,
  };
}

export function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}
