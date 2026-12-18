import { useCallback, useEffect, useMemo, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { ButterflyLogo } from './components/ButterflyLogo';
import { BirthdaysView } from './components/BirthdaysView';
import { CalendarView } from './components/CalendarView';
import { DayPage } from './components/DayPage';
import { DreamsView } from './components/DreamsView';
import { GratitudesView } from './components/GratitudesView';
import { MediaLibraryView } from './components/MediaLibraryView';
import { PrintBookView, PrintConfig } from './components/PrintBookView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsView } from './components/SettingsView';
import { ThoughtsView } from './components/ThoughtsView';
import { WelcomePage } from './components/WelcomePage';
import { useDiaryStore } from './hooks/useDiaryStore';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { ActiveTab, DateKey2027 } from './types/diary';
import {
  addDays2027,
  FIRST_DAY_2027,
  getInitialEffectiveDate2027,
  isValidDateKey2027,
  LAST_DAY_2027,
} from './utils/dates2027';
import { getSeasonMetaForDate } from './utils/seasons2027';

const SESSION_TAB_KEY = 'kod_ok_2027_active_tab';
const SESSION_DATE_KEY = 'kod_ok_2027_current_date';
const SESSION_ENTERED_KEY = 'kod_ok_2027_entered';

const VALID_TABS: ReadonlySet<string> = new Set([
  'today',
  'calendar',
  'thoughts',
  'gratitudes',
  'media',
  'dreams',
  'birthdays',
  'settings',
]);

export default function App() {
  const effectiveToday = useMemo(() => getInitialEffectiveDate2027(), []);
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SESSION_ENTERED_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [currentDate, setCurrentDate] = useState<DateKey2027>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_DATE_KEY);
      if (saved && isValidDateKey2027(saved)) return saved;
    } catch {
      // Ignore storage access restrictions
    }
    return effectiveToday;
  });
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    try {
      const saved = sessionStorage.getItem(SESSION_TAB_KEY);
      if (saved && VALID_TABS.has(saved)) return saved as ActiveTab;
    } catch {
      // Ignore storage access restrictions
    }
    return 'today';
  });
  const [pageDirection, setPageDirection] = useState<'next' | 'prev' | 'fade'>('fade');

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_TAB_KEY, activeTab);
    } catch {
      // Ignore
    }
  }, [activeTab]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_DATE_KEY, currentDate);
    } catch {
      // Ignore
    }
  }, [currentDate]);

  useEffect(() => {
    try {
      sessionStorage.setItem(SESSION_ENTERED_KEY, showWelcome ? '0' : '1');
    } catch {
      // Ignore
    }
  }, [showWelcome]);

  const isOnline = useOnlineStatus();

  const {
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
  } = useDiaryStore();

  const [printConfig, setPrintConfig] = useState<PrintConfig>({
    mode: 'day',
    startDate: effectiveToday,
    endDate: LAST_DAY_2027,
    onlyFilled: true,
  });

  const navigateToDate = useCallback(
    (target: DateKey2027) => {
      if (target > currentDate) {
        setPageDirection('next');
      } else if (target < currentDate) {
        setPageDirection('prev');
      } else {
        setPageDirection('fade');
      }
      setCurrentDate(target);
      setActiveTab('today');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [currentDate]
  );

  const handlePrevDay = useCallback(() => {
    const prev = addDays2027(currentDate, -1);
    if (prev) {
      setPageDirection('prev');
      setCurrentDate(prev);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentDate]);

  const handleNextDay = useCallback(() => {
    const next = addDays2027(currentDate, 1);
    if (next) {
      setPageDirection('next');
      setCurrentDate(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentDate]);

  const handleGoToday = useCallback(() => {
    navigateToDate(effectiveToday);
  }, [effectiveToday, navigateToDate]);

  const handleOpenWelcome = useCallback(() => {
    setShowWelcome(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleRequestPrint = useCallback((config: PrintConfig) => {
    setPrintConfig(config);
    window.setTimeout(() => {
      window.print();
    }, 100);
  }, []);

  const currentDayEntry = getDayEntry(currentDate);
  const activeSeasonClass =
    activeTab === 'today' ? getSeasonMetaForDate(currentDate).className : '';

  useEffect(() => {
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (!themeMeta) return;
    if (showWelcome) {
      themeMeta.setAttribute('content', getSeasonMetaForDate(effectiveToday).bgHex);
    } else if (activeTab === 'today') {
      themeMeta.setAttribute('content', getSeasonMetaForDate(currentDate).bgHex);
    } else {
      themeMeta.setAttribute('content', '#FAF7F2');
    }
  }, [showWelcome, activeTab, currentDate, effectiveToday]);

  if (showWelcome) {
    return (
      <WelcomePage
        effectiveToday={effectiveToday}
        onEnterDiary={() => {
          setShowWelcome(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  return (
    <div
      className={`${activeSeasonClass} min-h-dvh bg-[var(--diary-bg)] text-[var(--diary-ink)] pt-safe transition-colors duration-300`}
    >
      {/* Screen interface */}
      <div className="no-print pb-28 sm:pb-28">
        <main className="max-w-3xl lg:max-w-4xl mx-auto px-4 sm:px-8">
          {!isLoaded ? (
            <div className="py-20 text-center">
              <p className="font-display text-2xl text-[var(--diary-ink-muted)]">
                Открываем страницу дневника…
              </p>
            </div>
          ) : (
            <>
              {activeTab === 'today' && (
                <DayPage
                  currentDate={currentDate}
                  effectiveToday={effectiveToday}
                  dayEntry={currentDayEntry}
                  birthdays={state.birthdays}
                  pageDirection={pageDirection}
                  onPrevDay={handlePrevDay}
                  onNextDay={handleNextDay}
                  onGoToday={handleGoToday}
                  onOpenCalendar={() => setActiveTab('calendar')}
                  onOpenWelcome={handleOpenWelcome}
                  onOpenBirthdaysSection={() => setActiveTab('birthdays')}
                  onAddTask={(text, time, important) =>
                    addTask(currentDate, text, time, important)
                  }
                  onUpdateTask={(taskId, patch) => updateTask(currentDate, taskId, patch)}
                  onDeleteTask={(taskId) => deleteTask(currentDate, taskId)}
                  onMoveTaskOrder={(taskId, direction) =>
                    moveTaskOrder(currentDate, taskId, direction)
                  }
                  onTransferTask={(taskId, targetDate) =>
                    transferTaskToDate(currentDate, taskId, targetDate)
                  }
                  onTransferAllIncomplete={(targetDate) =>
                    transferIncompleteTasksToDate(currentDate, targetDate)
                  }
                  onSetThought={(text) => setThought(currentDate, text)}
                  onToggleThoughtFavorite={() => toggleThoughtFavorite(currentDate)}
                  onTogglePhraseFavorite={() => togglePhraseFavorite(currentDate)}
                  onSetSecretNote={(text) => setSecretNote(currentDate, text)}
                  onAddSecretPhotos={(urls) => addSecretPhotos(currentDate, urls)}
                  onUpdateSecretPhotoCaption={(id, cap) =>
                    updateSecretPhotoCaption(currentDate, id, cap)
                  }
                  onDeleteSecretPhoto={(id) => deleteSecretPhoto(currentDate, id)}
                  onSetGratitudeText={(id, text) => setGratitudeText(currentDate, id, text)}
                  onAddGratitudeField={() => addGratitudeField(currentDate)}
                  onRemoveGratitudeField={(id) => removeGratitudeField(currentDate, id)}
                  onAddBirthday={addBirthday}
                  onToggleBirthdayCongratulated={(id, nextValue) =>
                    updateBirthday(id, { congratulated2027: nextValue })
                  }
                  onUpdateBirthdayNote={(id, note) => updateBirthday(id, { note })}
                  onDeleteBirthday={deleteBirthday}
                />
              )}

              {activeTab === 'calendar' && (
                <CalendarView
                  selectedDate={currentDate}
                  effectiveToday={effectiveToday}
                  days={state.days}
                  birthdays={state.birthdays}
                  onSelectDate={navigateToDate}
                />
              )}

              {activeTab === 'thoughts' && (
                <ThoughtsView
                  days={state.days}
                  onOpenDate={navigateToDate}
                  onToggleThoughtFavorite={toggleThoughtFavorite}
                  onTogglePhraseFavorite={togglePhraseFavorite}
                  onDeleteThought={(date) => setThought(date, '')}
                />
              )}

              {activeTab === 'gratitudes' && (
                <GratitudesView
                  days={state.days}
                  onOpenDate={navigateToDate}
                  onRemoveGratitude={removeGratitudeField}
                />
              )}

              {activeTab === 'media' && (
                <MediaLibraryView
                  items={state.mediaItems}
                  onAdd={addMediaItem}
                  onUpdate={updateMediaItem}
                  onDelete={deleteMediaItem}
                />
              )}

              {activeTab === 'dreams' && (
                <DreamsView
                  dreams={state.dreams}
                  onAdd={addDream}
                  onUpdate={updateDream}
                  onDelete={deleteDream}
                />
              )}

              {activeTab === 'birthdays' && (
                <BirthdaysView
                  birthdays={state.birthdays}
                  effectiveToday={effectiveToday}
                  onAddBirthday={addBirthday}
                  onUpdateBirthday={updateBirthday}
                  onDeleteBirthday={deleteBirthday}
                  onOpenDate={navigateToDate}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsView
                  state={state}
                  currentDate={currentDate}
                  onRestoreBackup={restoreFromBackup}
                  onClearAll={clearAllDiaryData}
                  onRequestPrint={handleRequestPrint}
                />
              )}
            </>
          )}

          {/* Quiet offline indicator if disconnected */}
          {!isOnline && (
            <p className="mt-6 text-center text-xs text-[var(--diary-ink-muted)]" role="status">
              Офлайн-режим · дневник работает автономно, записи сохраняются на устройстве
            </p>
          )}

          {/* Quiet footer with return to preface & PWA install */}
          <footer className="mt-12 pt-6 border-t border-[var(--diary-border)] text-center space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleOpenWelcome}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-[var(--diary-border)] bg-[var(--diary-card)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--diary-ink-muted)] hover:text-[var(--diary-ink)] hover:bg-[var(--diary-soft)] transition-colors whitespace-nowrap"
              >
                <ButterflyLogo size={20} className="shrink-0" />
                <span>Вернуться в предисловие</span>
              </button>
              <PWAInstallButton variant="inline" />
            </div>
            <div className="text-xs leading-relaxed text-[var(--diary-ink-soft)]">
              <p className="font-medium text-[var(--diary-ink-muted)]">
                КОД • ОК | Координаты души · <span className="tabular-nums">2027</span>
              </p>
            </div>
          </footer>
        </main>
      </div>

      {/* Print / PDF Book View */}
      <PrintBookView
        config={
          printConfig.startDate
            ? printConfig
            : { mode: 'day', startDate: FIRST_DAY_2027, endDate: FIRST_DAY_2027, onlyFilled: false }
        }
        days={state.days}
        birthdays={state.birthdays}
      />

      {/* Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenWelcome={handleOpenWelcome}
      />
    </div>
  );
}
