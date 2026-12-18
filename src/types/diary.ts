export type DateKey2027 = string; // '2027-01-01' .. '2027-12-31'

export interface TaskItem {
  id: string;
  text: string;
  time?: string; // 'HH:MM'
  completed: boolean;
  important: boolean;
  order: number;
  createdAt: string;
}

export interface GratitudeItem {
  id: string;
  text: string;
  prompt?: string;
}

export interface SecretPhoto {
  id: string;
  dataUrl: string;
  caption?: string;
  createdAt: string;
}

export interface DayEntry {
  date: DateKey2027;
  tasks: TaskItem[];
  thought: string;
  thoughtFavorite: boolean;
  phraseFavorite?: boolean;
  secretNote?: string;
  secretPhotos?: SecretPhoto[];
  gratitudes: GratitudeItem[];
  updatedAt: string;
}

export interface BirthdayEntry {
  id: string;
  name: string;
  month: number; // 1..12
  day: number; // 1..31
  note: string;
  congratulated2027: boolean;
  createdAt: string;
}

export type MediaType = 'movie' | 'book';

export interface MediaItem {
  id: string;
  type: MediaType;
  title: string;
  creator: string; // автор или режиссёр (необязательно)
  note: string; // впечатление или заметка
  completed: boolean; // просмотрено / прочитано
  completedAt?: string;
  createdAt: string;
}

export interface DreamItem {
  id: string;
  title: string;
  note: string; // почему это важно или первый тихий шаг
  fulfilled: boolean;
  fulfilledAt?: string;
  createdAt: string;
}

export interface DiaryBackupPayload {
  app: 'KOD_OK_2027';
  version: 1;
  exportedAt: string;
  days: Record<DateKey2027, DayEntry>;
  birthdays: BirthdayEntry[];
  mediaItems?: MediaItem[];
  dreams?: DreamItem[];
}

export type ActiveTab =
  | 'today'
  | 'calendar'
  | 'thoughts'
  | 'gratitudes'
  | 'media'
  | 'dreams'
  | 'birthdays'
  | 'settings';
