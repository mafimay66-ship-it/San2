import { useState } from 'react';
import { ActiveStoryDialogueView, DialoguePersonalityTag } from '../game/types';

interface StoryDialogueModalProps {
  dialogue: ActiveStoryDialogueView | null;
  open: boolean;
  onChoose: (choiceId: string) => void;
  onClose: () => void;
}

const TONE_BADGES: Record<DialoguePersonalityTag, { label: string; cls: string }> = {
  honest: {
    label: 'Honest',
    cls: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
  },
  romantic: {
    label: 'Romantic',
    cls: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
  },
  protective: {
    label: 'Protective',
    cls: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
  },
  ambitious: {
    label: 'Driven',
    cls: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
  },
  guarded: {
    label: 'Guarded',
    cls: 'border-slate-400/40 bg-slate-500/15 text-slate-300',
  },
};

export function StoryDialogueModal({
  dialogue,
  open,
  onChoose,
  onClose,
}: StoryDialogueModalProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!open || !dialogue) return null;

  const isAmbient = dialogue.sceneId.startsWith('maya_ambient');

  return (
    <div
      className="fixed inset-0 z-40 flex items-end md:items-center justify-center bg-black/75 p-3 md:p-6 pointer-events-auto"
      onClick={(e) => {
        if (isAmbient && e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(96vw,640px)] max-h-[90dvh] overflow-y-auto touch-pan-y overscroll-contain rounded-2xl border-2 border-rose-400/80 bg-[#101622] p-4 md:p-5 shadow-2xl space-y-4">
        {/* Header Row */}
        <div className="flex items-start justify-between gap-3 border-b border-white/12 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-14 w-14 shrink-0 rounded-xl border border-rose-300/40 bg-[#090d16] overflow-hidden flex items-center justify-center">
              {!imgFailed ? (
                <img
                  src={dialogue.avatarUrl}
                  alt={dialogue.speakerName}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="font-display text-lg font-black text-rose-300">
                  {dialogue.speakerName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-base font-extrabold text-white truncate">
                  {dialogue.speakerName}
                </h2>
                <span className="rounded-md border border-rose-400/45 bg-rose-950/60 px-2 py-0.5 text-[10px] font-bold text-rose-200 whitespace-nowrap">
                  {dialogue.moodLabel}
                </span>
              </div>
              <div className="text-[11px] font-medium text-slate-400 mt-0.5 truncate">
                {dialogue.speakerRole}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-num rounded-md border border-white/15 bg-black/40 px-2 py-1 text-[10px] font-bold text-slate-300">
              {dialogue.stepIndex + 1}/{dialogue.totalSteps}
            </span>
            {isAmbient && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-slate-700 hover:bg-slate-600 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer whitespace-nowrap"
              >
                Leave
              </button>
            )}
          </div>
        </div>

        {/* Prompt Narrative */}
        <div className="rounded-xl border border-white/10 bg-black/35 px-3.5 py-3 text-[13px] md:text-sm text-slate-100 leading-relaxed">
          {dialogue.promptText}
        </div>

        {/* Dialogue Choices */}
        <div className="space-y-2">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
            Choose Noah&apos;s Response
          </div>
          {dialogue.choices.map((c) => {
            const badge = TONE_BADGES[c.tone] ?? TONE_BADGES.honest;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onChoose(c.id)}
                className="w-full text-left rounded-xl border border-white/15 bg-white/5 hover:bg-rose-950/35 hover:border-rose-400/60 px-3.5 py-2.5 cursor-pointer transition-colors space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide whitespace-nowrap ${badge.cls}`}
                  >
                    {badge.label}
                  </span>
                  {c.hint && (
                    <span className="text-[10px] font-semibold text-slate-400">{c.hint}</span>
                  )}
                </div>
                <div className="text-xs md:text-[13px] font-semibold text-white leading-snug">
                  {c.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
