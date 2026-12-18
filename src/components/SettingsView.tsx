import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Printer,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BackupInspection,
  buildBackupPayload,
  isDayEntryMeaningful,
  parseAndInspectBackup,
  PersistedDiaryState,
} from '../storage/diaryStorage';
import { DateKey2027, DiaryBackupPayload } from '../types/diary';
import {
  FIRST_DAY_2027,
  formatRussianFullDate,
  isValidDateKey2027,
  LAST_DAY_2027,
} from '../utils/dates2027';
import { ConfirmDialog } from './ConfirmDialog';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  state: PersistedDiaryState;
  currentDate: DateKey2027;
  onRestoreBackup: (payload: DiaryBackupPayload, mode: 'replace' | 'merge') => void;
  onClearAll: () => void;
  onRequestPrint: (config: {
    mode: 'day' | 'range';
    startDate: DateKey2027;
    endDate: DateKey2027;
    onlyFilled: boolean;
  }) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  currentDate,
  onRestoreBackup,
  onClearAll,
  onRequestPrint,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [importInspection, setImportInspection] = useState<BackupInspection | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmReplaceBackup, setConfirmReplaceBackup] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [printStart, setPrintStart] = useState<DateKey2027>(FIRST_DAY_2027);
  const [printEnd, setPrintEnd] = useState<DateKey2027>(LAST_DAY_2027);
  const [onlyFilledPrint, setOnlyFilledPrint] = useState(true);

  const currentStats = useMemo(() => {
    const meaningfulDays = Object.values(state.days).filter(isDayEntryMeaningful);
    const tasksCount = meaningfulDays.reduce((acc, d) => acc + d.tasks.length, 0);
    const thoughtsCount = meaningfulDays.filter((d) => d.thought.trim().length > 0).length;
    const gratitudesCount = meaningfulDays.reduce(
      (acc, d) => acc + d.gratitudes.filter((g) => g.text.trim().length > 0).length,
      0
    );
    return {
      daysCount: meaningfulDays.length,
      tasksCount,
      thoughtsCount,
      gratitudesCount,
      birthdaysCount: state.birthdays.length,
      mediaCount: state.mediaItems.length,
      dreamsCount: state.dreams.length,
    };
  }, [state]);

  const hasExistingData =
    currentStats.daysCount > 0 ||
    currentStats.birthdaysCount > 0 ||
    currentStats.mediaCount > 0 ||
    currentStats.dreamsCount > 0;

  const handleExportJson = () => {
    const payload = buildBackupPayload(state);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `kod-ok-2027-backup-${stamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setStatusMessage('Резервная копия успешно сохранена на устройство.');
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setStatusMessage(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? '');
        const inspection = parseAndInspectBackup(text);
        setImportInspection(inspection);
      } catch (err) {
        setImportInspection(null);
        setImportError(
          err instanceof Error ? err.message : 'Не удалось прочитать файл резервной копии.'
        );
      }
    };
    reader.onerror = () => {
      setImportError('Ошибка чтения файла.');
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleMergeImport = () => {
    if (!importInspection) return;
    onRestoreBackup(importInspection.payload, 'merge');
    setImportInspection(null);
    setStatusMessage('Записи из резервной копии бережно объединены с текущим дневником.');
  };

  const handleReplaceImport = () => {
    if (!importInspection) return;
    if (hasExistingData) {
      setConfirmReplaceBackup(true);
      return;
    }
    onRestoreBackup(importInspection.payload, 'replace');
    setImportInspection(null);
    setStatusMessage('Дневник восстановлен из резервной копии.');
  };

  const canPrintRange =
    isValidDateKey2027(printStart) &&
    isValidDateKey2027(printEnd) &&
    printStart <= printEnd;

  return (
    <div className="py-6 sm:py-8 animate-page-fade space-y-6">
      <div className="pb-5 border-b border-[var(--diary-border)]">
        <p className="text-xs tracking-[0.14em] uppercase text-[var(--diary-ink-muted)]">
          Управление данными и печать
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-medium text-[var(--diary-ink)]">
          Настройки и архив
        </h1>
        <p className="mt-1.5 text-sm text-[var(--diary-ink-muted)]">
          Резервное копирование, восстановление, печать страниц в PDF и установка приложения.
        </p>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-[var(--diary-tint-a-border)] bg-[var(--diary-tint-a)] px-4 py-3 text-sm text-[var(--diary-ink)] animate-page-fade"
        >
          {statusMessage}
        </div>
      )}

      {/* Privacy & Local Storage Explanation */}
      <section className="rounded-2xl bg-[var(--diary-tint-a)] border border-[var(--diary-tint-a-border)] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-[var(--diary-tint-a-solid)] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-display text-2xl font-medium text-[var(--diary-ink)]">
              Конфиденциальность и хранение
            </h2>
            <div className="mt-2 space-y-2 text-sm leading-relaxed text-[var(--diary-ink-muted)]">
              <p>
                Все ваши записи, задачи, мысли, благодарности и дни рождения сохраняются
                автоматически после каждого изменения только локально в памяти вашего браузера
                (IndexedDB и localStorage) и никогда не передаются на сторонние серверы.
              </p>
              <p>
                Поскольку дневник работает полностью приватно на вашем устройстве, локальное
                хранение не обеспечивает автоматическую синхронизацию между телефоном и
                компьютером. Пожалуйста, периодически создавайте резервную копию в формате JSON.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-[var(--diary-border)] flex flex-wrap gap-x-6 gap-y-1.5 text-xs text-[var(--diary-ink-muted)] tabular-nums">
              <span>Дней с записями: {currentStats.daysCount}</span>
              <span>Дел: {currentStats.tasksCount}</span>
              <span>Мыслей: {currentStats.thoughtsCount}</span>
              <span>Благодарностей: {currentStats.gratitudesCount}</span>
              <span>Дней рождения: {currentStats.birthdaysCount}</span>
              <span>Фильмов и книг: {currentStats.mediaCount}</span>
              <span>Мечты: {currentStats.dreamsCount}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-border)] p-5 sm:p-6">
        <h2 className="font-display text-2xl font-medium text-[var(--diary-ink)]">
          Резервная копия (JSON)
        </h2>
        <p className="mt-1.5 text-sm text-[var(--diary-ink-muted)]">
          Экспортируйте весь дневник в один файл, чтобы перенести записи на другое устройство или сохранить в личном архиве.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[var(--diary-accent)] px-5 py-2.5 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Скачать резервную копию</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--diary-border)] bg-[var(--diary-soft)] px-5 py-2.5 text-sm font-medium text-[var(--diary-ink)] hover:bg-[var(--diary-card)] transition-colors whitespace-nowrap"
          >
            <Upload className="h-4 w-4 text-[var(--diary-accent)]" />
            <span>Восстановить из файла</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>

        {importError && (
          <p className="mt-3 text-sm text-[var(--diary-ink)] bg-[var(--diary-accent-soft)] border border-[var(--diary-border)] rounded-xl px-4 py-2.5">
            {importError}
          </p>
        )}

        {/* Overwrite protection preview */}
        {importInspection && (
          <div className="mt-5 rounded-xl border border-[var(--diary-tint-b-border)] bg-[var(--diary-tint-b)] p-4 sm:p-5 space-y-3 animate-page-fade">
            <h3 className="font-display text-xl font-medium text-[var(--diary-ink)]">
              Проверка резервной копии перед восстановлением
            </h3>
            <p className="text-xs sm:text-sm text-[var(--diary-ink-muted)] tabular-nums">
              В файле найдено: дней с записями — {importInspection.daysCount}, дел —{' '}
              {importInspection.tasksCount}, мыслей — {importInspection.thoughtsCount},
              благодарностей — {importInspection.gratitudesCount}, дней рождения —{' '}
              {importInspection.birthdaysCount}, фильмов и книг —{' '}
              {importInspection.mediaCount}, мечты — {importInspection.dreamsCount}.
            </p>
            <p className="text-xs text-[var(--diary-ink-muted)]">
              Выберите способ импорта, чтобы случайно не потерять текущие записи:
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleMergeImport}
                className="min-h-[44px] rounded-xl bg-[var(--diary-accent)] px-4 py-2 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] transition-colors"
              >
                Объединить с текущими
              </button>
              <button
                type="button"
                onClick={handleReplaceImport}
                className="min-h-[44px] rounded-xl border border-[var(--diary-accent)] bg-[var(--diary-card)] px-4 py-2 text-sm font-medium text-[var(--diary-ink)] hover:bg-[var(--diary-soft)] transition-colors"
              >
                Заменить текущие данные
              </button>
              <button
                type="button"
                onClick={() => setImportInspection(null)}
                className="min-h-[44px] px-3 py-2 text-sm text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)]"
              >
                Отмена
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Print / Export PDF */}
      <section className="rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-border)] p-5 sm:p-6">
        <h2 className="font-display text-2xl font-medium text-[var(--diary-ink)]">
          Печать и экспорт в PDF
        </h2>
        <p className="mt-1.5 text-sm text-[var(--diary-ink-muted)]">
          Страницы оформляются в чистом книжном виде для печати или сохранения в PDF через системное окно печати браузера.
        </p>

        <div className="mt-4 space-y-4">
          <div>
            <button
              type="button"
              onClick={() =>
                onRequestPrint({
                  mode: 'day',
                  startDate: currentDate,
                  endDate: currentDate,
                  onlyFilled: false,
                })
              }
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--diary-border)] bg-[var(--diary-soft)] px-4 py-2.5 text-sm font-medium text-[var(--diary-ink)] hover:bg-[var(--diary-card)] transition-colors"
            >
              <Printer className="h-4 w-4 text-[var(--diary-accent)]" />
              <span>Распечатать страницу ({formatRussianFullDate(currentDate)})</span>
            </button>
          </div>

          <div className="pt-4 border-t border-[var(--diary-border)]">
            <p className="text-sm font-medium text-[var(--diary-ink)]">
              Распечатать выбранный период 2027 года:
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <label className="text-xs text-[var(--diary-ink-muted)] flex items-center gap-2">
                <span>С</span>
                <input
                  type="date"
                  min={FIRST_DAY_2027}
                  max={LAST_DAY_2027}
                  value={printStart}
                  onChange={(e) => setPrintStart(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-soft)] px-3 py-2 text-sm text-[var(--diary-ink)] tabular-nums"
                />
              </label>
              <label className="text-xs text-[var(--diary-ink-muted)] flex items-center gap-2">
                <span>По</span>
                <input
                  type="date"
                  min={FIRST_DAY_2027}
                  max={LAST_DAY_2027}
                  value={printEnd}
                  onChange={(e) => setPrintEnd(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-[var(--diary-border)] bg-[var(--diary-soft)] px-3 py-2 text-sm text-[var(--diary-ink)] tabular-nums"
                />
              </label>
            </div>

            <label className="mt-3 inline-flex items-center gap-2.5 text-sm text-[var(--diary-ink-muted)] cursor-pointer">
              <input
                type="checkbox"
                checked={onlyFilledPrint}
                onChange={(e) => setOnlyFilledPrint(e.target.checked)}
                className="h-4 w-4 accent-[var(--diary-accent)] rounded"
              />
              <span>Включать только дни, где есть личные записи, дела или дни рождения</span>
            </label>

            <div className="mt-4">
              <button
                type="button"
                disabled={!canPrintRange}
                onClick={() =>
                  onRequestPrint({
                    mode: 'range',
                    startDate: printStart,
                    endDate: printEnd,
                    onlyFilled: onlyFilledPrint,
                  })
                }
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[var(--diary-accent)] px-5 py-2.5 text-sm font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] disabled:opacity-45 transition-colors"
              >
                <Printer className="h-4 w-4" />
                <span>Подготовить PDF / Печать периода</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* PWA Installation & Offline */}
      <section className="rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-border)] p-5 sm:p-6">
        <h2 className="font-display text-2xl font-medium text-[var(--diary-ink)]">
          Установка на телефон и работа офлайн
        </h2>
        <p className="mt-1.5 text-sm text-[var(--diary-ink-muted)]">
          Дневник можно установить на главный экран телефона как приложение. После первой загрузки все 365 страниц и ваши записи доступны без подключения к интернету.
        </p>
        <div className="mt-4">
          <PWAInstallButton variant="card" />
        </div>
      </section>

      {/* Danger zone: Clear all */}
      {hasExistingData && (
        <section className="rounded-2xl bg-[var(--diary-card)] border border-[var(--diary-border)] p-5 sm:p-6">
          <h2 className="font-display text-xl font-medium text-[var(--diary-ink)]">
            Очистить дневник
          </h2>
          <p className="mt-1 text-sm text-[var(--diary-ink-muted)]">
            Удалить все личные записи, дела и дни рождения с этого устройства. Перед очисткой рекомендуем скачать резервную копию.
          </p>
          <button
            type="button"
            onClick={() => setConfirmClearAll(true)}
            className="mt-4 min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--diary-border)] px-4 py-2 text-sm font-medium text-[var(--diary-ink)] hover:bg-[var(--diary-soft)] transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            <span>Удалить все данные</span>
          </button>
        </section>
      )}

      <ConfirmDialog
        open={confirmReplaceBackup}
        title="Заменить текущие записи?"
        description="В вашем дневнике уже есть сохранённые данные. Полная замена перезапишет их данными из файла резервной копии."
        confirmLabel="Заменить"
        onCancel={() => setConfirmReplaceBackup(false)}
        onConfirm={() => {
          if (importInspection) {
            onRestoreBackup(importInspection.payload, 'replace');
            setImportInspection(null);
            setStatusMessage('Дневник восстановлен из резервной копии.');
          }
          setConfirmReplaceBackup(false);
        }}
      />

      <ConfirmDialog
        open={confirmClearAll}
        title="Удалить весь дневник?"
        description="Все дела, мысли, благодарности и дни рождения будут удалены с этого устройства без возможности отмены."
        confirmLabel="Удалить всё"
        onCancel={() => setConfirmClearAll(false)}
        onConfirm={() => {
          onClearAll();
          setConfirmClearAll(false);
          setStatusMessage('Все личные данные удалены с этого устройства.');
        }}
      />
    </div>
  );
};
