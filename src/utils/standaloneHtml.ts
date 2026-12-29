/**
 * Generates a completely self-contained, single-file pure HTML version of Phone Mouse.
 * Zero external libraries, zero server, zero build step required.
 */
export function buildStandaloneHtml(): string {
  return `<!DOCTYPE html>
<html lang="bn">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>ফোন মাউস — Bluetooth TV Mouse</title>
  <style>
    :root {
      --bg: #0e1014;
      --surface: #151921;
      --surface-raised: #1d222c;
      --pad: #11151b;
      --line: rgba(255, 255, 255, 0.09);
      --ink: #eef1f6;
      --muted: #9aa3b2;
      --accent: #3b82f6;
      --accent-hover: #2563eb;
      --ok: #22c55e;
      --warn: #f59e0b;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    html, body {
      height: 100%;
      background: var(--bg);
      color: var(--ink);
      font-family: system-ui, -apple-system, "Segoe UI", "Noto Sans Bengali", sans-serif;
      overscroll-behavior: none;
    }
    .app {
      max-width: 1200px;
      margin: 0 auto;
      min-height: 100%;
      display: flex;
      flex-direction: column;
      padding: 12px 16px 20px;
      gap: 14px;
    }
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--line);
      flex-wrap: wrap;
    }
    .brand {
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.01em;
    }
    .status-text {
      font-size: 13px;
      color: var(--muted);
    }
    .btn {
      background: var(--surface-raised);
      color: var(--ink);
      border: 1px solid var(--line);
      padding: 10px 16px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      min-height: 44px;
      transition: background 140ms ease, transform 80ms ease;
    }
    .btn:active { transform: scale(0.97); }
    .btn-primary {
      background: var(--accent);
      border-color: transparent;
      color: #fff;
    }
    .btn-primary:hover { background: var(--accent-hover); }
    .btn-active {
      background: #1d3557;
      border-color: var(--accent);
      color: #93c5fd;
    }
    .tabs {
      display: flex;
      gap: 6px;
      background: var(--surface);
      padding: 4px;
      border-radius: 12px;
      border: 1px solid var(--line);
    }
    .tab {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--muted);
      font-size: 14px;
      font-weight: 600;
      min-height: 40px;
      border-radius: 8px;
      cursor: pointer;
    }
    .tab.active {
      background: var(--surface-raised);
      color: var(--ink);
    }
    .workspace {
      display: grid;
      grid-template-columns: 1fr;
      gap: 16px;
      flex: 1;
    }
    @media (min-width: 960px) {
      .workspace {
        grid-template-columns: 420px 1fr;
        align-items: start;
      }
      .mobile-tabs { display: none; }
    }
    .panel {
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 20px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .toolbar {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .toolbar .btn { flex: 1; min-width: 120px; font-size: 13px; padding: 8px 12px; }
    .pad-row {
      display: grid;
      grid-template-columns: 1fr 44px;
      gap: 10px;
    }
    .trackpad {
      height: 300px;
      background-color: var(--pad);
      background-image: radial-gradient(circle at 1px 1px, rgba(255,255,255,0.08) 1px, transparent 0);
      background-size: 20px 20px;
      border: 1px solid var(--line);
      border-radius: 16px;
      touch-action: none;
      user-select: none;
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      color: rgba(255,255,255,0.28);
      font-size: 14px;
      text-align: center;
      padding: 16px;
    }
    .trackpad.touching {
      border-color: rgba(59, 130, 246, 0.55);
      box-shadow: inset 0 0 0 1px rgba(59, 130, 246, 0.25);
    }
    .scroll-strip {
      background: var(--pad);
      border: 1px solid var(--line);
      border-radius: 16px;
      touch-action: none;
      user-select: none;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      color: var(--muted);
      font-size: 11px;
    }
    .scroll-strip span { writing-mode: vertical-rl; transform: rotate(180deg); letter-spacing: 0.08em; }
    .mouse-buttons {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }
    .mouse-btn {
      height: 76px;
      background: var(--surface-raised);
      border: 1px solid var(--line);
      border-radius: 16px;
      color: var(--ink);
      font-size: 16px;
      font-weight: 700;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      touch-action: manipulation;
      user-select: none;
      cursor: pointer;
    }
    .mouse-btn small { font-size: 11px; font-weight: 400; color: var(--muted); }
    .mouse-btn.pressed, .mouse-btn:active {
      background: rgba(59, 130, 246, 0.22);
      border-color: var(--accent);
      transform: translateY(1px);
    }
    .slider-row {
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 13px;
      color: var(--muted);
    }
    .slider-row input { flex: 1; accent-color: var(--accent); }
    .tv-frame {
      position: relative;
      aspect-ratio: 16 / 9;
      background: #0b0e14;
      border: 2px solid #262c38;
      border-radius: 16px;
      overflow: hidden;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .tv-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
      color: var(--muted);
    }
    .tv-tiles {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      flex: 1;
    }
    .tv-tile {
      background: #161b25;
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 12px;
      padding: 14px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      transition: border-color 140ms, background 140ms, transform 120ms;
    }
    .tv-tile.hovered {
      border-color: var(--accent);
      background: #1b2434;
      transform: scale(1.02);
    }
    .tv-tile.selected {
      background: #1f2e48;
      border-color: #60a5fa;
    }
    .tv-tile strong { font-size: 15px; }
    .tv-tile span { font-size: 12px; color: var(--muted); }
    .cursor {
      position: absolute;
      width: 24px;
      height: 24px;
      pointer-events: none;
      transform: translate(-2px, -2px);
      z-index: 20;
      filter: drop-shadow(0 2px 6px rgba(0,0,0,0.65));
    }
    .ctx-menu {
      position: absolute;
      z-index: 30;
      min-width: 150px;
      background: #1a1f29;
      border: 1px solid rgba(255,255,255,0.16);
      border-radius: 10px;
      padding: 6px;
      display: none;
      flex-direction: column;
      gap: 2px;
      box-shadow: 0 12px 28px rgba(0,0,0,0.5);
    }
    .ctx-menu.open { display: flex; }
    .ctx-item {
      padding: 8px 10px;
      font-size: 13px;
      border-radius: 6px;
      color: var(--ink);
    }
    .ctx-item.hovered { background: var(--accent); color: #fff; }
    .metrics {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      font-family: ui-monospace, SFMono-Regular, monospace;
      font-size: 12px;
      color: var(--muted);
    }
    .notice {
      font-size: 13px;
      line-height: 1.6;
      color: var(--muted);
      background: rgba(255,255,255,0.03);
      border: 1px solid var(--line);
      border-radius: 12px;
      padding: 12px 14px;
    }
    .hidden-mobile { display: none; }
    @media (min-width: 960px) {
      .hidden-mobile { display: flex; }
    }
  </style>
</head>
<body>
  <div class="app">
    <header>
      <div>
        <div class="brand">ফোন মাউস</div>
        <div class="status-text" id="btStatus">ব্লুটুথ: ডিসকানেক্টেড · লোকাল প্রিভিউ চালু</div>
      </div>
      <button class="btn btn-primary" id="btConnectBtn">ব্লুটুথ কানেক্ট করুন</button>
    </header>

    <div class="tabs mobile-tabs">
      <button class="tab active" id="tabMouse">মাউস</button>
      <button class="tab" id="tabTv">টিভি স্ক্রিন</button>
    </div>

    <div class="workspace">
      <section class="panel" id="mousePanel">
        <div class="toolbar">
          <button class="btn" id="airBtn">এয়ার মাউস: বন্ধ</button>
          <button class="btn" id="soundBtn">সাউন্ড: চালু</button>
        </div>

        <div class="pad-row">
          <div class="trackpad" id="trackpad">
            <div>
              আঙুল ঘোরান → কার্সর নড়বে<br />
              ১ আঙুল ট্যাপ → লেফট ক্লিক · ২ আঙুল ট্যাপ → রাইট ক্লিক
            </div>
          </div>
          <div class="scroll-strip" id="scrollStrip">
            <span>স্ক্রল</span>
          </div>
        </div>

        <div class="mouse-buttons">
          <button class="mouse-btn" id="leftBtn">
            লেফট ক্লিক
            <small>Select / Open</small>
          </button>
          <button class="mouse-btn" id="rightBtn">
            রাইট ক্লিক
            <small>Menu / Options</small>
          </button>
        </div>

        <div class="slider-row">
          <label for="sensitivity">গতি</label>
          <input type="range" id="sensitivity" min="0.6" max="3.0" step="0.1" value="1.6" />
          <span id="sensVal">1.6x</span>
        </div>
      </section>

      <section class="panel hidden-mobile" id="tvPanel">
        <div class="tv-frame" id="tvFrame">
          <div class="tv-top">
            <span>স্মার্ট টিভি স্ক্রিন প্রিভিউ</span>
            <span id="tvActionLog">অপেক্ষায়...</span>
          </div>
          <div class="tv-tiles" id="tvTiles">
            <div class="tv-tile" data-name="ভিডিও অ্যাপ"><strong>ভিডিও</strong><span>মিডিয়া প্লেয়ার</span></div>
            <div class="tv-tile" data-name="ওয়েব ব্রাউজার"><strong>ব্রাউজার</strong><span>ইন্টারনেট সার্ফ</span></div>
            <div class="tv-tile" data-name="ফটো গ্যালারি"><strong>গ্যালারি</strong><span>ছবি ও অ্যালবাম</span></div>
            <div class="tv-tile" data-name="মিউজিক"><strong>মিউজিক</strong><span>অডিও প্লেব্যাক</span></div>
            <div class="tv-tile" data-name="সেটিংস"><strong>সেটিংস</strong><span>টিভি কনফিগ</span></div>
            <div class="tv-tile" data-name="স্ক্রিন মিরর"><strong>কাস্ট</strong><span>ওয়্যারলেস ডিসপ্লে</span></div>
          </div>
          <div class="ctx-menu" id="ctxMenu">
            <div class="ctx-item" data-cmd="ওপেন করা হয়েছে">ওপেন করুন</div>
            <div class="ctx-item" data-cmd="রিফ্রেশ করা হয়েছে">রিফ্রেশ</div>
            <div class="ctx-item" data-cmd="কার্সর সেন্টারে নেওয়া হয়েছে">সেন্টার কার্সর</div>
          </div>
          <svg class="cursor" id="cursor" viewBox="0 0 24 24" fill="none">
            <path d="M4 2L20 11L12.5 13L9.5 21L4 2Z" fill="#ffffff" stroke="#0e1014" stroke-width="1.8" stroke-linejoin="round"/>
          </svg>
        </div>

        <div class="metrics">
          <span id="posMetric">X: 50%  Y: 50%</span>
          <span id="pktMetric">Packet: 00 00 00 00</span>
          <span id="scrollMetric">Scroll: 0</span>
        </div>

        <div class="notice">
          <strong>গুরুত্বপূর্ণ তথ্য:</strong> সাধারণ ব্রাউজার (Web Bluetooth) সরাসরি টিভিতে হার্ডওয়্যার Bluetooth HID মাউস হিসেবে যুক্ত হতে পারে না — নিরাপত্তার কারণে ব্রাউজার শুধু GATT BLE ডিভাইসে কানেক্ট করে। Android Chrome বা Desktop Chrome/Edge-এ উপরের বাটন দিয়ে compatible BLE রিসিভারে কানেক্ট করা যাবে, এবং একই HTML ফাইল দুটি ট্যাবে খুলে সাথে সাথে BroadcastChannel দিয়ে লাইভ টেস্ট করতে পারবেন।
        </div>
      </section>
    </div>
  </div>

  <script>
    (function () {
      const btConnectBtn = document.getElementById('btConnectBtn');
      const btStatus = document.getElementById('btStatus');
      const trackpad = document.getElementById('trackpad');
      const scrollStrip = document.getElementById('scrollStrip');
      const leftBtn = document.getElementById('leftBtn');
      const rightBtn = document.getElementById('rightBtn');
      const airBtn = document.getElementById('airBtn');
      const soundBtn = document.getElementById('soundBtn');
      const sensInput = document.getElementById('sensitivity');
      const sensVal = document.getElementById('sensVal');
      const tvFrame = document.getElementById('tvFrame');
      const cursorEl = document.getElementById('cursor');
      const ctxMenu = document.getElementById('ctxMenu');
      const tvActionLog = document.getElementById('tvActionLog');
      const posMetric = document.getElementById('posMetric');
      const pktMetric = document.getElementById('pktMetric');
      const scrollMetric = document.getElementById('scrollMetric');
      const tiles = Array.from(document.querySelectorAll('.tv-tile'));
      const ctxItems = Array.from(document.querySelectorAll('.ctx-item'));
      const tabMouse = document.getElementById('tabMouse');
      const tabTv = document.getElementById('tabTv');
      const mousePanel = document.getElementById('mousePanel');
      const tvPanel = document.getElementById('tvPanel');

      let cx = 50, cy = 50, totalScroll = 0;
      let sensitivity = 1.6;
      let soundOn = true;
      let airOn = false;
      let btDevice = null, btChar = null;
      let audioCtx = null;
      const bc = ('BroadcastChannel' in window) ? new BroadcastChannel('phone-mouse-tv-channel') : null;

      function playClick(type) {
        if (!soundOn) return;
        try {
          if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
          const o = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          o.type = 'triangle';
          o.frequency.setValueAtTime(type === 'left' ? 760 : 520, audioCtx.currentTime);
          o.frequency.exponentialRampToValueAtTime(160, audioCtx.currentTime + 0.028);
          g.gain.setValueAtTime(0.1, audioCtx.currentTime);
          g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.032);
          o.connect(g); g.connect(audioCtx.destination);
          o.start(); o.stop(audioCtx.currentTime + 0.035);
        } catch (e) {}
      }

      function hexPacket(btn, dx, dy, wheel) {
        const c = (n) => Math.max(-127, Math.min(127, Math.round(n)));
        const arr = new Uint8Array([btn & 7, c(dx) & 255, c(dy) & 255, c(wheel) & 255]);
        pktMetric.textContent = 'Packet: ' + Array.from(arr).map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
        if (btChar && btDevice && btDevice.gatt && btDevice.gatt.connected) {
          const data = new Int8Array([btn & 7, c(dx), c(dy), c(wheel)]);
          const fn = btChar.properties.writeWithoutResponse && btChar.writeValueWithoutResponse
            ? btChar.writeValueWithoutResponse(data) : btChar.writeValue(data);
          fn.catch(() => {});
        }
      }

      function updateCursor() {
        cursorEl.style.left = cx + '%';
        cursorEl.style.top = cy + '%';
        posMetric.textContent = 'X: ' + Math.round(cx) + '%  Y: ' + Math.round(cy) + '%';
        const frameRect = tvFrame.getBoundingClientRect();
        const absX = frameRect.left + (cx / 100) * frameRect.width;
        const absY = frameRect.top + (cy / 100) * frameRect.height;

        tiles.forEach(t => {
          const r = t.getBoundingClientRect();
          const hit = absX >= r.left && absX <= r.right && absY >= r.top && absY <= r.bottom;
          t.classList.toggle('hovered', hit);
        });
        ctxItems.forEach(i => {
          const r = i.getBoundingClientRect();
          const hit = ctxMenu.classList.contains('open') && absX >= r.left && absX <= r.right && absY >= r.top && absY <= r.bottom;
          i.classList.toggle('hovered', hit);
        });
      }

      function moveBy(dx, dy, broadcast = true) {
        cx = Math.max(0, Math.min(100, cx + dx * 0.22));
        cy = Math.max(0, Math.min(100, cy + dy * 0.34));
        updateCursor();
        hexPacket(0, dx, dy, 0);
        if (broadcast && bc) bc.postMessage({ type: 'move', dx, dy });
      }

      function triggerClick(which, broadcast = true) {
        playClick(which);
        if (navigator.vibrate) try { navigator.vibrate(which === 'left' ? 12 : 20); } catch (e) {}
        hexPacket(which === 'left' ? 1 : 2, 0, 0, 0);
        if (broadcast && bc) bc.postMessage({ type: 'click', button: which, action: 'click' });

        if (which === 'right') {
          ctxMenu.style.left = Math.min(cx, 72) + '%';
          ctxMenu.style.top = Math.min(cy, 62) + '%';
          ctxMenu.classList.add('open');
          tvActionLog.textContent = 'রাইট ক্লিক মেনু খোলা হয়েছে';
          updateCursor();
          return;
        }

        if (ctxMenu.classList.contains('open')) {
          const activeItem = ctxItems.find(i => i.classList.contains('hovered'));
          if (activeItem) {
            const cmd = activeItem.getAttribute('data-cmd');
            tvActionLog.textContent = cmd;
            if (cmd.indexOf('সেন্টার') !== -1) { cx = 50; cy = 50; }
          }
          ctxMenu.classList.remove('open');
          updateCursor();
          return;
        }

        const target = tiles.find(t => t.classList.contains('hovered'));
        if (target) {
          tiles.forEach(t => t.classList.remove('selected'));
          target.classList.add('selected');
          tvActionLog.textContent = 'নির্বাচিত: ' + target.getAttribute('data-name');
        } else {
          tvActionLog.textContent = 'লেফট ক্লিক';
        }
      }

      function scrollBy(delta, broadcast = true) {
        totalScroll += Math.round(delta);
        scrollMetric.textContent = 'Scroll: ' + totalScroll;
        tvActionLog.textContent = 'স্ক্রল: ' + (delta > 0 ? 'নিচে' : 'উপরে');
        hexPacket(0, 0, 0, Math.sign(delta) * 2);
        if (broadcast && bc) bc.postMessage({ type: 'scroll', deltaY: delta });
      }

      if (bc) {
        bc.onmessage = (e) => {
          const msg = e.data;
          if (!msg) return;
          if (msg.type === 'move') moveBy(msg.dx, msg.dy, false);
          if (msg.type === 'click') triggerClick(msg.button, false);
          if (msg.type === 'scroll') scrollBy(msg.deltaY, false);
        };
      }

      // Trackpad touch + pointer handling
      let lastTouch = null, touchStartTime = 0, touchMoved = false, maxTouches = 0;
      trackpad.addEventListener('touchstart', (e) => {
        e.preventDefault();
        trackpad.classList.add('touching');
        maxTouches = Math.max(maxTouches, e.touches.length);
        if (e.touches.length === 1) {
          lastTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          touchStartTime = Date.now();
          touchMoved = false;
        } else if (e.touches.length === 2) {
          lastTouch = { x: e.touches[0].clientX, y: (e.touches[0].clientY + e.touches[1].clientY) / 2 };
        }
      }, { passive: false });

      trackpad.addEventListener('touchmove', (e) => {
        e.preventDefault();
        if (!lastTouch) return;
        if (e.touches.length === 1) {
          const dx = (e.touches[0].clientX - lastTouch.x) * sensitivity;
          const dy = (e.touches[0].clientY - lastTouch.y) * sensitivity;
          if (Math.abs(dx) + Math.abs(dy) > 1.5) touchMoved = true;
          lastTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          moveBy(dx, dy);
        } else if (e.touches.length === 2) {
          const avgY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
          const dy = avgY - lastTouch.y;
          if (Math.abs(dy) > 2) touchMoved = true;
          lastTouch = { x: e.touches[0].clientX, y: avgY };
          scrollBy(-dy);
        }
      }, { passive: false });

      trackpad.addEventListener('touchend', (e) => {
        e.preventDefault();
        if (e.touches.length === 0) {
          trackpad.classList.remove('touching');
          if (!touchMoved && Date.now() - touchStartTime < 260) {
            triggerClick(maxTouches >= 2 ? 'right' : 'left');
          }
          lastTouch = null;
          maxTouches = 0;
        }
      }, { passive: false });

      // Desktop mouse drag inside trackpad
      let mouseDown = false, lastMouse = null;
      trackpad.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') return;
        mouseDown = true;
        trackpad.classList.add('touching');
        lastMouse = { x: e.clientX, y: e.clientY };
        trackpad.setPointerCapture(e.pointerId);
      });
      trackpad.addEventListener('pointermove', (e) => {
        if (!mouseDown || !lastMouse || e.pointerType === 'touch') return;
        const dx = (e.clientX - lastMouse.x) * sensitivity;
        const dy = (e.clientY - lastMouse.y) * sensitivity;
        lastMouse = { x: e.clientX, y: e.clientY };
        moveBy(dx, dy);
      });
      trackpad.addEventListener('pointerup', (e) => {
        if (e.pointerType === 'touch') return;
        mouseDown = false;
        lastMouse = null;
        trackpad.classList.remove('touching');
      });

      // Scroll strip
      let scrollY = null;
      scrollStrip.addEventListener('pointerdown', (e) => {
        scrollY = e.clientY;
        scrollStrip.setPointerCapture(e.pointerId);
      });
      scrollStrip.addEventListener('pointermove', (e) => {
        if (scrollY === null) return;
        const dy = e.clientY - scrollY;
        scrollY = e.clientY;
        if (Math.abs(dy) > 1) scrollBy(dy * 1.4);
      });
      scrollStrip.addEventListener('pointerup', () => { scrollY = null; });

      // Physical Left & Right Buttons
      leftBtn.addEventListener('click', () => triggerClick('left'));
      rightBtn.addEventListener('click', () => triggerClick('right'));
      rightBtn.addEventListener('contextmenu', (e) => e.preventDefault());

      // Sensitivity & Sound
      sensInput.addEventListener('input', () => {
        sensitivity = parseFloat(sensInput.value);
        sensVal.textContent = sensitivity.toFixed(1) + 'x';
      });
      soundBtn.addEventListener('click', () => {
        soundOn = !soundOn;
        soundBtn.textContent = 'সাউন্ড: ' + (soundOn ? 'চালু' : 'বন্ধ');
      });

      // Air Mouse (DeviceOrientation)
      let lastBeta = null, lastGamma = null;
      function onOrient(e) {
        if (e.beta == null || e.gamma == null) return;
        if (lastBeta !== null && lastGamma !== null) {
          const dx = (e.gamma - lastGamma) * 1.8 * sensitivity;
          const dy = -(e.beta - lastBeta) * 1.8 * sensitivity;
          if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) moveBy(dx, dy);
        }
        lastBeta = e.beta; lastGamma = e.gamma;
      }
      airBtn.addEventListener('click', async () => {
        if (!airOn) {
          if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
            try {
              const res = await DeviceOrientationEvent.requestPermission();
              if (res !== 'granted') return;
            } catch (e) { return; }
          }
          lastBeta = null; lastGamma = null;
          window.addEventListener('deviceorientation', onOrient);
          airOn = true;
          airBtn.classList.add('btn-active');
          airBtn.textContent = 'এয়ার মাউস: চালু';
        } else {
          window.removeEventListener('deviceorientation', onOrient);
          airOn = false;
          airBtn.classList.remove('btn-active');
          airBtn.textContent = 'এয়ার মাউস: বন্ধ';
        }
      });

      // Real Web Bluetooth Connect
      btConnectBtn.addEventListener('click', async () => {
        if (btDevice && btDevice.gatt && btDevice.gatt.connected) {
          btDevice.gatt.disconnect();
          btDevice = null; btChar = null;
          btStatus.textContent = 'ব্লুটুথ: ডিসকানেক্টেড';
          btConnectBtn.textContent = 'ব্লুটুথ কানেক্ট করুন';
          return;
        }
        if (!navigator.bluetooth) {
          btStatus.textContent = 'এই ব্রাউজারটি Web Bluetooth সাপোর্ট করে না (Chrome/Edge ব্যবহার করুন)';
          return;
        }
        try {
          btStatus.textContent = 'ব্লুটুথ ডিভাইস খোঁজা হচ্ছে...';
          btDevice = await navigator.bluetooth.requestDevice({
            acceptAllDevices: true,
            optionalServices: ['0000ffe0-0000-1000-8000-00805f9b34fb', '6e400001-b5a3-f393-e0a9-e50e24dcca9e', '00001812-0000-1000-8000-00805f9b34fb']
          });
          const server = await btDevice.gatt.connect();
          btChar = null;
          try {
            const svcs = await server.getPrimaryServices();
            for (const s of svcs) {
              const chars = await s.getCharacteristics();
              const w = chars.find(c => c.properties.writeWithoutResponse || c.properties.write);
              if (w) { btChar = w; break; }
            }
          } catch (e) {}
          btDevice.addEventListener('gattserverdisconnected', () => {
            btStatus.textContent = 'ব্লুটুথ: ডিসকানেক্টেড';
            btConnectBtn.textContent = 'ব্লুটুথ কানেক্ট করুন';
            btChar = null;
          });
          btStatus.textContent = 'কানেক্টেড: ' + (btDevice.name || 'Bluetooth ডিভাইস');
          btConnectBtn.textContent = 'ডিসকানেক্ট করুন';
        } catch (err) {
          btStatus.textContent = 'কানেক্ট বাতিল বা ব্যর্থ হয়েছে';
        }
      });

      // Mobile Tabs
      tabMouse.addEventListener('click', () => {
        tabMouse.classList.add('active'); tabTv.classList.remove('active');
        mousePanel.classList.remove('hidden-mobile');
        tvPanel.classList.add('hidden-mobile');
      });
      tabTv.addEventListener('click', () => {
        tabTv.classList.add('active'); tabMouse.classList.remove('active');
        tvPanel.classList.remove('hidden-mobile');
        mousePanel.classList.add('hidden-mobile');
        updateCursor();
      });

      updateCursor();
    })();
  </script>
</body>
</html>`;
}

export function downloadStandaloneHtml(): void {
  const html = buildStandaloneHtml();
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'phone-mouse-tv.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
