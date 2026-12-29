import React, { useRef, useState } from 'react';
import {
  Bluetooth,
  BluetoothConnected,
  Compass,
  Crosshair,
  Volume2,
  VolumeX,
  Vibrate,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import type { BluetoothState } from '../utils/mouseEngine';

interface PhoneMouseControllerProps {
  btState: BluetoothState;
  onToggleBluetooth: () => void;
  onMove: (dx: number, dy: number) => void;
  onClick: (button: 'left' | 'right' | 'middle', action?: 'click' | 'dblclick') => void;
  onScroll: (deltaY: number) => void;
  onCenterCursor: () => void;
  sensitivity: number;
  onSensitivityChange: (value: number) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  hapticsEnabled: boolean;
  onToggleHaptics: () => void;
  airMouseEnabled: boolean;
  airMouseError: string | null;
  onToggleAirMouse: () => void;
}

export function PhoneMouseController({
  btState,
  onToggleBluetooth,
  onMove,
  onClick,
  onScroll,
  onCenterCursor,
  sensitivity,
  onSensitivityChange,
  soundEnabled,
  onToggleSound,
  hapticsEnabled,
  onToggleHaptics,
  airMouseEnabled,
  airMouseError,
  onToggleAirMouse,
}: PhoneMouseControllerProps) {
  const [isTouchingPad, setIsTouchingPad] = useState(false);
  const [touchIndicator, setTouchIndicator] = useState<{ x: number; y: number } | null>(null);
  const [pressedButton, setPressedButton] = useState<'left' | 'right' | 'middle' | null>(null);
  const [isScrolling, setIsScrolling] = useState(false);

  const touchStateRef = useRef<{
    lastX: number;
    lastY: number;
    startTime: number;
    moved: boolean;
    maxTouches: number;
    lastTapTime: number;
  }>({
    lastX: 0,
    lastY: 0,
    startTime: 0,
    moved: false,
    maxTouches: 0,
    lastTapTime: 0,
  });

  const pointerDragRef = useRef<{ active: boolean; lastX: number; lastY: number; moved: boolean; startTime: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
    moved: false,
    startTime: 0,
  });

  const scrollDragRef = useRef<{ active: boolean; lastY: number }>({
    active: false,
    lastY: 0,
  });

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    setIsTouchingPad(true);
    setTouchIndicator({ x: t.clientX - rect.left, y: t.clientY - rect.top });

    const s = touchStateRef.current;
    s.maxTouches = Math.max(s.maxTouches, e.touches.length);

    if (e.touches.length === 1) {
      s.lastX = t.clientX;
      s.lastY = t.clientY;
      s.startTime = Date.now();
      s.moved = false;
    } else if (e.touches.length === 2) {
      s.lastX = t.clientX;
      s.lastY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const s = touchStateRef.current;

    if (e.touches.length === 1) {
      const t = e.touches[0];
      const dx = (t.clientX - s.lastX) * sensitivity;
      const dy = (t.clientY - s.lastY) * sensitivity;
      if (Math.abs(dx) + Math.abs(dy) > 1.2) {
        s.moved = true;
      }
      s.lastX = t.clientX;
      s.lastY = t.clientY;
      setTouchIndicator({ x: t.clientX - rect.left, y: t.clientY - rect.top });
      onMove(dx, dy);
    } else if (e.touches.length === 2) {
      const avgY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      const dy = avgY - s.lastY;
      if (Math.abs(dy) > 2) {
        s.moved = true;
      }
      s.lastY = avgY;
      setTouchIndicator({ x: e.touches[0].clientX - rect.left, y: avgY - rect.top });
      onScroll(-dy * 1.4);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) return;
    setIsTouchingPad(false);
    setTouchIndicator(null);

    const s = touchStateRef.current;
    const elapsed = Date.now() - s.startTime;

    if (!s.moved && elapsed < 260) {
      if (s.maxTouches >= 2) {
        onClick('right', 'click');
      } else {
        const now = Date.now();
        if (now - s.lastTapTime < 280) {
          onClick('left', 'dblclick');
          s.lastTapTime = 0;
        } else {
          onClick('left', 'click');
          s.lastTapTime = now;
        }
      }
    }
    s.maxTouches = 0;
  };

  // Pointer events for desktop mouse testing inside the trackpad
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerDragRef.current = {
      active: true,
      lastX: e.clientX,
      lastY: e.clientY,
      moved: false,
      startTime: Date.now(),
    };
    setIsTouchingPad(true);
    setTouchIndicator({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !pointerDragRef.current.active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - pointerDragRef.current.lastX) * sensitivity;
    const dy = (e.clientY - pointerDragRef.current.lastY) * sensitivity;
    if (Math.abs(dx) + Math.abs(dy) > 1.2) {
      pointerDragRef.current.moved = true;
    }
    pointerDragRef.current.lastX = e.clientX;
    pointerDragRef.current.lastY = e.clientY;
    setTouchIndicator({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    onMove(dx, dy);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !pointerDragRef.current.active) return;
    const elapsed = Date.now() - pointerDragRef.current.startTime;
    const moved = pointerDragRef.current.moved;
    pointerDragRef.current.active = false;
    setIsTouchingPad(false);
    setTouchIndicator(null);
    if (!moved && elapsed < 260) {
      onClick(e.button === 2 ? 'right' : 'left', 'click');
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    onScroll(e.deltaY * 0.5);
  };

  // Dedicated scroll strip handlers
  const handleScrollDown = (e: React.PointerEvent<HTMLDivElement>) => {
    scrollDragRef.current = { active: true, lastY: e.clientY };
    setIsScrolling(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleScrollMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!scrollDragRef.current.active) return;
    const dy = e.clientY - scrollDragRef.current.lastY;
    scrollDragRef.current.lastY = e.clientY;
    if (Math.abs(dy) > 0.8) {
      onScroll(dy * 1.8);
    }
  };

  const handleScrollUp = () => {
    scrollDragRef.current.active = false;
    setIsScrolling(false);
  };

  const fireButton = (button: 'left' | 'right' | 'middle') => {
    setPressedButton(button);
    onClick(button, 'click');
    window.setTimeout(() => {
      setPressedButton((curr) => (curr === button ? null : curr));
    }, 140);
  };

  return (
    <section
      aria-label="ফোন মাউস কন্ট্রোলার"
      className="flex flex-col gap-4 rounded-3xl border border-white/[0.08] bg-[#151921] p-4 sm:p-5"
    >
      {/* Bluetooth Primary Control */}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onToggleBluetooth}
          disabled={btState.connecting}
          className={`flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-xl px-4 py-3 text-[15px] font-semibold transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b82f6] ${
            btState.connected
              ? 'border border-[#3b82f6]/50 bg-[#3b82f6]/15 text-[#93c5fd]'
              : 'bg-[#3b82f6] text-white hover:bg-[#2563eb]'
          } ${btState.connecting ? 'opacity-70' : ''}`}
        >
          {btState.connected ? (
            <BluetoothConnected className="h-[18px] w-[18px] shrink-0" />
          ) : (
            <Bluetooth className="h-[18px] w-[18px] shrink-0" />
          )}
          <span className="truncate whitespace-nowrap">
            {btState.connecting
              ? 'ডিভাইস খোঁজা হচ্ছে...'
              : btState.connected
              ? `${btState.deviceName || 'Bluetooth'} — ডিসকানেক্ট`
              : 'ব্লুটুথ কানেক্ট করুন'}
          </span>
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#9aa3b2]">
          <div className="flex items-center gap-2">
            <span>
              {btState.connected
                ? btState.writable
                  ? 'GATT ডেটা লিংক সক্রিয়'
                  : 'সংযুক্ত (শুধু রিড-অনলি সার্ভিস)'
                : btState.supported
                ? 'লোকাল প্রিভিউ ও BroadcastChannel সক্রিয়'
                : 'ব্রাউজারে Web Bluetooth অনুপলব্ধ'}
            </span>
          </div>
          {btState.connected && (
            <span className="font-mono tabular-nums text-[#cbd5e1]">
              {btState.packetsSent} pkt
            </span>
          )}
        </div>

        {btState.error && (
          <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-200">
            {btState.error}
          </p>
        )}
      </div>

      {/* Mode & Feedback Toggles */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onToggleAirMouse}
          aria-pressed={airMouseEnabled}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#3b82f6] sm:text-[13px] ${
            airMouseEnabled
              ? 'border-[#3b82f6]/60 bg-[#3b82f6]/15 text-[#93c5fd]'
              : 'border-white/[0.08] bg-[#1c212b] text-[#cfd6e2] hover:bg-[#232936]'
          }`}
        >
          <Compass className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">এয়ার মাউস</span>
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          aria-pressed={soundEnabled}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#3b82f6] sm:text-[13px] ${
            soundEnabled
              ? 'border-white/[0.16] bg-[#1c212b] text-[#eef1f6]'
              : 'border-white/[0.08] bg-[#12161d] text-[#6f7889]'
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4 shrink-0" />
          ) : (
            <VolumeX className="h-4 w-4 shrink-0" />
          )}
          <span className="whitespace-nowrap">সাউন্ড</span>
        </button>

        <button
          type="button"
          onClick={onToggleHaptics}
          aria-pressed={hapticsEnabled}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#3b82f6] sm:text-[13px] ${
            hapticsEnabled
              ? 'border-white/[0.16] bg-[#1c212b] text-[#eef1f6]'
              : 'border-white/[0.08] bg-[#12161d] text-[#6f7889]'
          }`}
        >
          <Vibrate className="h-4 w-4 shrink-0" />
          <span className="whitespace-nowrap">ভাইব্রেট</span>
        </button>
      </div>

      {airMouseError && (
        <p className="text-xs leading-relaxed text-amber-300">{airMouseError}</p>
      )}

      {/* Trackpad + Vertical Scroll Strip */}
      <div className="grid grid-cols-[1fr_44px] gap-2.5">
        <div
          role="application"
          aria-label="মাউস ট্র্যাকপ্যাড"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onContextMenu={(e) => e.preventDefault()}
          className={`trackpad-grid relative flex h-[280px] select-none touch-none items-center justify-center overflow-hidden rounded-2xl border transition-colors duration-150 sm:h-[310px] ${
            isTouchingPad
              ? 'border-[#3b82f6]/60 bg-[#131a26]'
              : 'border-white/[0.09] bg-[#11151b]'
          }`}
        >
          {touchIndicator && (
            <div
              className="pointer-events-none absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#3b82f6]/60 bg-[#3b82f6]/15"
              style={{ left: touchIndicator.x, top: touchIndicator.y }}
            />
          )}

          <div className="pointer-events-none flex flex-col items-center gap-1.5 px-6 text-center">
            <span className="text-sm font-medium text-[#9aa3b2]">
              {airMouseEnabled ? 'ফোনটি কাত করে কার্সর নাড়ান' : 'আঙুল ঘোরান বা ড্র্যাগ করুন'}
            </span>
            <span className="text-xs text-[#6f7889]">
              ১ ট্যাপ লেফট ক্লিক · ২ আঙুল ট্যাপ রাইট ক্লিক
            </span>
          </div>
        </div>

        {/* Dedicated Scroll Strip */}
        <div
          role="slider"
          aria-label="স্ক্রল স্ট্রিপ"
          aria-orientation="vertical"
          tabIndex={0}
          onPointerDown={handleScrollDown}
          onPointerMove={handleScrollMove}
          onPointerUp={handleScrollUp}
          onPointerCancel={handleScrollUp}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') onScroll(-40);
            if (e.key === 'ArrowDown') onScroll(40);
          }}
          className={`flex h-[280px] select-none touch-none flex-col items-center justify-between rounded-2xl border py-3 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#3b82f6] sm:h-[310px] ${
            isScrolling
              ? 'border-[#3b82f6]/60 bg-[#131a26] text-[#93c5fd]'
              : 'border-white/[0.09] bg-[#11151b] text-[#6f7889]'
          }`}
        >
          <ChevronUp className="h-4 w-4" />
          <div className="flex flex-col items-center gap-2">
            <span className="h-1 w-4 rounded-full bg-current opacity-40" />
            <span className="h-1 w-4 rounded-full bg-current opacity-60" />
            <span className="h-1 w-4 rounded-full bg-current opacity-80" />
            <span className="h-1 w-4 rounded-full bg-current opacity-60" />
            <span className="h-1 w-4 rounded-full bg-current opacity-40" />
          </div>
          <ChevronDown className="h-4 w-4" />
        </div>
      </div>

      {/* Physical Left & Right Hardware Mouse Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => fireButton('left')}
          onContextMenu={(e) => e.preventDefault()}
          className={`flex h-[76px] select-none touch-manipulation flex-col items-center justify-center rounded-2xl border text-[16px] font-semibold transition-all duration-100 focus-visible:outline-2 focus-visible:outline-[#3b82f6] ${
            pressedButton === 'left'
              ? 'translate-y-[1px] border-[#3b82f6] bg-[#3b82f6]/20 text-white'
              : 'border-white/[0.1] bg-[#1c212b] text-[#eef1f6] hover:bg-[#232936]'
          }`}
        >
          <span>লেফট ক্লিক</span>
          <span className="text-xs font-normal text-[#9aa3b2]">সিলেক্ট / ওপেন</span>
        </button>

        <button
          type="button"
          onClick={() => fireButton('right')}
          onContextMenu={(e) => {
            e.preventDefault();
            fireButton('right');
          }}
          className={`flex h-[76px] select-none touch-manipulation flex-col items-center justify-center rounded-2xl border text-[16px] font-semibold transition-all duration-100 focus-visible:outline-2 focus-visible:outline-[#3b82f6] ${
            pressedButton === 'right'
              ? 'translate-y-[1px] border-[#3b82f6] bg-[#3b82f6]/20 text-white'
              : 'border-white/[0.1] bg-[#1c212b] text-[#eef1f6] hover:bg-[#232936]'
          }`}
        >
          <span>রাইট ক্লিক</span>
          <span className="text-xs font-normal text-[#9aa3b2]">কনটেক্সট মেনু</span>
        </button>
      </div>

      {/* Utility Row: Center & Middle Click + Sensitivity */}
      <div className="flex flex-col gap-3 border-t border-white/[0.07] pt-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCenterCursor}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#12161d] px-3 text-xs font-medium text-[#cfd6e2] transition-colors hover:bg-[#1c212b] focus-visible:outline-2 focus-visible:outline-[#3b82f6]"
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap">কার্সর সেন্টার</span>
          </button>
          <button
            type="button"
            onClick={() => fireButton('middle')}
            className={`flex min-h-[44px] items-center justify-center rounded-xl border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#3b82f6] ${
              pressedButton === 'middle'
                ? 'border-[#3b82f6] bg-[#3b82f6]/20 text-white'
                : 'border-white/[0.08] bg-[#12161d] text-[#cfd6e2] hover:bg-[#1c212b]'
            }`}
          >
            <span className="whitespace-nowrap">মিডল ক্লিক</span>
          </button>
        </div>

        <label className="flex items-center gap-3 text-xs text-[#9aa3b2]">
          <span className="whitespace-nowrap font-medium text-[#cfd6e2]">মাউসের গতি</span>
          <input
            type="range"
            min="0.6"
            max="3.0"
            step="0.1"
            value={sensitivity}
            onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
            className="h-2 flex-1 cursor-pointer appearance-none rounded-full bg-white/10 accent-[#3b82f6]"
          />
          <span className="w-10 text-right font-mono tabular-nums text-[#eef1f6]">
            {sensitivity.toFixed(1)}x
          </span>
        </label>
      </div>
    </section>
  );
}
