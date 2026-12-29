export interface MouseReport {
  buttons: number; // bit 0 = left, bit 1 = right, bit 2 = middle
  dx: number;
  dy: number;
  wheel: number;
}

export interface BluetoothState {
  supported: boolean;
  connected: boolean;
  connecting: boolean;
  deviceName: string | null;
  serviceUuid: string | null;
  writable: boolean;
  error: string | null;
  packetsSent: number;
}

export type BroadcastPayload =
  | { type: 'move'; dx: number; dy: number }
  | { type: 'click'; button: 'left' | 'right' | 'middle'; action: 'down' | 'up' | 'click' | 'dblclick' }
  | { type: 'scroll'; deltaY: number }
  | { type: 'reset' }
  | { type: 'key'; key: string };

// Minimal Web Bluetooth typing so TS builds cleanly without extra @types packages
interface BluetoothRemoteGATTCharacteristicLike {
  uuid: string;
  properties: { write?: boolean; writeWithoutResponse?: boolean };
  writeValueWithoutResponse?: (value: BufferSource) => Promise<void>;
  writeValue?: (value: BufferSource) => Promise<void>;
}

interface BluetoothRemoteGATTServiceLike {
  uuid: string;
  getCharacteristics: () => Promise<BluetoothRemoteGATTCharacteristicLike[]>;
}

interface BluetoothRemoteGATTServerLike {
  connected: boolean;
  connect: () => Promise<BluetoothRemoteGATTServerLike>;
  disconnect: () => void;
  getPrimaryServices: () => Promise<BluetoothRemoteGATTServiceLike[]>;
  getPrimaryService: (uuid: string) => Promise<BluetoothRemoteGATTServiceLike>;
}

interface BluetoothDeviceLike {
  id: string;
  name?: string;
  gatt?: BluetoothRemoteGATTServerLike;
  addEventListener: (event: string, listener: () => void) => void;
}

interface NavigatorBluetoothLike {
  requestDevice: (options: {
    filters?: Array<{ services?: string[] }>;
    optionalServices?: string[];
    acceptAllDevices?: boolean;
  }) => Promise<BluetoothDeviceLike>;
}

// Custom mouse GATT UUID + standard HID & Nordic UART UUIDs for wide receiver compatibility
export const MOUSE_SERVICE_UUID = '0000ffe0-0000-1000-8000-00805f9b34fb';
export const MOUSE_CHAR_UUID = '0000ffe1-0000-1000-8000-00805f9b34fb';
export const HID_SERVICE_UUID = 0x1812;
export const NORDIC_UART_SERVICE_UUID = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
export const CHANNEL_NAME = 'phone-mouse-tv-channel';

export function isWebBluetoothSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean((navigator as Navigator & { bluetooth?: NavigatorBluetoothLike }).bluetooth);
}

export function clampByte(val: number): number {
  const n = Math.round(val);
  if (n > 127) return 127;
  if (n < -127) return -127;
  return n;
}

/**
 * Encodes a 4-byte HID-compatible relative mouse report:
 * Byte 0: button bitmask (1 = left, 2 = right, 4 = middle)
 * Byte 1: signed delta X (-127..127)
 * Byte 2: signed delta Y (-127..127)
 * Byte 3: signed scroll wheel (-127..127)
 */
export function encodeMousePacket(report: MouseReport): Int8Array<ArrayBuffer> {
  const arr = new Int8Array(new ArrayBuffer(4));
  arr[0] = report.buttons & 0x07;
  arr[1] = clampByte(report.dx);
  arr[2] = clampByte(report.dy);
  arr[3] = clampByte(report.wheel);
  return arr;
}

export function formatPacketHex(packet: Int8Array): string {
  return Array.from(new Uint8Array(packet.buffer))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
}

export class BleMouseClient {
  private device: BluetoothDeviceLike | null = null;
  private characteristic: BluetoothRemoteGATTCharacteristicLike | null = null;
  private onDisconnectCb: (() => void) | null = null;
  private writeChain: Promise<void> = Promise.resolve();
  private lastWriteTime = 0;

  async connect(onDisconnect?: () => void): Promise<{
    deviceName: string;
    serviceUuid: string | null;
    writable: boolean;
  }> {
    if (!isWebBluetoothSupported()) {
      throw new Error('এই ব্রাউজারটি Web Bluetooth সাপোর্ট করে না। Android Chrome বা Desktop Chrome/Edge ব্যবহার করুন।');
    }

    this.onDisconnectCb = onDisconnect ?? null;
    const bt = (navigator as Navigator & { bluetooth: NavigatorBluetoothLike }).bluetooth;

    // acceptAllDevices allows discovering Smart TVs, ESP32/BLE receivers, and dongles
    const device = await bt.requestDevice({
      acceptAllDevices: true,
      optionalServices: [
        MOUSE_SERVICE_UUID,
        NORDIC_UART_SERVICE_UUID,
        '00001812-0000-1000-8000-00805f9b34fb',
        '00001800-0000-1000-8000-00805f9b34fb',
        '0000180f-0000-1000-8000-00805f9b34fb',
        '0000180a-0000-1000-8000-00805f9b34fb',
      ],
    });

    if (!device.gatt) {
      throw new Error('নির্বাচিত ডিভাইসে GATT সার্ভার পাওয়া যায়নি।');
    }

    device.addEventListener('gattserverdisconnected', () => {
      this.characteristic = null;
      this.device = null;
      this.onDisconnectCb?.();
    });

    const server = await device.gatt.connect();
    this.device = device;

    let foundChar: BluetoothRemoteGATTCharacteristicLike | null = null;
    let foundServiceUuid: string | null = null;

    // Attempt to locate a writable characteristic on common services
    try {
      const services = await server.getPrimaryServices();
      for (const service of services) {
        const chars = await service.getCharacteristics();
        const writable = chars.find(
          (c) => c.properties.writeWithoutResponse || c.properties.write
        );
        if (writable) {
          foundChar = writable;
          foundServiceUuid = service.uuid;
          break;
        }
      }
    } catch {
      // Some TVs only advertise protected services; keep GATT link open without failing
    }

    this.characteristic = foundChar;
    return {
      deviceName: device.name || 'Bluetooth ডিভাইস',
      serviceUuid: foundServiceUuid,
      writable: Boolean(foundChar),
    };
  }

  disconnect(): void {
    try {
      if (this.device?.gatt?.connected) {
        this.device.gatt.disconnect();
      }
    } finally {
      this.device = null;
      this.characteristic = null;
    }
  }

  sendReport(report: MouseReport): boolean {
    if (!this.characteristic || !this.device?.gatt?.connected) {
      return false;
    }

    // Throttle pure move packets slightly (~60Hz) to keep BLE link responsive
    const now = performance.now();
    if (report.buttons === 0 && report.wheel === 0 && now - this.lastWriteTime < 16) {
      return false;
    }
    this.lastWriteTime = now;

    const char = this.characteristic;
    const payload = encodeMousePacket(report);
    this.writeChain = this.writeChain
      .then(async () => {
        if (char.properties.writeWithoutResponse && char.writeValueWithoutResponse) {
          await char.writeValueWithoutResponse(payload);
        } else if (char.writeValue) {
          await char.writeValue(payload);
        }
      })
      .catch(() => {
        // Ignore transient GATT busy errors during rapid movement
      });

    return true;
  }
}

// Synthetic crisp mechanical micro-switch sound using Web Audio API (zero external audio files)
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playClickSound(button: 'left' | 'right' | 'middle' | 'scroll'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  const freq =
    button === 'left' ? 760 :
    button === 'right' ? 540 :
    button === 'middle' ? 640 :
    420;

  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.028);

  gain.gain.setValueAtTime(button === 'scroll' ? 0.04 : 0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.035);
}

export function triggerHaptic(pattern: number | number[] = 12): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Haptics unavailable on desktop/iOS
    }
  }
}
