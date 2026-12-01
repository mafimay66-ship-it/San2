import { useState } from 'react';
import {
  BUSINESSES_CATALOG,
  DATE_ACTIVITIES,
  DATE_CONTACTS_CATALOG,
  DateActivityId,
  ENTERTAINMENT_VENUES,
  EntertainmentDef,
  JOBS_CATALOG,
  PROPERTIES_CATALOG,
  RESTAURANT_MENU,
  SKILLS_CATALOG,
  computeBusinessCycleBreakdown,
  computeGarageCapacity,
  computeNetPassivePerCycle,
  computePropertyCycleRent,
  getRepRankInfo,
  getSkillXpForNextLevel,
  getXpForNextLevel,
} from '../game/lifeSim';
import { getStorylineById } from '../game/storylines';
import {
  BusinessId,
  DateContactId,
  HudSnapshot,
  JobId,
  LifeSimState,
  LifeSimTab,
  PropertyId,
} from '../game/types';

interface LifeSimModalProps {
  open: boolean;
  initialTab?: LifeSimTab;
  hud: HudSnapshot;
  lifeSim: LifeSimState;
  onClose: () => void;
  onBankDeposit: (amount: number) => void;
  onBankWithdraw: (amount: number) => void;
  onWorkJob: (jobId: JobId) => void;
  onCancelSideHustle: () => void;
  onBuyBusiness: (id: BusinessId) => void;
  onUpgradeBusiness: (id: BusinessId) => void;
  onHireEmployee: (bizId: BusinessId) => void;
  onTrainEmployee: (bizId: BusinessId, empId: string) => void;
  onBonusEmployee: (bizId: BusinessId, empId: string) => void;
  onFireEmployee: (bizId: BusinessId, empId: string) => void;
  onBuyProperty: (id: PropertyId) => void;
  onUpgradeProperty: (id: PropertyId) => void;
  onSetHomeProperty: (id: PropertyId) => void;
  onRestAtProperty: (id?: PropertyId) => void;
  onStoreCurrentVehicle: () => void;
  onSummonGarageVehicle: (uid: string) => void;
  onUpgradeGarageVehicle: (uid: string, stat: 'engine' | 'armor' | 'nitro') => void;
  onResprayGarageVehicle: (uid: string) => void;
  onSellGarageVehicle: (uid: string) => void;
  onDoDateActivity: (contactId: DateContactId, activityId: DateActivityId) => void;
  onUseContactFavor: (contactId: DateContactId) => void;
  onBuyRestaurantItem: (itemId: string) => void;
  onDoEntertainment: (entId: EntertainmentDef['id']) => void;
  onOpenStorylines: () => void;
}

const TABS: { id: LifeSimTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'bank_jobs', label: 'Bank & Jobs' },
  { id: 'businesses', label: 'Businesses' },
  { id: 'properties', label: 'Homes & Garage' },
  { id: 'dating', label: 'Dating & Contacts' },
  { id: 'dining', label: 'Dining & Leisure' },
];

export function LifeSimModal({
  open,
  initialTab,
  hud,
  lifeSim,
  onClose,
  onBankDeposit,
  onBankWithdraw,
  onWorkJob,
  onCancelSideHustle,
  onBuyBusiness,
  onUpgradeBusiness,
  onHireEmployee,
  onTrainEmployee,
  onBonusEmployee,
  onFireEmployee,
  onBuyProperty,
  onUpgradeProperty,
  onSetHomeProperty,
  onRestAtProperty,
  onStoreCurrentVehicle,
  onSummonGarageVehicle,
  onUpgradeGarageVehicle,
  onResprayGarageVehicle,
  onSellGarageVehicle,
  onDoDateActivity,
  onUseContactFavor,
  onBuyRestaurantItem,
  onDoEntertainment,
  onOpenStorylines,
}: LifeSimModalProps) {
  const [tab, setTab] = useState<LifeSimTab>(initialTab ?? 'overview');
  const [prevInitialTab, setPrevInitialTab] = useState<LifeSimTab | undefined>(initialTab);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});

  if (initialTab && initialTab !== prevInitialTab) {
    setPrevInitialTab(initialTab);
    setTab(initialTab);
  }

  if (!open) return null;

  const story = getStorylineById(hud.storylineId);
  const passive = computeNetPassivePerCycle(lifeSim, hud.storylineId);
  const repInfo = getRepRankInfo(lifeSim.reputation);
  const xpNext = getXpForNextLevel(lifeSim.level);
  const xpPct = Math.min(100, Math.round((lifeSim.xp / Math.max(1, xpNext)) * 100));
  const garageCap = computeGarageCapacity(lifeSim);
  const summary = hud.lifeSummary;
  const totalFunds = hud.cash + lifeSim.bankBalance;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-3 md:p-4 pointer-events-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(96vw,780px)] max-h-[90dvh] flex flex-col rounded-2xl border-2 border-amber-400/85 bg-[#121822] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/15 px-4 py-3 bg-[#0d121a]">
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 truncate">
              {story.chapterCode} · {story.protagonist} · {repInfo.title}
            </div>
            <h2 className="font-display text-base md:text-lg font-extrabold tracking-wide text-white truncate">
              LOS SANTOS LIFE & EMPIRE HUB
            </h2>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right hidden sm:block">
              <div className="font-mono-num text-xs font-extrabold text-emerald-300">
                Cash ${hud.cash.toLocaleString()}
              </div>
              <div className="font-mono-num text-xs font-extrabold text-sky-300">
                Bank ${lifeSim.bankBalance.toLocaleString()}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-red-700 hover:bg-red-600 px-3 py-2 text-xs font-bold text-white cursor-pointer transition-colors whitespace-nowrap shrink-0"
            >
              Close
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 md:grid-cols-6 gap-1 border-b border-white/12 bg-[#0b0f16] p-1.5 shrink-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-2 py-2 text-[11px] font-extrabold tracking-wide cursor-pointer transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-amber-500 text-slate-950 shadow'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto touch-pan-y overscroll-contain p-4 space-y-4">
          {/* Compact Money Strip on Mobile */}
          <div className="flex sm:hidden items-center justify-between rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs font-mono-num font-bold">
            <span className="text-emerald-300">Cash ${hud.cash.toLocaleString()}</span>
            <span className="text-sky-300">Bank ${lifeSim.bankBalance.toLocaleString()}</span>
          </div>

          {tab === 'overview' && (
            <div className="space-y-4">
              {/* Top Character & Campaign Card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/15 bg-white/5 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                        Character Progression
                      </div>
                      <div className="font-display text-lg font-extrabold text-white">
                        Level {lifeSim.level} · {repInfo.title}
                      </div>
                    </div>
                    <div className="text-right font-mono-num">
                      <div className="text-xs font-bold text-emerald-300">Rep {lifeSim.reputation}</div>
                      <div className="text-[11px] text-slate-400">
                        +{repInfo.missionBonusPct}% Mission Pay
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-300 font-mono-num">
                      <span>Level XP</span>
                      <span>
                        {lifeSim.xp} / {xpNext}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/60 overflow-hidden border border-white/10">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-emerald-400"
                        style={{ width: `${xpPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center font-mono-num">
                    <div className="rounded-lg bg-black/35 border border-white/10 py-1.5 px-2">
                      <div className="text-[10px] text-slate-400">Mood</div>
                      <div className="text-xs font-extrabold text-amber-200">{lifeSim.mood}%</div>
                    </div>
                    <div className="rounded-lg bg-black/35 border border-white/10 py-1.5 px-2">
                      <div className="text-[10px] text-slate-400">Max HP / Armor</div>
                      <div className="text-xs font-extrabold text-emerald-300">
                        {hud.maxHp} / {hud.maxArmor}
                      </div>
                    </div>
                    <div className="rounded-lg bg-black/35 border border-white/10 py-1.5 px-2">
                      <div className="text-[10px] text-slate-400">Cycle Income</div>
                      <div className="text-xs font-extrabold text-sky-300">+${passive.netTotal}</div>
                    </div>
                  </div>
                </div>

                {/* Campaign Integration Card */}
                <div className="rounded-xl border border-amber-400/35 bg-amber-950/20 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                        Active Campaign Perks
                      </div>
                      <div className="font-display text-base font-extrabold text-white">{story.title}</div>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenStorylines}
                      className="rounded-lg border border-amber-400/60 bg-amber-500/20 hover:bg-amber-500/35 px-2.5 py-1 text-[11px] font-extrabold text-amber-200 cursor-pointer whitespace-nowrap"
                    >
                      Switch (4)
                    </button>
                  </div>
                  <div className="text-xs text-slate-200 leading-snug">{story.perkSummary}</div>
                  <div className="rounded-lg border border-white/12 bg-black/35 px-2.5 py-2 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="text-slate-300">Campaign Milestone</span>
                      <span className={summary.campaignMilestoneDone ? 'text-emerald-300' : 'text-amber-300'}>
                        {summary.campaignMilestoneDone ? 'Completed' : summary.campaignMilestoneProgress}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">{story.perks.campaignMilestoneLabel}</div>
                  </div>
                </div>
              </div>

              {/* 4 Gameplay Skills */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  Character Skills (Affect Combat, Driving, Shop Prices & Business)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SKILLS_CATALOG.map((sk) => {
                    const lv = lifeSim.skills[sk.id];
                    const sxp = lifeSim.skillXp[sk.id];
                    const need = getSkillXpForNextLevel(lv);
                    const pct = lv >= 10 ? 100 : Math.min(100, Math.round((sxp / Math.max(1, need)) * 100));
                    return (
                      <div key={sk.id} className="rounded-xl border border-white/12 bg-white/5 p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-white">{sk.name}</span>
                          <span className="font-mono-num text-xs font-extrabold text-amber-300">
                            Lv {lv}/10
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300">{sk.effectPerLevel}</div>
                        <div className="h-1.5 rounded-full bg-black/60 overflow-hidden">
                          <div className="h-full bg-sky-400" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Passive Cashflow Breakdown */}
              <div className="rounded-xl border border-white/12 bg-white/5 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                    Passive Income Statement (Every 35s → Pacific Bank)
                  </span>
                  <span className="font-mono-num text-xs font-extrabold text-emerald-300">
                    Net +${passive.netTotal}/cycle
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono-num">
                  <div className="rounded-lg bg-black/35 p-2">
                    <div className="text-[10px] text-slate-400">Businesses</div>
                    <div className="font-bold text-emerald-300">+${passive.bizGross}</div>
                  </div>
                  <div className="rounded-lg bg-black/35 p-2">
                    <div className="text-[10px] text-slate-400">Property Rent</div>
                    <div className="font-bold text-emerald-300">+${passive.propertyRent}</div>
                  </div>
                  <div className="rounded-lg bg-black/35 p-2">
                    <div className="text-[10px] text-slate-400">Bank Interest</div>
                    <div className="font-bold text-sky-300">+${passive.bankInterest}</div>
                  </div>
                  <div className="rounded-lg bg-black/35 p-2">
                    <div className="text-[10px] text-slate-400">Partner Tips</div>
                    <div className="font-bold text-amber-300">+${passive.partnerTip}</div>
                  </div>
                  <div className="rounded-lg bg-black/35 p-2">
                    <div className="text-[10px] text-slate-400">Staff Payroll</div>
                    <div className="font-bold text-rose-300">−${passive.wages}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'bank_jobs' && (
            <div className="space-y-4">
              {/* Pacific Bank Panel */}
              <div className="rounded-xl border border-sky-400/35 bg-sky-950/20 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                      Pacific Bank Account
                    </div>
                    <div className="text-xs text-slate-300">
                      Banked funds earn {lifeSim.businesses.venture_biz?.owned ? '4%' : '2%'} cycle interest and are
                      100% protected from hospital fees.
                    </div>
                  </div>
                  <div className="text-right font-mono-num">
                    <div className="text-base font-black text-sky-300">
                      ${lifeSim.bankBalance.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-emerald-300">
                      Pocket ${hud.cash.toLocaleString()}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-300">Deposit to Bank</div>
                    <div className="flex flex-wrap gap-1.5">
                      {[100, 500, 1000].map((amt) => (
                        <button
                          key={`dep_${amt}`}
                          type="button"
                          onClick={() => onBankDeposit(amt)}
                          className="font-mono-num rounded-lg border border-sky-400/50 bg-sky-800/70 hover:bg-sky-700 px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          +${amt}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => onBankDeposit(hud.cash)}
                        className="rounded-lg border border-sky-300/60 bg-sky-600 hover:bg-sky-500 px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        All Cash
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-300">Withdraw to Pocket</div>
                    <div className="flex flex-wrap gap-1.5">
                      {[100, 500, 1000].map((amt) => (
                        <button
                          key={`wdr_${amt}`}
                          type="button"
                          onClick={() => onBankWithdraw(amt)}
                          className="font-mono-num rounded-lg border border-emerald-400/50 bg-emerald-800/70 hover:bg-emerald-700 px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                        >
                          ${amt}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => onBankWithdraw(lifeSim.bankBalance)}
                        className="rounded-lg border border-emerald-300/60 bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
                      >
                        Max
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Active Side Hustle Banner */}
              {lifeSim.activeHustle && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/65 bg-amber-950/35 px-3.5 py-2.5">
                  <div>
                    <div className="text-xs font-extrabold text-amber-300">
                      ACTIVE HUSTLE · {lifeSim.activeHustle.title}
                    </div>
                    <div className="text-xs text-slate-200">
                      Head to {lifeSim.activeHustle.targetLabel} · Reward ${lifeSim.activeHustle.payout} ·{' '}
                      <span className="font-mono-num">{Math.ceil(lifeSim.activeHustle.remainingSec)}s left</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onCancelSideHustle}
                    className="rounded-lg border border-red-400/60 bg-red-800 hover:bg-red-700 px-3 py-1.5 text-xs font-bold text-white cursor-pointer shrink-0"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {/* Jobs & Side Hustles */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  Career Shifts & In-World Side Hustles
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {JOBS_CATALOG.map((job) => {
                    const cd = Math.ceil(lifeSim.jobCooldowns[job.id] ?? 0);
                    const isSpecialty = story.perks.jobSpecialtyIds.includes(job.id);
                    const estPay = Math.round(
                      job.basePay *
                        (isSpecialty ? story.perks.jobSpecialtyMultiplier : 1) *
                        (1 + (lifeSim.skills[job.skillId] - 1) * 0.08) *
                        (1 + (lifeSim.skills.business - 1) * 0.05) *
                        (lifeSim.mood >= 70 ? 1.1 : 1)
                    );
                    return (
                      <div
                        key={job.id}
                        className="rounded-xl border border-white/12 bg-white/5 p-3 flex flex-col justify-between gap-2.5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-xs font-extrabold text-white">{job.title}</div>
                            <span className="font-mono-num text-xs font-extrabold text-emerald-300 shrink-0">
                              +${estPay}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {job.category === 'hustle' ? 'Live 3D Route' : 'Instant Shift'} · +{job.repReward} Rep · +
                            {job.xpReward} XP ({job.skillId})
                            {isSpecialty ? ' · Campaign Bonus' : ''}
                          </div>
                          <div className="text-[11px] text-slate-300 mt-1 leading-snug">{job.subtitle}</div>
                        </div>
                        <button
                          type="button"
                          disabled={cd > 0}
                          onClick={() => onWorkJob(job.id)}
                          className={`rounded-lg border py-2 px-3 text-xs font-extrabold transition-colors ${
                            cd > 0
                              ? 'border-white/15 bg-black/35 text-slate-400 cursor-default font-mono-num'
                              : job.category === 'hustle'
                              ? 'border-amber-400/60 bg-amber-600 hover:bg-amber-500 text-slate-950 cursor-pointer'
                              : 'border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer'
                          }`}
                        >
                          {cd > 0
                            ? `Ready in ${cd}s`
                            : job.category === 'hustle'
                            ? 'Start Live Route'
                            : 'Work Shift Now'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'businesses' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-300">
                Acquire commercial venues across Los Santos. Owned businesses generate passive bank deposits every
                35s, grant gameplay perks, and let you hire, train, and motivate staff.
              </div>
              {BUSINESSES_CATALOG.map((def) => {
                const st = lifeSim.businesses[def.id];
                const buyCost = Math.round(def.cost * story.perks.propertyDiscountMultiplier);
                const upgradeCost = Math.round(def.cost * 0.55 * (st?.level ?? 1));
                const breakdown = computeBusinessCycleBreakdown(def, st, lifeSim, hud.storylineId);
                return (
                  <div
                    key={def.id}
                    className={`rounded-xl border p-3.5 space-y-2.5 ${
                      st.owned ? 'border-emerald-400/45 bg-emerald-950/15' : 'border-white/12 bg-white/5'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-white">{def.name}</div>
                        <div className="text-[11px] text-slate-400">
                          {def.district} · Base ${def.baseIncome}/cycle · Staff {st.employees.length}/{def.maxStaff}
                        </div>
                        <div className="text-[11px] font-semibold text-amber-200 mt-0.5">{def.perkLabel}</div>
                      </div>
                      {!st.owned ? (
                        <button
                          type="button"
                          onClick={() => onBuyBusiness(def.id)}
                          className={`font-mono-num rounded-lg border px-3 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                            totalFunds >= buyCost
                              ? 'border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 text-white'
                              : 'border-white/20 bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          Buy ${buyCost.toLocaleString()}
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-xs font-extrabold text-emerald-300">
                            Tier {st.level}/3 · Net +${breakdown.net}/cycle
                          </span>
                          {st.level < 3 && (
                            <button
                              type="button"
                              onClick={() => onUpgradeBusiness(def.id)}
                              className="font-mono-num rounded-lg border border-sky-400/60 bg-sky-700 hover:bg-sky-600 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer whitespace-nowrap"
                            >
                              Upgrade ${upgradeCost}
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={st.employees.length >= def.maxStaff}
                            onClick={() => onHireEmployee(def.id)}
                            className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap ${
                              st.employees.length >= def.maxStaff
                                ? 'border-white/15 bg-black/30 text-slate-500 cursor-default'
                                : 'border-amber-400/60 bg-amber-600 hover:bg-amber-500 text-slate-950 cursor-pointer'
                            }`}
                          >
                            Hire $180
                          </button>
                        </div>
                      )}
                    </div>

                    {st.owned && (
                      <div className="border-t border-white/10 pt-2 space-y-1.5">
                        {st.employees.length === 0 ? (
                          <div className="text-[11px] text-slate-400">
                            No staff hired yet — hire a {def.roleLabel} to scale cycle profits.
                          </div>
                        ) : (
                          st.employees.map((emp) => (
                            <div
                              key={emp.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-black/35 border border-white/10 px-2.5 py-1.5"
                            >
                              <div className="text-[11px]">
                                <span className="font-bold text-white">{emp.name}</span>{' '}
                                <span className="text-slate-400">
                                  · {emp.role} · Skill {emp.skillLevel}/3 · Morale {emp.morale}% · Wage ${emp.wage}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {emp.skillLevel < 3 && (
                                  <button
                                    type="button"
                                    onClick={() => onTrainEmployee(def.id, emp.id)}
                                    className="font-mono-num rounded border border-sky-400/50 bg-sky-800/80 hover:bg-sky-700 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                                  >
                                    Train ${140 * emp.skillLevel}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onBonusEmployee(def.id, emp.id)}
                                  className="font-mono-num rounded border border-emerald-400/50 bg-emerald-800/80 hover:bg-emerald-700 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                                >
                                  Bonus $75
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onFireEmployee(def.id, emp.id)}
                                  className="rounded border border-red-400/50 bg-red-900/70 hover:bg-red-800 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                                >
                                  Release
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'properties' && (
            <div className="space-y-4">
              {/* Properties Section */}
              <div className="space-y-2.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  Real Estate Ownership (Max HP/Armor Caps, Safe Spawn & Garage Capacity)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {PROPERTIES_CATALOG.map((p) => {
                    const st = lifeSim.properties[p.id];
                    const isHome = lifeSim.homePropertyId === p.id;
                    const cost = Math.round(p.cost * story.perks.propertyDiscountMultiplier);
                    const upgCost = Math.round(p.cost * 0.48 * (st?.level ?? 1));
                    const rent = computePropertyCycleRent(p, st);
                    return (
                      <div
                        key={p.id}
                        className={`rounded-xl border p-3 space-y-2 ${
                          isHome
                            ? 'border-amber-400/65 bg-amber-950/20'
                            : st.owned
                            ? 'border-emerald-400/45 bg-emerald-950/15'
                            : 'border-white/12 bg-white/5'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-xs font-extrabold text-white">{p.name}</div>
                            <div className="text-[11px] text-slate-400">
                              {p.district} · {isHome ? 'Active Home · ' : ''}
                              {st.owned ? `Tier ${st.level}/3 · Rent +$${rent}/cycle` : `Rent +$${p.rentPerCycle}/cycle`}
                            </div>
                          </div>
                          {!st.owned && (
                            <button
                              type="button"
                              onClick={() => onBuyProperty(p.id)}
                              className="font-mono-num rounded-lg border border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 px-2.5 py-1.5 text-xs font-extrabold text-white cursor-pointer shrink-0"
                            >
                              Buy ${cost.toLocaleString()}
                            </button>
                          )}
                        </div>
                        <div className="text-[11px] text-emerald-200">{p.perkLabel}</div>
                        {st.owned && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => onRestAtProperty(p.id)}
                              className="rounded-lg border border-emerald-400/50 bg-emerald-700 hover:bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                            >
                              Rest & Heal
                            </button>
                            {!isHome && (
                              <button
                                type="button"
                                onClick={() => onSetHomeProperty(p.id)}
                                className="rounded-lg border border-amber-400/50 bg-amber-600 hover:bg-amber-500 px-2.5 py-1.5 text-[11px] font-bold text-slate-950 cursor-pointer"
                              >
                                Set Safe House
                              </button>
                            )}
                            {st.level < 3 && (
                              <button
                                type="button"
                                onClick={() => onUpgradeProperty(p.id)}
                                className="font-mono-num rounded-lg border border-sky-400/50 bg-sky-700 hover:bg-sky-600 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                              >
                                Remodel ${upgCost}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Vehicle Garage Section */}
              <div className="space-y-2.5 border-t border-white/12 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                      Personal Vehicle Garage ({lifeSim.garage.length}/{garageCap} Slots)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Store nearby street vehicles, upgrade Engine/Armor/Nitro, respray, or summon anywhere.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onStoreCurrentVehicle}
                    className="rounded-lg border border-sky-400/60 bg-sky-700 hover:bg-sky-600 px-3 py-2 text-xs font-extrabold text-white cursor-pointer whitespace-nowrap"
                  >
                    Store Current/Nearby Car
                  </button>
                </div>
                <div className="space-y-2">
                  {lifeSim.garage.map((veh) => {
                    const discountMult =
                      (lifeSim.businesses.customs_biz?.owned ? 0.7 : 1) *
                      (lifeSim.contacts.milo.trust >= 75 ? 0.75 : 1);
                    const engCost = Math.round(240 * veh.engineLevel * discountMult);
                    const armCost = Math.round(240 * veh.armorLevel * discountMult);
                    const nosCost = Math.round(240 * veh.nitroLevel * discountMult);
                    const resprayCost = lifeSim.businesses.customs_biz?.owned ? 0 : 80;
                    return (
                      <div
                        key={veh.uid}
                        className="rounded-xl border border-white/12 bg-white/5 p-3 flex flex-col gap-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-extrabold text-white">{veh.name}</div>
                            <div className="font-mono-num text-[11px] text-slate-300">
                              Engine {veh.engineLevel}/4 · Armor {veh.armorLevel}/4 · Nitro {veh.nitroLevel}/4
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSummonGarageVehicle(veh.uid)}
                              className="rounded-lg border border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 px-2.5 py-1.5 text-[11px] font-extrabold text-white cursor-pointer"
                            >
                              Summon
                            </button>
                            <button
                              type="button"
                              onClick={() => onResprayGarageVehicle(veh.uid)}
                              className="font-mono-num rounded-lg border border-white/25 bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                            >
                              {resprayCost === 0 ? 'Respray Free' : `Respray $${resprayCost}`}
                            </button>
                            {lifeSim.garage.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onSellGarageVehicle(veh.uid)}
                                className="rounded-lg border border-red-400/50 bg-red-900/75 hover:bg-red-800 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                              >
                                Sell
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={veh.engineLevel >= 4}
                            onClick={() => onUpgradeGarageVehicle(veh.uid, 'engine')}
                            className={`font-mono-num rounded-md border px-2 py-1 text-[10px] font-bold ${
                              veh.engineLevel >= 4
                                ? 'border-white/10 bg-black/30 text-slate-500'
                                : 'border-amber-400/50 bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 cursor-pointer'
                            }`}
                          >
                            {veh.engineLevel >= 4 ? 'Engine MAX' : `+Engine $${engCost}`}
                          </button>
                          <button
                            type="button"
                            disabled={veh.armorLevel >= 4}
                            onClick={() => onUpgradeGarageVehicle(veh.uid, 'armor')}
                            className={`font-mono-num rounded-md border px-2 py-1 text-[10px] font-bold ${
                              veh.armorLevel >= 4
                                ? 'border-white/10 bg-black/30 text-slate-500'
                                : 'border-sky-400/50 bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 cursor-pointer'
                            }`}
                          >
                            {veh.armorLevel >= 4 ? 'Armor MAX' : `+Armor $${armCost}`}
                          </button>
                          <button
                            type="button"
                            disabled={veh.nitroLevel >= 4}
                            onClick={() => onUpgradeGarageVehicle(veh.uid, 'nitro')}
                            className={`font-mono-num rounded-md border px-2 py-1 text-[10px] font-bold ${
                              veh.nitroLevel >= 4
                                ? 'border-white/10 bg-black/30 text-slate-500'
                                : 'border-cyan-400/50 bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 cursor-pointer'
                            }`}
                          >
                            {veh.nitroLevel >= 4 ? 'Nitro MAX' : `+Nitro $${nosCost}`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'dating' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-300">
                Build Trust (0–100) through dates and social outings. Reach <span className="text-amber-300 font-bold">Trust 40</span> to
                unlock active favors and <span className="text-emerald-300 font-bold">Trust 75</span> for permanent Partner perks.
              </div>
              <div className="grid grid-cols-1 gap-3">
                {DATE_CONTACTS_CATALOG.map((c) => {
                  const st = lifeSim.contacts[c.id];
                  const cd = Math.ceil(st.favorCooldownSec);
                  const avatarFailed = Boolean(failedAvatars[c.id]);
                  const tierLabel =
                    st.trust >= 75 ? 'Trusted Partner' : st.trust >= 40 ? 'Close Ally' : 'Acquaintance';
                  return (
                    <div
                      key={c.id}
                      className="rounded-xl border border-white/12 bg-white/5 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-14 w-14 shrink-0 rounded-xl border border-white/20 bg-[#0d131d] overflow-hidden flex items-center justify-center">
                          {!avatarFailed ? (
                            <img
                              src={c.avatarUrl}
                              alt={c.name}
                              referrerPolicy="no-referrer"
                              onError={() => setFailedAvatars((prev) => ({ ...prev, [c.id]: true }))}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <span className="font-display text-base font-black text-amber-300">
                              {c.name.slice(0, 2).toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-sm font-extrabold text-white">{c.name}</div>
                              <div className="text-[11px] text-slate-400">
                                {c.role} · {c.district} · {tierLabel}
                              </div>
                            </div>
                            <div className="text-right font-mono-num">
                              <div className="text-xs font-extrabold text-amber-300">Trust {st.trust}/100</div>
                              <div className="text-[10px] text-slate-400">{st.datesCount} outings</div>
                            </div>
                          </div>
                          <div className="h-1.5 rounded-full bg-black/60 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400"
                              style={{ width: `${st.trust}%` }}
                            />
                          </div>
                          <div className="text-[11px] text-slate-300">{c.bio}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div
                          className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-2 ${
                            st.trust >= 40
                              ? 'border-amber-400/45 bg-amber-950/20'
                              : 'border-white/10 bg-black/30 opacity-75'
                          }`}
                        >
                          <div>
                            <div className="font-bold text-amber-200">Trust 40 Favor: {c.favorLabel}</div>
                            <div className="text-[10px] text-slate-300">{c.favorDesc}</div>
                          </div>
                          <button
                            type="button"
                            disabled={st.trust < 40 || cd > 0}
                            onClick={() => onUseContactFavor(c.id)}
                            className={`rounded-md border px-2.5 py-1.5 text-[10px] font-extrabold shrink-0 ${
                              st.trust >= 40 && cd <= 0
                                ? 'border-amber-400/70 bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                                : 'border-white/15 bg-black/40 text-slate-400 cursor-default font-mono-num'
                            }`}
                          >
                            {st.trust < 40 ? 'Locked' : cd > 0 ? `${cd}s` : 'Call Favor'}
                          </button>
                        </div>

                        <div
                          className={`rounded-lg border px-2.5 py-2 ${
                            st.trust >= 75
                              ? 'border-emerald-400/45 bg-emerald-950/25'
                              : 'border-white/10 bg-black/30 opacity-75'
                          }`}
                        >
                          <div className="font-bold text-emerald-300">
                            Trust 75 Partner: {c.partnerLabel} {st.trust >= 75 ? '· Active' : ''}
                          </div>
                          <div className="text-[10px] text-slate-300">{c.partnerDesc}</div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {DATE_ACTIVITIES.map((act) => (
                          <button
                            key={act.id}
                            type="button"
                            onClick={() => onDoDateActivity(c.id, act.id)}
                            className="font-mono-num rounded-lg border border-white/20 bg-white/8 hover:bg-white/15 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                          >
                            {act.label} {act.cost === 0 ? 'Free' : `$${act.cost}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'dining' && (
            <div className="space-y-4">
              {lifeSim.activeBuffs.length > 0 && (
                <div className="rounded-xl border border-emerald-400/45 bg-emerald-950/25 px-3 py-2 text-xs text-emerald-200 font-bold">
                  Active Buffs:{' '}
                  {lifeSim.activeBuffs
                    .map((b) => `${b.label} (${Math.ceil(b.remainingSec)}s)`)
                    .join(' · ')}
                </div>
              )}

              {/* Restaurants */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Restaurants & Café Buffs
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {RESTAURANT_MENU.map((item) => {
                    let price = item.cost;
                    if (lifeSim.businesses.burger_biz?.owned) price = Math.round(price * 0.65);
                    if (lifeSim.contacts.joy.trust >= 75) price = Math.round(price * 0.8);
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/12 bg-white/5 p-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-extrabold text-white">{item.name}</div>
                          <div className="text-[10px] text-slate-400">{item.venue}</div>
                          <div className="text-[11px] text-slate-300 mt-0.5">{item.desc}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onBuyRestaurantItem(item.id)}
                          className="font-mono-num shrink-0 rounded-lg border border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 px-3 py-2 text-xs font-extrabold text-white cursor-pointer"
                        >
                          ${price}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Entertainment Venues */}
              <div className="space-y-2 border-t border-white/12 pt-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-sky-300">
                  Entertainment, Training & Nightlife
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {ENTERTAINMENT_VENUES.map((ent) => {
                    const freeLounge = ent.id === 'ent_lounge' && lifeSim.businesses.lounge_biz?.owned;
                    const price = freeLounge ? 0 : ent.cost;
                    return (
                      <div
                        key={ent.id}
                        className="rounded-xl border border-white/12 bg-white/5 p-3 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-extrabold text-white">{ent.name}</div>
                          <div className="text-[10px] text-slate-400">{ent.venue}</div>
                          <div className="text-[11px] text-slate-300 mt-0.5">{ent.desc}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDoEntertainment(ent.id)}
                          className="font-mono-num shrink-0 rounded-lg border border-sky-400/60 bg-sky-700 hover:bg-sky-600 px-3 py-2 text-xs font-extrabold text-white cursor-pointer"
                        >
                          {price === 0 ? 'Free' : `$${price}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
