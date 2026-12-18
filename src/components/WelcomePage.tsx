import React from 'react';
import { ArrowRight } from 'lucide-react';
import { DateKey2027 } from '../types/diary';
import { formatRussianFullDate } from '../utils/dates2027';
import { getSeasonMetaForDate } from '../utils/seasons2027';
import { ButterflyLogo } from './ButterflyLogo';

interface WelcomePageProps {
  effectiveToday: DateKey2027;
  onEnterDiary: () => void;
}

export const WelcomePage: React.FC<WelcomePageProps> = ({
  effectiveToday,
  onEnterDiary,
}) => {
  const seasonMeta = getSeasonMetaForDate(effectiveToday);

  return (
    <div
      className={`${seasonMeta.className} relative min-h-dvh overflow-hidden bg-[var(--diary-bg)] text-[var(--diary-ink)] flex flex-col justify-between px-5 sm:px-8 py-safe-welcome animate-page-fade transition-colors duration-300`}
    >
      {/* Subtle seasonal atmospheric aura blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full blur-3xl bg-[var(--diary-aura-a)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-24 h-96 w-96 rounded-full blur-3xl bg-[var(--diary-aura-b)]"
      />

      <div />

      <main className="relative z-10 max-w-2xl w-full mx-auto text-center">
        {/* Top edition whisper — no КОД • ОК and no standalone 2027 at top */}
        <p className="text-xs tracking-[0.22em] uppercase text-[var(--diary-ink-muted)] font-medium">
          Координаты души · 365 дней моей жизни
        </p>

        {/* Standout hero title with animated living butterfly perched above its right shoulder */}
        <div className="relative inline-flex max-w-full items-center justify-center mt-3">
          <h1 className="font-display text-[40px] sm:text-6xl lg:text-[68px] font-medium tracking-tight text-[var(--diary-ink)] leading-[1.04]">
            Дневник{' '}
            <span className="italic font-normal text-[var(--diary-accent)]">2027</span>
          </h1>
          <span className="ml-1.5 sm:ml-3 -mt-5 sm:-mt-8 inline-flex shrink-0">
            <ButterflyLogo size={56} living />
          </span>
        </div>

        {/* Hairline seasonal gradient rule */}
        <div className="my-6 sm:my-7 mx-auto w-28 h-px bg-gradient-to-r from-[var(--diary-progress-from)] via-[var(--diary-accent)] to-[var(--diary-progress-to)]" />

        {/* Tactile preface sanctuary card */}
        <div className="rounded-3xl bg-[var(--diary-card)] border border-[var(--diary-border)] px-6 py-7 sm:px-10 sm:py-9 shadow-[0_14px_40px_-28px_rgba(75,56,50,0.2)]">
          <div className="space-y-4 sm:space-y-5 font-display text-[22px] sm:text-[27px] leading-[1.42] text-[var(--diary-ink)] text-balance">
            <p>
              Пусть этот год станет не гонкой за лучшей версией себя, а путешествием к себе
              настоящему.
            </p>
            <p className="text-[var(--diary-ink-muted)]">
              Замечать прекрасное. Чувствовать глубже. Любить свободнее. Доверять жизни.
              Создавать. Благодарить. Быть.
            </p>
            <p className="pt-1 italic text-[var(--diary-accent)] font-medium">
              Каждый день — новая координата моей души.
            </p>
          </div>
        </div>

        {/* Psychological invitation & crisp CTA */}
        <div className="mt-8 sm:mt-10 flex flex-col items-center gap-3">
          <p className="text-xs sm:text-sm text-[var(--diary-ink-muted)]">
            Тебя уже ждёт страница дня ·{' '}
            <span className="font-medium text-[var(--diary-ink)]">
              {formatRussianFullDate(effectiveToday)}
            </span>
          </p>

          <button
            type="button"
            onClick={onEnterDiary}
            className="group min-h-[50px] inline-flex items-center gap-3 rounded-2xl bg-[var(--diary-accent)] px-9 py-3.5 text-base font-medium text-[#FFFDF9] hover:bg-[var(--diary-accent-hover)] transition-all shadow-sm whitespace-nowrap"
          >
            <span>Открыть</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </button>

          <p className="mt-1 text-xs text-[var(--diary-ink-soft)] tracking-wide">
            Без оценок · В своём ритме · Наедине с собой
          </p>
        </div>
      </main>

      <footer className="relative z-10 pt-8 text-center text-xs text-[var(--diary-ink-soft)]">
        <p>КОД • ОК | Координаты души · Разработчик — Оксана Крылова · 2027</p>
      </footer>
    </div>
  );
};
