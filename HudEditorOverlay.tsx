import { useState } from 'react';
import {
  HUD_WIDGET_LABELS,
  HudCustomConfig,
  HudLabelStyle,
  HudPresetId,
  HudWidgetId,
  HudWidgetLayout,
} from '../game/hudLayout';

interface HudEditorOverlayProps {
  config: HudCustomConfig;
  selectedWidget: HudWidgetId;
  onSelectPreset: (presetId: HudPresetId) => void;
  onUpdateWidget: (widgetId: HudWidgetId, patch: Partial<HudWidgetLayout>) => void;
  onToggleLabelStyle: (style: HudLabelStyle) => void;
  onResetCurrentPreset: () => void;
  onSaveAndExit: () => void;
  onCancelAndExit: () => void;
}

export function HudEditorOverlay({
  config,
  selectedWidget,
  onSelectPreset,
  onUpdateWidget,
  onToggleLabelStyle,
  onResetCurrentPreset,
  onSaveAndExit,
  onCancelAndExit,
}: HudEditorOverlayProps) {
  const [dockBottom, setDockBottom] = useState(false);
  const activeWidgets = config.presets[config.activePreset];
  const widget = activeWidgets[selectedWidget];
  const opacityPct = Math.round(widget.opacity * 100);
  const sizePct = Math.round(widget.scale * 100);

  const nudge = (dx: number, dy: number) => {
    onUpdateWidget(selectedWidget, {
      xPct: Math.max(4, Math.min(96, Math.round((widget.xPct + dx) * 10) / 10)),
      yPct: Math.max(4, Math.min(96, Math.round((widget.yPct + dy) * 10) / 10)),
    });
  };

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-40 pointer-events-auto w-[min(94vw,430px)] rounded-md border border-white/25 bg-[#151820]/95 shadow-[0_14px_38px_rgba(0,0,0,0.8)] text-white transition-all ${
        dockBottom
          ? 'bottom-[max(0.75rem,env(safe-area-inset-bottom))]'
          : 'top-[max(0.75rem,env(safe-area-inset-top))]'
      }`}
    >
      {/* Top Row: Preset 1 / Preset 2 / Preset 3 Tabs (Matching Screenshot) */}
      <div className="grid grid-cols-3 border-b border-white/15">
        {([1, 2, 3] as HudPresetId[]).map((pid) => {
          const active = config.activePreset === pid;
          return (
            <button
              key={pid}
              type="button"
              onClick={() => onSelectPreset(pid)}
              className={`py-2 text-[11px] font-black tracking-wider uppercase cursor-pointer transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#ffb31a] text-slate-950'
                  : 'bg-black/30 hover:bg-white/10 text-slate-300'
              }`}
            >
              PRESET {pid}
            </button>
          );
        })}
      </div>

      {/* Second Row: Save, Reset, Visibility Toggle, Label Mode */}
      <div className="grid grid-cols-4 gap-1.5 px-2.5 pt-2.5 pb-1.5">
        <button
          type="button"
          onClick={onSaveAndExit}
          title="Save Custom HUD & Return to Game"
          className="flex items-center justify-center gap-1 rounded-xs bg-white hover:bg-emerald-100 text-slate-950 py-1.5 px-2 text-[10px] font-black uppercase cursor-pointer shadow whitespace-nowrap shrink-0"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
            <polyline points="10 17 15 12 10 7" />
            <line x1="15" y1="12" x2="3" y2="12" />
          </svg>
          <span>SAVE</span>
        </button>

        <button
          type="button"
          onClick={onResetCurrentPreset}
          title="Reset Current Preset to Default Positions"
          className="flex items-center justify-center gap-1 rounded-xs bg-white/95 hover:bg-slate-200 text-slate-900 py-1.5 px-2 text-[10px] font-black uppercase cursor-pointer shadow whitespace-nowrap shrink-0"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
          <span>RESET</span>
        </button>

        <button
          type="button"
          onClick={() => onUpdateWidget(selectedWidget, { visible: !widget.visible })}
          title="Toggle Visibility of Selected HUD Element"
          className={`flex items-center justify-center gap-1 rounded-xs py-1.5 px-2 text-[10px] font-black uppercase cursor-pointer shadow whitespace-nowrap shrink-0 transition-colors ${
            widget.visible
              ? 'bg-[#ffb31a] hover:bg-amber-400 text-slate-950'
              : 'bg-red-600/90 hover:bg-red-500 text-white'
          }`}
        >
          <span>{widget.visible ? 'SHOWN' : 'HIDDEN'}</span>
        </button>

        <button
          type="button"
          onClick={onCancelAndExit}
          title="Cancel Unsaved Changes"
          className="flex items-center justify-center rounded-xs border border-white/25 bg-black/45 hover:bg-white/15 text-slate-200 py-1.5 px-2 text-[10px] font-bold uppercase cursor-pointer whitespace-nowrap shrink-0"
        >
          CANCEL
        </button>
      </div>

      {/* Selected Widget & Toolbar Controls */}
      <div className="px-2.5 pb-1 flex items-center justify-between gap-2 text-[10px]">
        <div className="truncate font-bold text-amber-300">
          Selected: <span className="text-white">{HUD_WIDGET_LABELS[selectedWidget]}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onToggleLabelStyle(config.labelStyle === 'icons_text' ? 'icons_only' : 'icons_text')
            }
            className="rounded-xs border border-white/20 bg-black/40 hover:bg-white/10 px-1.5 py-0.5 text-[9px] font-bold text-slate-200 cursor-pointer whitespace-nowrap"
          >
            {config.labelStyle === 'icons_text' ? 'Icons + Text' : 'Icons Only'}
          </button>
          <button
            type="button"
            onClick={() => setDockBottom((v) => !v)}
            title="Move Editor Panel Top / Bottom"
            className="rounded-xs border border-amber-400/40 bg-amber-950/50 hover:bg-amber-900/60 px-1.5 py-0.5 text-[9px] font-bold text-amber-200 cursor-pointer whitespace-nowrap"
          >
            {dockBottom ? 'Panel ↑' : 'Panel ↓'}
          </button>
        </div>
      </div>

      {/* Sliders + Fine Nudge D-Pad (Matching Screenshot Layout) */}
      <div className="px-2.5 pb-2.5 pt-1 flex items-center gap-3">
        <div className="flex-1 space-y-2">
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-200 mb-0.5">
              <span>Opacity</span>
              <span className="font-mono-num text-amber-300">{opacityPct}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={100}
              step={1}
              value={opacityPct}
              onChange={(e) => onUpdateWidget(selectedWidget, { opacity: Number(e.target.value) / 100 })}
              className="w-full accent-[#ffb31a] cursor-pointer h-1.5"
            />
          </div>
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-200 mb-0.5">
              <span>Size</span>
              <span className="font-mono-num text-amber-300">{sizePct}%</span>
            </div>
            <input
              type="range"
              min={50}
              max={150}
              step={2}
              value={sizePct}
              onChange={(e) => onUpdateWidget(selectedWidget, { scale: Number(e.target.value) / 100 })}
              className="w-full accent-[#ffb31a] cursor-pointer h-1.5"
            />
          </div>
        </div>

        {/* 4-Way Nudge Pad */}
        <div className="grid grid-cols-3 grid-rows-3 gap-0.5 w-[86px] h-[86px] bg-black/45 border border-white/15 rounded p-1 shrink-0">
          <div />
          <button
            type="button"
            onClick={() => nudge(0, -0.8)}
            aria-label="Nudge Up"
            className="flex items-center justify-center rounded-xs bg-white/10 hover:bg-[#ffb31a] hover:text-slate-950 text-[10px] font-black cursor-pointer"
          >
            ▲
          </button>
          <div />
          <button
            type="button"
            onClick={() => nudge(-0.8, 0)}
            aria-label="Nudge Left"
            className="flex items-center justify-center rounded-xs bg-white/10 hover:bg-[#ffb31a] hover:text-slate-950 text-[10px] font-black cursor-pointer"
          >
            ◀
          </button>
          <div className="flex items-center justify-center text-[8px] font-mono-num text-slate-400">
            POS
          </div>
          <button
            type="button"
            onClick={() => nudge(0.8, 0)}
            aria-label="Nudge Right"
            className="flex items-center justify-center rounded-xs bg-white/10 hover:bg-[#ffb31a] hover:text-slate-950 text-[10px] font-black cursor-pointer"
          >
            ▶
          </button>
          <div />
          <button
            type="button"
            onClick={() => nudge(0, 0.8)}
            aria-label="Nudge Down"
            className="flex items-center justify-center rounded-xs bg-white/10 hover:bg-[#ffb31a] hover:text-slate-950 text-[10px] font-black cursor-pointer"
          >
            ▼
          </button>
          <div />
        </div>
      </div>

      <div className="border-t border-white/10 bg-black/35 px-2.5 py-1 text-[9.5px] text-slate-300 text-center">
        Drag any HUD button or panel on screen · Tap to select &amp; resize
      </div>
    </div>
  );
}
