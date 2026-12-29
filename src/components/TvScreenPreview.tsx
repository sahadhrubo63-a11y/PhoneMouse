import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Tv,
  Globe,
  Image as ImageIcon,
  Music,
  Settings,
  Cast,
  ArrowLeft,
  Maximize2,
  Minimize2,
} from 'lucide-react';

export interface ClickRipple {
  id: number;
  x: number;
  y: number;
  button: 'left' | 'right' | 'middle';
}

interface TvScreenPreviewProps {
  cursorX: number; // 0..100 percentage
  cursorY: number; // 0..100 percentage
  scrollOffset: number;
  lastPacketHex: string;
  lastAction: string;
  ripples: ClickRipple[];
  clickSignal: { id: number; button: 'left' | 'right' | 'middle'; action: 'click' | 'dblclick' } | null;
  onActionLog: (msg: string) => void;
  onCenterCursor: () => void;
  onDirectMove?: (xPct: number, yPct: number) => void;
  fullscreenMode?: boolean;
  onToggleFullscreen?: () => void;
}

interface TvAppTile {
  id: string;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
  detail: string;
}

const TV_APPS: TvAppTile[] = [
  {
    id: 'video',
    title: 'ভিডিও প্লেয়ার',
    subtitle: 'চলচ্চিত্র ও লাইভ টিভি',
    icon: Tv,
    detail: 'আপনার টিভি স্ক্রিনে এখন ভিডিও প্লেয়ার খোলা হয়েছে। রাইট ক্লিক করে অপশন মেনু দেখুন।',
  },
  {
    id: 'browser',
    title: 'ওয়েব ব্রাউজার',
    subtitle: 'ইন্টারনেট ব্রাউজিং',
    icon: Globe,
    detail: 'মাউস কার্সর দিয়ে ওয়েবসাইটের লিংক ও বাটনে ক্লিক করার ডেমো মোড চালু।',
  },
  {
    id: 'gallery',
    title: 'ফটো গ্যালারি',
    subtitle: 'সংরক্ষিত ছবি ও অ্যালবাম',
    icon: ImageIcon,
    detail: 'ফোন থেকে স্ক্রল স্ট্রিপ টেনে গ্যালারির ছবিগুলো উপরে-নিচে স্ক্রল করে দেখুন।',
  },
  {
    id: 'music',
    title: 'মিউজিক',
    subtitle: 'অডিও প্লেব্যাক',
    icon: Music,
    detail: 'টিভি স্পিকারে মিউজিক কন্ট্রোল করার জন্য লেফট ক্লিক দিয়ে প্লে/পজ করুন।',
  },
  {
    id: 'settings',
    title: 'সেটিংস',
    subtitle: 'ডিসপ্লে ও কানেকশন',
    icon: Settings,
    detail: 'ব্লুটুথ সংযুক্ত থাকলে ফোনের প্রতিটি মুভমেন্ট ৪-বাইট HID প্যাকেটে পাঠানো হয়।',
  },
  {
    id: 'cast',
    title: 'স্ক্রিন মিরর',
    subtitle: 'একাধিক ট্যাবে লাইভ টেস্ট',
    icon: Cast,
    detail: 'একই লিংক দুটি ব্রাউজার ট্যাবে খুললে ফোনের মুভমেন্ট অন্য ট্যাবে রিয়েল-টাইমে দেখা যাবে।',
  },
];

const CONTEXT_ITEMS = [
  { id: 'open', label: 'ওপেন করুন' },
  { id: 'back', label: 'হোমে ফিরে যান' },
  { id: 'center', label: 'কার্সর সেন্টারে আনুন' },
  { id: 'close', label: 'মেনু বন্ধ করুন' },
];

export function TvScreenPreview({
  cursorX,
  cursorY,
  scrollOffset,
  lastPacketHex,
  lastAction,
  ripples,
  clickSignal,
  onActionLog,
  onCenterCursor,
  onDirectMove,
  fullscreenMode = false,
  onToggleFullscreen,
}: TvScreenPreviewProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const ctxItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const backBtnRef = useRef<HTMLButtonElement | null>(null);

  const [hoveredTileId, setHoveredTileId] = useState<string | null>(null);
  const [hoveredCtxId, setHoveredCtxId] = useState<string | null>(null);
  const [hoveredBack, setHoveredBack] = useState(false);
  const [activeAppId, setActiveAppId] = useState<string | null>(null);
  const [contextMenu, setContextMenu] = useState<{ open: boolean; x: number; y: number; targetTileId: string | null }>({
    open: false,
    x: 50,
    y: 50,
    targetTileId: null,
  });

  const activeApp = TV_APPS.find((a) => a.id === activeAppId) ?? null;

  // Hit-test virtual cursor against TV DOM elements whenever cursor moves
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    const absX = rect.left + (cursorX / 100) * rect.width;
    const absY = rect.top + (cursorY / 100) * rect.height;

    const hit = (el: HTMLElement | null) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return absX >= r.left && absX <= r.right && absY >= r.top && absY <= r.bottom;
    };

    if (contextMenu.open) {
      let foundCtx: string | null = null;
      for (const item of CONTEXT_ITEMS) {
        if (hit(ctxItemRefs.current[item.id] ?? null)) {
          foundCtx = item.id;
          break;
        }
      }
      setHoveredCtxId(foundCtx);
    } else {
      setHoveredCtxId(null);
    }

    if (activeAppId) {
      setHoveredBack(hit(backBtnRef.current));
      setHoveredTileId(null);
    } else {
      setHoveredBack(false);
      let foundTile: string | null = null;
      for (const app of TV_APPS) {
        if (hit(tileRefs.current[app.id] ?? null)) {
          foundTile = app.id;
          break;
        }
      }
      setHoveredTileId(foundTile);
    }
  }, [cursorX, cursorY, contextMenu.open, activeAppId, scrollOffset]);

  // Process incoming virtual clicks from phone mouse controller
  useEffect(() => {
    if (!clickSignal) return;

    if (clickSignal.button === 'right') {
      setContextMenu({
        open: true,
        x: Math.min(Math.max(cursorX, 4), 72),
        y: Math.min(Math.max(cursorY, 8), 58),
        targetTileId: hoveredTileId,
      });
      onActionLog('রাইট ক্লিক মেনু খোলা হয়েছে');
      return;
    }

    if (clickSignal.button === 'middle') {
      setContextMenu((prev) => ({ ...prev, open: false }));
      onCenterCursor();
      onActionLog('মিডল ক্লিক: কার্সর সেন্টার');
      return;
    }

    // Left click handling
    if (contextMenu.open) {
      const targetId = contextMenu.targetTileId;
      setContextMenu({ open: false, x: 50, y: 50, targetTileId: null });
      if (hoveredCtxId === 'open' && targetId) {
        setActiveAppId(targetId);
        const app = TV_APPS.find((a) => a.id === targetId);
        onActionLog(`খোলা হয়েছে: ${app?.title ?? ''}`);
      } else if (hoveredCtxId === 'back') {
        setActiveAppId(null);
        onActionLog('টিভি হোম স্ক্রিন');
      } else if (hoveredCtxId === 'center') {
        onCenterCursor();
        onActionLog('কার্সর সেন্টারে নেওয়া হয়েছে');
      } else {
        onActionLog('মেনু বন্ধ হয়েছে');
      }
      return;
    }

    if (activeAppId && hoveredBack) {
      setActiveAppId(null);
      onActionLog('হোম স্ক্রিনে ফিরে আসা হয়েছে');
      return;
    }

    if (!activeAppId && hoveredTileId) {
      const app = TV_APPS.find((a) => a.id === hoveredTileId);
      setActiveAppId(hoveredTileId);
      onActionLog(
        `${clickSignal.action === 'dblclick' ? 'ডাবল ক্লিক' : 'ওপেন'}: ${app?.title ?? ''}`
      );
      return;
    }

    onActionLog(clickSignal.action === 'dblclick' ? 'ডাবল ক্লিক' : 'লেফট ক্লিক');
  }, [clickSignal?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Allow moving cursor by hovering inside TV preview on desktop if desired
  const handleFramePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!onDirectMove || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    onDirectMove(xPct, yPct);
  };

  const clampedScrollShift = Math.max(-72, Math.min(72, scrollOffset * 0.4));

  return (
    <section
      aria-label="টিভি স্ক্রিন প্রিভিউ"
      className={`flex flex-col gap-4 rounded-3xl border border-white/[0.08] bg-[#151921] p-4 sm:p-5 ${
        fullscreenMode ? 'min-h-[70vh]' : ''
      }`}
    >
      {/* Top quiet header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <h2 className="font-semibold text-[#eef1f6]">স্মার্ট টিভি স্ক্রিন</h2>
          <span aria-hidden="true" className="text-[#6f7889]">·</span>
          <span className="truncate text-xs text-[#9aa3b2]">{lastAction}</span>
        </div>

        {onToggleFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#1c212b] px-3 text-xs font-medium text-[#cfd6e2] transition-colors hover:bg-[#232936] focus-visible:outline-2 focus-visible:outline-[#3b82f6]"
          >
            {fullscreenMode ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">সাধারণ ভিউ</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">বড় টিভি ভিউ</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Realistic 16:9 TV Display Bezel */}
      <div
        ref={frameRef}
        onPointerMove={handleFramePointerMove}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative aspect-video w-full select-none overflow-hidden rounded-2xl border-2 border-[#2a3140] bg-[#0a0d12] shadow-2xl shadow-black/50 ${
          fullscreenMode ? 'aspect-auto min-h-[58vh]' : ''
        }`}
      >
        {/* Subtle TV glass sheen & scanline */}
        <div className="tv-scanline pointer-events-none absolute inset-0 z-10" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_15%,rgba(59,130,246,0.11),transparent_55%)]" />

        {/* TV Content Surface */}
        <div className="relative flex h-full flex-col p-4 sm:p-6">
          {/* TV Status Strip */}
          <div className="mb-4 flex items-center justify-between text-xs text-[#9aa3b2]">
            <span className="font-medium text-[#eef1f6]">Living Room TV</span>
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <span>1920×1080</span>
              <span aria-hidden="true">·</span>
              <span>
                {new Date().toLocaleTimeString('bn-BD', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>

          {activeApp ? (
            <div className="flex flex-1 flex-col justify-between rounded-xl border border-white/[0.08] bg-[#121722] p-5 sm:p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#3b82f6]/15 text-[#93c5fd]">
                    <activeApp.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-[#eef1f6] sm:text-xl">
                      {activeApp.title}
                    </h3>
                    <p className="text-xs text-[#9aa3b2] sm:text-sm">
                      {activeApp.subtitle}
                    </p>
                  </div>
                </div>

                <button
                  ref={backBtnRef}
                  type="button"
                  onClick={() => {
                    setActiveAppId(null);
                    onActionLog('হোম স্ক্রিনে ফিরে আসা হয়েছে');
                  }}
                  className={`flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                    hoveredBack
                      ? 'border-[#3b82f6] bg-[#3b82f6] text-white'
                      : 'border-white/[0.12] bg-white/[0.05] text-[#eef1f6]'
                  }`}
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="whitespace-nowrap">ফিরে যান</span>
                </button>
              </div>

              <p className="max-w-lg text-sm leading-relaxed text-[#cfd6e2]">
                {activeApp.detail}
              </p>

              <div className="flex items-center gap-4 border-t border-white/[0.07] pt-3 text-xs text-[#9aa3b2]">
                <span>কার্সর দিয়ে “ফিরে যান” বাটনে লেফট ক্লিক করুন</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Scroll {Math.round(scrollOffset)}</span>
              </div>
            </div>
          ) : (
            <div
              className="grid flex-1 grid-cols-2 gap-2.5 transition-transform duration-150 sm:grid-cols-3 sm:gap-3"
              style={{ transform: `translateY(${-clampedScrollShift}px)` }}
            >
              {TV_APPS.map((app) => {
                const Icon = app.icon;
                const isHovered = hoveredTileId === app.id;
                return (
                  <div
                    key={app.id}
                    ref={(el) => {
                      tileRefs.current[app.id] = el;
                    }}
                    onClick={() => {
                      setActiveAppId(app.id);
                      onActionLog(`ওপেন: ${app.title}`);
                    }}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition-all duration-150 sm:p-4 ${
                      isHovered
                        ? 'scale-[1.02] border-[#3b82f6] bg-[#1a2436] shadow-lg shadow-[#3b82f6]/15'
                        : 'border-white/[0.07] bg-[#121620]'
                    }`}
                  >
                    <Icon
                      className={`h-5 w-5 transition-colors sm:h-6 sm:w-6 ${
                        isHovered ? 'text-[#93c5fd]' : 'text-[#9aa3b2]'
                      }`}
                    />
                    <div className="mt-3">
                      <div className="text-sm font-semibold text-[#eef1f6] sm:text-[15px]">
                        {app.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#9aa3b2] sm:text-xs">
                        {app.subtitle}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right-Click Context Menu */}
        {contextMenu.open && (
          <div
            role="menu"
            className="absolute z-30 flex min-w-[164px] flex-col gap-0.5 rounded-xl border border-white/[0.14] bg-[#181d27]/95 p-1.5 shadow-2xl shadow-black/70 backdrop-blur-md"
            style={{ left: `${contextMenu.x}%`, top: `${contextMenu.y}%` }}
          >
            {CONTEXT_ITEMS.map((item) => {
              const isHovered = hoveredCtxId === item.id;
              return (
                <button
                  key={item.id}
                  ref={(el) => {
                    ctxItemRefs.current[item.id] = el;
                  }}
                  type="button"
                  onClick={() => {
                    setContextMenu({ open: false, x: 50, y: 50, targetTileId: null });
                    if (item.id === 'center') onCenterCursor();
                    if (item.id === 'back') setActiveAppId(null);
                  }}
                  className={`w-full rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                    isHovered
                      ? 'bg-[#3b82f6] text-white'
                      : 'text-[#eef1f6] hover:bg-white/[0.08]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Click Ripples */}
        {ripples.map((r) => (
          <div
            key={r.id}
            className={`animate-click-ripple pointer-events-none absolute z-20 h-9 w-9 rounded-full border-2 ${
              r.button === 'right'
                ? 'border-amber-400/90'
                : r.button === 'middle'
                ? 'border-slate-300/90'
                : 'border-[#60a5fa]'
            }`}
            style={{ left: `${r.x}%`, top: `${r.y}%` }}
          />
        ))}

        {/* TV Cursor Arrow */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none absolute z-40 h-6 w-6 -translate-x-[3px] -translate-y-[2px] drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)] transition-transform duration-75"
          style={{ left: `${cursorX}%`, top: `${cursorY}%` }}
        >
          <path
            d="M4 2L20 11L12.5 13L9.5 21L4 2Z"
            fill="#ffffff"
            stroke="#0e1014"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* TV Stand Accent */}
      <div className="mx-auto -mt-2 h-1.5 w-32 rounded-full bg-white/[0.08]" />

      {/* Clean Unboxed Telemetry Readout */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-white/[0.07] pt-3 font-mono text-xs tabular-nums text-[#9aa3b2]">
        <div className="flex items-center gap-3">
          <span>X {Math.round(cursorX)}%</span>
          <span aria-hidden="true" className="text-white/20">·</span>
          <span>Y {Math.round(cursorY)}%</span>
          <span aria-hidden="true" className="text-white/20">·</span>
          <span>Scroll {Math.round(scrollOffset)}</span>
        </div>
        <div className="flex items-center gap-2 text-[#cfd6e2]">
          <span className="font-sans text-[#6f7889]">HID প্যাকেট</span>
          <span>{lastPacketHex}</span>
        </div>
      </div>
    </section>
  );
}
