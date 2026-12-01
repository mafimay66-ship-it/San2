import { useCallback, useEffect, useRef, useState } from 'react';
import { FullMapModal } from './components/FullMapModal';
import { GameHUD } from './components/GameHUD';
import { GameModal } from './components/GameModal';
import { LifeSimModal } from './components/LifeSimModal';
import { PhoneModal } from './components/PhoneModal';
import { StoryDialogueModal } from './components/StoryDialogueModal';
import { WaypointPos } from './components/mapRenderer';
import { SanAndreasEngine } from './game/engine';
import {
  HudCustomConfig,
  HudLabelStyle,
  HudPresetId,
  HudWidgetId,
  HudWidgetLayout,
  cloneHudCustomConfig,
  createDefaultHudCustomConfig,
  getDefaultPresetWidgets,
} from './game/hudLayout';
import { buildLifeSimSummary, createDefaultLifeSimState } from './game/lifeSim';
import { DEFAULT_OUTFIT_ID, DEFAULT_OWNED_OUTFITS } from './game/outfits';
import { DEFAULT_GRAPHICS_SETTINGS } from './game/quality';
import { DEFAULT_BOND_STATS, DEFAULT_RELATIONS } from './game/relations';
import { DEFAULT_ACCESSIBILITY_SETTINGS } from './game/storage';
import {
  buildMainStoryHudSummary,
  createDefaultMainStoryState,
} from './game/story/romanceSystem';
import { DEFAULT_STORYLINE_ID, STORYLINES } from './game/storylines';
import {
  AssetPackStateSnapshot,
  HudSnapshot,
  InputState,
  MapLayoutData,
  MinimapSnapshot,
  ModalState,
  PerformanceAuditStats,
} from './game/types';

const INITIAL_LIFE_STATE = createDefaultLifeSimState(DEFAULT_STORYLINE_ID);
const INITIAL_MAIN_STORY = createDefaultMainStoryState();

const INITIAL_HUD: HudSnapshot = {
  cash: 500,
  hp: 100,
  maxHp: 100,
  armor: 0,
  maxArmor: 100,
  staminaPct: 100,
  focusPct: 100,
  focusActive: false,
  nitroPct: 100,
  dodgeCooldownPct: 100,
  comboCount: 0,
  airtimeSec: 0,
  crouching: false,
  inCover: false,
  inGameClock: '16:20',
  radioStationIndex: 1,
  radioStationName: 'VICE SYNTH 84',
  cloutFollowers: 1240,
  wantedEvading: false,
  policePhase: 'clear',
  policeTierLabel: '',
  policeDispatch: null,
  damageHits: [],
  missionFramework: null,
  contractProgress: {},
  packagesFound: 0,
  packagesTotal: 14,
  wanted: 0,
  crewCount: 0,
  weaponId: 'pistol',
  weaponName: '9MM PISTOL',
  weaponAmmoLabel: '48 AMMO',
  ammoMap: { fists: 999, pistol: 48, smg: 0, shotgun: 0, ak47: 0 },
  ownedWeapons: { fists: true, pistol: true, smg: false, shotgun: false, ak47: false },
  isAiming: false,
  aimZoom: 1,
  hasAimTarget: false,
  autoAimEnabled: true,
  lockedTargetName: null,
  hitMarkerActive: false,
  hitMarkerSeq: 0,
  dialogueLocale: 'en',
  inCar: false,
  carHpPct: null,
  nearCar: false,
  speedKmh: 0,
  zoneName: 'GROVE STREET',
  storylineId: DEFAULT_STORYLINE_ID,
  storylineTitle: STORYLINES[0].title,
  storylineBadge: STORYLINES[0].chapterCode,
  storylineChosen: false,
  timeOfDayMode: 'auto',
  timeOfDayLabel: 'GOLDEN HOUR',
  weatherMode: 'clear',
  qualityTier: 'auto',
  resolvedQualityTier: 'medium',
  graphicsSettings: { ...DEFAULT_GRAPHICS_SETTINGS },
  missionTitle: 'GROVE TURF WAR',
  missionDesc: 'Eliminate the 5 Ballas gangsters in East Alley (SE).',
  missionDone: false,
  missionFailedId: null,
  missionTimerSec: null,
  heistActive: false,
  heistProgress: 0,
  wasted: false,
  camMode: 0,
  camZoom: 1,
  sfxEnabled: true,
  autoFollowCam: true,
  autoSprint: false,
  accessibility: { ...DEFAULT_ACCESSIBILITY_SETTINGS },
  hudLayout: createDefaultHudCustomConfig(),
  subtitleCue: null,
  gpsHint: null,
  relations: { ...DEFAULT_RELATIONS },
  bondStats: { ...DEFAULT_BOND_STATS },
  shopDiscountPct: 0,
  crewHireCost: 150,
  equippedOutfit: DEFAULT_OUTFIT_ID,
  ownedOutfits: { ...DEFAULT_OWNED_OUTFITS },
  lifeSummary: buildLifeSimSummary(INITIAL_LIFE_STATE, DEFAULT_STORYLINE_ID, 0, false),
  mainStory: buildMainStoryHudSummary(INITIAL_MAIN_STORY),
  activeDialogue: null,
  contextActions: [],
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SanAndreasEngine | null>(null);
  const inputProxyRef = useRef<InputState>({
    joyX: 0,
    joyY: 0,
    sprint: false,
    crouch: false,
    boost: false,
    jump: false,
    fire: false,
    aim: false,
    cursorActive: false,
    cursorNdcX: 0,
    cursorNdcY: 0,
    steerL: false,
    steerR: false,
    gas: false,
    brake: false,
    handbrake: false,
    camYawOffset: 0,
    camPitchOffset: 0.25,
  });

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [minimap, setMinimap] = useState<MinimapSnapshot | null>(null);
  const [mapLayout, setMapLayout] = useState<MapLayoutData | undefined>(undefined);
  const [waypoint, setWaypoint] = useState<WaypointPos | null>(null);
  const [modal, setModal] = useState<ModalState>({ type: 'closed' });
  const modalTypeRef = useRef<ModalState['type']>('closed');
  modalTypeRef.current = modal.type;
  const [toast, setToast] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [showTouchPads, setShowTouchPads] = useState(true);
  const [hudEditMode, setHudEditMode] = useState(false);
  const hudEditModeRef = useRef(false);
  hudEditModeRef.current = hudEditMode;
  const [draftHudLayout, setDraftHudLayout] = useState<HudCustomConfig>(() =>
    createDefaultHudCustomConfig()
  );
  const [selectedHudWidget, setSelectedHudWidget] = useState<HudWidgetId>('btn_fire');
  const [assetPacks, setAssetPacks] = useState<AssetPackStateSnapshot[]>([]);
  const [perfStats, setPerfStats] = useState<PerformanceAuditStats | null>(null);
  const [saveDiagnostics, setSaveDiagnostics] = useState({
    primaryBytes: 0,
    backupBytes: 0,
    savedAtMs: null as number | null,
    hasBackup: false,
  });
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string, duration = 2600) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), duration);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new SanAndreasEngine(container, {
      onHudUpdate: setHud,
      onMinimapUpdate: setMinimap,
      onToast: showToast,
      onModalChange: setModal,
      onContextLoss: setContextLost,
    });
    engineRef.current = engine;
    inputProxyRef.current = engine.input;
    setMapLayout(engine.getMapLayout());
    setAssetPacks(engine.getAssetPackStates());
    setSaveDiagnostics(engine.getSaveDiagnostics());
    const unsubPacks = engine.subscribeAssetPacks(setAssetPacks);

    const canvas = engine.getCanvas();
    let camTouchId: number | null = null;
    let camLastX = 0;
    let camLastY = 0;
    let lastTouchAt = 0;
    let carLeftDrag = false;
    let orbitDrag = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragMoved = false;
    let tapFireTimer: number | null = null;

    const isTouchSynthesizedMouse = (e: MouseEvent): boolean => {
      if (performance.now() - lastTouchAt < 850) return true;
      const cap = (e as MouseEvent & { sourceCapabilities?: { firesTouchEvents?: boolean } })
        .sourceCapabilities;
      return Boolean(cap?.firesTouchEvents);
    };

    const resetCanvasInteractions = () => {
      camTouchId = null;
      carLeftDrag = false;
      orbitDrag = false;
      dragMoved = false;
      engine.input.fire = false;
      engine.input.aim = false;
    };

    const onTouchStart = (e: TouchEvent) => {
      lastTouchAt = performance.now();
      engine.audio.unlock();
      engine.input.cursorActive = false;
      if (modalTypeRef.current !== 'closed' || hudEditModeRef.current) return;
      if (e.target === canvas) {
        const t = e.changedTouches[0];
        if (t && camTouchId === null) {
          camTouchId = t.identifier;
          camLastX = t.clientX;
          camLastY = t.clientY;
        }
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      lastTouchAt = performance.now();
      if (modalTypeRef.current !== 'closed' || hudEditModeRef.current) {
        camTouchId = null;
        return;
      }
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === camTouchId) {
          const dx = t.clientX - camLastX;
          const dy = t.clientY - camLastY;
          camLastX = t.clientX;
          camLastY = t.clientY;
          engine.input.camYawOffset -= dx * 0.0075;
          engine.input.camPitchOffset = Math.max(-0.15, Math.min(0.85, engine.input.camPitchOffset + dy * 0.0045));
          if (Math.hypot(dx, dy) > 0.5) {
            engine.notifyCameraManualOrbit();
          }
        }
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      lastTouchAt = performance.now();
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === camTouchId) {
          camTouchId = null;
        }
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (isTouchSynthesizedMouse(e)) return;
      engine.audio.unlock();
      if (modalTypeRef.current !== 'closed' || hudEditModeRef.current) return;
      if (e.button === 2) {
        e.preventDefault();
        engine.input.aim = true;
        orbitDrag = true;
        dragMoved = false;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        camLastX = e.clientX;
        camLastY = e.clientY;
        return;
      }
      if (e.button === 1) {
        e.preventDefault();
        orbitDrag = true;
        dragMoved = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        camLastX = e.clientX;
        camLastY = e.clientY;
        return;
      }
      if (e.button === 0) {
        if (!engine.isInCar() || engine.input.aim) {
          engine.input.fire = true;
          return;
        }
        carLeftDrag = true;
        dragMoved = false;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        camLastX = e.clientX;
        camLastY = e.clientY;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (isTouchSynthesizedMouse(e)) return;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      engine.input.cursorActive = true;
      engine.input.cursorNdcX = (e.clientX / vw) * 2 - 1;
      engine.input.cursorNdcY = -(e.clientY / vh) * 2 + 1;

      if (!carLeftDrag && !orbitDrag) return;
      if (Math.hypot(e.clientX - dragStartX, e.clientY - dragStartY) > 8) {
        dragMoved = true;
      }
      const dx = e.clientX - camLastX;
      const dy = e.clientY - camLastY;
      if (dragMoved || carLeftDrag) {
        engine.input.camYawOffset -= dx * 0.0062;
        engine.input.camPitchOffset = Math.max(
          -0.15,
          Math.min(0.85, engine.input.camPitchOffset + dy * 0.0042)
        );
        if (dx !== 0 || dy !== 0) {
          engine.notifyCameraManualOrbit();
        }
      }
      camLastX = e.clientX;
      camLastY = e.clientY;
    };

    const onMouseUp = (e: MouseEvent) => {
      if (isTouchSynthesizedMouse(e)) return;
      if (e.button === 2) {
        engine.input.aim = false;
        orbitDrag = false;
      }
      if (e.button === 1) {
        orbitDrag = false;
      }
      if (e.button === 0) {
        const clickedWithoutDrag = carLeftDrag && !dragMoved && modalTypeRef.current === 'closed';
        carLeftDrag = false;
        if (clickedWithoutDrag) {
          engine.input.fire = true;
          if (tapFireTimer) window.clearTimeout(tapFireTimer);
          tapFireTimer = window.setTimeout(() => {
            engine.input.fire = false;
          }, 95);
        } else {
          engine.input.fire = false;
        }
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (modalTypeRef.current === 'closed') e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        setModal((prev) => (prev.type === 'map' ? { type: 'closed' } : { type: 'map' }));
      } else if (e.code === 'KeyL') {
        setModal((prev) => (prev.type === 'life' ? { type: 'closed' } : { type: 'life', tab: 'overview' }));
      } else if (e.code === 'KeyP') {
        setModal((prev) => (prev.type === 'phone' ? { type: 'closed' } : { type: 'phone', tab: 'messages' }));
      } else if (e.code === 'KeyR') {
        if (engine.isInCar() && modalTypeRef.current === 'closed') {
          engine.cycleRadio();
        } else {
          setModal((prev) => (prev.type === 'relations' ? { type: 'closed' } : { type: 'relations' }));
        }
      } else if (e.code === 'Escape') {
        if (hudEditModeRef.current) {
          setHudEditMode(false);
        } else if (modalTypeRef.current !== 'story_dialogue') {
          setModal({ type: 'closed' });
        }
      } else if (modalTypeRef.current === 'closed' && !hudEditModeRef.current) {
        if (e.code === 'Equal' || e.code === 'NumpadAdd') {
          engine.zoomIn();
        } else if (e.code === 'Minus' || e.code === 'NumpadSubtract') {
          engine.zoomOut();
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (modalTypeRef.current !== 'closed' || hudEditModeRef.current) return;
      e.preventDefault();
      engine.adjustZoom(e.deltaY < 0 ? 0.14 : -0.14);
    };

    const onWindowBlur = () => {
      resetCanvasInteractions();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd);
    window.addEventListener('touchcancel', onTouchEnd);
    window.addEventListener('blur', onWindowBlur);
    canvas.addEventListener('mousedown', onMouseDown);
    canvas.addEventListener('contextmenu', onContextMenu);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);

    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (tapFireTimer) window.clearTimeout(tapFireTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
      window.removeEventListener('blur', onWindowBlur);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      engine.dispose();
      unsubPacks();
      engineRef.current = null;
    };
  }, [showToast]);

  useEffect(() => {
    if ((modal.type !== 'closed' || hudEditMode) && engineRef.current) {
      engineRef.current.input.fire = false;
      engineRef.current.input.aim = false;
    }
  }, [modal.type, hudEditMode]);

  useEffect(() => {
    engineRef.current?.setCustomWaypoint(
      waypoint ? { x: waypoint.x, z: waypoint.z, label: waypoint.label } : null
    );
  }, [waypoint]);

  useEffect(() => {
    if (modal.type !== 'settings') return;
    const refresh = () => {
      if (!engineRef.current) return;
      setSaveDiagnostics(engineRef.current.getSaveDiagnostics());
      setPerfStats(engineRef.current.getPerformanceAuditStats());
    };
    refresh();
    const id = window.setInterval(refresh, 1000);
    return () => window.clearInterval(id);
  }, [modal.type]);

  useEffect(() => {
    if (!waypoint || !minimap) return;
    if (Math.hypot(waypoint.x - minimap.px, waypoint.z - minimap.pz) < 8) {
      setWaypoint(null);
      engineRef.current?.audio.play('gpsArrive');
      showToast('Arrived at GPS Waypoint!', 1800);
    }
  }, [minimap, waypoint, showToast]);

  const handleExportSave = useCallback(() => {
    const json = engineRef.current?.exportSaveData();
    if (!json) {
      showToast('No local save data available to export.', 2200);
      return;
    }
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'san-andreas-mini-3d-save.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast('Save exported to JSON file!', 2000);
  }, [showToast]);

  const handleImportSave = useCallback(
    (rawText: string) => {
      const res = engineRef.current?.importSaveData(rawText) ?? {
        ok: false as const,
        error: 'Game engine not ready.',
      };
      if (res.ok && engineRef.current) {
        setSaveDiagnostics(engineRef.current.getSaveDiagnostics());
      }
      return res;
    },
    []
  );

  const handleCreateBackup = useCallback(() => {
    if (!engineRef.current) return;
    engineRef.current.createBackupSave();
    setSaveDiagnostics(engineRef.current.getSaveDiagnostics());
    showToast('Quick backup created!', 1800);
  }, [showToast]);

  const handleRestoreBackup = useCallback(() => {
    if (!engineRef.current) return;
    const ok = engineRef.current.restoreBackupSave();
    setSaveDiagnostics(engineRef.current.getSaveDiagnostics());
    showToast(ok ? 'Backup save restored!' : 'No valid backup found.', 2000);
  }, [showToast]);

  const handleOpenHudEditor = useCallback(() => {
    const current = engineRef.current?.getHudLayout() ?? hud.hudLayout;
    setDraftHudLayout(cloneHudCustomConfig(current));
    setSelectedHudWidget('btn_fire');
    setModal({ type: 'closed' });
    setHudEditMode(true);
  }, [hud.hudLayout]);

  const handleSelectHudPreset = useCallback((presetId: HudPresetId) => {
    setDraftHudLayout((prev) => {
      const next = cloneHudCustomConfig(prev);
      next.activePreset = presetId;
      return next;
    });
  }, []);

  const handleUpdateWidgetLayout = useCallback((id: HudWidgetId, patch: Partial<HudWidgetLayout>) => {
    setDraftHudLayout((prev) => {
      const next = cloneHudCustomConfig(prev);
      const cur = next.presets[next.activePreset][id];
      next.presets[next.activePreset][id] = { ...cur, ...patch };
      return next;
    });
  }, []);

  const handleToggleHudLabelStyle = useCallback((style: HudLabelStyle) => {
    setDraftHudLayout((prev) => {
      const next = cloneHudCustomConfig(prev);
      next.labelStyle = style;
      return next;
    });
  }, []);

  const handleResetDraftHudPreset = useCallback(() => {
    setDraftHudLayout((prev) => {
      const next = cloneHudCustomConfig(prev);
      next.presets[next.activePreset] = getDefaultPresetWidgets(next.activePreset);
      return next;
    });
    showToast('Current HUD preset reset. Tap Save to apply.', 1800);
  }, [showToast]);

  const handleSaveHudEdit = useCallback(() => {
    engineRef.current?.updateHudLayout(draftHudLayout);
    setHudEditMode(false);
    showToast(`HUD Preset ${draftHudLayout.activePreset} saved!`, 1800);
  }, [draftHudLayout, showToast]);

  const handleCancelHudEdit = useCallback(() => {
    setHudEditMode(false);
    showToast('HUD changes discarded.', 1500);
  }, [showToast]);

  const handleMarkPhoneMessagesRead = useCallback(() => {
    engineRef.current?.markPhoneMessagesRead();
  }, []);

  const activeShop =
    modal.type === 'shop' ? engineRef.current?.getShopById(modal.shopId) : undefined;

  const hideOsCursor =
    modal.type === 'closed' && !hudEditMode && !hud.inCar && hud.weaponId !== 'fists' && !hud.wasted;

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#141820] ${
        hud.accessibility.highContrast ? 'high-contrast-hud' : ''
      } ${hud.accessibility.reducedMotion ? 'reduced-motion' : ''}`}
    >
      {/* Dedicated isolated WebGL mount container */}
      <div
        ref={mountRef}
        className={`fixed inset-0 w-full h-full ${hideOsCursor ? 'cursor-none' : ''}`}
      />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#141820]/95 text-center p-6">
          <h1 className="font-display text-2xl font-bold text-amber-300">Restoring 3D Graphics Context</h1>
          <p className="text-sm text-slate-300 mt-2">WebGL context was interrupted. Waiting for GPU recovery...</p>
        </div>
      )}

      <GameHUD
        hud={hud}
        minimap={minimap}
        mapLayout={mapLayout}
        waypoint={waypoint}
        inputRef={inputProxyRef}
        modalOpen={modal.type !== 'closed'}
        showTouchPads={showTouchPads}
        hudEditMode={hudEditMode}
        draftHudLayout={draftHudLayout}
        selectedWidget={selectedHudWidget}
        onSelectWidget={setSelectedHudWidget}
        onSelectHudPreset={handleSelectHudPreset}
        onUpdateWidgetLayout={handleUpdateWidgetLayout}
        onToggleHudLabelStyle={handleToggleHudLabelStyle}
        onResetHudPreset={handleResetDraftHudPreset}
        onSaveHudEdit={handleSaveHudEdit}
        onCancelHudEdit={handleCancelHudEdit}
        onCycleCamera={() => engineRef.current?.cycleCamera()}
        onZoomIn={() => engineRef.current?.zoomIn()}
        onZoomOut={() => engineRef.current?.zoomOut()}
        onResetZoom={() => engineRef.current?.resetZoom()}
        onOpenMissions={() => setModal({ type: 'missions' })}
        onOpenRelations={() => setModal({ type: 'relations' })}
        onOpenLifeHub={() => setModal({ type: 'life', tab: 'overview' })}
        onOpenSettings={() => setModal({ type: 'settings' })}
        onOpenStorylines={() => setModal({ type: 'storyline' })}
        onOpenPhone={() => setModal({ type: 'phone', tab: 'messages' })}
        onOpenFullMap={() => setModal({ type: 'map' })}
        onToggleAutoAim={() => engineRef.current?.toggleAutoAim()}
        onToggleAutoSprint={() => engineRef.current?.toggleAutoSprint()}
        onToggleAutoFollowCam={() => engineRef.current?.toggleAutoFollowCam()}
        onCycleWeapon={() => engineRef.current?.cycleWeapon()}
        onSelectWeaponSlot={(idx) => engineRef.current?.selectWeaponSlot(idx)}
        onToggleVehicle={() => engineRef.current?.tryToggleVehicle()}
        onTriggerDodge={() => engineRef.current?.triggerDodge()}
        onToggleFocus={() => engineRef.current?.toggleFocus()}
        onCycleTimeOfDay={() => engineRef.current?.cycleTimeOfDay()}
        onToggleWeather={() => engineRef.current?.toggleWeather()}
        onCycleRadio={() => engineRef.current?.cycleRadio()}
        onToggleCrouch={() => engineRef.current?.toggleCrouch()}
        onToggleDoors={() => engineRef.current?.toggleCarDoors()}
        onChooseMissionBranch={(choiceId) => engineRef.current?.chooseMissionBranch(choiceId)}
        onAbortContract={() => engineRef.current?.abortTacticalContract()}
        onClearWaypoint={() => setWaypoint(null)}
        onClearSubtitle={() => engineRef.current?.clearSubtitleCue()}
      />

      <FullMapModal
        open={modal.type === 'map'}
        data={minimap}
        layout={mapLayout}
        waypoint={waypoint}
        gpsHint={hud.gpsHint}
        zoneName={hud.zoneName}
        missionTitle={hud.missionTitle}
        onSetWaypoint={(wp) => {
          setWaypoint(wp);
          if (wp) showToast(`GPS Waypoint set${wp.label ? `: ${wp.label}` : ''}`, 1700);
        }}
        onClose={() => setModal({ type: 'closed' })}
      />

      <GameModal
        modal={modal}
        shop={activeShop}
        missions={engineRef.current?.missions ?? []}
        activeMissionId={engineRef.current?.currentMission.id ?? 'turf'}
        missionFailedId={hud.missionFailedId}
        relations={hud.relations}
        bondStats={hud.bondStats}
        shopDiscountPct={hud.shopDiscountPct}
        cash={hud.cash}
        equippedOutfit={hud.equippedOutfit}
        ownedOutfits={hud.ownedOutfits}
        sfxEnabled={hud.sfxEnabled}
        autoAimEnabled={hud.autoAimEnabled}
        autoFollowCam={hud.autoFollowCam}
        autoSprint={hud.autoSprint}
        dialogueLocale={hud.dialogueLocale}
        camMode={hud.camMode}
        showTouchPads={showTouchPads}
        storylineId={hud.storylineId}
        timeOfDayMode={hud.timeOfDayMode}
        weatherMode={hud.weatherMode}
        qualityTier={hud.qualityTier}
        resolvedQualityTier={hud.resolvedQualityTier}
        graphicsSettings={hud.graphicsSettings}
        packagesFound={hud.packagesFound}
        packagesTotal={hud.packagesTotal}
        onClose={() => setModal({ type: 'closed' })}
        onBuyItem={(shopId, itemKey) => engineRef.current?.buyShopItem(shopId, itemKey)}
        onBuyOrEquipOutfit={(outfitId) => engineRef.current?.buyOrEquipOutfit(outfitId)}
        onRobShop={(shop) => engineRef.current?.robShop(shop)}
        onSelectMission={(id) => engineRef.current?.selectMission(id)}
        onImproveRelation={(fid) => engineRef.current?.improveRelation(fid)}
        onToggleAudio={() => engineRef.current?.toggleAudio()}
        onToggleAutoAim={() => engineRef.current?.toggleAutoAim()}
        onToggleAutoFollowCam={() => engineRef.current?.toggleAutoFollowCam()}
        onToggleAutoSprint={() => engineRef.current?.toggleAutoSprint()}
        onToggleDialogueLocale={() => engineRef.current?.toggleDialogueLocale()}
        onCycleCamera={() => engineRef.current?.cycleCamera()}
        onToggleTouchPads={() => setShowTouchPads((v) => !v)}
        onResetProgress={() => engineRef.current?.resetProgress()}
        onSelectStoryline={(id) => engineRef.current?.selectStoryline(id, true)}
        onSetTimeOfDay={(mode) => engineRef.current?.setTimeOfDay(mode)}
        onToggleWeather={() => engineRef.current?.toggleWeather()}
        onSetQualityTier={(tier) => engineRef.current?.setQualityTier(tier)}
        onUpdateGraphicsSettings={(patch) => engineRef.current?.updateGraphicsSettings(patch)}
        onOpenStorylines={() => setModal({ type: 'storyline' })}
        mainStorySummary={hud.mainStory}
        protagonist={engineRef.current?.getMainStoryState().protagonist ?? INITIAL_MAIN_STORY.protagonist}
        onUpdateProtagonist={(patch, startStory) =>
          engineRef.current?.updateProtagonistCustomization(patch, startStory)
        }
        onStartStoryMission={(missionId) => engineRef.current?.startStoryMission(missionId)}
        onAbandonStoryMission={() => engineRef.current?.abandonStoryMission()}
        onOpenPhone={() => setModal({ type: 'phone', tab: 'messages' })}
        contractProgress={hud.contractProgress}
        activeContractId={hud.missionFramework?.contractId ?? null}
        onStartContract={(contractId) => engineRef.current?.startTacticalContract(contractId)}
        onAbortContract={() => engineRef.current?.abortTacticalContract()}
        accessibility={hud.accessibility}
        onUpdateAccessibility={(patch) => engineRef.current?.updateAccessibilitySettings(patch)}
        assetPacks={assetPacks}
        onDownloadPack={(id) => void engineRef.current?.downloadAssetPack(id)}
        onCancelPack={(id) => engineRef.current?.cancelAssetPack(id)}
        onRemovePack={(id) => void engineRef.current?.removeAssetPack(id)}
        onPlayPackAudio={(id) => engineRef.current?.playPackAudioStinger(id)}
        saveDiagnostics={saveDiagnostics}
        onExportSave={handleExportSave}
        onImportSave={handleImportSave}
        onCreateBackup={handleCreateBackup}
        onRestoreBackup={handleRestoreBackup}
        perfStats={perfStats}
        onRefreshPerfStats={() => {
          if (engineRef.current) setPerfStats(engineRef.current.getPerformanceAuditStats());
        }}
        hudLayout={hud.hudLayout}
        onUpdateHudLayout={(next) => engineRef.current?.updateHudLayout(next)}
        onResetHudPreset={(pid) => engineRef.current?.resetHudPreset(pid)}
        onResetAllHudPresets={() => engineRef.current?.resetAllHudPresets()}
        onOpenHudEditor={handleOpenHudEditor}
      />

      <LifeSimModal
        open={modal.type === 'life'}
        initialTab={modal.type === 'life' ? modal.tab : undefined}
        hud={hud}
        lifeSim={engineRef.current?.getLifeSimState() ?? INITIAL_LIFE_STATE}
        onClose={() => setModal({ type: 'closed' })}
        onBankDeposit={(amt) => engineRef.current?.bankDeposit(amt)}
        onBankWithdraw={(amt) => engineRef.current?.bankWithdraw(amt)}
        onWorkJob={(jobId) => engineRef.current?.workJob(jobId)}
        onCancelSideHustle={() => engineRef.current?.cancelSideHustle()}
        onBuyBusiness={(id) => engineRef.current?.buyBusiness(id)}
        onUpgradeBusiness={(id) => engineRef.current?.upgradeBusiness(id)}
        onHireEmployee={(bizId) => engineRef.current?.hireEmployee(bizId)}
        onTrainEmployee={(bizId, empId) => engineRef.current?.trainEmployee(bizId, empId)}
        onBonusEmployee={(bizId, empId) => engineRef.current?.bonusEmployee(bizId, empId)}
        onFireEmployee={(bizId, empId) => engineRef.current?.fireEmployee(bizId, empId)}
        onBuyProperty={(id) => engineRef.current?.buyProperty(id)}
        onUpgradeProperty={(id) => engineRef.current?.upgradeProperty(id)}
        onSetHomeProperty={(id) => engineRef.current?.setHomeProperty(id)}
        onRestAtProperty={(id) => engineRef.current?.restAtProperty(id)}
        onStoreCurrentVehicle={() => engineRef.current?.storeCurrentVehicle()}
        onSummonGarageVehicle={(uid) => engineRef.current?.summonGarageVehicle(uid)}
        onUpgradeGarageVehicle={(uid, stat) => engineRef.current?.upgradeGarageVehicle(uid, stat)}
        onResprayGarageVehicle={(uid) => engineRef.current?.resprayGarageVehicle(uid)}
        onSellGarageVehicle={(uid) => engineRef.current?.sellGarageVehicle(uid)}
        onDoDateActivity={(cid, aid) => engineRef.current?.doDateActivity(cid, aid)}
        onUseContactFavor={(cid) => engineRef.current?.useContactFavor(cid)}
        onBuyRestaurantItem={(itemId) => engineRef.current?.buyRestaurantItem(itemId)}
        onDoEntertainment={(entId) => engineRef.current?.doEntertainment(entId)}
        onOpenStorylines={() => setModal({ type: 'storyline' })}
      />

      <PhoneModal
        open={modal.type === 'phone'}
        initialTab={modal.type === 'phone' ? modal.tab : undefined}
        mainStory={engineRef.current?.getMainStoryState() ?? INITIAL_MAIN_STORY}
        minimap={minimap}
        totalFunds={hud.cash + hud.lifeSummary.bankBalance}
        onClose={() => setModal({ type: 'closed' })}
        onMarkRead={handleMarkPhoneMessagesRead}
        onReplyMessage={(msgId, optId) => engineRef.current?.replyToPhoneMessage(msgId, optId)}
        onCallMaya={() => engineRef.current?.callMayaFromPhone()}
        onStartDate={(actId) => engineRef.current?.startStoryDate(actId)}
        onCancelDate={() => engineRef.current?.cancelStoryDate()}
        onStartStoryMission={(missionId) => engineRef.current?.startStoryMission(missionId)}
        onAbandonStoryMission={() => engineRef.current?.abandonStoryMission()}
        onSetWaypoint={(wp) => {
          setWaypoint(wp);
          setModal({ type: 'closed' });
          showToast(`GPS Waypoint set${wp.label ? `: ${wp.label}` : ''}`, 1700);
        }}
      />

      <StoryDialogueModal
        open={modal.type === 'story_dialogue' || Boolean(hud.activeDialogue)}
        dialogue={hud.activeDialogue}
        onChoose={(choiceId) => engineRef.current?.chooseStoryDialogueOption(choiceId)}
        onClose={() => engineRef.current?.closeStoryDialogue()}
      />

      {/* Global Toast Banner above Modals & Phone UI */}
      {toast && !hudEditMode && (
        <div className="fixed top-[max(0.75rem,env(safe-area-inset-top))] md:top-[76px] left-1/2 -translate-x-1/2 z-50 max-w-[88vw] rounded-lg border border-amber-300 bg-[#0a0e14]/94 px-4 py-1.5 text-center text-xs font-bold text-white shadow-2xl pointer-events-none">
          {toast}
        </div>
      )}
    </div>
  );
}
