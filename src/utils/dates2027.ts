import { DateKey2027 } from '../types/diary';

export const YEAR_2027 = 2027;
export const DAYS_IN_2027 = 365;
export const FIRST_DAY_2027: DateKey2027 = '2027-01-01';
export const LAST_DAY_2027: DateKey2027 = '2027-12-31';

export const MONTHS_NOMINATIVE = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
] as const;

export const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
] as const;

export const WEEKDAYS_FULL = [
  'воскресенье',
  'понедельник',
  'вторник',
  'среда',
  'четверг',
  'пятница',
  'суббота',
] as const;

export const WEEKDAYS_SHORT_MON_FIRST = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;

export const DAYS_IN_MONTH_2027 = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function formatDateKey(year: number, month: number, day: number): DateKey2027 {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseDateKey(dateKey: DateKey2027): { year: number; month: number; day: number } {
  const [yStr, mStr, dStr] = dateKey.split('-');
  return {
    year: Number(yStr),
    month: Number(mStr),
    day: Number(dStr),
  };
}

export function isValidDateKey2027(dateKey: string): boolean {
  if (!/^2027-\d{2}-\d{2}$/.test(dateKey)) return false;
  const { month, day } = parseDateKey(dateKey);
  if (month < 1 || month > 12) return false;
  const maxDay = DAYS_IN_MONTH_2027[month - 1];
  return day >= 1 && day <= maxDay;
}

/**
 * Returns local effective date inside 2027:
 * - Before 2027 -> 2027-01-01
 * - During 2027 -> today's local date in 2027
 * - After 2027 -> 2027-12-31
 */
export function getInitialEffectiveDate2027(now: Date = new Date()): DateKey2027 {
  const y = now.getFullYear();
  if (y < YEAR_2027) return FIRST_DAY_2027;
  if (y > YEAR_2027) return LAST_DAY_2027;
  return formatDateKey(YEAR_2027, now.getMonth() + 1, now.getDate());
}

export function getDayOfYear2027(dateKey: DateKey2027): number {
  const { month, day } = parseDateKey(dateKey);
  let total = day;
  for (let i = 0; i < month - 1; i++) {
    total += DAYS_IN_MONTH_2027[i];
  }
  return total;
}

export function getDateKeyFromDayOfYear2027(dayOfYear: number): DateKey2027 {
  const clamped = Math.max(1, Math.min(DAYS_IN_2027, dayOfYear));
  let remaining = clamped;
  for (let m = 0; m < 12; m++) {
    const dim = DAYS_IN_MONTH_2027[m];
    if (remaining <= dim) {
      return formatDateKey(YEAR_2027, m + 1, remaining);
    }
    remaining -= dim;
  }
  return LAST_DAY_2027;
}

export function getWeekdayName(dateKey: DateKey2027): string {
  const { year, month, day } = parseDateKey(dateKey);
  const localDate = new Date(year, month - 1, day);
  return WEEKDAYS_FULL[localDate.getDay()];
}

export function getMondayFirstWeekdayIndex(year: number, month: number, day: number): number {
  const jsDay = new Date(year, month - 1, day).getDay(); // 0=Sun..6=Sat
  return jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun
}

export function formatRussianFullDate(dateKey: DateKey2027): string {
  const { month, day } = parseDateKey(dateKey);
  return `${day} ${MONTHS_GENITIVE[month - 1]} ${YEAR_2027}`;
}

export function formatRussianShortDate(dateKey: DateKey2027): string {
  const { month, day } = parseDateKey(dateKey);
  return `${day} ${MONTHS_GENITIVE[month - 1]}`;
}

export function addDays2027(dateKey: DateKey2027, delta: number): DateKey2027 | null {
  const current = getDayOfYear2027(dateKey);
  const next = current + delta;
  if (next < 1 || next > DAYS_IN_2027) return null;
  return getDateKeyFromDayOfYear2027(next);
}

export function getAllDates2027(): DateKey2027[] {
  const list: DateKey2027[] = [];
  for (let m = 1; m <= 12; m++) {
    const dim = DAYS_IN_MONTH_2027[m - 1];
    for (let d = 1; d <= dim; d++) {
      list.push(formatDateKey(YEAR_2027, m, d));
    }
  }
  return list;
}

export function getMonthGrid2027(month: number): (DateKey2027 | null)[] {
  const dim = DAYS_IN_MONTH_2027[month - 1];
  const leadingEmpty = getMondayFirstWeekdayIndex(YEAR_2027, month, 1);
  const cells: (DateKey2027 | null)[] = [];
  for (let i = 0; i < leadingEmpty; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= dim; d++) {
    cells.push(formatDateKey(YEAR_2027, month, d));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export function getBirthdayDaysUntil(
  month: number,
  day: number,
  fromDateKey: DateKey2027
): number {
  const targetKey = formatDateKey(YEAR_2027, month, day);
  if (!isValidDateKey2027(targetKey)) return 999;
  const fromDoy = getDayOfYear2027(fromDateKey);
  const targetDoy = getDayOfYear2027(targetKey);
  if (targetDoy >= fromDoy) {
    return targetDoy - fromDoy;
  }
  return DAYS_IN_2027 - fromDoy + targetDoy;
}
