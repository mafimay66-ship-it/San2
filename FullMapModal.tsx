import { useEffect, useRef, useState } from 'react';
import { GpsHintSnapshot, MapLayoutData, MinimapSnapshot } from '../game/types';
import { renderCityMap, WaypointPos } from './mapRenderer';

interface FullMapModalProps {
  open: boolean;
  data: MinimapSnapshot | null;
  layout: MapLayoutData | undefined;
  waypoint: WaypointPos | null;
  gpsHint?: GpsHintSnapshot | null;
  zoneName: string;
  missionTitle: string;
  onSetWaypoint: (wp: WaypointPos | null) => void;
  onClose: () => void;
}

const WORLD_SPAN = 1040; // Expanded open world [-520..520, -560..480] centered at (0, -60)
const WORLD_CENTER_Z = -60;

const QUICK_DESTINATIONS: { label: string; x: number; z: number; accent: string }[] = [
  { label: 'Pacific Bank ($)', x: 30, z: -48, accent: 'border-yellow-400/50 text-yellow-200' },
  { label: 'Ammu-Nation', x: 27, z: -14, accent: 'border-red-400/50 text-red-200' },
  { label: '24/7 Mart', x: -14, z: -33, accent: 'border-emerald-400/50 text-emerald-200' },
  { label: 'Burger Shot', x: -53, z: -14, accent: 'border-orange-400/50 text-orange-200' },
  { label: "Pay'n'Spray", x: -28, z: 54, accent: 'border-sky-400/50 text-sky-200' },
  { label: 'Grove Home', x: -56, z: 26, accent: 'border-green-400/50 text-green-200' },
  { label: 'Vinewood Villas', x: -116, z: -124, accent: 'border-purple-400/50 text-purple-200' },
  { label: 'Vice Spire', x: 138, z: -138, accent: 'border-cyan-400/50 text-cyan-200' },
  { label: 'Leonida Pier', x: 0, z: 218, accent: 'border-sky-400/50 text-sky-200' },
  { label: 'Palm Residence (Maya)', x: -28, z: 126, accent: 'border-rose-400/50 text-rose-200' },
  { label: 'Palomino Village', x: 0, z: -310, accent: 'border-lime-400/50 text-lime-200' },
  { label: 'Mount Chiliad', x: 0, z: -445, accent: 'border-slate-300/60 text-slate-100' },
  { label: 'Harbor Docks', x: 268, z: -40, accent: 'border-amber-400/50 text-amber-200' },
  { label: 'Oakridge Suburbs', x: -300, z: -24, accent: 'border-cyan-300/50 text-cyan-100' },
  { label: 'Starfish Island', x: -160, z: 318, accent: 'border-teal-400/50 text-teal-200' },
  { label: 'Coral Key Villas', x: 160, z: 318, accent: 'border-pink-400/50 text-pink-200' },
];

const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

const clampPan = (x: number, z: number, zoom: number) => {
  const maxOffset = Math.max(0, (WORLD_SPAN / 2) * (1 - 1 / zoom));
  return {
    x: clamp(x, -maxOffset, maxOffset),
    z: clamp(z, WORLD_CENTER_Z - maxOffset, WORLD_CENTER_Z + maxOffset),
  };
};

export function FullMapModal({
  open,
  data,
  layout,
  waypoint,
  gpsHint,
  zoneName,
  missionTitle,
  onSetWaypoint,
  onClose,
}: FullMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [showVehicles, setShowVehicles] = useState(true);
  const [showNpcs, setShowNpcs] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [mapZoom, setMapZoom] = useState(1);
  const [panCenter, setPanCenter] = useState<{ x: number; z: number }>({ x: 0, z: WORLD_CENTER_Z });
  const [hoverCoord, setHoverCoord] = useState<{ x: number; z: number } | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    startPanX: number;
    startPanZ: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, startPanX: 0, startPanZ: 0 });
  const lastTouchAtRef = useRef(0);

  const applyMapZoom = (nextZoom: number) => {
    const z = Number(clamp(nextZoom, 1, 4.5).toFixed(2));
    setMapZoom(z);
    setPanCenter((prev) => clampPan(prev.x, prev.z, z));
  };

  const centerOnPlayer = () => {
    if (!data) return;
    setPanCenter(clampPan(data.px, data.pz, mapZoom));
  };

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderCityMap({
      ctx,
      width: canvas.width,
      height: canvas.height,
      centerX: panCenter.x,
      centerZ: panCenter.z,
      scale: (canvas.width / WORLD_SPAN) * mapZoom,
      data,
      layout,
      waypoint,
      showVehicles,
      showNpcs,
      showLabels,
      isFullMap: true,
    });
  }, [open, data, layout, waypoint, showVehicles, showNpcs, showLabels, mapZoom, panCenter]);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.25 : -0.25;
      setMapZoom((prevZoom) => {
        const nextZoom = Number(clamp(prevZoom + delta, 1, 3.2).toFixed(2));
        setPanCenter((prevPan) => clampPan(prevPan.x, prevPan.z, nextZoom));
        return nextZoom;
      });
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [open]);

  if (!open) return null;

  const clientXYToWorld = (clientX: number, clientY: number): { x: number; z: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const nx = (clientX - rect.left) / rect.width;
    const nz = (clientY - rect.top) / rect.height;
    const effectiveSpan = WORLD_SPAN / mapZoom;
    return {
      x: Math.round(panCenter.x + (nx - 0.5) * effectiveSpan),
      z: Math.round(panCenter.z + (nz - 0.5) * effectiveSpan),
    };
  };

  const clientToWorld = (e: React.MouseEvent<HTMLCanvasElement>) => clientXYToWorld(e.clientX, e.clientY);

  const missionDist = data
    ? Math.round(Math.hypot(data.missionTarget.x - data.px, data.missionTarget.z - data.pz))
    : 0;
  const wpDist =
    data && waypoint ? Math.round(Math.hypot(waypoint.x - data.px, waypoint.z - data.pz)) : null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/88 p-3 pointer-events-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-[min(96vw,800px)] max-h-[90dvh] overflow-y-auto touch-pan-y overscroll-contain rounded-2xl border-2 border-amber-400/80 bg-[#0e141d] p-4 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-3 mb-3">
          <div>
            <h2 className="font-display text-base font-extrabold tracking-wider text-amber-300">
              SAN ANDREAS &amp; LEONIDA — CITY MAP
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5">
              Zone: <span className="font-bold text-white">{zoneName}</span> · Active Job:{' '}
              <span className="font-bold text-amber-200">{missionTitle}</span> ({missionDist}m)
              {gpsHint ? (
                <span className="text-purple-200 font-semibold">
                  {' '}
                  · GPS: {gpsHint.nextTurnLabel} ({gpsHint.etaSec}s)
                </span>
              ) : null}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {waypoint && (
              <button
                type="button"
                onClick={() => onSetWaypoint(null)}
                className="rounded-lg border border-purple-400/60 bg-purple-900/60 hover:bg-purple-800 px-2.5 py-1.5 text-xs font-bold text-purple-100 cursor-pointer"
              >
                Clear GPS ({wpDist}m)
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-red-700 hover:bg-red-600 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
            >
              Close (M)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-4 items-start">
          {/* Interactive Map Canvas */}
          <div className="relative">
            <canvas
              ref={canvasRef}
              width={620}
              height={620}
              onMouseDown={(e) => {
                if (performance.now() - lastTouchAtRef.current < 850) return;
                dragStateRef.current = {
                  active: true,
                  moved: false,
                  startX: e.clientX,
                  startY: e.clientY,
                  startPanX: panCenter.x,
                  startPanZ: panCenter.z,
                };
              }}
              onMouseMove={(e) => {
                if (performance.now() - lastTouchAtRef.current < 850) return;
                setHoverCoord(clientToWorld(e));
                const d = dragStateRef.current;
                if (!d.active || mapZoom <= 1) return;
                const dxPx = e.clientX - d.startX;
                const dyPx = e.clientY - d.startY;
                if (Math.hypot(dxPx, dyPx) > 4) d.moved = true;
                const canvas = canvasRef.current;
                if (!canvas) return;
                const rect = canvas.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) return;
                const effectiveSpan = WORLD_SPAN / mapZoom;
                const nextX = d.startPanX - (dxPx / rect.width) * effectiveSpan;
                const nextZ = d.startPanZ - (dyPx / rect.height) * effectiveSpan;
                setPanCenter(clampPan(nextX, nextZ, mapZoom));
              }}
              onMouseUp={(e) => {
                if (performance.now() - lastTouchAtRef.current < 850) return;
                const wasMoved = dragStateRef.current.moved;
                dragStateRef.current.active = false;
                if (wasMoved) return;
                const pt = clientToWorld(e);
                if (pt) onSetWaypoint({ x: pt.x, z: pt.z, label: 'Custom GPS' });
              }}
              onMouseLeave={() => {
                dragStateRef.current.active = false;
                setHoverCoord(null);
              }}
              onTouchStart={(e) => {
                lastTouchAtRef.current = performance.now();
                if (e.touches.length !== 1) return;
                const t = e.touches[0];
                dragStateRef.current = {
                  active: true,
                  moved: false,
                  startX: t.clientX,
                  startY: t.clientY,
                  startPanX: panCenter.x,
                  startPanZ: panCenter.z,
                };
              }}
              onTouchMove={(e) => {
                lastTouchAtRef.current = performance.now();
                if (e.touches.length !== 1) return;
                const t = e.touches[0];
                const d = dragStateRef.current;
                if (!d.active || mapZoom <= 1) return;
                const dxPx = t.clientX - d.startX;
                const dyPx = t.clientY - d.startY;
                if (Math.hypot(dxPx, dyPx) > 6) d.moved = true;
                const canvas = canvasRef.current;
                if (!canvas) return;
                const rect = canvas.getBoundingClientRect();
                if (rect.width <= 0 || rect.height <= 0) return;
                const effectiveSpan = WORLD_SPAN / mapZoom;
                const nextX = d.startPanX - (dxPx / rect.width) * effectiveSpan;
                const nextZ = d.startPanZ - (dyPx / rect.height) * effectiveSpan;
                setPanCenter(clampPan(nextX, nextZ, mapZoom));
              }}
              onTouchEnd={(e) => {
                lastTouchAtRef.current = performance.now();
                const wasMoved = dragStateRef.current.moved;
                dragStateRef.current.active = false;
                if (wasMoved) return;
                const t = e.changedTouches[0];
                if (!t) return;
                const pt = clientXYToWorld(t.clientX, t.clientY);
                if (pt) onSetWaypoint({ x: pt.x, z: pt.z, label: 'Custom GPS' });
              }}
              className={`w-full aspect-square rounded-xl border border-white/25 bg-[#121a16] block touch-none ${
                mapZoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'
              }`}
            />

            {/* Map Zoom Controls Overlay */}
            <div className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-lg border border-white/20 bg-[#0b1017]/90 p-1 shadow-lg">
              <button
                type="button"
                onClick={() => applyMapZoom(mapZoom - 0.4)}
                title="Zoom Out Map"
                className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/15 text-sm font-black text-white cursor-pointer flex items-center justify-center"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => applyMapZoom(1)}
                title="Reset Map Zoom"
                className="px-2 h-7 rounded-md bg-white/5 hover:bg-white/15 text-[11px] font-extrabold text-amber-300 font-mono-num cursor-pointer"
              >
                {mapZoom.toFixed(1)}x
              </button>
              <button
                type="button"
                onClick={() => applyMapZoom(mapZoom + 0.4)}
                title="Zoom In Map"
                className="w-7 h-7 rounded-md bg-white/5 hover:bg-white/15 text-sm font-black text-white cursor-pointer flex items-center justify-center"
              >
                +
              </button>
              {mapZoom > 1 && data && (
                <button
                  type="button"
                  onClick={centerOnPlayer}
                  title="Center on Player"
                  className="px-2 h-7 rounded-md border border-emerald-400/50 bg-emerald-900/50 hover:bg-emerald-800/70 text-[10px] font-extrabold text-emerald-200 cursor-pointer"
                >
                  ME
                </button>
              )}
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
              <span>
                {mapZoom > 1
                  ? 'Drag to pan · Click to drop GPS · Scroll to zoom'
                  : 'Click map for GPS · Scroll or +/- to zoom'}
              </span>
              <span className="font-mono-num">
                {hoverCoord ? `Cursor: ${hoverCoord.x}, ${hoverCoord.z}` : data ? `You: ${Math.round(data.px)}, ${Math.round(data.pz)}` : ''}
              </span>
            </div>
          </div>

          {/* Controls, Quick Destinations & Legend */}
          <div className="space-y-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300 mb-2">
                Map Layers
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Vehicles', active: showVehicles, toggle: () => setShowVehicles((v) => !v) },
                  { label: 'NPCs', active: showNpcs, toggle: () => setShowNpcs((v) => !v) },
                  { label: 'Labels', active: showLabels, toggle: () => setShowLabels((v) => !v) },
                ].map((layer) => (
                  <button
                    key={layer.label}
                    type="button"
                    onClick={layer.toggle}
                    className={`rounded-md border px-2 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                      layer.active
                        ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                        : 'border-white/15 bg-black/30 text-slate-400'
                    }`}
                  >
                    {layer.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300 mb-2">
                Set GPS Destination
              </div>
              <div className="grid grid-cols-2 md:grid-cols-1 gap-1.5">
                {data?.mayaPos && (
                  <button
                    type="button"
                    onClick={() =>
                      onSetWaypoint({
                        x: data.mayaPos!.x,
                        z: data.mayaPos!.z,
                        label: `Maya Rivera (${data.mayaPos!.activityLabel})`,
                      })
                    }
                    className="text-left rounded-lg border border-rose-400/70 bg-rose-950/45 hover:bg-rose-900/60 px-2.5 py-1.5 text-[11px] font-extrabold text-rose-200 cursor-pointer transition-colors"
                  >
                    Maya Rivera (Live)
                  </button>
                )}
                {QUICK_DESTINATIONS.map((dest) => (
                  <button
                    key={dest.label}
                    type="button"
                    onClick={() => onSetWaypoint({ x: dest.x, z: dest.z, label: dest.label })}
                    className={`text-left rounded-lg border bg-black/30 hover:bg-white/10 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer transition-colors ${dest.accent}`}
                  >
                    {dest.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-300 mb-2">
                Legend
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[10.5px] text-slate-200">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full border-2 border-yellow-400 inline-block" />
                  <span>Mission</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rotate-45 bg-purple-400 inline-block" />
                  <span>GPS Pin</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                  <span>Grove Crew</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block" />
                  <span>Hostiles</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block" />
                  <span>Police</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border border-rose-100 inline-block" />
                  <span>Maya Rivera</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#245830] border border-[#4f8f5a] inline-block" />
                  <span>Parks</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full border border-dashed border-red-400 inline-block" />
                  <span>LKP Zone</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-1.5 bg-yellow-400 border border-red-500 inline-block" />
                  <span>Roadblock</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
