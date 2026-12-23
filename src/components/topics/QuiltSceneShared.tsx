import React from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import { Mascot3D } from '../mascot/Mascot3D';
import { MascotMood } from '../mascot/mascotTypes';
import quiltLaceArt from '../../assets/images/ch11_quilt_lace_1796806428403.jpg';
import rugTilingArt from '../../assets/images/ch11_rug_tiling_1796806427881.jpg';
import quiltGardenArt from '../../assets/images/ch11_quilt_garden_1796806428038.jpg';

export const QUILT_ART = {
  quiltLace: quiltLaceArt,
  rugTiling: rugTilingArt,
  quiltGarden: quiltGardenArt,
} as const;

export interface SlideMeta {
  id: number;
  label: string;
  isBonus?: boolean;
}

export const LessonStage: React.FC<{
  onTap?: (e: React.MouseEvent<HTMLDivElement>) => void;
  children: React.ReactNode;
}> = ({ onTap, children }) => (
  <div
    onClick={onTap}
    className="w-full h-full flex flex-col justify-between gap-2 overflow-hidden select-none font-sans"
  >
    {children}
  </div>
);

export const LessonTopBar: React.FC<{
  sectionLabel: string;
  partLabel: string;
  subtitle?: string;
  isBonus?: boolean;
  slides: SlideMeta[];
  currentSlide: number;
  visitedSlides: number[];
  completedSlides?: number[];
  onSelectSlide: (slideId: number) => void;
  showClue?: boolean;
  onToggleClue?: () => void;
  showAnswer?: boolean;
  onToggleAnswer?: () => void;
  onReset: () => void;
  clueText?: React.ReactNode;
  answerText?: React.ReactNode;
}> = ({
  sectionLabel,
  partLabel,
  subtitle,
  isBonus,
  slides,
  currentSlide,
  visitedSlides,
  completedSlides = [],
  onSelectSlide,
  showClue,
  onToggleClue,
  showAnswer,
  onToggleAnswer,
  onReset,
  clueText,
  answerText,
}) => {
  const isIntro = currentSlide === 1;
  const standardSlides = slides.filter((s) => !s.isBonus);
  const bonusSlides = slides.filter((s) => s.isBonus);

  const renderSlideCircle = (s: SlideMeta) => {
    const active = currentSlide === s.id;
    const doneOrVisited =
      completedSlides.includes(s.id) || (visitedSlides.includes(s.id) && !active);
    return (
      <button
        key={s.id}
        type="button"
        onClick={() => onSelectSlide(s.id)}
        title={s.label}
        aria-label={`Slide ${s.id}: ${s.label}`}
        className={`w-8 h-8 rounded-full text-sm font-semibold tabular-nums border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
          active
            ? 'bg-blue-600 text-white border-blue-600'
            : doneOrVisited
            ? 'bg-emerald-100 text-emerald-800 border-emerald-300 hover:bg-emerald-200/80'
            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
        }`}
      >
        {s.id}
      </button>
    );
  };

  return (
    <div className="shrink-0 flex flex-col gap-1.5" data-no-tap="true">
      <div className="w-full flex items-center justify-between gap-3 py-0.5">
        {/* LEFT — PdfStageLabel */}
        <div className="order-1 min-w-0 flex items-center gap-2.5 flex-1">
          <span className="bg-red-600 text-white rounded-full px-3.5 py-1 text-sm font-bold whitespace-nowrap shrink-0">
            {sectionLabel} · {partLabel}
          </span>
          {isBonus && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200 whitespace-nowrap shrink-0">
              Bonus
            </span>
          )}
          {subtitle && (
            <span className="text-[15px] font-medium text-slate-700 truncate">
              · {subtitle}
            </span>
          )}
        </div>

        {/* CENTER — SlideNav */}
        <div
          data-no-tap="true"
          className="order-2 flex items-center gap-2 shrink-0"
        >
          {standardSlides.map(renderSlideCircle)}
          {bonusSlides.length > 0 && (
            <>
              <span className="h-4 w-px bg-slate-300 mx-0.5" aria-hidden="true" />
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50/70 text-amber-800 border border-amber-200 shrink-0">
                Bonus
              </span>
              {bonusSlides.map(renderSlideCircle)}
            </>
          )}
        </div>

        {/* RIGHT — Utility Pills */}
        <div
          data-no-tap="true"
          className="order-3 flex items-center gap-2 shrink-0"
        >
          {!isIntro && onToggleClue && (
            <button
              type="button"
              onClick={onToggleClue}
              className={`h-9 inline-flex items-center gap-1.5 px-3.5 rounded-full text-[13px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                showClue
                  ? 'bg-amber-100 text-amber-900 border-amber-300'
                  : 'bg-white/85 text-slate-700 border-slate-200 hover:bg-white'
              }`}
            >
              <Lightbulb size={14} className="text-amber-600 shrink-0" />
              <span>Clue</span>
            </button>
          )}

          {!isIntro && onToggleAnswer && (
            <button
              type="button"
              onClick={onToggleAnswer}
              className={`h-9 inline-flex items-center gap-1.5 px-3.5 rounded-full text-[13px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                showAnswer
                  ? 'bg-blue-100 text-blue-900 border-blue-300'
                  : 'bg-white/85 text-slate-700 border-slate-200 hover:bg-white'
              }`}
            >
              <Eye size={14} className="text-blue-600 shrink-0" />
              <span>Answer</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReset}
            title={isIntro ? 'Reset entire page' : 'Reset current slide'}
            aria-label={isIntro ? 'Reset entire page' : 'Reset current slide'}
            className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-full text-[13px] font-semibold border bg-white/85 text-slate-700 border-slate-200 hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw size={14} className="text-slate-600 shrink-0" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {!isIntro && showAnswer && answerText && (
        <div className="px-4 py-2 rounded-xl border bg-blue-50/90 border-blue-200 text-[15px] font-medium text-blue-950 tabular-nums flex items-center gap-2.5">
          <Eye size={16} className="text-blue-600 shrink-0" />
          <span>{answerText}</span>
        </div>
      )}

      {!isIntro && !showAnswer && showClue && clueText && (
        <div className="px-4 py-2 rounded-xl border bg-amber-50/90 border-amber-200 text-[15px] font-medium text-amber-950 tabular-nums flex items-center gap-2.5">
          <Lightbulb size={16} className="text-amber-600 shrink-0" />
          <span>{clueText}</span>
        </div>
      )}
    </div>
  );
};

export const QuestionHeader: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => (
  <div className="shrink-0 text-[22px] font-semibold text-slate-900 leading-snug">
    {children}
  </div>
);

export const StepDots: React.FC<{
  current: number;
  total: number;
  completedFlags: boolean[];
  onSelect: (index: number) => void;
}> = ({ current, total, completedFlags, onSelect }) => {
  if (total <= 1) return null;
  return (
    <div
      data-no-tap="true"
      className="shrink-0 flex items-center justify-center gap-2.5 py-0.5"
    >
      {Array.from({ length: total }).map((_, idx) => {
        const active = idx === current;
        const done = Boolean(completedFlags[idx]);
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onSelect(idx)}
            aria-label={`Step ${idx + 1} of ${total}`}
            className={`h-3 rounded-full transition-all cursor-pointer ${
              active
                ? 'w-8 bg-blue-600'
                : done
                ? 'w-3 bg-emerald-500 hover:bg-emerald-600'
                : 'w-3 bg-slate-300 hover:bg-slate-400'
            }`}
          />
        );
      })}
    </div>
  );
};

export const ActionButton: React.FC<{
  label: string;
  onClick: () => void;
  disabled?: boolean;
}> = ({ label, onClick, disabled }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="min-h-[44px] pl-5 pr-2 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-[15px] inline-flex items-center gap-3 transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap"
  >
    <span>{label}</span>
    <span className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center shrink-0">
      <ArrowRight size={16} strokeWidth={2.5} />
    </span>
  </button>
);

export const BottomActionDock: React.FC<{
  message: React.ReactNode;
  tone?: 'neutral' | 'success' | 'error';
  mood?: MascotMood;
  showMascot?: boolean;
  canPrev?: boolean;
  prevLabel?: string;
  onPrev?: () => void;
  nextLabel: string;
  onNext: () => void;
  nextDisabled?: boolean;
}> = ({
  message,
  tone = 'neutral',
  mood = 'happy',
  showMascot = false,
  canPrev = true,
  prevLabel = 'Previous',
  onPrev,
  nextLabel,
  onNext,
  nextDisabled = false,
}) => (
  <div
    data-no-tap="true"
    className="shrink-0 py-0.5 flex items-center justify-between gap-5"
  >
    <div className="min-w-0 flex items-center gap-3">
      {showMascot && (
        <div className="shrink-0 -my-2">
          <Mascot3D mood={mood} width={44} height={48} />
        </div>
      )}
      {tone === 'error' ? (
        <AlertCircle size={19} className="text-rose-600 shrink-0" />
      ) : tone === 'success' ? (
        <CheckCircle2 size={19} className="text-emerald-600 shrink-0" />
      ) : null}
      <p
        className={`text-[15px] font-medium truncate tabular-nums ${
          tone === 'error'
            ? 'text-rose-700'
            : tone === 'success'
            ? 'text-emerald-700'
            : 'text-slate-700'
        }`}
      >
        {message}
      </p>
    </div>

    <div className="shrink-0 flex items-center gap-2.5">
      {onPrev && (
        <button
          type="button"
          onClick={onPrev}
          disabled={!canPrev}
          className="min-h-[44px] px-4 py-2 rounded-full border border-slate-300/90 bg-white/80 hover:bg-white disabled:opacity-40 text-slate-700 font-semibold text-[15px] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap"
        >
          <ArrowLeft size={15} />
          <span>{prevLabel}</span>
        </button>
      )}
      <ActionButton label={nextLabel} onClick={onNext} disabled={nextDisabled} />
    </div>
  </div>
);

export const OpenIntroCanvas: React.FC<{
  image?: string;
  alt?: string;
  visual?: React.ReactNode;
  headline: React.ReactNode;
  body: React.ReactNode;
  mood?: MascotMood;
}> = ({ image, alt, visual, headline, body, mood = 'wave' }) => (
  <div className="flex-1 min-h-0 flex flex-row items-center justify-center gap-12 px-6">
    <div className="flex items-center justify-center gap-6 shrink-0">
      <Mascot3D mood={mood} width={164} height={176} />
      {image && (
        <img
          src={image}
          alt={alt || ''}
          referrerPolicy="no-referrer"
          className="w-[340px] h-[230px] object-cover rounded-2xl border border-white/90"
        />
      )}
      {visual && <div className="scale-115 origin-center">{visual}</div>}
    </div>
    <div className="max-w-xl text-left space-y-4">
      <h1 className="text-[42px] font-bold text-slate-900 tracking-tight leading-tight">
        {headline}
      </h1>
      <p className="text-[19px] text-slate-700 leading-relaxed font-medium">
        {body}
      </p>
    </div>
  </div>
);
