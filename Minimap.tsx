import { useEffect, useRef, useState } from 'react';
import { GpsHintSnapshot, MapLayoutData, MinimapSnapshot } from '../game/types';
import { renderCityMap, WaypointPos } from './mapRenderer';

interface MinimapProps {
  data: MinimapSnapshot | null;
  layout: MapLayoutData | undefined;
  waypoint: WaypointPos | null;
  gpsHint?: GpsHintSnapshot | null;
  zoneName: string;
  hp: number;
  maxHp?: number;
  armor: number;
  maxArmor?: number;
  staminaPct?: number;
  variant?: 'br_square' | 'sa_classic';
  onOpenFullMap: () => void;
  onClearWaypoint?: () => void;
}

const RADAR_ZOOMS = [1.05, 1.45, 1.95];

export function Minimap({
  data,
  layout,
  waypoint,
  gpsHint,
  zoneName,
  hp,
  maxHp = 100,
  armor,
  maxArmor = 100,
  staminaPct = 100,
  variant = 'br_square',
  onOpenFullMap,
  onClearWaypoint,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rotateWithPlayer, setRotateWithPlayer] = useState(true);
  const [zoomIdx, setZoomIdx] = useState(1);

  // Speed-adaptive radar zoom-out when driving fast
  const baseScale = RADAR_ZOOMS[zoomIdx] ?? 1.45;
  const speedFactor = data ? Math.min(0.45, (data.speedKmh / 140) * 0.45) : 0;
  const effectiveScale = Math.max(0.95, baseScale - speedFactor);

  const lastRenderRef = useRef<{
    px: number;
    pz: number;
    yaw: number;
    scale: number;
    rotate: boolean;
    wanted: number;
    tx: number;
    tz: number;
    wpx: number;
    wpz: number;
    timeMs: number;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const nowMs = performance.now();
    const prev = lastRenderRef.current;
    const tx = data.missionTarget?.x ?? 0;
    const tz = data.missionTarget?.z ?? 0;
    const wpx = waypoint?.x ?? Number.NaN;
    const wpz = waypoint?.z ?? Number.NaN;
    if (prev) {
      const dx = data.px - prev.px;
      const dz = data.pz - prev.pz;
      const movedSq = dx * dx + dz * dz;
      let yawDelta = Math.abs(data.playerYaw - prev.yaw);
      if (yawDelta > Math.PI) yawDelta = Math.PI * 2 - yawDelta;
      const wpChanged =
        (Number.isNaN(wpx) !== Number.isNaN(prev.wpx)) ||
        (!Number.isNaN(wpx) && (Math.abs(wpx - prev.wpx) > 0.1 || Math.abs(wpz - prev.wpz) > 0.1));
      const unchanged =
        movedSq < 0.09 &&
        yawDelta < 0.025 &&
        Math.abs(effectiveScale - prev.scale) < 0.01 &&
        rotateWithPlayer === prev.rotate &&
        data.wanted === prev.wanted &&
        Math.abs(tx - prev.tx) < 0.1 &&
        Math.abs(tz - prev.tz) < 0.1 &&
        !wpChanged;
      if (unchanged && nowMs - prev.timeMs < 350) {
        return;
      }
    }

    lastRenderRef.current = {
      px: data.px,
      pz: data.pz,
      yaw: data.playerYaw,
      scale: effectiveScale,
      rotate: rotateWithPlayer,
      wanted: data.wanted,
      tx,
      tz,
      wpx,
      wpz,
      timeMs: nowMs,
    };

    renderCityMap({
      ctx,
      width: canvas.width,
      height: canvas.height,
      centerX: data.px,
      centerZ: data.pz,
      scale: effectiveScale,
      data,
      layout,
      waypoint,
      showVehicles: true,
      showNpcs: true,
      showLabels: false,
      isFullMap: false,
      rotateWithPlayer,
    });
  }, [data, layout, waypoint, effectiveScale, rotateWithPlayer]);

  const activeTarget = waypoint ?? data?.missionTarget ?? null;
  const distM =
    data && activeTarget ? Math.round(Math.hypot(activeTarget.x - data.px, activeTarget.z - data.pz)) : null;
  const wanted = data?.wanted ?? 0;
  const isSquareBr = variant === 'br_square';

  return (
    <div
      className={`relative ${
        isSquareBr ? 'w-[116px] sm:w-[132px]' : 'w-[150px] md:w-[176px]'
      } rounded-sm border ${
        isSquareBr ? 'border-white/45 bg-[#090d14]/92' : 'border-[3px] border-[#090c11] bg-[#080b10]'
      } shadow-[0_6px_22px_rgba(0,0,0,0.82)] overflow-hidden pointer-events-auto transition-all ${
        wanted > 0
          ? 'ring-2 ring-red-400 shadow-[0_0_18px_rgba(239,68,68,0.65)]'
          : 'hover:ring-1 hover:ring-amber-300'
      }`}
    >
      {/* Clickable Radar Viewport -> Opens Full Map */}
      <button
        type="button"
        onClick={onOpenFullMap}
        title="Open Full City Map (M)"
        className={`group relative w-full ${
          isSquareBr ? 'h-[112px] sm:h-[128px]' : 'h-[116px] md:h-[132px]'
        } block cursor-pointer`}
      >
        <canvas ref={canvasRef} width={320} height={300} className="w-full h-full block" />

        {/* Subtle Bottom Zone + Objective Distance Gradient */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent pt-3 pb-1 px-1.5 flex items-center justify-between gap-1 pointer-events-none">
          <span className="truncate text-[8.5px] font-black tracking-wider uppercase text-amber-200 drop-shadow">
            {zoneName}
          </span>
          {distM !== null && (
            <span
              className={`font-mono-num shrink-0 text-[8.5px] font-extrabold ${
                waypoint ? 'text-purple-300' : 'text-yellow-300'
              }`}
            >
              {distM}m
            </span>
          )}
        </div>
      </button>

      {/* Top Radar Micro-Controls */}
      <div className="absolute top-1 left-1 flex items-center gap-1 pointer-events-auto">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setRotateWithPlayer((v) => !v);
          }}
          title={rotateWithPlayer ? 'Switch to North-Up Map' : 'Switch to Rotating Heading-Up Radar'}
          className="rounded-xs bg-black/80 hover:bg-amber-500/25 border border-white/25 px-1 py-0.5 text-[7.5px] font-black tracking-wider text-amber-300 cursor-pointer"
        >
          {rotateWithPlayer ? 'HDG' : 'N↑'}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setZoomIdx((i) => (i + 1) % RADAR_ZOOMS.length);
          }}
          title="Cycle Radar Zoom"
          className="rounded-xs bg-black/80 hover:bg-white/15 border border-white/25 px-1 py-0.5 text-[7.5px] font-extrabold text-slate-200 cursor-pointer font-mono-num"
        >
          {zoomIdx === 0 ? 'WIDE' : zoomIdx === 1 ? 'MID' : 'NEAR'}
        </button>
      </div>

      {/* Classic SA Footer Meters (hidden when using bottom-center BR status bar) */}
      {!isSquareBr && (
        <div className="bg-[#05070b] px-1.5 py-1.5 space-y-1 border-t border-white/20">
          <div
            className="h-2 w-full bg-[#3f0b0b] border border-black/90 overflow-hidden"
            title={`Health: ${Math.round(hp)}/${Math.round(maxHp)}`}
          >
            <div
              className="h-full bg-[#dc2626] transition-[width] duration-150"
              style={{ width: `${Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100))}%` }}
            />
          </div>
          <div className="grid grid-cols-2 gap-1">
            <div
              className="h-1.5 bg-[#1e293b] border border-black/90 overflow-hidden"
              title={`Armor: ${Math.round(armor)}/${Math.round(maxArmor)}`}
            >
              <div
                className="h-full bg-[#e2e8f0] transition-[width] duration-150"
                style={{ width: `${Math.max(0, Math.min(100, (armor / Math.max(1, maxArmor)) * 100))}%` }}
              />
            </div>
            <div
              className="h-1.5 bg-[#052e16] border border-black/90 overflow-hidden"
              title={`Stamina: ${Math.round(staminaPct)}%`}
            >
              <div
                className="h-full bg-[#22c55e] transition-[width] duration-100"
                style={{ width: `${Math.max(0, Math.min(100, staminaPct))}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Compact GPS Turn & ETA Bar */}
      {gpsHint && (
        <div className="bg-[#0b1018] border-t border-white/15 px-1.5 py-1 flex items-center justify-between gap-1 text-[9px]">
          <span
            className={`truncate font-bold ${
              gpsHint.hasCustomPin ? 'text-purple-200' : 'text-amber-200'
            }`}
            title={`${gpsHint.targetLabel} — ${gpsHint.nextTurnLabel}`}
          >
            {gpsHint.nextTurnLabel}
          </span>
          <div className="flex items-center gap-1 shrink-0 font-mono-num text-[8.5px] text-slate-300">
            <span>{gpsHint.etaSec}s</span>
            {gpsHint.hasCustomPin && onClearWaypoint && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClearWaypoint();
                }}
                title="Clear GPS Pin"
                className="rounded-xs bg-purple-900/70 hover:bg-purple-700 px-1 text-[9px] font-black text-purple-100 cursor-pointer"
              >
                ×
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
