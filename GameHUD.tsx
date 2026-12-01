import { useEffect, useRef, useState } from 'react';
import {
  HUD_WIDGET_LABELS,
  HudCustomConfig,
  HudLabelStyle,
  HudPresetId,
  HudWidgetId,
  HudWidgetLayout,
} from '../game/hudLayout';
import { getOverallConnectionSummary } from '../game/relations';
import { HudSnapshot, InputState, MapLayoutData, MinimapSnapshot, WEAPONS } from '../game/types';
import { HudEditorOverlay } from './HudEditorOverlay';
import { WaypointPos } from './mapRenderer';
import { Minimap } from './Minimap';

interface GameHUDProps {
  hud: HudSnapshot;
  minimap: MinimapSnapshot | null;
  mapLayout: MapLayoutData | undefined;
  waypoint: WaypointPos | null;
  inputRef: React.MutableRefObject<InputState>;
  modalOpen: boolean;
  showTouchPads: boolean;
  hudEditMode: boolean;
  draftHudLayout: HudCustomConfig;
  selectedWidget: HudWidgetId;
  onSelectWidget: (id: HudWidgetId) => void;
  onSelectHudPreset: (presetId: HudPresetId) => void;
  onUpdateWidgetLayout: (id: HudWidgetId, patch: Partial<HudWidgetLayout>) => void;
  onToggleHudLabelStyle: (style: HudLabelStyle) => void;
  onResetHudPreset: () => void;
  onSaveHudEdit: () => void;
  onCancelHudEdit: () => void;
  onCycleCamera: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onOpenMissions: () => void;
  onOpenRelations: () => void;
  onOpenLifeHub: () => void;
  onOpenSettings: () => void;
  onOpenStorylines: () => void;
  onOpenPhone: () => void;
  onOpenFullMap: () => void;
  onToggleAutoAim: () => void;
  onToggleAutoSprint: () => void;
  onToggleAutoFollowCam: () => void;
  onCycleWeapon: () => void;
  onSelectWeaponSlot: (idx: number) => void;
  onToggleVehicle: () => void;
  onTriggerDodge: () => void;
  onToggleFocus: () => void;
  onCycleTimeOfDay: () => void;
  onToggleWeather: () => void;
  onCycleRadio: () => void;
  onToggleCrouch: () => void;
  onToggleDoors: () => void;
  onChooseMissionBranch: (choiceId: string) => void;
  onAbortContract: () => void;
  onClearWaypoint: () => void;
  onClearSubtitle: () => void;
}

const WEAPON_SHORT_LABELS = ['FIST', '9MM', 'SMG', 'SHG', 'AK'];

function WeaponSilhouette({ weaponId, compact = false }: { weaponId: string; compact?: boolean }) {
  const w = compact ? 28 : 42;
  const h = compact ? 18 : 26;
  if (weaponId === 'fists') {
    return (
      <svg width={compact ? 22 : 30} height={h} viewBox="0 0 36 32" fill="none" className="shrink-0">
        <path
          d="M10 15V10.5a2 2 0 0 1 4 0V14m0-4.5a2 2 0 0 1 4 0V14m0-3.5a2 2 0 0 1 4 0V15m0-3a2 2 0 0 1 4 0v7.5a7 7 0 0 1-7 7h-3.5a6.5 6.5 0 0 1-6.5-6.5V16a2 2 0 0 1 3-1.73Z"
          fill="#f1f5f9"
          stroke="#0f172a"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (weaponId === 'pistol') {
    return (
      <svg width={w} height={h} viewBox="0 0 40 30" fill="none" className="shrink-0">
        <path
          d="M6 9h25v5.5H18.5l-2 2.5h-2.5l-2.8 9.5H5.8l3.2-11H6V9Z"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <rect x="29" y="10.2" width="4" height="2.4" fill="#cbd5e1" />
      </svg>
    );
  }
  if (weaponId === 'smg') {
    return (
      <svg width={w} height={h} viewBox="0 0 44 30" fill="none" className="shrink-0">
        <path
          d="M5 10h25v5.5h-4.5v10h-4v-10h-6l-2.5 8H9l2.4-8H5V10Zm25 1.5h8v2.5h-8v-2.5Z"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (weaponId === 'shotgun') {
    return (
      <svg width={w} height={h} viewBox="0 0 48 28" fill="none" className="shrink-0">
        <path
          d="M3 16.5l8-3.5h33v3H26l-2.5 2.5H16l-5.5 4.5H4.5l3-4.5-4.5-2Z"
          fill="#f8fafc"
          stroke="#0f172a"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <rect x="24" y="15.8" width="9" height="2.2" fill="#f59e0b" />
      </svg>
    );
  }
  return (
    <svg width={w} height={h} viewBox="0 0 48 30" fill="none" className="shrink-0">
      <path
        d="M3 13l8.5-2h22v4h-6l3 10.5h-4.2l-3-10.5h-5.8l-2 7H11.5l1.5-6.5L4.5 18 3 13Zm30.5-1H44v2.5H33.5V12Z"
        fill="#f8fafc"
        stroke="#0f172a"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <rect x="21" y="10.2" width="11" height="2.2" fill="#d97706" />
    </svg>
  );
}

interface DraggableSlotProps {
  id: HudWidgetId;
  layout: HudWidgetLayout;
  editMode: boolean;
  selected: boolean;
  viewportLayout: 'desktop' | 'portrait' | 'landscape_compact';
  onSelect: (id: HudWidgetId) => void;
  onDragPosition: (id: HudWidgetId, xPct: number, yPct: number) => void;
  className?: string;
  children: React.ReactNode;
}

function DraggableHudSlot({
  id,
  layout,
  editMode,
  selected,
  viewportLayout,
  onSelect,
  onDragPosition,
  className = '',
  children,
}: DraggableSlotProps) {
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origXPct: number;
    origYPct: number;
  } | null>(null);

  if (!layout.visible && !editMode) {
    return null;
  }

  // On narrow portrait or short landscape phones, keep HUD compact & non-overlapping
  // without mutating the user's saved coordinates.
  const responsiveScale =
    viewportLayout === 'portrait'
      ? layout.scale * 0.74
      : viewportLayout === 'landscape_compact'
      ? layout.scale * 0.8
      : layout.scale;
  let effectiveXPct = layout.xPct;
  let effectiveYPct = layout.yPct;
  if (viewportLayout === 'portrait' && !editMode) {
    if (id === 'minimap') {
      effectiveXPct = Math.max(layout.xPct, 15.5);
      effectiveYPct = layout.yPct < 40 ? Math.max(layout.yPct, 10.5) : Math.min(layout.yPct, 82);
    } else if (id === 'top_utility') {
      effectiveXPct = Math.max(layout.xPct, 64);
      effectiveYPct = 5.2;
    } else if (id === 'mission_card') {
      effectiveXPct = 50;
      effectiveYPct = Math.max(layout.yPct, 21);
    } else if (id === 'weapon_panel') {
      effectiveXPct = Math.min(layout.xPct, 78);
      effectiveYPct = Math.max(layout.yPct, 17);
    } else if (id === 'status_bars') {
      effectiveYPct = Math.min(layout.yPct, 94.5);
    } else if (id === 'car_steer') {
      effectiveXPct = Math.max(layout.xPct, 20);
      effectiveYPct = Math.min(layout.yPct, 82);
    } else if (id === 'car_pedals') {
      effectiveXPct = Math.min(layout.xPct, 79);
      effectiveYPct = Math.min(layout.yPct, 79);
    }
  } else if (viewportLayout === 'landscape_compact' && !editMode) {
    if (id === 'minimap') {
      effectiveYPct = layout.yPct < 40 ? Math.max(layout.yPct, 18) : Math.min(layout.yPct, 82);
    } else if (id === 'weapon_panel') {
      effectiveYPct = Math.max(layout.yPct, 22);
    } else if (id === 'btn_aim') {
      effectiveYPct = Math.max(layout.yPct, 58);
    } else if (id === 'btn_focus') {
      effectiveYPct = Math.max(layout.yPct, 58);
    } else if (id === 'status_bars') {
      effectiveYPct = Math.min(layout.yPct, 93);
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!editMode) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect(id);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origXPct: layout.xPct,
      origYPct: layout.yPct,
    };
    const onMove = (ev: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds) return;
      const vw = Math.max(320, window.innerWidth);
      const vh = Math.max(240, window.innerHeight);
      const dxPct = ((ev.clientX - ds.startX) / vw) * 100;
      const dyPct = ((ev.clientY - ds.startY) / vh) * 100;
      const nextX = Math.max(4, Math.min(96, Math.round((ds.origXPct + dxPct) * 10) / 10));
      const nextY = Math.max(4, Math.min(96, Math.round((ds.origYPct + dyPct) * 10) / 10));
      onDragPosition(id, nextX, nextY);
    };
    const onUp = () => {
      dragStateRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return (
    <div
      onPointerDown={handlePointerDown}
      style={{
        left: `${effectiveXPct}%`,
        top: `${effectiveYPct}%`,
        transform: `translate(-50%, -50%) scale(${responsiveScale})`,
        opacity: layout.visible ? layout.opacity : 0.28,
      }}
      className={`fixed origin-center ${
        editMode
          ? `pointer-events-auto cursor-grab active:cursor-grabbing select-none touch-none rounded-lg ${
              selected
                ? 'z-30 ring-2 ring-[#ffb31a] bg-[#ffb31a]/12 shadow-[0_0_20px_rgba(255,179,26,0.45)]'
                : 'z-20 ring-1 ring-dashed ring-white/45 hover:ring-amber-300/80'
            }`
          : 'z-10 pointer-events-none'
      } ${className}`}
    >
      {editMode && selected && (
        <div className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 rounded-xs bg-[#ffb31a] px-1.5 py-0.2 text-[8.5px] font-black text-slate-950 uppercase tracking-wider whitespace-nowrap shadow">
          {HUD_WIDGET_LABELS[id]}
        </div>
      )}
      <div className={editMode ? 'pointer-events-none' : ''}>{children}</div>
    </div>
  );
}

type HoldProp =
  | 'sprint'
  | 'boost'
  | 'jump'
  | 'fire'
  | 'aim'
  | 'steerL'
  | 'steerR'
  | 'gas'
  | 'brake'
  | 'handbrake';

const HOLD_PROPS: HoldProp[] = [
  'sprint',
  'boost',
  'jump',
  'fire',
  'aim',
  'steerL',
  'steerR',
  'gas',
  'brake',
  'handbrake',
];

function getViewportLayout(): 'desktop' | 'portrait' | 'landscape_compact' {
  if (typeof window === 'undefined') return 'desktop';
  if (window.innerWidth < 540) return 'portrait';
  if (window.innerHeight < 480) return 'landscape_compact';
  return 'desktop';
}

export function GameHUD({
  hud,
  minimap,
  mapLayout,
  waypoint,
  inputRef,
  modalOpen,
  showTouchPads,
  hudEditMode,
  draftHudLayout,
  selectedWidget,
  onSelectWidget,
  onSelectHudPreset,
  onUpdateWidgetLayout,
  onToggleHudLabelStyle,
  onResetHudPreset,
  onSaveHudEdit,
  onCancelHudEdit,
  onCycleCamera,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onOpenMissions,
  onOpenRelations,
  onOpenLifeHub,
  onOpenSettings,
  onOpenStorylines,
  onOpenPhone,
  onOpenFullMap,
  onToggleAutoAim,
  onToggleAutoSprint,
  onToggleAutoFollowCam,
  onCycleWeapon,
  onSelectWeaponSlot,
  onToggleVehicle,
  onTriggerDodge,
  onToggleFocus,
  onCycleTimeOfDay,
  onToggleWeather,
  onCycleRadio,
  onToggleCrouch,
  onToggleDoors,
  onChooseMissionBranch,
  onAbortContract,
  onClearWaypoint,
  onClearSubtitle,
}: GameHUDProps) {
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyTouchIdRef = useRef<number | null>(null);
  const holdTouchIdsRef = useRef<Partial<Record<HoldProp, number>>>({});
  const lastTouchAtRef = useRef(0);
  const crosshairRef = useRef<HTMLDivElement | null>(null);
  const [joyOffset, setJoyOffset] = useState({ x: 0, y: 0 });
  const [pressedMap, setPressedMap] = useState<Record<string, boolean>>({});
  const [controlsDockCollapsed, setControlsDockCollapsed] = useState(true);
  const [showMoreUtility, setShowMoreUtility] = useState(false);
  const [viewportLayout, setViewportLayout] = useState<'desktop' | 'portrait' | 'landscape_compact'>(
    getViewportLayout
  );

  const activeConfig = hudEditMode ? draftHudLayout : hud.hudLayout;
  const preset = activeConfig.presets[activeConfig.activePreset];
  const showLabels = activeConfig.labelStyle === 'icons_text';

  const resetAllTouchInputs = () => {
    joyTouchIdRef.current = null;
    holdTouchIdsRef.current = {};
    setJoyOffset({ x: 0, y: 0 });
    inputRef.current.joyX = 0;
    inputRef.current.joyY = 0;
    for (let i = 0; i < HOLD_PROPS.length; i++) {
      inputRef.current[HOLD_PROPS[i]] = false;
    }
    setPressedMap({});
  };

  useEffect(() => {
    const syncViewport = () => {
      setViewportLayout(getViewportLayout());
    };
    const onMove = (e: MouseEvent) => {
      if (!crosshairRef.current) return;
      if (performance.now() - lastTouchAtRef.current < 850) return;
      crosshairRef.current.style.left = `${e.clientX}px`;
      crosshairRef.current.style.top = `${e.clientY}px`;
    };
    const onTouch = () => {
      lastTouchAtRef.current = performance.now();
      if (!crosshairRef.current) return;
      crosshairRef.current.style.left = '50%';
      crosshairRef.current.style.top = '44%';
    };
    const onVisibilityOrBlur = () => {
      resetAllTouchInputs();
    };
    window.addEventListener('resize', syncViewport, { passive: true });
    window.addEventListener('orientationchange', syncViewport, { passive: true });
    window.visualViewport?.addEventListener('resize', syncViewport);
    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('touchstart', onTouch, { passive: true });
    window.addEventListener('blur', onVisibilityOrBlur);
    document.addEventListener('visibilitychange', onVisibilityOrBlur);
    return () => {
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('touchstart', onTouch);
      window.removeEventListener('blur', onVisibilityOrBlur);
      document.removeEventListener('visibilitychange', onVisibilityOrBlur);
    };
  }, []);

  // Prevent stuck touch buttons/joystick when vehicle state, modal state, or HUD edit mode changes
  useEffect(() => {
    resetAllTouchInputs();
  }, [hud.inCar, modalOpen, hudEditMode, hud.wasted, showTouchPads]);

  const updateJoystick = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    if (rect.width <= 0) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const maxR = rect.width * 0.42;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setJoyOffset({ x: dx, y: dy });
    inputRef.current.joyX = dx / maxR;
    inputRef.current.joyY = dy / maxR;
  };

  const resetJoystick = () => {
    joyTouchIdRef.current = null;
    setJoyOffset({ x: 0, y: 0 });
    inputRef.current.joyX = 0;
    inputRef.current.joyY = 0;
  };

  const setHold = (prop: HoldProp, active: boolean) => {
    inputRef.current[prop] = active;
    setPressedMap((prev) => (prev[prop] === active ? prev : { ...prev, [prop]: active }));
  };

  const holdBind = (prop: HoldProp) => ({
    onTouchStart: (e: React.TouchEvent) => {
      if (hudEditMode) return;
      lastTouchAtRef.current = performance.now();
      e.stopPropagation();
      const t = e.changedTouches[0];
      if (t) {
        holdTouchIdsRef.current[prop] = t.identifier;
      }
      setHold(prop, true);
    },
    onTouchEnd: (e: React.TouchEvent) => {
      if (hudEditMode) return;
      lastTouchAtRef.current = performance.now();
      e.stopPropagation();
      const activeId = holdTouchIdsRef.current[prop];
      if (activeId !== undefined) {
        let matched = false;
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === activeId) {
            matched = true;
            break;
          }
        }
        if (!matched) return;
        delete holdTouchIdsRef.current[prop];
      }
      setHold(prop, false);
    },
    onTouchCancel: (e: React.TouchEvent) => {
      if (hudEditMode) return;
      lastTouchAtRef.current = performance.now();
      e.stopPropagation();
      delete holdTouchIdsRef.current[prop];
      setHold(prop, false);
    },
    onMouseDown: (e: React.MouseEvent) => {
      if (hudEditMode || performance.now() - lastTouchAtRef.current < 850) return;
      e.stopPropagation();
      setHold(prop, true);
    },
    onMouseUp: () => {
      if (performance.now() - lastTouchAtRef.current < 850) return;
      setHold(prop, false);
    },
    onMouseLeave: () => {
      if (performance.now() - lastTouchAtRef.current < 850) return;
      setHold(prop, false);
    },
  });

  const handleDragPosition = (id: HudWidgetId, xPct: number, yPct: number) => {
    onUpdateWidgetLayout(id, { xPct, yPct });
  };

  const largeHud = hud.accessibility.hudScale === 'large';
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const armorPct = Math.max(0, Math.min(100, (hud.armor / Math.max(1, hud.maxArmor)) * 100));
  const showFootPads = hudEditMode || (showTouchPads && !hud.inCar);
  const showCarPads = hudEditMode || (showTouchPads && hud.inCar);
  const currentWeaponAmmoText =
    hud.weaponId === 'fists'
      ? 'MELEE'
      : `${hud.ammoMap[hud.weaponId] ?? 0}`;

  // Secondary owned weapons for the stacked Battle Royale loadout cards
  const secondaryWeapons = WEAPONS.filter(
    (w) => w.id !== hud.weaponId && (hud.ownedWeapons[w.id] || w.id === 'fists')
  ).slice(0, 2);

  const primaryContextAction = hud.contextActions[0] ?? null;

  return (
    <div className={`fixed inset-0 pointer-events-none z-10 ${largeHud ? 'text-[11px]' : ''}`}>
      {/* DIRECTIONAL DAMAGE INDICATORS */}
      {!hud.wasted && !hudEditMode && hud.damageHits.length > 0 && (
        <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 pointer-events-none z-20">
          {hud.damageHits.map((hit) => {
            const alpha = Math.max(0.18, Math.min(1, hit.timer / Math.max(0.05, hit.maxTimer)));
            return (
              <div
                key={hit.id}
                className="absolute inset-0"
                style={{ transform: `rotate(${hit.relAngleRad}rad)`, opacity: alpha }}
              >
                <div
                  className={`mx-auto w-14 h-2.5 rounded-full shadow-md ${
                    hit.armored
                      ? 'bg-sky-400 shadow-[0_0_12px_rgba(56,189,248,0.85)]'
                      : 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.9)]'
                  }`}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* 1. MINIMAP (SQUARE BATTLE ROYALE TOP-LEFT RADAR) */}
      <DraggableHudSlot
        id="minimap"
        layout={preset.minimap}
        editMode={hudEditMode}
        selected={selectedWidget === 'minimap'}
        viewportLayout={viewportLayout}
        onSelect={onSelectWidget}
        onDragPosition={handleDragPosition}
      >
        <div className="flex flex-col gap-1">
          <Minimap
            data={minimap}
            layout={mapLayout}
            waypoint={waypoint}
            gpsHint={hud.gpsHint}
            zoneName={hud.zoneName}
            hp={hud.hp}
            maxHp={hud.maxHp}
            armor={hud.armor}
            maxArmor={hud.maxArmor}
            staminaPct={hud.staminaPct}
            variant="br_square"
            onOpenFullMap={onOpenFullMap}
            onClearWaypoint={onClearWaypoint}
          />
          {hud.inCar && (
            <div className="flex items-center justify-between gap-1.5 rounded-xs border border-white/30 bg-[#080d14]/85 px-1.5 py-0.5 text-[9px] font-mono-num">
              <span className="font-black text-cyan-300">{hud.speedKmh} KM/H</span>
              {hud.carHpPct !== null && (
                <span
                  className={`font-bold ${
                    hud.carHpPct > 50 ? 'text-emerald-300' : hud.carHpPct > 25 ? 'text-amber-300' : 'text-red-400'
                  }`}
                >
                  CAR {hud.carHpPct}%
                </span>
              )}
            </div>
          )}
        </div>
      </DraggableHudSlot>

      {/* 2. TOP UTILITY CIRCULAR ICON CLUSTER */}
      <DraggableHudSlot
        id="top_utility"
        layout={preset.top_utility}
        editMode={hudEditMode}
        selected={selectedWidget === 'top_utility'}
        viewportLayout={viewportLayout}
        onSelect={onSelectWidget}
        onDragPosition={handleDragPosition}
      >
        <div className="flex flex-col items-start gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-1.5 flex-wrap max-w-[260px] sm:max-w-[340px]">
            {/* Settings Gear */}
            <button
              type="button"
              onClick={onOpenSettings}
              title="Settings & Customize HUD"
              className="w-8 h-8 rounded-full border border-white/35 bg-black/70 hover:bg-black/85 hover:border-amber-300 flex items-center justify-center text-white cursor-pointer shadow transition-colors"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.41 1.1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
              </svg>
            </button>

            {/* Phone [P] */}
            <button
              type="button"
              onClick={onOpenPhone}
              title="Noah's Phone, Texts, Dates & Story (P)"
              className="relative w-8 h-8 rounded-full border border-rose-300/60 bg-black/70 hover:bg-rose-950/85 flex items-center justify-center text-rose-200 cursor-pointer shadow transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <rect x="6" y="2" width="12" height="20" rx="2.5" />
                <line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="2.8" strokeLinecap="round" />
              </svg>
              {hud.mainStory.unreadMessages > 0 && (
                <span className="font-mono-num absolute -top-1 -right-1 rounded-full bg-rose-500 px-1 min-w-[14px] h-[14px] flex items-center justify-center text-[8px] font-black text-white shadow">
                  {hud.mainStory.unreadMessages}
                </span>
              )}
            </button>

            {/* Life Hub [L] */}
            <button
              type="button"
              onClick={onOpenLifeHub}
              title="Life Hub: Bank, Jobs, Businesses, Properties & Garage (L)"
              className="w-8 h-8 rounded-full border border-sky-300/55 bg-black/70 hover:bg-sky-950/85 flex items-center justify-center text-sky-200 cursor-pointer shadow transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <rect x="3" y="7" width="18" height="13" rx="2" />
                <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </button>

            {/* Jobs / Contracts */}
            <button
              type="button"
              onClick={onOpenMissions}
              title="Missions & Tactical Contracts"
              className="w-8 h-8 rounded-full border border-amber-300/55 bg-black/70 hover:bg-amber-950/85 flex items-center justify-center text-amber-200 cursor-pointer shadow transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <polygon points="12 2 15 9 22 9.5 16.5 14 18.2 21 12 17.3 5.8 21 7.5 14 2 9.5 9 9 12 2" />
              </svg>
            </button>

            {/* Story & Customize */}
            <button
              type="button"
              onClick={onOpenStorylines}
              title="Story & Protagonist Look"
              className="w-8 h-8 rounded-full border border-white/35 bg-black/70 hover:bg-white/15 flex items-center justify-center text-rose-300 cursor-pointer shadow transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </button>

            {/* Map */}
            <button
              type="button"
              onClick={onOpenFullMap}
              title="Full City Map & GPS (M)"
              className="w-8 h-8 rounded-full border border-white/35 bg-black/70 hover:bg-white/15 flex items-center justify-center text-amber-200 cursor-pointer shadow transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
              </svg>
            </button>

            {/* Expand More Bar (Cam, Zoom, Weather, Time, Bonds) */}
            <button
              type="button"
              onClick={() => setShowMoreUtility((v) => !v)}
              title="Camera, Time, Weather & Bonds Quick Bar"
              className={`h-8 px-2 rounded-full border flex items-center justify-center text-[10px] font-black cursor-pointer shadow transition-colors ${
                showMoreUtility
                  ? 'border-amber-300 bg-amber-500/85 text-slate-950'
                  : 'border-white/30 bg-black/70 hover:bg-black/85 text-slate-200'
              }`}
            >
              {showMoreUtility ? '−' : '⋯'}
            </button>
          </div>

          {showMoreUtility && (
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/25 bg-[#0a0e16]/94 px-2 py-1.5 shadow-lg max-w-[300px]">
              <button
                type="button"
                onClick={onCycleCamera}
                className="rounded border border-white/25 bg-white/10 hover:bg-white/20 px-1.5 py-0.5 text-[9px] font-extrabold text-white cursor-pointer"
              >
                CAM {hud.camMode + 1}/3
              </button>
              <button
                type="button"
                onClick={onZoomOut}
                className="rounded border border-white/25 bg-white/10 hover:bg-white/20 px-1.5 py-0.5 text-[9px] font-black text-white cursor-pointer"
              >
                −
              </button>
              <button
                type="button"
                onClick={onResetZoom}
                className="font-mono-num rounded border border-white/20 bg-black/40 px-1.5 py-0.5 text-[9px] font-bold text-amber-200 cursor-pointer"
              >
                {hud.camZoom.toFixed(1)}x
              </button>
              <button
                type="button"
                onClick={onZoomIn}
                className="rounded border border-white/25 bg-white/10 hover:bg-white/20 px-1.5 py-0.5 text-[9px] font-black text-white cursor-pointer"
              >
                +
              </button>
              <button
                type="button"
                onClick={onCycleTimeOfDay}
                className="rounded border border-white/25 bg-white/10 hover:bg-white/20 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-100 cursor-pointer"
              >
                {hud.timeOfDayLabel}
              </button>
              <button
                type="button"
                onClick={onToggleWeather}
                className="rounded border border-white/25 bg-white/10 hover:bg-white/20 px-1.5 py-0.5 text-[9px] font-extrabold text-cyan-200 cursor-pointer"
              >
                {hud.weatherMode.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={onOpenRelations}
                className="rounded border border-emerald-400/40 bg-emerald-950/60 hover:bg-emerald-900/70 px-1.5 py-0.5 text-[9px] font-extrabold text-emerald-200 cursor-pointer"
              >
                BONDS {getOverallConnectionSummary(hud.relations, hud.bondStats).overallPct}%
              </button>
            </div>
          )}
        </div>
      </DraggableHudSlot>

      {/* 3. TOP CENTER: MISSION OBJECTIVE STRIP */}
      <DraggableHudSlot
        id="mission_card"
        layout={preset.mission_card}
        editMode={hudEditMode}
        selected={selectedWidget === 'mission_card'}
        viewportLayout={viewportLayout}
        onSelect={onSelectWidget}
        onDragPosition={handleDragPosition}
      >
        <div className="flex flex-col items-center gap-1 max-w-[min(56vw,330px)] pointer-events-auto">
          <button
            type="button"
            onClick={
              hud.mainStory.storyMissionActive || hud.mainStory.activeDateTitle
                ? onOpenPhone
                : onOpenMissions
            }
            className={`w-full rounded-md border bg-[#0b1018]/88 px-3 py-1 text-center cursor-pointer transition-colors shadow-md ${
              hud.missionTimerSec !== null && hud.missionTimerSec <= 15
                ? 'border-red-400/90'
                : hud.mainStory.activeDateTitle || hud.mainStory.storyMissionActive
                ? 'border-rose-400/70'
                : 'border-white/25 hover:border-amber-300/80'
            }`}
          >
            <div className="flex items-center justify-center gap-1.5">
              <span
                className={`font-display font-bold uppercase tracking-wider text-amber-300 truncate ${
                  largeHud ? 'text-[10.5px]' : 'text-[9.5px]'
                }`}
              >
                {hud.missionTitle}
              </span>
              {hud.missionTimerSec !== null && (
                <span
                  className={`font-mono-num shrink-0 rounded-xs px-1.5 py-0.5 text-[9px] font-black leading-none ${
                    hud.missionTimerSec <= 15
                      ? 'bg-red-600/90 text-white star-flash'
                      : 'bg-amber-500/25 border border-amber-300/60 text-amber-200'
                  }`}
                >
                  {hud.missionTimerSec}s
                </span>
              )}
            </div>
            <div
              className={`font-semibold text-slate-100 leading-tight mt-0.5 line-clamp-2 ${
                largeHud ? 'text-[11px]' : 'text-[10px]'
              }`}
            >
              {hud.missionDesc}
            </div>
          </button>

          {hud.missionFramework && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 rounded border border-cyan-400/50 bg-[#0a121e]/88 px-2 py-0.5 text-[9.5px] shadow">
              <span className="font-mono-num font-extrabold text-cyan-200">
                STAGE {hud.missionFramework.stageIndex}/{hud.missionFramework.totalStages} ·{' '}
                {hud.missionFramework.stageTitle}
              </span>
              <button
                type="button"
                onClick={onAbortContract}
                className="rounded border border-red-400/60 bg-red-900/75 hover:bg-red-800 px-1.5 py-0.5 text-[8.5px] font-extrabold text-red-100 cursor-pointer"
              >
                Abort
              </button>
            </div>
          )}

          {hud.missionFramework && hud.missionFramework.choices.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 w-full">
              {hud.missionFramework.choices.map((choice, idx) => (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => onChooseMissionBranch(choice.id)}
                  className="rounded border border-amber-300/75 bg-[#0e1522]/92 hover:bg-[#19253a] px-2 py-1 text-left cursor-pointer shadow"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[9.5px] font-extrabold text-amber-200">{choice.label}</span>
                    <span className="font-mono-num rounded bg-black/45 px-1 text-[8.5px] font-bold text-slate-200">
                      {idx + 1}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </DraggableHudSlot>

      {/* 4. TOP RIGHT: BATTLE ROYALE WEAPON LOADOUT STACK + CASH + WANTED + RADIO */}
      <DraggableHudSlot
        id="weapon_panel"
        layout={preset.weapon_panel}
        editMode={hudEditMode}
        selected={selectedWidget === 'weapon_panel'}
        viewportLayout={viewportLayout}
        onSelect={onSelectWidget}
        onDragPosition={handleDragPosition}
      >
        <div className="flex flex-col items-end gap-1 pointer-events-auto w-[198px] sm:w-[224px]">
          {/* Top Compact Status Strip (Clock, Cash, Stars) */}
          <div className="w-full flex items-center justify-end gap-1.5 rounded-xs bg-black/72 border border-white/20 px-2 py-0.5">
            <span className="font-mono-num text-[10px] font-black text-slate-200">{hud.inGameClock}</span>
            <span className="text-white/30">|</span>
            <span
              className="font-mono-num text-[11px] font-black text-emerald-400"
              title={`Bank $${hud.lifeSummary.bankBalance.toLocaleString()}`}
            >
              ${Math.max(0, Math.floor(hud.cash)).toLocaleString()}
            </span>
            <div className="flex items-center gap-0.5 text-[11px] leading-none ml-0.5">
              {[0, 1, 2, 3, 4, 5].map((i) => {
                const active = i < hud.wanted;
                return (
                  <span
                    key={i}
                    className={
                      active
                        ? hud.wantedEvading
                          ? 'text-amber-300/75'
                          : 'text-amber-300 star-flash'
                        : 'text-slate-600/65'
                    }
                  >
                    ★
                  </span>
                );
              })}
            </div>
          </div>

          {hud.wanted > 0 && hud.policeDispatch && (
            <div className="w-full rounded-xs border border-red-400/50 bg-[#180a0f]/88 px-2 py-0.5 text-right text-[9px] text-red-200 leading-tight">
              <span className="font-mono-num text-amber-300 font-black mr-1">[{hud.policeDispatch.code}]</span>
              {hud.policeDispatch.message}
            </div>
          )}

          {/* Primary Active Weapon Card (Matches Screenshot Top-Right Rifle Card: Big Ammo + White Silhouette) */}
          <div className="flex items-stretch gap-1 w-full">
            <button
              type="button"
              onClick={onToggleAutoAim}
              title="Toggle Auto-Aim (T)"
              className={`px-2 rounded-xs border text-[9px] font-black uppercase tracking-wider cursor-pointer transition-colors shrink-0 ${
                hud.autoAimEnabled
                  ? 'border-amber-300/80 bg-black/65 text-amber-300'
                  : 'border-white/25 bg-black/45 text-slate-400'
              }`}
            >
              AUTO
            </button>
            <button
              type="button"
              onClick={onCycleWeapon}
              title="Cycle Equipped Weapon (Q / Tab)"
              className="flex-1 flex items-center justify-between gap-2 rounded-xs border border-white/35 bg-black/74 hover:border-amber-300 px-2.5 py-1.5 cursor-pointer shadow-md transition-colors"
            >
              <div className="text-left leading-none">
                <div className="font-mono-num text-sm sm:text-base font-black text-white tracking-tight">
                  {currentWeaponAmmoText}
                </div>
                <div className="text-[8.5px] font-extrabold text-amber-300 uppercase mt-0.5 truncate max-w-[78px]">
                  {hud.weaponName}
                </div>
              </div>
              <WeaponSilhouette weaponId={hud.weaponId} />
            </button>
          </div>

          {/* Secondary Weapon Sub-Cards (Matches Screenshot Two Sub-Weapon Cards) */}
          <div className="grid grid-cols-2 gap-1 w-full">
            {secondaryWeapons.map((w) => {
              const slotIdx = WEAPONS.findIndex((item) => item.id === w.id);
              const ammoVal = w.infinite ? 'INF' : hud.ammoMap[w.id] ?? 0;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onSelectWeaponSlot(slotIdx)}
                  title={`Equip ${w.name} (${slotIdx + 1})`}
                  className="flex items-center justify-between gap-1 rounded-xs border border-white/25 bg-black/68 hover:border-white/60 px-2 py-1 cursor-pointer transition-colors"
                >
                  <div className="text-left leading-none">
                    <div className="font-mono-num text-[10px] font-extrabold text-slate-100">{ammoVal}</div>
                    <div className="text-[7.5px] font-bold text-slate-400">
                      {WEAPON_SHORT_LABELS[slotIdx] ?? w.id}
                    </div>
                  </div>
                  <WeaponSilhouette weaponId={w.id} compact />
                </button>
              );
            })}
          </div>

          {/* 1-5 Mini Slot Strip + Radio / Doors */}
          <div className="flex items-center justify-end gap-1 flex-wrap w-full">
            {WEAPONS.map((w, idx) => {
              const selected = hud.weaponId === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onSelectWeaponSlot(idx)}
                  className={`rounded-xs border px-1.5 py-0.5 text-[8px] font-black cursor-pointer ${
                    selected
                      ? 'border-amber-300 bg-amber-500/35 text-amber-200'
                      : 'border-white/20 bg-black/45 text-slate-300 hover:border-white/45'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onCycleRadio}
              title="Cycle FM Radio (U / R in car)"
              className="rounded-xs border border-cyan-300/45 bg-black/55 hover:bg-cyan-950/70 px-1.5 py-0.5 text-[8.5px] font-extrabold text-cyan-200 cursor-pointer truncate max-w-[92px]"
            >
              FM: {hud.radioStationName}
            </button>
            {(hud.inCar || hud.nearCar) && (
              <button
                type="button"
                onClick={onToggleDoors}
                title="Butterfly Doors (O)"
                className={`rounded-xs border px-1.5 py-0.5 text-[8.5px] font-black cursor-pointer ${
                  hud.carDoorsOpen
                    ? 'border-amber-300 bg-amber-600/80 text-white'
                    : 'border-white/25 bg-black/50 text-slate-200'
                }`}
              >
                DOORS
              </button>
            )}
          </div>

          {/* Story Bond / Buff Micro Line */}
          <div className="text-[9px] font-bold text-slate-200/90 [text-shadow:_0_1px_2px_#000] text-right">
            {hud.mainStory.protagonistName} · Act {hud.mainStory.currentAct} · Maya: {hud.mainStory.mayaStageName}
          </div>
          {hud.lifeSummary.activeHustle && (
            <div className="font-mono-num text-[9px] font-extrabold text-amber-200 bg-black/70 border border-amber-400/60 px-1.5 py-0.5 rounded-xs">
              HUSTLE: {hud.lifeSummary.activeHustle.targetLabel} · {Math.ceil(hud.lifeSummary.activeHustle.remainingSec)}s
            </div>
          )}
        </div>
      </DraggableHudSlot>

      {/* 5. BOTTOM CENTER DUAL HP & ARMOR BAR (MATCHING SCREENSHOT) */}
      <DraggableHudSlot
        id="status_bars"
        layout={preset.status_bars}
        editMode={hudEditMode}
        selected={selectedWidget === 'status_bars'}
        viewportLayout={viewportLayout}
        onSelect={onSelectWidget}
        onDragPosition={handleDragPosition}
      >
        <div className="w-[min(56vw,300px)] flex flex-col gap-1 pointer-events-none select-none">
          <div className="flex items-center justify-between text-[9px] font-mono-num font-black tracking-wide px-0.5 [text-shadow:_0_1px_2px_#000]">
            <div className="flex items-center gap-1.5">
              <span className="text-amber-300">HP {Math.round(hud.hp)}/{Math.round(hud.maxHp)}</span>
              {hud.armor > 0 && (
                <span className="text-slate-200">ARM {Math.round(hud.armor)}</span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {hud.inCover && <span className="text-cyan-300">COVER</span>}
              {hud.crouching && <span className="text-amber-300">CROUCH</span>}
              {hud.focusActive && <span className="text-amber-200">BULLET TIME</span>}
              {hud.comboCount >= 2 && <span className="text-rose-300">{hud.comboCount}x</span>}
            </div>
          </div>

          {/* HP Bar (Gold/Amber-Green Gradient matching screenshot bottom bar) */}
          <div className="w-full h-[7px] rounded-xs bg-black/65 border border-white/25 overflow-hidden">
            <div
              className={`h-full transition-[width] duration-150 ${
                hpPct < 28 ? 'bg-red-500' : 'bg-gradient-to-r from-[#f59e0b] to-[#fde047]'
              }`}
              style={{ width: `${hpPct}%` }}
            />
          </div>

          {/* Armor Bar (Crisp White Bar just below HP) */}
          <div className="w-full h-[5px] rounded-xs bg-black/65 border border-white/20 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-slate-200 to-white transition-[width] duration-150"
              style={{ width: `${armorPct}%` }}
            />
          </div>

          {/* Stamina / Focus / Nitro Slim Strip */}
          <div className="grid grid-cols-2 gap-1">
            <div className="h-[3.5px] rounded-xs bg-black/60 overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-[width] duration-100"
                style={{ width: `${Math.round(hud.staminaPct)}%` }}
              />
            </div>
            <div className="h-[3.5px] rounded-xs bg-black/60 overflow-hidden">
              <div
                className={`h-full transition-[width] duration-100 ${
                  hud.inCar ? 'bg-cyan-400' : hud.focusActive ? 'bg-amber-300' : 'bg-sky-400'
                }`}
                style={{ width: `${Math.round(hud.inCar ? hud.nitroPct : hud.focusPct)}%` }}
              />
            </div>
          </div>
        </div>
      </DraggableHudSlot>

      {/* 6. MOVEMENT JOYSTICK (BOTTOM-LEFT TRANSLUCENT PAD) */}
      {showFootPads && (
        <DraggableHudSlot
          id="joystick"
          layout={preset.joystick}
          editMode={hudEditMode}
          selected={selectedWidget === 'joystick'}
          viewportLayout={viewportLayout}
          onSelect={onSelectWidget}
          onDragPosition={handleDragPosition}
        >
          <div
            ref={joyBaseRef}
            onTouchStart={(e) => {
              if (hudEditMode) return;
              lastTouchAtRef.current = performance.now();
              e.stopPropagation();
              const t = e.changedTouches[0];
              if (!t) return;
              joyTouchIdRef.current = t.identifier;
              updateJoystick(t.clientX, t.clientY);
            }}
            onTouchMove={(e) => {
              if (hudEditMode) return;
              lastTouchAtRef.current = performance.now();
              for (let i = 0; i < e.changedTouches.length; i++) {
                const t = e.changedTouches[i];
                if (t.identifier === joyTouchIdRef.current) {
                  updateJoystick(t.clientX, t.clientY);
                }
              }
            }}
            onTouchEnd={(e) => {
              if (hudEditMode) return;
              lastTouchAtRef.current = performance.now();
              for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === joyTouchIdRef.current) {
                  resetJoystick();
                }
              }
            }}
            onTouchCancel={resetJoystick}
            className="relative w-[114px] h-[114px] rounded-full bg-black/42 border border-white/30 pointer-events-auto touch-none flex items-center justify-center"
          >
            <div className="w-[74px] h-[74px] rounded-full border border-white/15 pointer-events-none" />
            <div
              className="absolute left-1/2 top-1/2 w-[48px] h-[48px] -ml-[24px] -mt-[24px] rounded-full bg-gradient-to-br from-white/90 to-slate-300/75 shadow-[0_2px_12px_rgba(0,0,0,0.65)] pointer-events-none"
              style={{ transform: `translate(${joyOffset.x}px, ${joyOffset.y}px)` }}
            />
          </div>
        </DraggableHudSlot>
      )}

      {/* 7. ACTION BUTTONS (INDIVIDUALLY DRAGGABLE & SCALABLE WITH BATTLE ROYALE WHITE SILHOUETTES) */}
      {showFootPads && (
        <>
          {/* SPRINT / AUTO-RUN */}
          <DraggableHudSlot
            id="btn_sprint"
            layout={preset.btn_sprint}
            editMode={hudEditMode}
            selected={selectedWidget === 'btn_sprint'}
            viewportLayout={viewportLayout}
            onSelect={onSelectWidget}
            onDragPosition={handleDragPosition}
          >
            <div className="relative flex flex-col items-center pointer-events-auto">
              <button
                type="button"
                {...holdBind('sprint')}
                className={`w-[54px] h-[54px] rounded-full border bg-black/65 flex flex-col items-center justify-center text-white shadow-lg touch-none cursor-pointer transition-transform ${
                  pressedMap.sprint
                    ? 'border-amber-300 bg-amber-500/40 scale-92'
                    : hud.autoSprint
                    ? 'border-emerald-300 bg-emerald-950/75'
                    : 'border-white/35'
                }`}
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="15" cy="4.5" r="2" />
                  <path d="M13.5 8l-3 1.5-2.5 3.5 1.6 1.1 2-2.6 1.7-.7-1.3 4.2-4 2.5 1.1 1.7 4.4-2.8 1.5 3.6h2.1l-1.9-4.7 1.4-3.7 2.4 1.3 1-1.7-3.4-1.9c-.9-.5-2-.6-3.1-.3z" />
                </svg>
                {showLabels && <span className="text-[7.5px] font-black tracking-wide leading-none mt-0.5">RUN</span>}
              </button>
              <button
                type="button"
                onClick={onToggleAutoSprint}
                title="Toggle Auto-Sprint"
                className={`-mt-2 rounded-xs border px-1.5 py-0.2 text-[7.5px] font-black cursor-pointer ${
                  hud.autoSprint
                    ? 'border-emerald-300 bg-emerald-600 text-white'
                    : 'border-white/30 bg-black/80 text-slate-300'
                }`}
              >
                AUTO
              </button>
            </div>
          </DraggableHudSlot>

          {/* FIRE BUTTON (Primary Bullet Circle matching screenshot) */}
          <DraggableHudSlot
            id="btn_fire"
            layout={preset.btn_fire}
            editMode={hudEditMode}
            selected={selectedWidget === 'btn_fire'}
            viewportLayout={viewportLayout}
            onSelect={onSelectWidget}
            onDragPosition={handleDragPosition}
          >
            <button
              type="button"
              {...holdBind('fire')}
              className={`pointer-events-auto w-[72px] h-[72px] rounded-full border-2 flex flex-col items-center justify-center shadow-[0_6px_22px_rgba(0,0,0,0.6)] touch-none cursor-pointer transition-transform ${
                pressedMap.fire
                  ? 'border-amber-300 bg-red-600/75 scale-92'
                  : 'border-white/55 bg-black/48 hover:bg-black/65'
              }`}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="white" className="-rotate-45">
                <path d="M5 10h9l4 2-4 2H5v-4zm-2.5 0H4v4H2.5v-4z" />
              </svg>
              {showLabels && (
                <span className="text-[8.5px] font-black text-white tracking-wider leading-none -mt-0.5">
                  FIRE
                </span>
              )}
            </button>
          </DraggableHudSlot>

          {/* AIM / SCOPE BUTTON (Crosshair Circle matching screenshot) */}
          <DraggableHudSlot
            id="btn_aim"
            layout={preset.btn_aim}
            editMode={hudEditMode}
            selected={selectedWidget === 'btn_aim'}
            viewportLayout={viewportLayout}
            onSelect={onSelectWidget}
            onDragPosition={handleDragPosition}
          >
            <button
              type="button"
              {...holdBind('aim')}
              className={`pointer-events-auto w-[54px] h-[54px] rounded-full border flex flex-col items-center justify-center shadow-lg touch-none cursor-pointer transition-transform ${
                pressedMap.aim || hud.isAiming
                  ? 'border-amber-300 bg-amber-600/75 scale-92 text-white'
                  : 'border-white/40 bg-black/48 text-white'
              }`}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <circle cx="12" cy="12" r="7" />
                <line x1="12" y1="2" x2="12" y2="7" />
                <line x1="12" y1="17" x2="12" y2="22" />
                <line x1="2" y1="12" x2="7" y2="12" />
                <line x1="17" y1="12" x2="22" y2="12" />
                <circle cx="12" cy="12" r="1.5" fill="currentColor" />
              </svg>
              {showLabels && <span className="text-[7.5px] font-black leading-none mt-0.5">AIM</span>}
            </button>
          </DraggableHudSlot>

          {/* JUMP BUTTON (Jumping Figure Silhouette) */}
          <DraggableHudSlot
            id="btn_jump"
            layout={preset.btn_jump}
            editMode={hudEditMode}
            selected={selectedWidget === 'btn_jump'}
            viewportLayout={viewportLayout}
            onSelect={onSelectWidget}
            onDragPosition={handleDragPosition}
          >
            <button
              type="button"
              {...holdBind('jump')}
              className={`pointer-events-auto w-[52px] h-[52px] rounded-full border flex flex-col items-center justify-center shadow-lg touch-none cursor-pointer transition-transform ${
                pressedMap.jump
                  ? 'border-amber-300 bg-white/30 scale-92 text-white'
                  : 'border-white/40 bg-black/48 text-white'
              }`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="15" cy="4" r="2" />
                <path d="M13 7l-3.5 2-2.5 3 1.5 1.2 2-2.2 1.8-.8-.5 3.8L8 17l1.3 1.4 4-3.3 2.7 3.9 1.7-1-2.6-4.1.7-3.4 2.7 1.1.7-1.7-3.8-1.7c-.8-.4-1.7-.5-2.4-.2z" />
              </svg>
              {showLabels && <span className="text-[7.5px] font-black leading-none mt-0.5">JUMP</span>}
            </button>
          </DraggableHudSlot>

          {/* CROUCH BUTTON (Crouching Silhouette) */}
          <DraggableHudSlot
            id="btn_crouch"
            layout={preset.btn_crouch}
            editMode={hudEditMode}
            selected={selectedWidget === 'btn_crouch'}
            viewportLayout={viewportLayout}
            onSelect={onSelectWidget}
            onDragPosition={handleDragPosition}
          >
            <button
              type="button"
              onClick={onToggleCrouch}
              title="Toggle Crouch Stealth (G)"
              className={`pointer-events-auto w-[52px] h-[52px] rounded-full border flex flex-col items-center justify-center shadow-lg touch-none cursor-pointer transition-colors ${
                hud.crouching
                  ? 'border-amber-300 bg-amber-600/80 text-white'
                  : 'border-white/40 bg-black/48 text-white'
              }`}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="13" cy="6.5" r="2" />
                <path d="M9.5 10.5l4-.5 2.5 2.5-1.4 1.3-1.4-1.3-1.4 2 3.2 2v3.5h-2v-2.4l-3.4-1.6-1.9 4H5.8l2-4.6 1.7-5z" />
              </svg>
              {showLabels && <span className="text-[7px] font-black leading-none mt-0.5">CROUCH</span>}
            </button>
          </DraggableHudSlot>

          {/* DODGE BUTTON */}
          <DraggableHudSlot
            id="btn_dodge"
            layout={preset.btn_dodge}
            editMode={hudEditMode}
            selected={selectedWidget === 'btn_dodge'}
            viewportLayout={viewportLayout}
            onSelect={onSelectWidget}
            onDragPosition={handleDragPosition}
          >
            <button
              type="button"
              onClick={onTriggerDodge}
              title="Dodge Roll (X)"
              className={`pointer-events-auto w-[48px] h-[48px] rounded-full border flex flex-col items-center justify-center shadow-lg touch-none cursor-pointer transition-opacity ${
                hud.dodgeCooldownPct >= 99
                  ? 'border-cyan-300/75 bg-black/50 text-cyan-200'
                  : 'border-white/25 bg-black/40 text-slate-400 opacity-70'
              }`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                <path d="M21 12a9 9 0 1 1-3-6.7" />
                <polyline points="21 3 21 9 15 9" />
              </svg>
              {showLabels && <span className="text-[7px] font-black leading-none mt-0.5">DODGE</span>}
            </button>
          </DraggableHudSlot>

          {/* BULLET-TIME FOCUS BUTTON */}
          <DraggableHudSlot
            id="btn_focus"
            layout={preset.btn_focus}
            editMode={hudEditMode}
            selected={selectedWidget === 'btn_focus'}
            viewportLayout={viewportLayout}
            onSelect={onSelectWidget}
            onDragPosition={handleDragPosition}
          >
            <button
              type="button"
              onClick={onToggleFocus}
              title="Bullet-Time Focus (Z)"
              className={`pointer-events-auto w-[48px] h-[48px] rounded-full border flex flex-col items-center justify-center shadow-lg touch-none cursor-pointer transition-colors ${
                hud.focusActive
                  ? 'border-amber-300 bg-amber-600/80 text-white'
                  : 'border-sky-300/60 bg-black/50 text-sky-200'
              }`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" />
                <circle cx="12" cy="12" r="2.8" fill="currentColor" />
              </svg>
              {showLabels && <span className="text-[7px] font-black leading-none mt-0.5">FOCUS</span>}
            </button>
          </DraggableHudSlot>

          {/* INTERACT / USE HAND + ENTER VEHICLE CLUSTER */}
          <DraggableHudSlot
            id="btn_interact"
            layout={preset.btn_interact}
            editMode={hudEditMode}
            selected={selectedWidget === 'btn_interact'}
            viewportLayout={viewportLayout}
            onSelect={onSelectWidget}
            onDragPosition={handleDragPosition}
          >
            <div className="flex flex-col items-center gap-1.5 pointer-events-auto">
              {(hud.nearCar || hudEditMode) && (
                <button
                  type="button"
                  onClick={onToggleVehicle}
                  title="Enter Vehicle (F)"
                  className="w-[50px] h-[50px] rounded-full border border-sky-300/80 bg-sky-900/75 hover:bg-sky-700 flex flex-col items-center justify-center text-white shadow-lg cursor-pointer"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M5 11l2-5h10l2 5" />
                    <rect x="3" y="11" width="18" height="6" rx="1.5" />
                    <circle cx="7" cy="17" r="1.5" fill="currentColor" />
                    <circle cx="17" cy="17" r="1.5" fill="currentColor" />
                  </svg>
                  {showLabels && <span className="text-[7.5px] font-black leading-none mt-0.5">CAR</span>}
                </button>
              )}

              {(primaryContextAction || hudEditMode) && (
                <button
                  type="button"
                  onClick={primaryContextAction?.onClick}
                  title={primaryContextAction?.label ?? 'Interact / Use (H)'}
                  className={`min-w-[54px] px-2.5 h-[50px] rounded-full border flex flex-col items-center justify-center text-white shadow-lg cursor-pointer ${
                    primaryContextAction?.variant === 'danger'
                      ? 'border-red-300 bg-red-800/85'
                      : primaryContextAction?.variant === 'green'
                      ? 'border-emerald-300 bg-emerald-800/85'
                      : 'border-white/45 bg-black/52'
                  }`}
                >
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18 11V6a1.5 1.5 0 0 0-3 0v4h-1V4.5a1.5 1.5 0 0 0-3 0V10h-1V5.5a1.5 1.5 0 0 0-3 0v7.2l-1.9-1.9a1.4 1.4 0 0 0-2 2l4.4 4.7A4 4 0 0 0 10.4 19H15a4 4 0 0 0 4-4v-4h-1z" />
                  </svg>
                  <span className="text-[7.5px] font-black leading-none mt-0.5 truncate max-w-[78px]">
                    {primaryContextAction ? primaryContextAction.label : 'USE'}
                  </span>
                </button>
              )}

              {hud.contextActions.slice(1).map((act) => (
                <button
                  key={act.key}
                  type="button"
                  onClick={act.onClick}
                  className="rounded-full border border-amber-300/70 bg-black/75 px-3 py-1.5 text-[10px] font-extrabold text-amber-200 shadow-md cursor-pointer whitespace-nowrap"
                >
                  {act.label}
                </button>
              ))}
            </div>
          </DraggableHudSlot>
        </>
      )}

      {/* 8. VEHICLE TOUCH CONTROLS (SEPARATELY POSITIONABLE LEFT STEER & RIGHT PEDALS) */}
      {showCarPads && (
        <>
          <DraggableHudSlot
            id="car_steer"
            layout={preset.car_steer}
            editMode={hudEditMode}
            selected={selectedWidget === 'car_steer'}
            viewportLayout={viewportLayout}
            onSelect={onSelectWidget}
            onDragPosition={handleDragPosition}
          >
            <div className="flex flex-col items-start gap-1 pointer-events-auto">
              {hudEditMode && !hud.inCar && (
                <span className="rounded-xs bg-sky-900/85 px-1.5 py-0.5 text-[8px] font-black text-sky-200 uppercase">
                  In-Car Steer
                </span>
              )}
              <div className="flex gap-2.5">
                <button
                  type="button"
                  {...holdBind('steerL')}
                  className={`w-[68px] h-[68px] rounded-full border border-white/50 bg-black/50 text-xl font-black text-white touch-none cursor-pointer ${
                    pressedMap.steerL ? 'bg-sky-400/50 scale-95' : ''
                  }`}
                >
                  ◀
                </button>
                <button
                  type="button"
                  {...holdBind('steerR')}
                  className={`w-[68px] h-[68px] rounded-full border border-white/50 bg-black/50 text-xl font-black text-white touch-none cursor-pointer ${
                    pressedMap.steerR ? 'bg-sky-400/50 scale-95' : ''
                  }`}
                >
                  ▶
                </button>
              </div>
            </div>
          </DraggableHudSlot>

          <DraggableHudSlot
            id="car_pedals"
            layout={preset.car_pedals}
            editMode={hudEditMode}
            selected={selectedWidget === 'car_pedals'}
            viewportLayout={viewportLayout}
            onSelect={onSelectWidget}
            onDragPosition={handleDragPosition}
          >
            <div className="flex flex-col items-end gap-2 pointer-events-auto">
              {hudEditMode && !hud.inCar && (
                <span className="rounded-xs bg-sky-900/85 px-1.5 py-0.5 text-[8px] font-black text-sky-200 uppercase">
                  In-Car Pedals
                </span>
              )}
              <div className="flex gap-1.5">
                <button
                  type="button"
                  {...holdBind('boost')}
                  className={`w-[50px] h-[48px] rounded-full border border-cyan-300/80 bg-cyan-950/75 text-[9px] font-black text-cyan-100 touch-none cursor-pointer ${
                    pressedMap.boost ? 'scale-92 bg-cyan-600/90' : ''
                  }`}
                >
                  NITRO
                </button>
                <button
                  type="button"
                  {...holdBind('handbrake')}
                  className={`w-[50px] h-[48px] rounded-full border border-amber-300/80 bg-amber-950/75 text-[9px] font-black text-amber-100 touch-none cursor-pointer ${
                    pressedMap.handbrake ? 'scale-92 bg-amber-600/90' : ''
                  }`}
                >
                  DRIFT
                </button>
                <button
                  type="button"
                  {...holdBind('fire')}
                  className={`w-[48px] h-[48px] rounded-full border border-red-300/80 bg-red-900/75 text-[9px] font-extrabold text-white touch-none cursor-pointer ${
                    pressedMap.fire ? 'scale-92 brightness-125' : ''
                  }`}
                >
                  FIRE
                </button>
                <button
                  type="button"
                  onClick={onToggleVehicle}
                  className="w-[48px] h-[48px] rounded-full border border-sky-300 bg-sky-800/85 text-[9px] font-extrabold text-white touch-none cursor-pointer"
                >
                  EXIT
                </button>
              </div>
              <div className="flex items-end gap-2">
                <button
                  type="button"
                  {...holdBind('brake')}
                  className={`w-[60px] h-[62px] rounded-2xl border border-red-300/80 bg-red-900/75 text-[10px] font-black text-white leading-tight touch-none cursor-pointer ${
                    pressedMap.brake ? 'brightness-125 scale-95' : ''
                  }`}
                >
                  BRAKE
                  <br />
                  REV
                </button>
                <button
                  type="button"
                  {...holdBind('gas')}
                  className={`w-[60px] h-[78px] rounded-2xl border border-emerald-300/80 bg-emerald-800/80 text-[11px] font-black text-white touch-none cursor-pointer ${
                    pressedMap.gas ? 'brightness-125 scale-95' : ''
                  }`}
                >
                  GAS
                </button>
              </div>
            </div>
          </DraggableHudSlot>
        </>
      )}

      {/* BANK HEIST VAULT DRILLING PROGRESS */}
      {hud.heistActive && !hudEditMode && (
        <div className="fixed top-[116px] left-1/2 -translate-x-1/2 w-[220px] rounded-lg border-2 border-red-500 bg-[#140a0a]/92 px-3 py-2 text-center shadow-lg">
          <div className="text-[11px] font-extrabold text-red-300 mb-1">DRILLING BANK VAULT...</div>
          <div className="w-full h-2 rounded-full bg-[#2a1212] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-red-500 to-amber-300"
              style={{ width: `${hud.heistProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* TACTICAL GUN CROSSHAIR CURSOR */}
      {!modalOpen && !hudEditMode && !hud.inCar && !hud.wasted && hud.weaponId !== 'fists' && (
        <div
          ref={crosshairRef}
          style={{ left: '50%', top: '44%' }}
          className="fixed -translate-x-1/2 -translate-y-1/2 pointer-events-none z-20 flex flex-col items-center"
        >
          <div
            className="relative flex items-center justify-center transition-transform duration-75"
            style={{
              transform: `scale(${hud.isAiming ? 0.84 : pressedMap.fire ? 1.24 : 1})`,
            }}
          >
            {hud.weaponId === 'shotgun' ? (
              <svg width="44" height="44" viewBox="0 0 44 44" className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                <circle
                  cx="22"
                  cy="22"
                  r={hud.isAiming ? 12 : 16}
                  fill="none"
                  stroke={hud.hasAimTarget ? '#ef4444' : hud.isAiming ? '#fcd34d' : '#ffffff'}
                  strokeWidth="1.8"
                  strokeDasharray="6 4"
                />
                <circle cx="22" cy="22" r="2.2" fill={hud.hasAimTarget ? '#ef4444' : '#ffffff'} />
              </svg>
            ) : (
              <svg width="40" height="40" viewBox="0 0 40 40" className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                <g stroke={hud.hasAimTarget ? '#ef4444' : hud.isAiming ? '#fcd34d' : '#ffffff'} strokeWidth="2" strokeLinecap="round">
                  <line x1="20" y1={hud.isAiming ? 7 : 4} x2="20" y2={hud.isAiming ? 14 : 12} />
                  <line x1="20" y1={hud.isAiming ? 26 : 28} x2="20" y2={hud.isAiming ? 33 : 36} />
                  <line x1={hud.isAiming ? 7 : 4} y1="20" x2={hud.isAiming ? 14 : 12} y2="20" />
                  <line x1={hud.isAiming ? 26 : 28} y1="20" x2={hud.isAiming ? 33 : 36} y2="20" />
                </g>
                <circle cx="20" cy="20" r="2" fill={hud.hasAimTarget ? '#ef4444' : '#fcd34d'} />
              </svg>
            )}

            {hud.hitMarkerActive && (
              <svg
                key={hud.hitMarkerSeq}
                width="28"
                height="28"
                viewBox="0 0 28 28"
                className="hit-marker-anim absolute inset-0 m-auto drop-shadow-[0_0_5px_rgba(239,68,68,0.95)]"
              >
                <g stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round">
                  <line x1="4" y1="4" x2="10" y2="10" />
                  <line x1="24" y1="4" x2="18" y2="10" />
                  <line x1="4" y1="24" x2="10" y2="18" />
                  <line x1="24" y1="24" x2="18" y2="18" />
                </g>
                <g stroke="#ef4444" strokeWidth="1.2" strokeLinecap="round">
                  <line x1="3" y1="3" x2="7" y2="7" />
                  <line x1="25" y1="3" x2="21" y2="7" />
                  <line x1="3" y1="25" x2="7" y2="21" />
                  <line x1="25" y1="25" x2="21" y2="21" />
                </g>
              </svg>
            )}
          </div>

          {hud.autoAimEnabled && hud.lockedTargetName && (
            <span className="mt-1 rounded bg-emerald-950/90 border border-emerald-400/70 px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold tracking-wide text-emerald-200 whitespace-nowrap">
              LOCK: {hud.lockedTargetName}
            </span>
          )}
          {hud.aimZoom > 1.08 && (
            <span className="mt-1 rounded bg-black/75 border border-amber-400/50 px-1.5 py-0.5 font-mono-num text-[9px] font-extrabold text-amber-300">
              ADS {hud.aimZoom.toFixed(1)}x
            </span>
          )}
        </div>
      )}

      {/* DESKTOP COLLAPSIBLE QUICK-CONTROLS DOCK */}
      {!modalOpen && !hudEditMode && !hud.wasted && (
        <div className="hidden md:flex fixed bottom-1.5 left-1/2 -translate-x-1/2 z-10 pointer-events-auto">
          {controlsDockCollapsed ? (
            <button
              type="button"
              onClick={() => setControlsDockCollapsed(false)}
              className="rounded border border-white/20 bg-black/55 hover:bg-black/80 px-2.5 py-0.5 text-[9px] font-bold text-slate-300 cursor-pointer whitespace-nowrap"
            >
              KEYS &amp; ASSISTS
            </button>
          ) : (
            <div className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-[#0b1017]/92 px-2.5 py-1 shadow-xl">
              <button
                type="button"
                onClick={onToggleAutoSprint}
                className={`rounded border px-2 py-0.5 text-[9px] font-extrabold cursor-pointer whitespace-nowrap ${
                  hud.autoSprint
                    ? 'border-emerald-400/70 bg-emerald-950/90 text-emerald-200'
                    : 'border-white/20 bg-white/5 text-slate-300'
                }`}
              >
                AUTO-SPRINT: {hud.autoSprint ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={onToggleAutoFollowCam}
                className={`rounded border px-2 py-0.5 text-[9px] font-extrabold cursor-pointer whitespace-nowrap ${
                  hud.autoFollowCam
                    ? 'border-sky-400/70 bg-sky-950/90 text-sky-200'
                    : 'border-white/20 bg-white/5 text-slate-300'
                }`}
              >
                CAM FOLLOW: {hud.autoFollowCam ? 'ON' : 'OFF'}
              </button>
              <span className="text-[9.5px] font-semibold text-slate-300 whitespace-nowrap px-1">
                {hud.inCar
                  ? 'WASD Drive · Shift Nitro · Space Drift · U Radio · O Doors · F Exit'
                  : 'WASD Move · G Crouch · X Dodge · Z Focus · L-Click Fire · H Interact'}
              </span>
              <button
                type="button"
                onClick={() => setControlsDockCollapsed(true)}
                className="rounded border border-white/20 bg-white/5 hover:bg-white/15 px-1.5 py-0.5 text-[9px] font-bold text-slate-400 hover:text-white cursor-pointer"
              >
                Hide
              </button>
            </div>
          )}
        </div>
      )}

      {/* ACCESSIBILITY AUDIO SUBTITLES */}
      {hud.accessibility.subtitlesEnabled && hud.subtitleCue && !modalOpen && !hudEditMode && !hud.wasted && (
        <button
          type="button"
          onClick={onClearSubtitle}
          title="Dismiss subtitle"
          className={`hud-surface fixed bottom-[132px] md:bottom-16 left-1/2 -translate-x-1/2 z-20 max-w-[min(90vw,540px)] rounded-lg border border-white/30 bg-[#080c12]/92 px-3.5 py-1.5 text-center shadow-xl pointer-events-auto cursor-pointer ${
            largeHud ? 'text-xs' : 'text-[11px]'
          }`}
        >
          <span className="font-extrabold uppercase tracking-wider text-amber-300 mr-1.5">
            [{hud.subtitleCue.source}]
          </span>
          <span className="font-semibold text-white">{hud.subtitleCue.text}</span>
        </button>
      )}

      {/* LIVE INTERACTIVE CUSTOM HUD EDITOR OVERLAY */}
      {hudEditMode && (
        <HudEditorOverlay
          config={draftHudLayout}
          selectedWidget={selectedWidget}
          onSelectPreset={onSelectHudPreset}
          onUpdateWidget={onUpdateWidgetLayout}
          onToggleLabelStyle={onToggleHudLabelStyle}
          onResetCurrentPreset={onResetHudPreset}
          onSaveAndExit={onSaveHudEdit}
          onCancelAndExit={onCancelHudEdit}
        />
      )}

      {/* WASTED OVERLAY */}
      {hud.wasted && (
        <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-red-950/55 pointer-events-none">
          <div className="font-display text-5xl font-black tracking-[6px] text-red-500 drop-shadow-[0_4px_16px_#000]">
            WASTED
          </div>
          <div className="text-sm font-bold text-white mt-2">Respawning at Grove Clinic...</div>
        </div>
      )}
    </div>
  );
}
