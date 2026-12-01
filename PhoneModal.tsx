import { useEffect, useRef, useState } from 'react';
import {
  ROMANCE_STAGES,
  STORY_ACTS,
  STORY_CAST,
  STORY_ENDINGS,
  STORY_MISSIONS_OUTLINE,
} from '../game/story/storyBible';
import {
  STORY_DATE_ACTIVITIES,
  evaluateStoryEnding,
  getBondHeadline,
  getRomanceStageInfo,
} from '../game/story/romanceSystem';
import {
  MainStoryState,
  MinimapSnapshot,
  PhoneTab,
  StoryDateActivityId,
} from '../game/types';
import { WaypointPos } from './mapRenderer';

interface PhoneModalProps {
  open: boolean;
  initialTab?: PhoneTab;
  mainStory: MainStoryState;
  minimap: MinimapSnapshot | null;
  totalFunds: number;
  onClose: () => void;
  onMarkRead: () => void;
  onReplyMessage: (msgId: string, optionId: string) => void;
  onCallMaya: () => void;
  onStartDate: (activityId: StoryDateActivityId) => void;
  onCancelDate: () => void;
  onStartStoryMission: (missionId?: string) => void;
  onAbandonStoryMission: () => void;
  onSetWaypoint: (wp: WaypointPos) => void;
}

const TABS: { id: PhoneTab; label: string }[] = [
  { id: 'messages', label: 'Messages' },
  { id: 'contacts', label: 'Contacts & Dates' },
  { id: 'story', label: 'Story Roadmap' },
  { id: 'gps', label: 'GPS Pins' },
  { id: 'photos', label: 'Photos' },
];

const STORY_LOCATIONS: { label: string; subtitle: string; x: number; z: number }[] = [
  { label: 'Grove Cul-de-Sac', subtitle: 'Noah’s Home Block & Trey', x: -28, z: 24 },
  { label: 'Leonida Oceanfront Pier', subtitle: 'Evening Walk · Where You Reconnected', x: 0, z: 186 },
  { label: 'Palm Residence', subtitle: 'Maya’s Home Apartment', x: -28, z: 126 },
  { label: 'Skyline Café Booth', subtitle: 'Morning Coffee Spot', x: -22, z: -24 },
  { label: 'Downtown Design Studio', subtitle: 'Maya’s Architecture Studio', x: 36, z: -30 },
  { label: 'South Family Garage', subtitle: 'Old Cross Garage & Pay’n’Spray', x: -28, z: 54 },
  { label: 'Vinewood Hills Overlook', subtitle: 'City Sunset Viewpoint', x: -104, z: -120 },
  { label: 'Neon Pier Lounge', subtitle: 'Act I Finale Terrace', x: 0, z: 182 },
];

export function PhoneModal({
  open,
  initialTab,
  mainStory,
  minimap,
  totalFunds,
  onClose,
  onMarkRead,
  onReplyMessage,
  onCallMaya,
  onStartDate,
  onCancelDate,
  onStartStoryMission,
  onAbandonStoryMission,
  onSetWaypoint,
}: PhoneModalProps) {
  const [tab, setTab] = useState<PhoneTab>(initialTab ?? 'messages');
  const [selectedAct, setSelectedAct] = useState<1 | 2 | 3 | 4 | 5>(mainStory.currentAct);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});
  const onMarkReadRef = useRef(onMarkRead);
  onMarkReadRef.current = onMarkRead;
  const wasOpenRef = useRef(false);
  const currentActRef = useRef(mainStory.currentAct);
  currentActRef.current = mainStory.currentAct;

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setTab(initialTab ?? 'messages');
      setSelectedAct(currentActRef.current);
      onMarkReadRef.current();
    } else if (!open) {
      wasOpenRef.current = false;
      return;
    }
    wasOpenRef.current = open;
  }, [open, initialTab]);

  useEffect(() => {
    if (open && initialTab) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const maya = mainStory.maya;
  const stageInfo = getRomanceStageInfo(maya.stage);
  const bondHeadline = getBondHeadline(maya);
  const projectedEndingId = evaluateStoryEnding(mainStory);
  const projectedEnding = STORY_ENDINGS.find((e) => e.id === projectedEndingId) ?? STORY_ENDINGS[0];
  const unreadCount = mainStory.phone.messages.filter((m) => m.unread).length;

  const currentOutline =
    STORY_MISSIONS_OUTLINE[mainStory.currentMissionIndex] ?? STORY_MISSIONS_OUTLINE[0];
  const actMissions = STORY_MISSIONS_OUTLINE.filter((m) => m.act === selectedAct);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-2.5 sm:p-3 pointer-events-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(96vw,740px)] max-h-[90dvh] flex flex-col rounded-2xl border-2 border-rose-400/80 bg-[#0e1420] shadow-2xl overflow-hidden">
        {/* Phone Top Status Bar */}
        <div className="flex items-center justify-between gap-2.5 border-b border-white/12 bg-[#090e17] px-3.5 sm:px-4 py-2.5 sm:py-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xs sm:text-sm md:text-base font-extrabold tracking-wide text-rose-200 truncate">
                NOAH&apos;S PHONE · A LOVE WORTH FIGHTING FOR
              </h2>
              <span className="font-mono-num rounded border border-emerald-400/40 bg-emerald-950/70 px-1.5 sm:px-2 py-0.5 text-[10px] font-bold text-emerald-300 whitespace-nowrap shrink-0">
                ${totalFunds.toLocaleString()}
              </span>
            </div>
            <div className="text-[10.5px] sm:text-[11px] text-slate-300 mt-0.5 truncate">
              Act {mainStory.currentAct}/5 · Maya Stage {maya.stage}/9 ({bondHeadline})
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-red-700 hover:bg-red-600 px-2.5 sm:px-3 py-1.5 text-xs font-bold text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            Close<span className="hidden sm:inline"> (P)</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 border-b border-white/10 bg-[#0b101b] px-3 py-2 overflow-x-auto touch-pan-x shrink-0">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-rose-500 text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {t.label}
                {t.id === 'messages' && unreadCount > 0 ? ` (${unreadCount})` : ''}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 overflow-y-auto touch-pan-y overscroll-contain p-3.5 sm:p-4 space-y-3">
          {tab === 'messages' && (
            <div className="space-y-2.5">
              {mainStory.phone.messages.map((msg) => (
                <div
                  key={msg.id}
                  className="rounded-xl border border-white/12 bg-white/5 p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-amber-200">{msg.senderName}</span>
                    <span className="font-mono-num text-[10px] text-slate-400">{msg.timeLabel}</span>
                  </div>
                  <p className="text-xs text-slate-100 leading-relaxed">{msg.text}</p>
                  {msg.replyOptions && msg.replyOptions.length > 0 && (
                    <div className="pt-1 space-y-1.5 border-t border-white/10">
                      {msg.chosenReplyId ? (
                        <div className="text-[11px] font-semibold text-emerald-300">
                          Replied:{' '}
                          {msg.replyOptions.find((o) => o.id === msg.chosenReplyId)?.label ?? 'Sent'}
                        </div>
                      ) : (
                        msg.replyOptions.map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => onReplyMessage(msg.id, opt.id)}
                            className="w-full text-left rounded-lg border border-rose-400/40 bg-rose-950/30 hover:bg-rose-900/45 px-3 py-1.5 text-[11px] font-semibold text-rose-100 cursor-pointer transition-colors"
                          >
                            Reply: &ldquo;{opt.label}&rdquo;
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === 'contacts' && (
            <div className="space-y-3.5">
              {/* Maya Featured Bond & Dates Panel */}
              <div className="rounded-xl border border-rose-400/50 bg-rose-950/25 p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                      Female Lead · Romance Stage {maya.stage}/9
                    </div>
                    <h3 className="font-display text-base font-extrabold text-white">
                      Maya Rivera — {stageInfo.title}
                    </h3>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      Now: <span className="font-semibold text-amber-200">{maya.scheduleLabel}</span> · Mood:{' '}
                      <span className="capitalize font-semibold text-rose-200">{maya.mood}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={onCallMaya}
                      className="rounded-lg border border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer whitespace-nowrap"
                    >
                      Call Maya
                    </button>
                    {minimap?.mayaPos && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!minimap.mayaPos) return;
                          onSetWaypoint({
                            x: minimap.mayaPos.x,
                            z: minimap.mayaPos.z,
                            label: 'Maya Rivera',
                          });
                          onClose();
                        }}
                        className="rounded-lg border border-rose-300/60 bg-rose-600/80 hover:bg-rose-500 px-2.5 py-1.5 text-xs font-extrabold text-white cursor-pointer whitespace-nowrap"
                      >
                        GPS
                      </button>
                    )}
                  </div>
                </div>

                {maya.activeDate ? (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-400/50 bg-amber-950/40 px-3 py-2">
                    <div className="text-xs font-bold text-amber-200">
                      Active Date: {maya.activeDate.title} ({maya.activeDate.pickedUp ? 'Drive to venue' : 'Pick up Maya'})
                    </div>
                    <button
                      type="button"
                      onClick={onCancelDate}
                      className="rounded-md bg-red-700 hover:bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                      Invite Maya on a 3D Playable Date (Completed: {maya.datesCompleted})
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {STORY_DATE_ACTIVITIES.map((d) => {
                        const locked = maya.stage < d.minStage;
                        return (
                          <div
                            key={d.id}
                            className="rounded-lg border border-white/12 bg-black/35 p-2.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">{d.title}</div>
                              <div className="text-[10px] text-slate-400 leading-snug line-clamp-2">
                                {d.subtitle}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => onStartDate(d.id)}
                              className={`shrink-0 rounded-md border px-2.5 py-1.5 text-[11px] font-extrabold whitespace-nowrap ${
                                locked
                                  ? 'border-white/15 bg-white/5 text-slate-500 cursor-not-allowed'
                                  : 'border-rose-400/60 bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
                              }`}
                            >
                              {locked ? `Stage ${d.minStage}` : d.cost > 0 ? `Go ($${d.cost})` : 'Go Free'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Cast Directory */}
              <div className="space-y-2">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300">
                  Key Characters in Los Santos
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {STORY_CAST.map((c) => {
                    const failed = Boolean(failedAvatars[c.id]);
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl border border-white/10 bg-white/5 p-2.5 flex items-start gap-2.5"
                      >
                        <div className="h-11 w-11 shrink-0 rounded-lg border border-white/15 bg-[#090d16] overflow-hidden flex items-center justify-center">
                          {!failed ? (
                            <img
                              src={c.avatarUrl}
                              alt={c.name}
                              referrerPolicy="no-referrer"
                              onError={() => setFailedAvatars((prev) => ({ ...prev, [c.id]: true }))}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <span className="font-display text-xs font-black text-amber-300">
                              {c.name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">{c.name}</div>
                          <div className="text-[10px] font-semibold text-amber-300 truncate">{c.role}</div>
                          <div className="text-[10px] text-slate-300 mt-0.5 leading-snug">{c.summary}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'story' && (
            <div className="space-y-3.5">
              {/* Current Chapter Control */}
              <div className="rounded-xl border border-amber-400/50 bg-amber-950/25 p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                    Current Story Chapter · {mainStory.completedStoryMissions.length}/{STORY_MISSIONS_OUTLINE.length} Missions
                  </div>
                  <div className="text-sm font-extrabold text-white">
                    {currentOutline.id}: {currentOutline.title}
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {mainStory.activeStoryMission
                      ? mainStory.activeStoryMission.objectiveText
                      : currentOutline.objectiveHint}
                  </div>
                </div>
                {mainStory.activeStoryMission ? (
                  <button
                    type="button"
                    onClick={onAbandonStoryMission}
                    className="rounded-lg border border-red-400/60 bg-red-800/80 hover:bg-red-700 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer whitespace-nowrap"
                  >
                    Pause Story
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onStartStoryMission(currentOutline.id)}
                    className="rounded-lg border border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer whitespace-nowrap"
                  >
                    Play {currentOutline.id}
                  </button>
                )}
              </div>

              {/* Ending Trajectory & Romance Stages */}
              <div className="rounded-xl border border-rose-400/35 bg-white/5 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-rose-200">
                    Ending Trajectory: {projectedEnding.title}
                  </span>
                  <span className="font-mono-num text-[10px] font-bold text-slate-300">
                    Dates {maya.datesCompleted} · Promises {maya.keptPromises} · Lies {maya.liesCaught}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">{projectedEnding.tagline}</p>
                <div className="grid grid-cols-3 md:grid-cols-9 gap-1 pt-1">
                  {ROMANCE_STAGES.map((st) => (
                    <div
                      key={st.stage}
                      title={`${st.stage}. ${st.title}: ${st.unlockNote}`}
                      className={`rounded-md border px-1.5 py-1 text-center text-[9.5px] font-bold truncate ${
                        maya.stage >= st.stage
                          ? 'border-rose-400/70 bg-rose-600/35 text-rose-100'
                          : 'border-white/10 bg-black/30 text-slate-500'
                      }`}
                    >
                      {st.stage}. {st.title.split(' ')[0]}
                    </div>
                  ))}
                </div>
              </div>

              {/* 5-Act 45-Mission Explorer */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 overflow-x-auto touch-pan-x">
                  {STORY_ACTS.map((a) => (
                    <button
                      key={a.act}
                      type="button"
                      onClick={() => setSelectedAct(a.act)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap cursor-pointer ${
                        selectedAct === a.act
                          ? 'border-amber-300 bg-amber-500 text-slate-950'
                          : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      Act {a.act}: {a.missionRange}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  {actMissions.map((m) => {
                    const done = mainStory.completedStoryMissions.includes(m.id);
                    const isRunning = mainStory.activeStoryMission?.missionId === m.id;
                    const playableNow = m.implementedInPhase === 1;
                    return (
                      <div
                        key={m.id}
                        className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono-num text-[10px] font-extrabold text-amber-300">
                              {m.id}
                            </span>
                            <span className="text-xs font-bold text-white truncate">{m.title}</span>
                            {done && (
                              <span className="rounded bg-emerald-500/20 border border-emerald-400/50 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-200">
                                DONE
                              </span>
                            )}
                          </div>
                          <div className="text-[10.5px] text-slate-300 mt-0.5 leading-snug">{m.summary}</div>
                        </div>
                        {playableNow ? (
                          <button
                            type="button"
                            onClick={() => onStartStoryMission(m.id)}
                            className={`shrink-0 rounded-md border px-2.5 py-1 text-[10.5px] font-extrabold whitespace-nowrap cursor-pointer ${
                              isRunning
                                ? 'border-amber-300 bg-amber-500 text-slate-950'
                                : 'border-emerald-400/50 bg-emerald-700 hover:bg-emerald-600 text-white'
                            }`}
                          >
                            {isRunning ? 'Active' : done ? 'Replay' : 'Play'}
                          </button>
                        ) : (
                          <span className="shrink-0 rounded-md border border-white/15 bg-black/35 px-2 py-1 text-[10px] font-bold text-slate-400 whitespace-nowrap">
                            Act {m.act} Roadmap
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Maya's Key Memories */}
              {maya.memories.length > 0 && (
                <div className="space-y-1.5 pt-1 border-t border-white/10">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                    Maya&apos;s Memories of You
                  </div>
                  {maya.memories.slice(0, 6).map((mem) => (
                    <div
                      key={mem.id}
                      className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 flex items-start justify-between gap-2"
                    >
                      <div>
                        <div className="text-[11px] font-bold text-white">{mem.title}</div>
                        <div className="text-[10px] text-slate-300">{mem.detail}</div>
                      </div>
                      <span className="font-mono-num text-[9.5px] text-slate-400 shrink-0">
                        {mem.timeLabel}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'gps' && (
            <div className="space-y-2">
              {minimap?.mayaPos && (
                <button
                  type="button"
                  onClick={() => {
                    if (!minimap.mayaPos) return;
                    onSetWaypoint({ x: minimap.mayaPos.x, z: minimap.mayaPos.z, label: 'Maya Rivera' });
                    onClose();
                  }}
                  className="w-full text-left rounded-xl border border-rose-400/60 bg-rose-950/35 hover:bg-rose-900/45 px-3.5 py-2.5 flex items-center justify-between cursor-pointer"
                >
                  <div>
                    <div className="text-xs font-extrabold text-rose-200">Maya Rivera (Live GPS)</div>
                    <div className="text-[11px] text-slate-300">{maya.scheduleLabel}</div>
                  </div>
                  <span className="font-mono-num text-[11px] font-bold text-white">
                    {Math.round(minimap.mayaPos.x)}, {Math.round(minimap.mayaPos.z)}
                  </span>
                </button>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {STORY_LOCATIONS.map((loc) => (
                  <button
                    key={loc.label}
                    type="button"
                    onClick={() => {
                      onSetWaypoint({ x: loc.x, z: loc.z, label: loc.label });
                      onClose();
                    }}
                    className="text-left rounded-xl border border-white/12 bg-white/5 hover:bg-white/10 px-3 py-2 cursor-pointer transition-colors"
                  >
                    <div className="text-xs font-bold text-amber-200">{loc.label}</div>
                    <div className="text-[10.5px] text-slate-300">{loc.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'photos' && (
            <div className="space-y-2">
              {mainStory.phone.photos.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-center text-xs text-slate-300">
                  No photos saved yet. Go on dates with Maya or reach Act I story moments to capture memories together!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {mainStory.phone.photos.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-white/15 bg-white/5 overflow-hidden"
                    >
                      <div
                        className="h-20 px-3 py-2 flex flex-col justify-between"
                        style={{
                          background: `linear-gradient(135deg, ${p.accentColor ?? '#f43f5e'}44, #0b111d)`,
                        }}
                      >
                        <div className="flex items-center justify-between text-[10px] font-bold text-white/90">
                          <span>{p.location}</span>
                          <span className="font-mono-num">{p.timeLabel}</span>
                        </div>
                        <div className="font-display text-sm font-extrabold text-white">{p.title}</div>
                      </div>
                      <div className="p-2.5 text-[11px] text-slate-300 leading-snug">{p.caption}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
