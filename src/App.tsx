/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import {
  BleMouseClient,
  CHANNEL_NAME,
  encodeMousePacket,
  formatPacketHex,
  isWebBluetoothSupported,
  playClickSound,
  triggerHaptic,
  type BluetoothState,
  type BroadcastPayload,
} from './utils/mouseEngine';
import { downloadStandaloneHtml } from './utils/standaloneHtml';
import { PhoneMouseController } from './components/PhoneMouseController';
import { TvScreenPreview, type ClickRipple } from './components/TvScreenPreview';
import { HtmlExportPanel } from './components/HtmlExportPanel';

type ActiveView = 'controller' | 'tv' | 'html';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('controller');
  const [cursor, setCursor] = useState({ x: 50, y: 50 });
  const [scrollOffset, setScrollOffset] = useState(0);
  const [lastPacketHex, setLastPacketHex] = useState('00 00 00 00');
  const [lastAction, setLastAction] = useState('ট্র্যাকপ্যাডে আঙুল ঘোরান');
  const [ripples, setRipples] = useState<ClickRipple[]>([]);
  const [clickSignal, setClickSignal] = useState<{
    id: number;
    button: 'left' | 'right' | 'middle';
    action: 'click' | 'dblclick';
  } | null>(null);

  const [sensitivity, setSensitivity] = useState(1.6);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [airMouseEnabled, setAirMouseEnabled] = useState(false);
  const [airMouseError, setAirMouseError] = useState<string | null>(null);

  const [btState, setBtState] = useState<BluetoothState>({
    supported: isWebBluetoothSupported(),
    connected: false,
    connecting: false,
    deviceName: null,
    serviceUuid: null,
    writable: false,
    error: null,
    packetsSent: 0,
  });

  const bleClientRef = useRef<BleMouseClient | null>(null);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const rippleIdRef = useRef(1);
  const clickIdRef = useRef(1);
  const cursorRef = useRef(cursor);
  cursorRef.current = cursor;

  const orientationRef = useRef<{ beta: number | null; gamma: number | null }>({
    beta: null,
    gamma: null,
  });

  // Lazily create BLE client
  if (!bleClientRef.current) {
    bleClientRef.current = new BleMouseClient();
  }

  const applyMove = useCallback(
    (dx: number, dy: number, fromBroadcast = false) => {
      const nextX = Math.max(0, Math.min(100, cursorRef.current.x + dx * 0.22));
      const nextY = Math.max(0, Math.min(100, cursorRef.current.y + dy * 0.34));
      setCursor({ x: nextX, y: nextY });

      const report = { buttons: 0, dx, dy, wheel: 0 };
      setLastPacketHex(formatPacketHex(encodeMousePacket(report)));

      if (!fromBroadcast) {
        const sent = bleClientRef.current?.sendReport(report);
        if (sent) {
          setBtState((prev) => ({ ...prev, packetsSent: prev.packetsSent + 1 }));
        }
        channelRef.current?.postMessage({ type: 'move', dx, dy } satisfies BroadcastPayload);
      }
    },
    []
  );

  const applyClick = useCallback(
    (
      button: 'left' | 'right' | 'middle',
      action: 'click' | 'dblclick' = 'click',
      fromBroadcast = false
    ) => {
      if (soundEnabled && !fromBroadcast) {
        playClickSound(button);
      }
      if (hapticsEnabled && !fromBroadcast) {
        triggerHaptic(button === 'right' ? [14, 24, 14] : 12);
      }

      const id = clickIdRef.current++;
      setClickSignal({ id, button, action });

      const rippleId = rippleIdRef.current++;
      const pos = cursorRef.current;
      setRipples((prev) => [...prev.slice(-4), { id: rippleId, x: pos.x, y: pos.y, button }]);
      window.setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== rippleId));
      }, 450);

      const bitmask = button === 'left' ? 1 : button === 'right' ? 2 : 4;
      const downReport = { buttons: bitmask, dx: 0, dy: 0, wheel: 0 };
      setLastPacketHex(formatPacketHex(encodeMousePacket(downReport)));

      if (!fromBroadcast) {
        const sent = bleClientRef.current?.sendReport(downReport);
        window.setTimeout(() => {
          bleClientRef.current?.sendReport({ buttons: 0, dx: 0, dy: 0, wheel: 0 });
        }, 24);
        if (sent) {
          setBtState((prev) => ({ ...prev, packetsSent: prev.packetsSent + 1 }));
        }
        channelRef.current?.postMessage({
          type: 'click',
          button,
          action,
        } satisfies BroadcastPayload);
      }
    },
    [soundEnabled, hapticsEnabled]
  );

  const applyScroll = useCallback(
    (deltaY: number, fromBroadcast = false) => {
      setScrollOffset((prev) => Math.max(-180, Math.min(180, prev + deltaY * 0.6)));
      setLastAction(deltaY > 0 ? 'স্ক্রল: নিচে' : 'স্ক্রল: উপরে');

      const wheel = deltaY > 0 ? -2 : 2;
      const report = { buttons: 0, dx: 0, dy: 0, wheel };
      setLastPacketHex(formatPacketHex(encodeMousePacket(report)));

      if (!fromBroadcast) {
        if (soundEnabled && Math.abs(deltaY) > 10) {
          playClickSound('scroll');
        }
        const sent = bleClientRef.current?.sendReport(report);
        if (sent) {
          setBtState((prev) => ({ ...prev, packetsSent: prev.packetsSent + 1 }));
        }
        channelRef.current?.postMessage({ type: 'scroll', deltaY } satisfies BroadcastPayload);
      }
    },
    [soundEnabled]
  );

  const handleCenterCursor = useCallback((fromBroadcast = false) => {
    setCursor({ x: 50, y: 50 });
    setScrollOffset(0);
    setLastAction('কার্সর সেন্টারে নেওয়া হয়েছে');
    if (!fromBroadcast) {
      channelRef.current?.postMessage({ type: 'reset' } satisfies BroadcastPayload);
    }
  }, []);

  // Multi-tab real-time pairing via BroadcastChannel (zero server required)
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const bc = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = bc;
    bc.onmessage = (event: MessageEvent<BroadcastPayload>) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === 'move') {
        applyMove(msg.dx, msg.dy, true);
      } else if (msg.type === 'click') {
        applyClick(msg.button, msg.action === 'dblclick' ? 'dblclick' : 'click', true);
      } else if (msg.type === 'scroll') {
        applyScroll(msg.deltaY, true);
      } else if (msg.type === 'reset') {
        handleCenterCursor(true);
      }
    };
    return () => {
      bc.close();
      channelRef.current = null;
    };
  }, [applyMove, applyClick, applyScroll, handleCenterCursor]);

  // Real gyroscope Air-Mouse handler
  useEffect(() => {
    if (!airMouseEnabled) return;
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      const prev = orientationRef.current;
      if (prev.beta !== null && prev.gamma !== null) {
        const dx = (e.gamma - prev.gamma) * 1.9 * sensitivity;
        const dy = -(e.beta - prev.beta) * 1.9 * sensitivity;
        if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) {
          applyMove(dx, dy);
        }
      }
      prev.beta = e.beta;
      prev.gamma = e.gamma;
    };
    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      orientationRef.current = { beta: null, gamma: null };
    };
  }, [airMouseEnabled, sensitivity, applyMove]);

  const handleToggleAirMouse = async () => {
    setAirMouseError(null);
    if (airMouseEnabled) {
      setAirMouseEnabled(false);
      setLastAction('এয়ার মাউস বন্ধ');
      return;
    }

    if (typeof DeviceOrientationEvent === 'undefined') {
      setAirMouseError('এই ডিভাইসে জাইরোস্কোপ সেন্সর পাওয়া যায়নি।');
      return;
    }

    const reqPerm = (
      DeviceOrientationEvent as typeof DeviceOrientationEvent & {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      }
    ).requestPermission;

    if (typeof reqPerm === 'function') {
      try {
        const result = await reqPerm();
        if (result !== 'granted') {
          setAirMouseError('মোশন সেন্সরের অনুমতি দেওয়া হয়নি।');
          return;
        }
      } catch {
        setAirMouseError('মোশন সেন্সর চালু করা যায়নি।');
        return;
      }
    }

    orientationRef.current = { beta: null, gamma: null };
    setAirMouseEnabled(true);
    setLastAction('এয়ার মাউস চালু — ফোন কাত করুন');
  };

  const handleToggleBluetooth = async () => {
    const client = bleClientRef.current;
    if (!client) return;

    if (btState.connected) {
      client.disconnect();
      setBtState((prev) => ({
        ...prev,
        connected: false,
        connecting: false,
        deviceName: null,
        serviceUuid: null,
        writable: false,
        error: null,
      }));
      setLastAction('ব্লুটুথ ডিসকানেক্টেড');
      return;
    }

    if (!isWebBluetoothSupported()) {
      setBtState((prev) => ({
        ...prev,
        supported: false,
        error:
          'এই ব্রাউজার বা প্রিভিউ উইন্ডোতে Web Bluetooth সাপোর্ট বন্ধ আছে। ফোনে Android Chrome বা ডেস্কটপ Chrome/Edge-এ HTML ফাইলটি খুলে কানেক্ট করুন।',
      }));
      return;
    }

    setBtState((prev) => ({ ...prev, connecting: true, error: null }));
    try {
      const info = await client.connect(() => {
        setBtState((prev) => ({
          ...prev,
          connected: false,
          deviceName: null,
          serviceUuid: null,
          writable: false,
        }));
        setLastAction('ব্লুটুথ সংযোগ বিচ্ছিন্ন হয়েছে');
      });

      setBtState((prev) => ({
        ...prev,
        connected: true,
        connecting: false,
        deviceName: info.deviceName,
        serviceUuid: info.serviceUuid,
        writable: info.writable,
        error: info.writable
          ? null
          : 'ডিভাইস যুক্ত হয়েছে, তবে এতে writable HID/GATT মাউস সার্ভিস পাওয়া যায়নি।',
      }));
      setLastAction(`সংযুক্ত: ${info.deviceName}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      const cancelled = message.toLowerCase().includes('cancel');
      setBtState((prev) => ({
        ...prev,
        connecting: false,
        error: cancelled
          ? null
          : message || 'Bluetooth ডিভাইসে কানেক্ট করা যায়নি। ডিভাইসটি কাছাকাছি ও পেয়ারিং মোডে আছে কিনা দেখুন।',
      }));
    }
  };

  // Cleanup BLE on unmount
  useEffect(() => {
    return () => {
      bleClientRef.current?.disconnect();
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#0e1014] text-[#eef1f6]">
      {/* Strict 3-zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0e1014]/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('controller')}
            className="shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-[#eef1f6] focus-visible:outline-2 focus-visible:outline-[#3b82f6]"
          >
            ফোন মাউস
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav aria-label="প্রধান মেনু" className="hidden items-center gap-7 md:flex">
            <button
              type="button"
              onClick={() => setActiveView('controller')}
              className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors ${
                activeView === 'controller'
                  ? 'border-[#3b82f6] text-[#eef1f6]'
                  : 'border-transparent text-[#9aa3b2] hover:text-[#eef1f6]'
              }`}
            >
              কন্ট্রোলার
            </button>
            <button
              type="button"
              onClick={() => setActiveView('tv')}
              className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors ${
                activeView === 'tv'
                  ? 'border-[#3b82f6] text-[#eef1f6]'
                  : 'border-transparent text-[#9aa3b2] hover:text-[#eef1f6]'
              }`}
            >
              টিভি স্ক্রিন
            </button>
            <button
              type="button"
              onClick={() => setActiveView('html')}
              className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors ${
                activeView === 'html'
                  ? 'border-[#3b82f6] text-[#eef1f6]'
                  : 'border-transparent text-[#9aa3b2] hover:text-[#eef1f6]'
              }`}
            >
              HTML কোড
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={downloadStandaloneHtml}
            className="flex min-h-[38px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#eef1f6] px-3.5 text-xs font-semibold text-[#0e1014] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-[#3b82f6] sm:text-[13px]"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>HTML ডাউনলোড</span>
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6 sm:py-7">
        {/* Compact hero intro (quiet, unboxed, zero pills) */}
        {activeView === 'controller' && (
          <div className="flex flex-col justify-between gap-2 md:flex-row md:items-end">
            <div>
              <h1 className="text-[clamp(1.5rem,2.6vw,2.15rem)] font-bold leading-tight text-[#eef1f6]">
                ফোনকে Bluetooth টিভি মাউস হিসেবে ব্যবহার করুন
              </h1>
              <p className="mt-1 text-sm text-[#9aa3b2]">
                ট্র্যাকপ্যাড, লেফট ও রাইট বাটন, স্ক্রল স্ট্রিপ এবং এয়ার মাউস — বাইরের কোনো environment ছাড়াই সম্পূর্ণ HTML-এ চলে।
              </p>
            </div>
            <div className="hidden items-center gap-2 text-xs text-[#9aa3b2] lg:flex">
              <span>একক ফাইল ডাউনলোড</span>
              <span aria-hidden="true">·</span>
              <span>BroadcastChannel লাইভ টেস্ট</span>
            </div>
          </div>
        )}

        {/* Mobile Segmented Switcher */}
        <div
          role="tablist"
          aria-label="ভিউ নির্বাচন"
          className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] bg-[#151921] p-1 md:hidden"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'controller'}
            onClick={() => setActiveView('controller')}
            className={`min-h-[40px] whitespace-nowrap rounded-lg text-xs font-semibold transition-colors ${
              activeView === 'controller'
                ? 'bg-[#232936] text-[#eef1f6]'
                : 'text-[#9aa3b2]'
            }`}
          >
            মাউস
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'tv'}
            onClick={() => setActiveView('tv')}
            className={`min-h-[40px] whitespace-nowrap rounded-lg text-xs font-semibold transition-colors ${
              activeView === 'tv'
                ? 'bg-[#232936] text-[#eef1f6]'
                : 'text-[#9aa3b2]'
            }`}
          >
            টিভি স্ক্রিন
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'html'}
            onClick={() => setActiveView('html')}
            className={`min-h-[40px] whitespace-nowrap rounded-lg text-xs font-semibold transition-colors ${
              activeView === 'html'
                ? 'bg-[#232936] text-[#eef1f6]'
                : 'text-[#9aa3b2]'
            }`}
          >
            HTML কোড
          </button>
        </div>

        {/* Active View Content */}
        {activeView === 'html' ? (
          <HtmlExportPanel />
        ) : activeView === 'tv' ? (
          <TvScreenPreview
            cursorX={cursor.x}
            cursorY={cursor.y}
            scrollOffset={scrollOffset}
            lastPacketHex={lastPacketHex}
            lastAction={lastAction}
            ripples={ripples}
            clickSignal={clickSignal}
            onActionLog={setLastAction}
            onCenterCursor={() => handleCenterCursor()}
            onDirectMove={(x, y) => setCursor({ x, y })}
            fullscreenMode
            onToggleFullscreen={() => setActiveView('controller')}
          />
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
            <div className="lg:col-span-5">
              <PhoneMouseController
                btState={btState}
                onToggleBluetooth={handleToggleBluetooth}
                onMove={(dx, dy) => applyMove(dx, dy)}
                onClick={(btn, act) => applyClick(btn, act)}
                onScroll={(delta) => applyScroll(delta)}
                onCenterCursor={() => handleCenterCursor()}
                sensitivity={sensitivity}
                onSensitivityChange={setSensitivity}
                soundEnabled={soundEnabled}
                onToggleSound={() => setSoundEnabled((v) => !v)}
                hapticsEnabled={hapticsEnabled}
                onToggleHaptics={() => setHapticsEnabled((v) => !v)}
                airMouseEnabled={airMouseEnabled}
                airMouseError={airMouseError}
                onToggleAirMouse={handleToggleAirMouse}
              />
            </div>

            <div className="hidden md:block lg:col-span-7">
              <TvScreenPreview
                cursorX={cursor.x}
                cursorY={cursor.y}
                scrollOffset={scrollOffset}
                lastPacketHex={lastPacketHex}
                lastAction={lastAction}
                ripples={ripples}
                clickSignal={clickSignal}
                onActionLog={setLastAction}
                onCenterCursor={() => handleCenterCursor()}
                onToggleFullscreen={() => setActiveView('tv')}
              />
            </div>
          </div>
        )}

        {/* Quiet technical honesty note at bottom of controller view */}
        {activeView === 'controller' && (
          <footer className="mt-1 flex flex-col justify-between gap-3 border-t border-white/[0.07] pt-4 text-xs leading-relaxed text-[#9aa3b2] sm:flex-row sm:items-center">
            <p className="max-w-3xl">
              <span className="font-semibold text-[#cfd6e2]">বাস্তব তথ্য:</span> সাধারণ ব্রাউজার সরাসরি টিভিতে হার্ডওয়্যার Bluetooth HID মাউস হিসেবে যুক্ত হতে পারে না; Chrome/Edge-এর Web Bluetooth দিয়ে compatible BLE রিসিভারে ৪-বাইট মাউস প্যাকেট পাঠানো যায়। সরাসরি HTML ফাইল পেতে উপরের “HTML ডাউনলোড” বাটনে ক্লিক করুন।
            </p>
            <button
              type="button"
              onClick={() => setActiveView('html')}
              className="shrink-0 self-start whitespace-nowrap font-medium text-[#93c5fd] underline-offset-4 hover:underline sm:self-auto"
            >
              সম্পূর্ণ HTML কোড দেখুন
            </button>
          </footer>
        )}
      </main>
    </div>
  );
}
