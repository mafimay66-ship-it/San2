import { useEffect, useRef, useState } from 'react';
import {
  HUD_PRESET_NAMES,
  HUD_WIDGET_IDS,
  HudCustomConfig,
  HudLabelStyle,
  HudPresetId,
  cloneHudCustomConfig,
} from '../game/hudLayout';
import { TACTICAL_CONTRACTS } from '../game/missionFramework';
import { OUTFITS } from '../game/outfits';
import {
  EffectsQualityLevel,
  GraphicsSettings,
  QualityTier,
  RenderDistanceLevel,
  ResolvedQualityTier,
  ShadowQuality,
  TextureQualityLevel,
} from '../game/quality';
import {
  FACTION_META,
  applyShopDiscount,
  getConnectionDepthInfo,
  getOverallConnectionSummary,
  getPersonalContacts,
  getRelationEffectSummary,
  getRelationTier,
} from '../game/relations';
import {
  BEARD_PRESETS,
  HAIR_COLOR_PRESETS,
  PERSONALITY_PRESETS,
  SKIN_TONE_PRESETS,
  STORY_ACTS,
  STORY_MISSIONS_OUTLINE,
} from '../game/story/storyBible';
import {
  AccessibilitySettings,
  AssetPackStateSnapshot,
  BondStats,
  FactionId,
  FactionRelations,
  MainStoryHudSummary,
  MissionContractProgress,
  MissionDef,
  ModalState,
  OutfitId,
  PerformanceAuditStats,
  ProtagonistCustomization,
  RegionalPackId,
  ShopEntity,
  StorylineId,
  TimeOfDayMode,
  WeatherMode,
} from '../game/types';

interface GameModalProps {
  modal: ModalState;
  shop: ShopEntity | undefined;
  missions: MissionDef[];
  activeMissionId: MissionDef['id'];
  missionFailedId?: MissionDef['id'] | null;
  relations: FactionRelations;
  bondStats: BondStats;
  shopDiscountPct: number;
  cash: number;
  equippedOutfit: OutfitId;
  ownedOutfits: Record<OutfitId, boolean>;
  sfxEnabled: boolean;
  autoAimEnabled: boolean;
  autoFollowCam: boolean;
  autoSprint: boolean;
  dialogueLocale: 'en' | 'es';
  camMode: number;
  showTouchPads: boolean;
  storylineId: StorylineId;
  timeOfDayMode: TimeOfDayMode;
  weatherMode: WeatherMode;
  qualityTier: QualityTier;
  resolvedQualityTier: ResolvedQualityTier;
  graphicsSettings: GraphicsSettings;
  packagesFound: number;
  packagesTotal: number;
  onClose: () => void;
  onBuyItem: (shopId: string, itemKey: string) => void;
  onBuyOrEquipOutfit: (outfitId: OutfitId) => void;
  onRobShop: (shop: ShopEntity) => void;
  onSelectMission: (id: MissionDef['id']) => void;
  onImproveRelation: (id: FactionId) => void;
  onToggleAudio: () => void;
  onToggleAutoAim: () => void;
  onToggleAutoFollowCam: () => void;
  onToggleAutoSprint: () => void;
  onToggleDialogueLocale: () => void;
  onCycleCamera: () => void;
  onToggleTouchPads: () => void;
  onResetProgress: () => void;
  onSelectStoryline: (id: StorylineId) => void;
  onSetTimeOfDay: (mode: TimeOfDayMode) => void;
  onToggleWeather: () => void;
  onSetQualityTier: (tier: QualityTier) => void;
  onUpdateGraphicsSettings: (patch: Partial<GraphicsSettings>) => void;
  onOpenStorylines: () => void;
  mainStorySummary: MainStoryHudSummary;
  protagonist: ProtagonistCustomization;
  onUpdateProtagonist: (patch: Partial<ProtagonistCustomization>, startStory?: boolean) => void;
  onStartStoryMission: (missionId?: string) => void;
  onAbandonStoryMission: () => void;
  onOpenPhone: () => void;
  contractProgress: Record<string, MissionContractProgress>;
  activeContractId: string | null;
  onStartContract: (contractId: string) => void;
  onAbortContract: () => void;
  accessibility: AccessibilitySettings;
  onUpdateAccessibility: (patch: Partial<AccessibilitySettings>) => void;
  assetPacks: AssetPackStateSnapshot[];
  onDownloadPack: (id: RegionalPackId) => void;
  onCancelPack: (id: RegionalPackId) => void;
  onRemovePack: (id: RegionalPackId) => void;
  onPlayPackAudio: (id: RegionalPackId) => void;
  saveDiagnostics: { primaryBytes: number; backupBytes: number; savedAtMs: number | null; hasBackup: boolean };
  onExportSave: () => void;
  onImportSave: (rawText: string) => { ok: true } | { ok: false; error: string };
  onCreateBackup: () => void;
  onRestoreBackup: () => void;
  perfStats: PerformanceAuditStats | null;
  onRefreshPerfStats: () => void;
  hudLayout: HudCustomConfig;
  onUpdateHudLayout: (next: HudCustomConfig) => void;
  onResetHudPreset: (presetId: HudPresetId) => void;
  onResetAllHudPresets: () => void;
  onOpenHudEditor: () => void;
}

const CONTROL_INSTRUCTIONS: { group: string; items: { keyLabel: string; action: string }[] }[] = [
  {
    group: 'Movement & Driving',
    items: [
      { keyLabel: 'W A S D / Arrows', action: 'Walk, Sprint (Shift / Auto-Sprint) or Drive smoothly' },
      { keyLabel: 'G / Left Ctrl', action: 'Toggle Crouch Stealth (+45% firearm accuracy)' },
      { keyLabel: 'X', action: '360° Dodge Roll with brief invulnerability frames' },
      { keyLabel: 'Shift (In Car)', action: 'Fire Nitro Boost for high-speed highway runs' },
      { keyLabel: 'Space', action: 'Jump (on foot) / Handbrake Drift (in car)' },
      { keyLabel: 'F', action: 'Enter or Exit nearest vehicle (butterfly doors open)' },
      { keyLabel: 'O / U', action: 'Toggle Car Butterfly Doors (O) · Cycle FM Radio (U / R in car)' },
      { keyLabel: 'H / Enter', action: 'Quick-Interact (Shop, Hire Crew, Bank Vault)' },
    ],
  },
  {
    group: 'Combat & Aiming',
    items: [
      { keyLabel: 'Left Click (Hold) / E', action: 'Fire weapon continuously or melee punch (auto-turns nearby)' },
      { keyLabel: 'Right Click (Hold) / V', action: 'Hold for Gun Zoom (ADS) · Drag Right/Middle Mouse to orbit' },
      { keyLabel: 'Z', action: 'Toggle Bullet-Time Focus slow motion' },
      { keyLabel: '1 – 5', action: 'Quick-select weapon slot (Fists to AK-47)' },
      { keyLabel: 'Q / Tab', action: 'Cycle equipped weapons' },
      { keyLabel: 'T', action: 'Toggle Auto-Aim target lock' },
    ],
  },
  {
    group: 'World, Camera & Menus',
    items: [
      { keyLabel: 'N / B', action: 'Cycle Time of Day (N) · Toggle Rain Weather (B)' },
      { keyLabel: ', / .  or  [ / ]', action: 'Rotate camera smoothly left or right using keyboard' },
      { keyLabel: 'C', action: 'Switch Camera (Standard / Far / First-Person)' },
      { keyLabel: 'Scroll / + / −', action: 'Zoom camera in and out' },
      { keyLabel: 'M / R', action: 'Open Expanded 5x5 Map (M) or Street Bonds (R on foot)' },
    ],
  },
];

const TIME_MODES: { mode: TimeOfDayMode; label: string }[] = [
  { mode: 'auto', label: 'Auto' },
  { mode: 'golden', label: 'Golden' },
  { mode: 'sunset', label: 'Sunset' },
  { mode: 'night', label: 'Night' },
  { mode: 'dawn', label: 'Dawn' },
];

const QUALITY_MODES: { tier: QualityTier; label: string }[] = [
  { tier: 'auto', label: 'Auto' },
  { tier: 'low', label: 'Low' },
  { tier: 'medium', label: 'Med' },
  { tier: 'high', label: 'High' },
  { tier: 'ultra', label: 'Ultra' },
];

const SHOP_ITEMS: Record<string, { key: string; title: string; desc: string; price: number }[]> = {
  mart: [
    { key: 'mart_medkit', title: 'First Aid Medkit', desc: 'Restores +60 HP', price: 50 },
    { key: 'mart_armor', title: 'Kevlar Body Armor', desc: 'Full 100 Armor protection', price: 120 },
    { key: 'mart_pack', title: 'Full Health & Armor Pack', desc: '100 HP + 100 Armor', price: 160 },
  ],
  diner: [
    { key: 'diner_meal', title: 'Cluckin Meal', desc: 'Restores +45 HP', price: 30 },
    { key: 'diner_double', title: 'Double Heartstopper', desc: 'Full 100 HP heal', price: 65 },
  ],
  gun: [
    { key: 'gun_pistol_ammo', title: 'Pistol Ammo (+36)', desc: '9mm rounds', price: 45 },
    { key: 'gun_smg', title: 'Micro-SMG + 120 Ammo', desc: 'Rapid-fire drive-by SMG', price: 220 },
    { key: 'gun_shotgun', title: 'Pump Shotgun + 24 Shells', desc: 'Devastating close spread', price: 320 },
    { key: 'gun_ak47', title: 'AK-47 Rifle + 120 Ammo', desc: 'High damage assault rifle', price: 480 },
    { key: 'gun_armor', title: 'Tactical Armor Vest', desc: '100 Armor', price: 120 },
  ],
};

export function GameModal({
  modal,
  shop,
  missions,
  activeMissionId,
  missionFailedId = null,
  relations,
  bondStats,
  shopDiscountPct,
  cash,
  equippedOutfit,
  ownedOutfits,
  sfxEnabled,
  autoAimEnabled,
  autoFollowCam,
  autoSprint,
  dialogueLocale,
  camMode,
  showTouchPads,
  storylineId,
  timeOfDayMode,
  weatherMode,
  qualityTier,
  resolvedQualityTier,
  graphicsSettings,
  packagesFound,
  packagesTotal,
  onClose,
  onBuyItem,
  onBuyOrEquipOutfit,
  onRobShop,
  onSelectMission,
  onImproveRelation,
  onToggleAudio,
  onToggleAutoAim,
  onToggleAutoFollowCam,
  onToggleAutoSprint,
  onToggleDialogueLocale,
  onCycleCamera,
  onToggleTouchPads,
  onResetProgress,
  onSelectStoryline,
  onSetTimeOfDay,
  onToggleWeather,
  onSetQualityTier,
  onUpdateGraphicsSettings,
  onOpenStorylines,
  mainStorySummary,
  protagonist,
  onUpdateProtagonist,
  onStartStoryMission,
  onAbandonStoryMission,
  onOpenPhone,
  contractProgress,
  activeContractId,
  onStartContract,
  onAbortContract,
  accessibility,
  onUpdateAccessibility,
  assetPacks,
  onDownloadPack,
  onCancelPack,
  onRemovePack,
  onPlayPackAudio,
  saveDiagnostics,
  onExportSave,
  onImportSave,
  onCreateBackup,
  onRestoreBackup,
  perfStats,
  onRefreshPerfStats,
  hudLayout,
  onUpdateHudLayout,
  onResetHudPreset,
  onResetAllHudPresets,
  onOpenHudEditor,
}: GameModalProps) {
  const [shopTab, setShopTab] = useState<'items' | 'clothing'>('items');
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});
  const [nameDraft, setNameDraft] = useState(protagonist.name);
  const [saveStatusMsg, setSaveStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setShopTab('items');
    setSaveStatusMsg(null);
    if (modal.type === 'storyline') {
      setNameDraft(protagonist.name);
    }
  }, [modal.type, shop?.id, protagonist.name]);

  if (
    modal.type === 'closed' ||
    modal.type === 'map' ||
    modal.type === 'life' ||
    modal.type === 'phone' ||
    modal.type === 'story_dialogue'
  ) {
    return null;
  }

  const heading =
    modal.type === 'storyline'
      ? 'A LOVE WORTH FIGHTING FOR'
      : modal.type === 'shop'
      ? shop?.name ?? 'SHOP'
      : modal.type === 'relations'
      ? 'RELATIONSHIP STATUS'
      : modal.type === 'settings'
      ? 'SETTINGS & CONTROLS'
      : 'MAIN STORY & CITY CONTRACTS';

  const overallSummary = getOverallConnectionSummary(relations, bondStats);
  const personalContacts = getPersonalContacts(relations, bondStats);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`${
          modal.type === 'storyline'
            ? 'w-[min(94vw,640px)]'
            : modal.type === 'settings' || modal.type === 'missions'
            ? 'w-[min(94vw,540px)]'
            : 'w-[min(94vw,440px)]'
        } max-h-[88dvh] overflow-y-auto touch-pan-y overscroll-contain rounded-2xl border-2 border-amber-400/90 bg-[#141a24] p-4 shadow-2xl`}
      >
        <div className="flex items-center justify-between border-b border-white/15 pb-3 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="font-display text-base font-bold tracking-wide text-amber-300 truncate">{heading}</h2>
            {modal.type === 'shop' && (
              <span className="font-mono-num shrink-0 rounded-md border border-emerald-400/35 bg-emerald-950/60 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                ${cash}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-red-700 hover:bg-red-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            Close
          </button>
        </div>

        {modal.type === 'storyline' && (
          <div className="space-y-3.5">
            {/* Single Storyline Hero Card */}
            <div className="rounded-xl border border-rose-400/60 bg-gradient-to-br from-rose-950/35 to-[#0f1623] p-3.5 space-y-3">
              <div className="flex items-start gap-3">
                <div className="h-16 w-16 shrink-0 rounded-xl border border-rose-300/40 bg-[#0d131d] overflow-hidden flex items-center justify-center">
                  {!failedAvatars.noah ? (
                    <img
                      src="/assets/aistudio/01_black_hoodie_84e17868.png"
                      alt="Noah Cross portrait"
                      referrerPolicy="no-referrer"
                      onError={() => setFailedAvatars((prev) => ({ ...prev, noah: true }))}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="font-display text-lg font-black text-rose-300">NC</span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                        One Continuous Story · 5 Acts · 45 Chapters
                      </div>
                      <h3 className="font-display text-base font-extrabold text-white leading-tight">
                        A Love Worth Fighting For
                      </h3>
                    </div>
                    <span className="font-mono-num rounded border border-amber-400/45 bg-amber-950/60 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                      Act {mainStorySummary.currentAct}/5 · Maya Stage {mainStorySummary.mayaStage}/9
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">
                    After four hard years away, {mainStorySummary.protagonistName} returns to Los Santos with $250
                    and an old debt hanging over his father&apos;s garage. Across the rain-lit pier stands Maya
                    Rivera—the one girl who never forgot who you really were, and refuses to fall for lies or
                    dirty shortcuts.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-1">
                {STORY_ACTS.map((act) => {
                  const active = act.act === mainStorySummary.currentAct;
                  const done = act.act < mainStorySummary.currentAct;
                  return (
                    <div
                      key={act.act}
                      className={`rounded-lg border px-2 py-1.5 text-center ${
                        active
                          ? 'border-rose-400/75 bg-rose-950/50 text-rose-100'
                          : done
                          ? 'border-emerald-400/50 bg-emerald-950/35 text-emerald-200'
                          : 'border-white/10 bg-black/30 text-slate-400'
                      }`}
                    >
                      <div className="text-[9px] font-extrabold uppercase">Act {act.act}</div>
                      <div className="text-[10px] font-bold truncate">{act.missionRange}</div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const cleanName = nameDraft.trim() || 'Noah Cross';
                      onUpdateProtagonist({ name: cleanName }, true);
                      onStartStoryMission();
                    }}
                    className="rounded-lg border border-rose-400/70 bg-rose-700 hover:bg-rose-600 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer"
                  >
                    {mainStorySummary.started ? 'Play Current Chapter' : 'Start Story'}
                  </button>
                  <button
                    type="button"
                    onClick={onOpenPhone}
                    className="rounded-lg border border-sky-400/60 bg-sky-900/70 hover:bg-sky-800 px-3 py-1.5 text-xs font-bold text-sky-100 cursor-pointer"
                  >
                    Open Phone
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectStoryline(storylineId)}
                  className="rounded-lg border border-white/20 bg-white/5 hover:bg-red-900/50 hover:border-red-400/60 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer"
                >
                  Restart Story
                </button>
              </div>
            </div>

            {/* Protagonist Customization Studio */}
            <div className="rounded-xl border border-white/12 bg-white/5 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                    Protagonist Studio
                  </div>
                  <div className="text-xs font-bold text-white">
                    Customize Look, Name &amp; Moral Focus (Updates 3D Character Live)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProtagonist({ name: nameDraft.trim() || 'Noah Cross' }, true)
                  }
                  className="rounded-lg border border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer whitespace-nowrap shrink-0"
                >
                  Apply &amp; Play
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-300">
                    Protagonist Name
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      maxLength={24}
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onBlur={() => {
                        const clean = nameDraft.trim() || 'Noah Cross';
                        if (clean !== protagonist.name) onUpdateProtagonist({ name: clean });
                      }}
                      placeholder="Noah Cross"
                      className="w-full rounded-lg border border-white/20 bg-black/40 px-2.5 py-1.5 text-xs font-bold text-white outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                    Eyewear
                  </div>
                  <button
                    type="button"
                    onClick={() => onUpdateProtagonist({ shades: !protagonist.shades })}
                    className={`w-full rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                      protagonist.shades
                        ? 'border-amber-400/75 bg-amber-500/20 text-amber-200'
                        : 'border-white/20 bg-black/30 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    Sunglasses: {protagonist.shades ? 'WEARING SHADES' : 'OFF'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                    Skin Tone
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SKIN_TONE_PRESETS.map((tone) => {
                      const active = protagonist.skinColor === tone.hex;
                      return (
                        <button
                          key={tone.label}
                          type="button"
                          title={tone.label}
                          onClick={() => onUpdateProtagonist({ skinColor: tone.hex })}
                          className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-bold cursor-pointer ${
                            active
                              ? 'border-amber-300 bg-amber-500/20 text-amber-100'
                              : 'border-white/15 bg-black/30 text-slate-300 hover:border-white/35'
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-full border border-white/40 inline-block"
                            style={{ backgroundColor: tone.css }}
                          />
                          <span>{tone.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                    Hair Color
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {HAIR_COLOR_PRESETS.map((hair) => {
                      const active = protagonist.hairColor === hair.hex;
                      return (
                        <button
                          key={hair.label}
                          type="button"
                          title={hair.label}
                          onClick={() => onUpdateProtagonist({ hairColor: hair.hex })}
                          className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-bold cursor-pointer ${
                            active
                              ? 'border-amber-300 bg-amber-500/20 text-amber-100'
                              : 'border-white/15 bg-black/30 text-slate-300 hover:border-white/35'
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-full border border-white/40 inline-block"
                            style={{ backgroundColor: hair.css }}
                          />
                          <span>{hair.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  Facial Hair
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {BEARD_PRESETS.map((b) => {
                    const active = protagonist.beard === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onUpdateProtagonist({ beard: b.id })}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold cursor-pointer ${
                          active
                            ? 'border-amber-300 bg-amber-500/25 text-amber-100'
                            : 'border-white/15 bg-black/30 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {b.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  Personality Focus
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {PERSONALITY_PRESETS.map((p) => {
                    const active = protagonist.personalityFocus === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => onUpdateProtagonist({ personalityFocus: p.id })}
                        className={`text-left rounded-lg border px-2.5 py-2 cursor-pointer transition-colors ${
                          active
                            ? 'border-rose-400/75 bg-rose-950/40 text-white'
                            : 'border-white/12 bg-black/30 text-slate-300 hover:border-white/30'
                        }`}
                      >
                        <div className="text-[11px] font-extrabold text-amber-200">{p.label}</div>
                        <div className="text-[10px] text-slate-300 mt-0.5 leading-snug">{p.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {modal.type === 'shop' && shop && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/12 bg-black/35 p-1">
              <button
                type="button"
                onClick={() => setShopTab('items')}
                className={`rounded-lg py-2 text-xs font-extrabold tracking-wide cursor-pointer transition-colors ${
                  shopTab === 'items'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                SHOP ITEMS
              </button>
              <button
                type="button"
                onClick={() => setShopTab('clothing')}
                className={`rounded-lg py-2 text-xs font-extrabold tracking-wide cursor-pointer transition-colors ${
                  shopTab === 'clothing'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                CLOTHING STORE
              </button>
            </div>

            {shopDiscountPct !== 0 && (
              <div
                className={`rounded-xl border px-3 py-1.5 text-[11px] font-bold ${
                  shopDiscountPct > 0
                    ? 'border-emerald-400/45 bg-emerald-950/50 text-emerald-200'
                    : 'border-red-400/45 bg-red-950/50 text-red-200'
                }`}
              >
                {shopDiscountPct > 0
                  ? `Citizen Rep Discount: ${shopDiscountPct}% OFF all items & outfits`
                  : `Low Citizen Rep Markup: +${Math.abs(shopDiscountPct)}% prices`}
              </div>
            )}

            {shopTab === 'items' ? (
              <>
                {(SHOP_ITEMS[shop.type] ?? []).map((item) => {
                  const finalPrice = applyShopDiscount(item.price, shopDiscountPct);
                  const discounted = finalPrice < item.price;
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5"
                    >
                      <div>
                        <div className="text-[13px] font-bold text-white">{item.title}</div>
                        <div className="text-[11px] text-slate-300 mt-0.5">{item.desc}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onBuyItem(shop.id, item.key)}
                        className="font-mono-num shrink-0 rounded-lg border border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 px-3 py-2 text-xs font-bold text-white cursor-pointer transition-colors"
                      >
                        {discounted && <span className="line-through text-emerald-200/70 mr-1">${item.price}</span>}
                        ${finalPrice}
                      </button>
                    </div>
                  );
                })}

                <div className="flex items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-950/35 px-3 py-2.5">
                  <div>
                    <div className="text-[13px] font-bold text-red-300">Rob Cash Register</div>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      {shop.cooldown > 0 ? 'Register empty (cooldown)' : 'Take $300–$480 cash (Alerts Police)'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRobShop(shop);
                    }}
                    className="shrink-0 rounded-lg border border-red-300/60 bg-red-700 hover:bg-red-600 px-3 py-2 text-xs font-bold text-white cursor-pointer transition-colors"
                  >
                    {shop.cooldown > 0 ? 'Empty' : 'Rob'}
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                {OUTFITS.map((outfit) => {
                  const isOwned = Boolean(ownedOutfits[outfit.id]);
                  const isEquipped = equippedOutfit === outfit.id;
                  const finalPrice = outfit.price === 0 ? 0 : applyShopDiscount(outfit.price, shopDiscountPct);
                  const discounted = !isOwned && finalPrice < outfit.price;
                  const canAfford = cash >= finalPrice;

                  return (
                    <div
                      key={outfit.id}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${
                        isEquipped
                          ? 'border-amber-400/70 bg-amber-950/25'
                          : 'border-white/10 bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {outfit.avatarUrl ? (
                          <div className="relative h-11 w-11 shrink-0 rounded-lg border border-white/25 bg-[#0f1623] overflow-hidden shadow-inner flex items-center justify-center">
                            <img
                              src={outfit.avatarUrl}
                              alt={outfit.name}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-contain"
                            />
                          </div>
                        ) : (
                          <div className="relative h-9 w-9 shrink-0 rounded-lg border border-white/25 overflow-hidden shadow-inner">
                            <div className={`h-1/2 w-full ${outfit.swatchPrimaryClass}`} />
                            <div className={`h-1/2 w-full ${outfit.swatchSecondaryClass}`} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[13px] font-bold text-white truncate">{outfit.name}</span>
                            {outfit.isSpecial && (
                              <span className="shrink-0 rounded border border-emerald-400/60 bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-emerald-200">
                                SPECIAL HERO
                              </span>
                            )}
                            {isEquipped && (
                              <span className="shrink-0 rounded border border-amber-300/60 bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-amber-200">
                                EQUIPPED
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">{outfit.desc}</div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isEquipped}
                        onClick={() => onBuyOrEquipOutfit(outfit.id)}
                        className={`font-mono-num shrink-0 rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                          isEquipped
                            ? 'border-amber-400/40 bg-amber-600/30 text-amber-200 cursor-default'
                            : isOwned
                            ? 'border-sky-400/60 bg-sky-700 hover:bg-sky-600 text-white cursor-pointer'
                            : canAfford
                            ? 'border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer'
                            : 'border-white/20 bg-slate-800/80 text-slate-300 hover:bg-slate-700 cursor-pointer'
                        }`}
                      >
                        {isEquipped ? (
                          'Wearing'
                        ) : isOwned ? (
                          'Equip'
                        ) : (
                          <>
                            {discounted && <span className="line-through text-emerald-200/70 mr-1">${outfit.price}</span>}
                            ${finalPrice}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {modal.type === 'relations' && (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-400/35 bg-emerald-950/30 px-3 py-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                    Overall Street Bond
                  </div>
                  <div className="text-sm font-extrabold text-white">{overallSummary.rankTitle}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-base font-black text-emerald-300">
                    {overallSummary.overallPct}%
                  </div>
                  <div className="font-mono-num text-[10px] text-slate-300">${cash} cash</div>
                </div>
              </div>
              <div className="h-2 w-full rounded-full bg-black/55 border border-white/15 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-[width] duration-200"
                  style={{ width: `${overallSummary.overallPct}%` }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-300">
                <span>Allied Groups: {overallSummary.alliedCount}/4</span>
                <span>Deepest Tie: {overallSummary.deepestFactionName}</span>
                <span>Interactions: {overallSummary.totalInteractions}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
                Personal Street Connections
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {personalContacts.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-white">{c.name}</div>
                        <div className="text-[10px] text-slate-400">{c.roleLabel}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-[11px] font-extrabold text-sky-200">{c.bondStatus}</div>
                        <div className="font-mono-num text-[10px] text-slate-400">
                          {c.interactionLabel}: {c.interactionValue}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 flex-1 rounded-full bg-black/55 overflow-hidden">
                        <div className={`h-full ${c.accentClass}`} style={{ width: `${c.bondPct}%` }} />
                      </div>
                      <span className="font-mono-num text-[10px] font-bold text-slate-200">{c.bondPct}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-white/15 pt-2.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
                Faction Depth & Diplomacy
              </div>
              {FACTION_META.map((f) => {
                const score = relations[f.id] ?? 0;
                const tier = getRelationTier(score);
                const depth = getConnectionDepthInfo(f.id, score);
                const pct = Math.max(0, Math.min(100, ((score + 100) / 200) * 100));
                const canOutreach = score < 100 && cash >= f.outreachCost;
                return (
                  <div
                    key={f.id}
                    className="rounded-xl border border-white/12 bg-white/5 px-3 py-2.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[13px] font-bold text-white">{f.name}</div>
                        <div className="text-[11px] text-slate-400">{f.subtitle}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className={`font-mono-num text-xs font-extrabold ${tier.colorClass}`}>
                          {score > 0 ? `+${score}` : score}
                        </span>
                        <span
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide ${tier.badgeBgClass}`}
                        >
                          {tier.label}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((pip) => (
                          <span
                            key={pip}
                            className={`h-1.5 w-4 rounded-sm ${
                              pip <= depth.depthLevel ? depth.pipColorClass : 'bg-white/15'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="font-bold text-slate-200">
                        Depth {depth.depthLevel}/5 · {depth.depthLabel}
                      </span>
                    </div>

                    <div className="relative h-2 w-full rounded-full bg-black/55 border border-white/15 overflow-hidden">
                      <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/30 z-10" />
                      <div
                        className={`h-full transition-[width] duration-200 ${f.barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="text-[11px] text-slate-200 leading-snug">
                      {getRelationEffectSummary(f.id, score)}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5 border-t border-white/10">
                      <div className="text-[10px] text-slate-300 leading-snug">
                        <div className="text-amber-200/95 font-semibold">{depth.nextMilestoneText}</div>
                        <div className="text-slate-400">{depth.howToDeepen}</div>
                      </div>
                      <button
                        type="button"
                        disabled={score >= 100}
                        onClick={() => onImproveRelation(f.id)}
                        className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[10px] font-extrabold whitespace-nowrap transition-colors ${
                          score >= 100
                            ? 'border-white/15 bg-white/5 text-slate-500 cursor-default'
                            : canOutreach
                            ? 'border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 text-white cursor-pointer'
                            : 'border-white/20 bg-slate-800/80 text-slate-300 hover:bg-slate-700 cursor-pointer'
                        }`}
                      >
                        {score >= 100 ? 'MAX +100' : `${f.outreachLabel} ($${f.outreachCost})`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {modal.type === 'missions' && (
          <div className="space-y-2.5">
            {/* Highlighted Main Story Chapter Card */}
            <div className="rounded-xl border border-rose-400/65 bg-rose-950/30 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-300">
                  Main Story · Act {mainStorySummary.currentAct}/5 · Maya {mainStorySummary.mayaStageName}
                </div>
                <span className="font-mono-num rounded border border-rose-300/40 bg-black/35 px-1.5 py-0.5 text-[10px] font-bold text-rose-200">
                  {mainStorySummary.completedCount}/{STORY_MISSIONS_OUTLINE.length}
                </span>
              </div>
              <div className="text-sm font-extrabold text-white">
                {mainStorySummary.currentMissionId}: {mainStorySummary.currentMissionTitle}
              </div>
              <div className="text-[11px] text-slate-200 leading-snug">
                {mainStorySummary.currentMissionObjective}
              </div>
              <div className="flex items-center gap-2 pt-1">
                {mainStorySummary.storyMissionActive ? (
                  <button
                    type="button"
                    onClick={onAbandonStoryMission}
                    className="rounded-lg border border-amber-400/60 bg-amber-700/80 hover:bg-amber-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Pause Chapter
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onStartStoryMission()}
                    className="rounded-lg border border-rose-400/70 bg-rose-700 hover:bg-rose-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    Play Chapter
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenPhone}
                  className="rounded-lg border border-white/25 bg-black/35 hover:bg-white/10 px-3 py-1.5 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Phone &amp; Dates
                </button>
              </div>
            </div>

            {/* Tactical Multi-Stage Contracts */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between rounded-xl border border-cyan-400/40 bg-cyan-950/25 px-3 py-2 text-[11px]">
                <span className="font-bold text-cyan-200">
                  Tactical Multi-Stage Operations (Checkpoints, Choices &amp; Timed Waves)
                </span>
                <span className="font-mono-num shrink-0 rounded-md border border-cyan-400/45 bg-cyan-950/75 px-2 py-0.5 text-[10px] font-extrabold text-cyan-200">
                  {TACTICAL_CONTRACTS.filter((c) => (contractProgress[c.id]?.completedCount ?? 0) > 0).length}/
                  {TACTICAL_CONTRACTS.length} Cleared
                </span>
              </div>
              {TACTICAL_CONTRACTS.map((contract) => {
                const prog = contractProgress[contract.id];
                const isActive = activeContractId === contract.id;
                const diffCls =
                  contract.difficulty === 'Extreme'
                    ? 'border-red-400/60 bg-red-950/70 text-red-200'
                    : contract.difficulty === 'Hard'
                    ? 'border-amber-400/60 bg-amber-950/70 text-amber-200'
                    : 'border-emerald-400/50 bg-emerald-950/70 text-emerald-200';
                return (
                  <div
                    key={contract.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 ${
                      isActive ? 'border-cyan-400/75 bg-cyan-950/30' : 'border-white/10 bg-white/5'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[13px] font-bold text-white">{contract.title}</span>
                        <span className={`rounded border px-1.5 py-0.5 text-[9px] font-extrabold ${diffCls}`}>
                          {contract.difficulty}
                        </span>
                        <span className="font-mono-num text-[11px] font-bold text-emerald-300">
                          +${contract.baseReward} · +{contract.repReward} REP
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">{contract.subtitle}</div>
                      {(prog?.completedCount ?? 0) > 0 && (
                        <div className="font-mono-num text-[10px] text-sky-300 mt-0.5">
                          Cleared {prog.completedCount}×
                          {prog.bestTimeSec !== null ? ` · Best ${prog.bestTimeSec.toFixed(1)}s` : ''}
                          {prog.lastBranchLabel ? ` · Last: ${prog.lastBranchLabel}` : ''}
                        </div>
                      )}
                    </div>
                    {isActive ? (
                      <button
                        type="button"
                        onClick={onAbortContract}
                        className="shrink-0 rounded-lg border border-red-400/60 bg-red-700 hover:bg-red-600 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        Abort
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onStartContract(contract.id);
                          onClose();
                        }}
                        className="shrink-0 rounded-lg border border-cyan-400/60 bg-cyan-700 hover:bg-cyan-600 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        {(prog?.completedCount ?? 0) > 0 ? 'Replay' : 'Deploy'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-amber-400/35 bg-amber-950/25 px-3 py-2 text-[11px]">
              <span className="font-bold text-amber-200">City Side Contracts (Earn cash &amp; street rep)</span>
              <span className="font-mono-num shrink-0 rounded-md border border-emerald-400/40 bg-emerald-950/70 px-2 py-0.5 text-[10px] font-extrabold text-emerald-300">
                {missions.filter((m) => m.done).length}/{missions.length} Completed
              </span>
            </div>
            {missions.map((m) => {
              const isActive = m.id === activeMissionId;
              const isFailed = !m.done && isActive && missionFailedId === m.id;
              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-bold text-white">
                      <span>{m.title}</span>
                      <span className="font-mono-num text-emerald-400">(+${m.reward})</span>
                      {isFailed && (
                        <span className="rounded bg-red-600/80 px-1.5 py-0.5 text-[9.5px] font-extrabold text-white">
                          FAILED
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">{m.desc}</div>
                  </div>
                  {isActive && !m.done && !isFailed ? (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg border border-amber-300/60 bg-amber-600 hover:bg-amber-500 px-3 py-2 text-xs font-bold text-white cursor-pointer transition-colors"
                      >
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectMission(m.id)}
                        className="rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 px-2.5 py-2 text-xs font-bold text-slate-200 cursor-pointer transition-colors"
                      >
                        Restart
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelectMission(m.id)}
                      className={`shrink-0 rounded-lg border px-3 py-2 text-xs font-bold text-white cursor-pointer transition-colors ${
                        isFailed
                          ? 'bg-red-600 hover:bg-red-500 border-red-300/60'
                          : m.done
                          ? 'bg-slate-600 hover:bg-slate-500 border-slate-400/50'
                          : 'bg-emerald-700 hover:bg-emerald-600 border-emerald-400/60'
                      }`}
                    >
                      {isFailed ? 'Retry' : m.done ? 'Replay' : 'Start'}
                    </button>
                  )}
                </div>
              );
            })}

            <div className="flex items-center justify-between pt-2 mt-2 border-t border-white/10 text-[11px] text-slate-400">
              <span>Cash, weapons, REP & missions auto-save locally</span>
              <button
                type="button"
                onClick={onResetProgress}
                className="rounded-md border border-white/20 bg-white/5 hover:bg-red-900/50 hover:border-red-400/50 px-2.5 py-1 text-[11px] font-semibold text-slate-200 cursor-pointer transition-colors"
              >
                Reset Save
              </button>
            </div>
          </div>
        )}

        {modal.type === 'settings' && (
          <div className="space-y-3.5">
            {/* Custom HUD Layout Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
                  Custom HUD Layout &amp; Controls
                </div>
                <span className="rounded border border-amber-400/50 bg-amber-950/60 px-2 py-0.5 text-[9.5px] font-extrabold text-amber-200">
                  {HUD_PRESET_NAMES[hudLayout.activePreset]}
                </span>
              </div>

              <div className="rounded-xl border border-amber-400/35 bg-amber-950/15 px-3 py-2.5 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">Customize HUD Layout</div>
                    <div className="text-[11px] text-slate-300 leading-snug">
                      Move, resize, adjust opacity, or hide any HUD button, weapon box, or minimap directly on screen to match your play style.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenHudEditor}
                    className="shrink-0 rounded-lg border border-amber-300 bg-[#ffb31a] hover:bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-950 cursor-pointer shadow transition-colors whitespace-nowrap"
                  >
                    Customize HUD
                  </button>
                </div>

                {/* Preset 1 / 2 / 3 Switcher */}
                <div className="grid grid-cols-3 gap-1.5">
                  {([1, 2, 3] as HudPresetId[]).map((pid) => {
                    const active = hudLayout.activePreset === pid;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => {
                          const next = cloneHudCustomConfig(hudLayout);
                          next.activePreset = pid;
                          onUpdateHudLayout(next);
                        }}
                        className={`rounded-lg border py-1.5 px-2 text-[10px] font-black uppercase cursor-pointer transition-colors whitespace-nowrap ${
                          active
                            ? 'border-amber-300 bg-[#ffb31a] text-slate-950'
                            : 'border-white/15 bg-black/35 text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        Preset {pid}
                      </button>
                    );
                  })}
                </div>

                {/* Button Label Display Mode + Reset Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10.5px] font-bold text-slate-300">Button Labels:</span>
                    {(['icons_text', 'icons_only'] as HudLabelStyle[]).map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => {
                          const next = cloneHudCustomConfig(hudLayout);
                          next.labelStyle = style;
                          onUpdateHudLayout(next);
                        }}
                        className={`rounded-md border px-2 py-1 text-[10px] font-extrabold cursor-pointer transition-colors ${
                          hudLayout.labelStyle === style
                            ? 'border-sky-300 bg-sky-500 text-slate-950'
                            : 'border-white/15 bg-black/35 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {style === 'icons_text' ? 'Icons + Text' : 'Icons Only'}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onResetHudPreset(hudLayout.activePreset)}
                      className="rounded-md border border-white/20 bg-black/40 hover:bg-white/10 px-2 py-1 text-[10px] font-bold text-slate-200 cursor-pointer whitespace-nowrap"
                    >
                      Reset Preset {hudLayout.activePreset}
                    </button>
                    <button
                      type="button"
                      onClick={onResetAllHudPresets}
                      className="rounded-md border border-red-400/40 bg-red-950/40 hover:bg-red-900/60 px-2 py-1 text-[10px] font-bold text-red-200 cursor-pointer whitespace-nowrap"
                    >
                      Reset All
                    </button>
                  </div>
                </div>

                {/* Global Quick Opacity & Scale for Active Preset */}
                {(() => {
                  const activeWidgets = hudLayout.presets[hudLayout.activePreset];
                  const avgOpacity = Math.round(
                    (HUD_WIDGET_IDS.reduce((acc, id) => acc + activeWidgets[id].opacity, 0) /
                      HUD_WIDGET_IDS.length) *
                      100
                  );
                  const avgScale = Math.round(
                    (HUD_WIDGET_IDS.reduce((acc, id) => acc + activeWidgets[id].scale, 0) /
                      HUD_WIDGET_IDS.length) *
                      100
                  );
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 border-t border-white/10">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10.5px]">
                          <span className="font-bold text-slate-200">All HUD Opacity</span>
                          <span className="font-mono-num font-bold text-amber-300">{avgOpacity}%</span>
                        </div>
                        <input
                          type="range"
                          min={20}
                          max={100}
                          value={avgOpacity}
                          onChange={(e) => {
                            const val = Number(e.target.value) / 100;
                            const next = cloneHudCustomConfig(hudLayout);
                            for (const id of HUD_WIDGET_IDS) {
                              next.presets[next.activePreset][id].opacity = val;
                            }
                            onUpdateHudLayout(next);
                          }}
                          className="w-full accent-[#ffb31a] cursor-pointer"
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[10.5px]">
                          <span className="font-bold text-slate-200">All HUD Button Size</span>
                          <span className="font-mono-num font-bold text-amber-300">{avgScale}%</span>
                        </div>
                        <input
                          type="range"
                          min={60}
                          max={140}
                          value={avgScale}
                          onChange={(e) => {
                            const val = Number(e.target.value) / 100;
                            const next = cloneHudCustomConfig(hudLayout);
                            for (const id of HUD_WIDGET_IDS) {
                              next.presets[next.activePreset][id].scale = val;
                            }
                            onUpdateHudLayout(next);
                          }}
                          className="w-full accent-[#ffb31a] cursor-pointer"
                        />
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="space-y-2 border-t border-white/15 pt-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
                Game Options
              </div>
              <div className="grid grid-cols-1 gap-2">
                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div>
                    <div className="text-xs font-bold text-white">Sound Effects</div>
                    <div className="text-[11px] text-slate-400">Weapon fire, engines, sirens & UI audio</div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleAudio}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-colors ${
                      sfxEnabled
                        ? 'border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 text-white'
                        : 'border-white/20 bg-slate-800 hover:bg-slate-700 text-slate-300'
                    }`}
                  >
                    {sfxEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div>
                    <div className="text-xs font-bold text-white">Auto-Aim Lock</div>
                    <div className="text-[11px] text-slate-400">Locks aim onto nearby hostile targets</div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleAutoAim}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-colors ${
                      autoAimEnabled
                        ? 'border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 text-white'
                        : 'border-white/20 bg-slate-800 hover:bg-slate-700 text-slate-300'
                    }`}
                  >
                    {autoAimEnabled ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div>
                    <div className="text-xs font-bold text-white">Easy Camera Auto-Follow</div>
                    <div className="text-[11px] text-slate-400">Smoothly centers chase camera behind movement</div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleAutoFollowCam}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-colors ${
                      autoFollowCam
                        ? 'border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 text-white'
                        : 'border-white/20 bg-slate-800 hover:bg-slate-700 text-slate-300'
                    }`}
                  >
                    {autoFollowCam ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div>
                    <div className="text-xs font-bold text-white">Easy Auto-Sprint</div>
                    <div className="text-[11px] text-slate-400">Automatically run faster on foot without holding Shift</div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleAutoSprint}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-colors ${
                      autoSprint
                        ? 'border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 text-white'
                        : 'border-white/20 bg-slate-800 hover:bg-slate-700 text-slate-300'
                    }`}
                  >
                    {autoSprint ? 'ON' : 'OFF'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div>
                    <div className="text-xs font-bold text-white">Camera Perspective</div>
                    <div className="text-[11px] text-slate-400">Standard, Far Overview, or First-Person</div>
                  </div>
                  <button
                    type="button"
                    onClick={onCycleCamera}
                    className="rounded-lg border border-sky-400/50 bg-sky-800/80 hover:bg-sky-700 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer transition-colors"
                  >
                    {camMode === 0 ? 'CAM 1/3' : camMode === 1 ? 'CAM 2/3' : 'CAM 3/3'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div>
                    <div className="text-xs font-bold text-white">NPC Dialogue Language</div>
                    <div className="text-[11px] text-slate-400">Floating street chatter localization</div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleDialogueLocale}
                    className="rounded-lg border border-sky-400/50 bg-sky-800/80 hover:bg-sky-700 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer transition-colors"
                  >
                    {dialogueLocale === 'en' ? 'ENGLISH' : 'ESPAÑOL'}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div>
                    <div className="text-xs font-bold text-white">Main Story &amp; Protagonist</div>
                    <div className="text-[11px] text-slate-400">
                      A Love Worth Fighting For · {mainStorySummary.protagonistName} · Golden Stars{' '}
                      <span className="font-mono-num text-amber-300">
                        {packagesFound}/{packagesTotal}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenStorylines}
                    className="rounded-lg border border-amber-400/60 bg-amber-600/80 hover:bg-amber-500 px-3 py-1.5 text-xs font-extrabold text-white cursor-pointer transition-colors whitespace-nowrap shrink-0"
                  >
                    Customize
                  </button>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-white">Time of Day (N)</div>
                      <div className="text-[11px] text-slate-400">Dynamic cycle or lock preferred lighting</div>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleWeather}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-extrabold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        weatherMode === 'rain'
                          ? 'border-cyan-400/70 bg-cyan-800/85 hover:bg-cyan-700 text-white'
                          : weatherMode === 'fog'
                            ? 'border-slate-300/60 bg-slate-700 hover:bg-slate-600 text-white'
                            : 'border-white/20 bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      {weatherMode === 'rain'
                        ? 'Weather: RAIN (B)'
                        : weatherMode === 'fog'
                          ? 'Weather: FOG (B)'
                          : 'Weather: CLEAR (B)'}
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {TIME_MODES.map((tm) => (
                      <button
                        key={tm.mode}
                        type="button"
                        onClick={() => onSetTimeOfDay(tm.mode)}
                        className={`rounded-md border py-1 text-[10px] font-extrabold cursor-pointer transition-colors whitespace-nowrap ${
                          timeOfDayMode === tm.mode
                            ? 'border-amber-300 bg-amber-500 text-slate-950'
                            : 'border-white/15 bg-black/30 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {tm.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-white">Graphics Quality</div>
                      <div className="text-[11px] text-slate-400">
                        Presets &amp; individual visual fidelity controls
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md border border-sky-400/40 bg-sky-950/70 px-2 py-0.5 text-[10px] font-extrabold text-sky-200 uppercase">
                      Active: {resolvedQualityTier}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {QUALITY_MODES.map((qm) => (
                      <button
                        key={qm.tier}
                        type="button"
                        onClick={() => onSetQualityTier(qm.tier)}
                        className={`rounded-md border py-1 text-[10px] font-extrabold cursor-pointer transition-colors whitespace-nowrap ${
                          qualityTier === qm.tier
                            ? 'border-amber-300 bg-amber-500 text-slate-950'
                            : 'border-white/15 bg-black/30 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {qm.label}
                      </button>
                    ))}
                  </div>

                  {/* Shadow Quality */}
                  <div className="space-y-1 pt-0.5">
                    <div className="text-[10px] font-bold text-slate-300">Shadow Quality</div>
                    <div className="grid grid-cols-5 gap-1">
                      {(['off', 'low', 'medium', 'high', 'ultra'] as ShadowQuality[]).map((sq) => (
                        <button
                          key={sq}
                          type="button"
                          onClick={() => onUpdateGraphicsSettings({ shadowQuality: sq })}
                          className={`rounded-md border py-1 text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                            graphicsSettings.shadowQuality === sq
                              ? 'border-sky-300 bg-sky-500 text-slate-950'
                              : 'border-white/10 bg-black/30 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {sq === 'medium' ? 'Med' : sq}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Render Distance */}
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold text-slate-300">Render Distance</div>
                    <div className="grid grid-cols-4 gap-1">
                      {(['low', 'medium', 'high', 'ultra'] as RenderDistanceLevel[]).map((rd) => (
                        <button
                          key={rd}
                          type="button"
                          onClick={() => onUpdateGraphicsSettings({ renderDistance: rd })}
                          className={`rounded-md border py-1 text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                            graphicsSettings.renderDistance === rd
                              ? 'border-sky-300 bg-sky-500 text-slate-950'
                              : 'border-white/10 bg-black/30 text-slate-300 hover:bg-white/10'
                          }`}
                        >
                          {rd === 'medium' ? 'Med' : rd}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Texture & Effects Quality */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-slate-300">Texture Quality</div>
                      <div className="grid grid-cols-3 gap-1">
                        {(['low', 'medium', 'high'] as TextureQualityLevel[]).map((tq) => (
                          <button
                            key={tq}
                            type="button"
                            onClick={() => onUpdateGraphicsSettings({ textureQuality: tq })}
                            className={`rounded-md border py-1 text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                              graphicsSettings.textureQuality === tq
                                ? 'border-sky-300 bg-sky-500 text-slate-950'
                                : 'border-white/10 bg-black/30 text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            {tq === 'medium' ? 'Med' : tq}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-slate-300">Effects &amp; AA</div>
                      <div className="grid grid-cols-4 gap-1">
                        {(['low', 'medium', 'high', 'ultra'] as EffectsQualityLevel[]).map((eq) => (
                          <button
                            key={eq}
                            type="button"
                            onClick={() => onUpdateGraphicsSettings({ effectsQuality: eq })}
                            className={`rounded-md border py-1 text-[10px] font-bold uppercase cursor-pointer transition-colors ${
                              graphicsSettings.effectsQuality === eq
                                ? 'border-sky-300 bg-sky-500 text-slate-950'
                                : 'border-white/10 bg-black/30 text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            {eq === 'medium' ? 'Med' : eq}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Resolution Scaling + Adaptive Mobile Optimization */}
                  <div className="space-y-1 pt-0.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-200">Resolution Scaling</span>
                      <span className="font-mono-num font-extrabold text-amber-300">
                        {Math.round(graphicsSettings.resolutionScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={60}
                      max={150}
                      step={5}
                      value={Math.round(graphicsSettings.resolutionScale * 100)}
                      onChange={(e) =>
                        onUpdateGraphicsSettings({ resolutionScale: Number(e.target.value) / 100 })
                      }
                      className="w-full accent-sky-400 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div>
                      <div className="text-[11px] font-bold text-slate-200">
                        Adaptive Mobile FPS Optimization
                      </div>
                      <div className="text-[10px] text-slate-400">
                        Auto-adjusts render scale on Android/mobile if FPS drops
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateGraphicsSettings({
                          adaptivePerformance: !graphicsSettings.adaptivePerformance,
                        })
                      }
                      className={`rounded-lg border px-2.5 py-1 text-[10px] font-extrabold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        graphicsSettings.adaptivePerformance
                          ? 'border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 text-white'
                          : 'border-white/20 bg-slate-800 hover:bg-slate-700 text-slate-300'
                      }`}
                    >
                      {graphicsSettings.adaptivePerformance ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <div>
                    <div className="text-xs font-bold text-white">On-Screen Touch Controls</div>
                    <div className="text-[11px] text-slate-400">Show virtual joystick & action buttons</div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleTouchPads}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      showTouchPads
                        ? 'border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 text-white'
                        : 'border-white/20 bg-slate-800 hover:bg-slate-700 text-slate-300'
                    }`}
                  >
                    {showTouchPads ? 'VISIBLE' : 'HIDDEN'}
                  </button>
                </div>
              </div>
            </div>

            {/* Audio Channel Mixers */}
            <div className="space-y-2 border-t border-white/15 pt-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
                Audio Mixers
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 space-y-2.5">
                {(
                  [
                    { key: 'sfxVolume', label: 'Combat, Vehicles & UI SFX' },
                    { key: 'radioVolume', label: 'In-Car FM Radio' },
                    { key: 'ambienceVolume', label: 'City, Ocean & Rain Ambience' },
                  ] as const
                ).map((ch) => {
                  const pct = Math.round((accessibility[ch.key] ?? 0.75) * 100);
                  return (
                    <div key={ch.key} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-white">{ch.label}</span>
                        <span className="font-mono-num font-bold text-sky-300">{pct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={pct}
                        onChange={(e) => onUpdateAccessibility({ [ch.key]: Number(e.target.value) / 100 })}
                        className="w-full accent-amber-400 cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Accessibility & HUD Readability */}
            <div className="space-y-2 border-t border-white/15 pt-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
                Accessibility &amp; Subtitles
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAccessibility({
                      hudScale: accessibility.hudScale === 'large' ? 'normal' : 'large',
                    })
                  }
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left cursor-pointer ${
                    accessibility.hudScale === 'large'
                      ? 'border-amber-400/70 bg-amber-950/35 text-amber-100'
                      : 'border-white/10 bg-white/5 text-slate-200'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">HUD Text Size</div>
                    <div className="text-[10px] text-slate-400">Enlarge mission &amp; subtitle text</div>
                  </div>
                  <span className="font-mono-num text-[10px] font-extrabold uppercase">
                    {accessibility.hudScale}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateAccessibility({ highContrast: !accessibility.highContrast })}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left cursor-pointer ${
                    accessibility.highContrast
                      ? 'border-emerald-400/70 bg-emerald-950/35 text-emerald-100'
                      : 'border-white/10 bg-white/5 text-slate-200'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">High Contrast HUD</div>
                    <div className="text-[10px] text-slate-400">Solid dark panels &amp; crisp borders</div>
                  </div>
                  <span className="text-[10px] font-extrabold">{accessibility.highContrast ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateAccessibility({ reducedMotion: !accessibility.reducedMotion })}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left cursor-pointer ${
                    accessibility.reducedMotion
                      ? 'border-emerald-400/70 bg-emerald-950/35 text-emerald-100'
                      : 'border-white/10 bg-white/5 text-slate-200'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">Reduced Motion</div>
                    <div className="text-[10px] text-slate-400">Disable pulsing HUD animations</div>
                  </div>
                  <span className="text-[10px] font-extrabold">{accessibility.reducedMotion ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateAccessibility({ subtitlesEnabled: !accessibility.subtitlesEnabled })}
                  className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left cursor-pointer ${
                    accessibility.subtitlesEnabled
                      ? 'border-emerald-400/70 bg-emerald-950/35 text-emerald-100'
                      : 'border-white/10 bg-white/5 text-slate-200'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold">Audio Subtitles</div>
                    <div className="text-[10px] text-slate-400">Captions for radio, police &amp; dialogue</div>
                  </div>
                  <span className="text-[10px] font-extrabold">
                    {accessibility.subtitlesEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>
            </div>

            {/* Optional Downloadable Regional Asset Packs */}
            <div className="space-y-2 border-t border-white/15 pt-3">
              <div className="flex items-center justify-between">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
                  Optional Regional Asset Packs (GLB + Ambience)
                </div>
                <span className="font-mono-num text-[10px] text-slate-400">
                  {assetPacks.filter((p) => p.status === 'mounted').length}/{assetPacks.length} Mounted
                </span>
              </div>
              <div className="space-y-2">
                {assetPacks.map((pack) => {
                  const statusTone =
                    pack.status === 'mounted'
                      ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-200'
                      : pack.status === 'error'
                      ? 'border-red-400/60 bg-red-950/60 text-red-200'
                      : pack.status === 'downloading'
                      ? 'border-sky-400/60 bg-sky-950/60 text-sky-200'
                      : 'border-white/20 bg-black/40 text-slate-300';
                  return (
                    <div
                      key={pack.id}
                      className="rounded-xl border border-white/12 bg-white/5 px-3 py-2.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-white">{pack.name}</span>
                            <span className="rounded border border-white/15 bg-black/35 px-1.5 py-0.5 text-[9px] font-bold text-slate-300">
                              {pack.district}
                            </span>
                            <span className="font-mono-num text-[10px] text-slate-400">{pack.sizeKb} KB</span>
                          </div>
                          <div className="text-[10.5px] text-slate-300 mt-0.5 leading-snug">{pack.description}</div>
                        </div>
                        <span
                          className={`font-mono-num shrink-0 rounded border px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase ${statusTone}`}
                        >
                          {pack.status === 'downloading' ? `${pack.progressPct}%` : pack.status}
                        </span>
                      </div>

                      {pack.status === 'downloading' && (
                        <div className="w-full h-1.5 rounded-full bg-black/60 overflow-hidden">
                          <div
                            className="h-full bg-sky-400 transition-[width] duration-150"
                            style={{ width: `${pack.progressPct}%` }}
                          />
                        </div>
                      )}

                      {pack.errorMessage && (
                        <div className="rounded border border-red-400/40 bg-red-950/40 px-2 py-1 text-[10px] text-red-200">
                          {pack.errorMessage}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5">
                        {pack.status === 'downloading' ? (
                          <button
                            type="button"
                            onClick={() => onCancelPack(pack.id)}
                            className="rounded-lg border border-amber-400/60 bg-amber-800/80 hover:bg-amber-700 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                        ) : pack.status === 'mounted' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => onPlayPackAudio(pack.id)}
                              className="rounded-lg border border-sky-400/60 bg-sky-800/80 hover:bg-sky-700 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                            >
                              Preview Stinger
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemovePack(pack.id)}
                              className="rounded-lg border border-white/20 bg-black/40 hover:bg-red-900/60 px-2.5 py-1 text-[10px] font-bold text-slate-200 cursor-pointer"
                            >
                              Unload &amp; Clear Cache
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onDownloadPack(pack.id)}
                            className="rounded-lg border border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                          >
                            {pack.status === 'error' ? 'Retry Download' : 'Download & Mount'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Save Management, Backups & JSON Import/Export */}
            <div className="space-y-2 border-t border-white/15 pt-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
                Save Management &amp; Backups
              </div>
              <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 space-y-2.5">
                <div className="grid grid-cols-3 gap-2 text-[10px]">
                  <div className="rounded-lg bg-black/35 px-2 py-1.5">
                    <div className="text-slate-400">Primary Save</div>
                    <div className="font-mono-num font-bold text-white">
                      {(saveDiagnostics.primaryBytes / 1024).toFixed(1)} KB
                    </div>
                  </div>
                  <div className="rounded-lg bg-black/35 px-2 py-1.5">
                    <div className="text-slate-400">Quick Backup</div>
                    <div className="font-mono-num font-bold text-white">
                      {saveDiagnostics.hasBackup ? `${(saveDiagnostics.backupBytes / 1024).toFixed(1)} KB` : 'None'}
                    </div>
                  </div>
                  <div className="rounded-lg bg-black/35 px-2 py-1.5">
                    <div className="text-slate-400">Last Saved</div>
                    <div className="font-mono-num font-bold text-sky-200 truncate">
                      {saveDiagnostics.savedAtMs
                        ? new Date(saveDiagnostics.savedAtMs).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Session'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onCreateBackup();
                      setSaveStatusMsg({ ok: true, text: 'Quick backup snapshot saved.' });
                    }}
                    className="rounded-lg border border-sky-400/60 bg-sky-800/80 hover:bg-sky-700 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                  >
                    Create Backup
                  </button>
                  <button
                    type="button"
                    disabled={!saveDiagnostics.hasBackup}
                    onClick={() => {
                      onRestoreBackup();
                      setSaveStatusMsg({ ok: true, text: 'Backup snapshot restored.' });
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${
                      saveDiagnostics.hasBackup
                        ? 'border-amber-400/60 bg-amber-700/80 hover:bg-amber-600 text-white cursor-pointer'
                        : 'border-white/15 bg-black/30 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Restore Backup
                  </button>
                  <button
                    type="button"
                    onClick={onExportSave}
                    className="rounded-lg border border-emerald-400/60 bg-emerald-700 hover:bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                  >
                    Export JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-lg border border-white/25 bg-black/40 hover:bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-slate-100 cursor-pointer"
                  >
                    Import JSON
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        const raw = typeof reader.result === 'string' ? reader.result : '';
                        const res = onImportSave(raw);
                        setSaveStatusMsg(
                          res.ok
                            ? { ok: true, text: 'Save file imported and applied.' }
                            : { ok: false, text: res.error }
                        );
                      };
                      reader.onerror = () => {
                        setSaveStatusMsg({ ok: false, text: 'Could not read selected file.' });
                      };
                      reader.readAsText(file);
                    }}
                  />
                </div>

                {saveStatusMsg && (
                  <div
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                      saveStatusMsg.ok
                        ? 'border-emerald-400/45 bg-emerald-950/50 text-emerald-200'
                        : 'border-red-400/45 bg-red-950/50 text-red-200'
                    }`}
                  >
                    {saveStatusMsg.text}
                  </div>
                )}
              </div>
            </div>

            {/* Performance & Memory Audit */}
            <div className="space-y-2 border-t border-white/15 pt-3">
              <div className="flex items-center justify-between">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
                  Performance &amp; GPU Memory Audit
                </div>
                <button
                  type="button"
                  onClick={onRefreshPerfStats}
                  className="rounded-md border border-sky-400/50 bg-sky-900/70 hover:bg-sky-800 px-2 py-0.5 text-[10px] font-bold text-sky-100 cursor-pointer"
                >
                  Refresh
                </button>
              </div>
              {perfStats && (
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-black/35 p-2.5 text-[10px]">
                  <div>
                    <span className="text-slate-400">FPS / Frame:</span>{' '}
                    <span className="font-mono-num font-bold text-emerald-300">
                      {perfStats.fps} ({perfStats.frameTimeMs.toFixed(1)}ms)
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Draw Calls:</span>{' '}
                    <span className="font-mono-num font-bold text-white">{perfStats.drawCalls}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Triangles:</span>{' '}
                    <span className="font-mono-num font-bold text-white">
                      {perfStats.triangles.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Geometries:</span>{' '}
                    <span className="font-mono-num font-bold text-sky-200">{perfStats.geometries}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Textures:</span>{' '}
                    <span className="font-mono-num font-bold text-sky-200">{perfStats.textures}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">JS Heap:</span>{' '}
                    <span className="font-mono-num font-bold text-amber-200">
                      {perfStats.jsHeapMb !== null ? `${perfStats.jsHeapMb} MB` : 'N/A'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">NPCs / Cars:</span>{' '}
                    <span className="font-mono-num font-bold text-white">
                      {perfStats.activeNpcs} / {perfStats.activeVehicles}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400">Pooled:</span>{' '}
                    <span className="font-mono-num font-bold text-white">{perfStats.pooledEntities}</span>
                  </div>
                  <div>
                    <span className="text-slate-400">Tier / Packs:</span>{' '}
                    <span className="font-mono-num font-bold text-emerald-200 uppercase">
                      {perfStats.resolvedQualityTier} · {perfStats.mountedPacksCount}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2 border-t border-white/15 pt-3">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
                Button & Control Instructions
              </div>
              {CONTROL_INSTRUCTIONS.map((section) => (
                <div
                  key={section.group}
                  className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 space-y-1.5"
                >
                  <div className="text-[11px] font-extrabold text-sky-300">{section.group}</div>
                  {section.items.map((item) => (
                    <div key={item.keyLabel} className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono-num shrink-0 rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                        {item.keyLabel}
                      </span>
                      <span className="text-slate-200 text-right">{item.action}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[11px] text-slate-400">
              <span>Local progress auto-saves automatically</span>
              <button
                type="button"
                onClick={onResetProgress}
                className="rounded-md border border-white/20 bg-white/5 hover:bg-red-900/50 hover:border-red-400/50 px-2.5 py-1 text-[11px] font-semibold text-slate-200 cursor-pointer transition-colors"
              >
                Reset Save
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
