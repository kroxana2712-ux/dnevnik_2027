import { DateKey2027 } from '../types/diary';
import { parseDateKey } from './dates2027';

export type SeasonId = 'winter' | 'spring' | 'summer' | 'autumn';

export interface SeasonMeta {
  id: SeasonId;
  label: string;
  description: string;
  className: string;
  bgHex: string;
  accentHex: string;
  softHex: string;
  borderHex: string;
  months: readonly number[];
}

export const SEASONS_META: Record<SeasonId, SeasonMeta> = {
  winter: {
    id: 'winter',
    label: 'Зима',
    description: 'Январь, февраль, декабрь',
    className: 'season-winter',
    bgHex: '#F3F6FA',
    accentHex: '#52748C',
    softHex: '#E7EFF5',
    borderHex: 'rgba(105, 142, 170, 0.36)',
    months: [12, 1, 2],
  },
  spring: {
    id: 'spring',
    label: 'Весна',
    description: 'Март, апрель, май',
    className: 'season-spring',
    bgHex: '#F4F7F2',
    accentHex: '#537E66',
    softHex: '#E8F2EB',
    borderHex: 'rgba(107, 158, 126, 0.38)',
    months: [3, 4, 5],
  },
  summer: {
    id: 'summer',
    label: 'Лето',
    description: 'Июнь, июль, август',
    className: 'season-summer',
    bgHex: '#FAF6EE',
    accentHex: '#AD6540',
    softHex: '#E5F1EE',
    borderHex: 'rgba(105, 166, 156, 0.38)',
    months: [6, 7, 8],
  },
  autumn: {
    id: 'autumn',
    label: 'Осень',
    description: 'Сентябрь, октябрь, ноябрь',
    className: 'season-autumn',
    bgHex: '#F8F2EC',
    accentHex: '#915460',
    softHex: '#F1E6EC',
    borderHex: 'rgba(164, 112, 134, 0.38)',
    months: [9, 10, 11],
  },
};

export const SEASONS_ORDER: readonly SeasonId[] = ['winter', 'spring', 'summer', 'autumn'];

export function getSeasonForMonth(month: number): SeasonId {
  if (month === 12 || month === 1 || month === 2) return 'winter';
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  return 'autumn';
}

export function getSeasonForDate(dateKey: DateKey2027): SeasonId {
  const { month } = parseDateKey(dateKey);
  return getSeasonForMonth(month);
}

export function getSeasonMetaForMonth(month: number): SeasonMeta {
  return SEASONS_META[getSeasonForMonth(month)];
}

export function getSeasonMetaForDate(dateKey: DateKey2027): SeasonMeta {
  return SEASONS_META[getSeasonForDate(dateKey)];
}
