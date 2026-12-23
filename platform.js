// ShiftUp Platform Layer — Pure SHA-256 + Salted Device Fingerprint + Server REST & WebSocket Client
window.SU_PLATFORM = (() => {
  const INGAME_ADMIN_SALT = 'SHIFTUP_ADMIN_SALT_v2::';
  const INGAME_ADMIN_HASH = 'e2eb28bb202f764a2c67b54ce00d27439661ef10ad20fb877a22f180586bc23d';
  const DEVICE_FP_SALT    = 'SHIFTUP_DEVICE_FP_SALT_v1::OpenCode27::';

  const K = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    const s = unescape(encodeURIComponent(str));
    const arr = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i);
    return arr;
  }

  function sha256(str) {
    const src = utf8Bytes(str);
    const bitLen = src.length * 8;
    const padLen = ((src.length + 9 + 63) >> 6) << 6;
    const b = new Uint8Array(padLen);
    b.set(src);
    b[src.length] = 0x80;
    const view = new DataView(b.buffer);
    view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(padLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let i = 0; i < padLen; i += 64) {
      for (let j = 0; j < 16; j++) w[j] = view.getUint32(i + j * 4, false);
      for (let j = 16; j < 64; j++) {
        const w15 = w[j - 15], w2 = w[j - 2];
        const s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
        const s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
        w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
      }
      let a = h0, bb = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let j = 0; j < 64; j++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & bb) ^ (a & c) ^ (bb & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = bb; bb = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + bb) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map(x => x.toString(16).padStart(8, '0')).join('');
  }

  function constEq(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  function generateSalt() {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const a = new Uint8Array(16);
      crypto.getRandomValues(a);
      return Array.from(a).map(x => x.toString(16).padStart(2, '0')).join('');
    }
    return Array.from({ length: 16 }, () => Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join('');
  }

  function hashUserPassword(pass, salt) {
    return sha256(`${salt}::${pass}`);
  }

  function verifyAdminLocal(pass) {
    return constEq(sha256(INGAME_ADMIN_SALT + String(pass || '').trim()), INGAME_ADMIN_HASH);
  }

  function generateLocalPlayerId(existingIds = []) {
    const used = new Set(existingIds.map(String));
    const ranges = [[1000, 9999], [10000, 99999], [100000, 999999], [1000000, 9999999]];
    for (let i = 0; i < 40; i++) {
      const [lo, hi] = ranges[Math.floor(Math.random() * ranges.length)];
      const id = Math.floor(lo + Math.random() * (hi - lo + 1));
      if (!used.has(String(id))) return id;
    }
    return Math.floor(1000000 + Math.random() * 8999999);
  }

  let cachedDeviceHash = null;
  function getDeviceFingerprintHash() {
    if (cachedDeviceHash) return cachedDeviceHash;
    try {
      if (window.AndroidBridge && window.AndroidBridge.getDeviceHash) {
        const h = window.AndroidBridge.getDeviceHash();
        if (h && h.length >= 32) { cachedDeviceHash = h; return h; }
      }
    } catch (e) {}

    let canvasSig = '';
    try {
      const cv = document.createElement('canvas');
      cv.width = 200; cv.height = 40;
      const c = cv.getContext('2d');
      c.textBaseline = 'top'; c.font = '14px Arial';
      c.fillStyle = '#5B4BFF'; c.fillRect(10, 4, 90, 22);
      c.fillStyle = '#10E5A8'; c.fillText('ShiftUp-FP-v1', 12, 8);
      canvasSig = cv.toDataURL().slice(-64);
    } catch (e) {}

    let glSig = '';
    try {
      const cv2 = document.createElement('canvas');
      const gl = cv2.getContext('webgl') || cv2.getContext('experimental-webgl');
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        glSig = dbg ? (gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) + '|' + gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
      }
    } catch (e) {}

    let persistSeed = '';
    try {
      persistSeed = localStorage.getItem('su_dev_seed_v1') || '';
      if (!persistSeed) {
        persistSeed = generateSalt();
        localStorage.setItem('su_dev_seed_v1', persistSeed);
      }
    } catch (e) {}

    const rawParts = [
      screen.width, screen.height, screen.colorDepth, window.devicePixelRatio || 1,
      navigator.hardwareConcurrency || 0, navigator.maxTouchPoints || 0,
      navigator.platform || '', navigator.language || '',
      Intl.DateTimeFormat().resolvedOptions().timeZone || '',
      canvasSig, glSig, persistSeed
    ].join('||');

    cachedDeviceHash = sha256(DEVICE_FP_SALT + rawParts);
    return cachedDeviceHash;
  }

  const Net = {
    ws: null,
    wsUrl: '',
    httpBase: '',
    connected: false,
    hasOnlineData: false,
    reconnectTimer: null,
    pingTimer: null,
    retryMs: 2000,
    listeners: {},
    onlineTotal: 1,
    onlineByGame: {},
    leaderboard: [],
    chatMessages: [],
    weeklyInfo: { weeklyReward: 15000, nextResetAt: 0, lastWinner: null },

    on(evt, fn) {
      if (!this.listeners[evt]) this.listeners[evt] = new Set();
      this.listeners[evt].add(fn);
      return () => this.listeners[evt]?.delete(fn);
    },

    emit(evt, data) {
      const set = this.listeners[evt];
      if (set) set.forEach(fn => { try { fn(data); } catch (e) {} });
    },

    isConnected() {
      return this.connected && this.ws && this.ws.readyState === 1;
    },

    normalizeUrls(customUrl) {
      const raw = (customUrl || window.SHIFTUP_SERVER_URL || 'https://opencode27-shiftup-server.onrender.com').trim();
      let httpBase = '', wsUrl = '';
      if (raw) {
        const clean = raw.replace(/\/ws\/?$/, '').replace(/\/+$/, '');
        if (clean.startsWith('https://')) {
          httpBase = clean; wsUrl = clean.replace(/^https:/, 'wss:') + '/ws';
        } else if (clean.startsWith('http://')) {
          httpBase = clean; wsUrl = clean.replace(/^http:/, 'ws:') + '/ws';
        } else if (clean.startsWith('wss://')) {
          wsUrl = clean + '/ws'; httpBase = clean.replace(/^wss:/, 'https:');
        } else if (clean.startsWith('ws://')) {
          wsUrl = clean + '/ws'; httpBase = clean.replace(/^ws:/, 'http:');
        } else {
          httpBase = 'https://' + clean; wsUrl = 'wss://' + clean + '/ws';
        }
      } else {
        try {
          const loc = window.location;
          if ((loc.protocol === 'http:' || loc.protocol === 'https:') &&
              !loc.hostname.includes('github.io') &&
              !loc.hostname.includes('yandex')) {
            httpBase = `${loc.protocol}//${loc.host}`;
            wsUrl = `${loc.protocol === 'https:' ? 'wss:' : 'ws:'}//${loc.host}/ws`;
          }
        } catch (e) {}
      }
      return { httpBase, wsUrl };
    },

    async apiGet(path) {
      if (!this.httpBase) return null;
      try {
        const res = await fetch(this.httpBase + path, { method: 'GET' });
        return await res.json();
      } catch (e) {
        return null;
      }
    },

    async fetchLeaderboard() {
      const resp = await this.apiGet('/api/leaderboard');
      if (resp && resp.ok && Array.isArray(resp.list)) {
        this.leaderboard = resp.list;
        if (resp.weekly) this.weeklyInfo = resp.weekly;
        this.emit('leaderboard', this.leaderboard);
        return this.leaderboard;
      }
      return this.leaderboard;
    },

    async apiPost(path, body) {
      if (!this.httpBase) return null;
      try {
        const res = await fetch(this.httpBase + path, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });
        return await res.json();
      } catch (e) {
        return null;
      }
    },

    connect(customUrl) {
      const { httpBase, wsUrl } = this.normalizeUrls(customUrl);
      this.disconnect(false);
      this.httpBase = httpBase;
      if (!wsUrl) return;
      this.wsUrl = wsUrl;
      try {
        const sock = new WebSocket(wsUrl);
        this.ws = sock;
        sock.onopen = () => {
          this.connected = true;
          this.retryMs = 2000;
          clearInterval(this.pingTimer);
          this.pingTimer = setInterval(() => {
            if (this.isConnected()) this.send('ping', { ts: Date.now() });
          }, 25000);
          this.emit('status', true);
          this.send('hello', { ver: '1.0', deviceHash: getDeviceFingerprintHash() });
        };
        sock.onmessage = e => {
          try { this.handlePacket(JSON.parse(e.data)); } catch (err) {}
        };
        sock.onclose = () => {
          clearInterval(this.pingTimer);
          const was = this.connected;
          this.connected = false;
          if (was) this.emit('status', false);
          if (this.wsUrl) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = setTimeout(() => {
              this.retryMs = Math.min(15000, this.retryMs * 1.5);
              if (this.wsUrl) this.connect(this.httpBase);
            }, this.retryMs);
          }
        };
        sock.onerror = () => {};
      } catch (e) {}
    },

    disconnect(clearUrl = true) {
      clearTimeout(this.reconnectTimer);
      clearInterval(this.pingTimer);
      if (clearUrl) { this.wsUrl = ''; this.httpBase = ''; }
      this.connected = false;
      if (this.ws) {
        try { this.ws.onclose = null; this.ws.close(); } catch (e) {}
        this.ws = null;
      }
      this.emit('status', false);
    },

    send(type, payload = {}) {
      if (!this.isConnected()) return false;
      try { this.ws.send(JSON.stringify({ type, ...payload })); return true; } catch (e) { return false; }
    },

    handlePacket(msg) {
      if (!msg || !msg.type) return;
      switch (msg.type) {
        case 'pong':
          break;
        case 'welcome':
          this.hasOnlineData = true;
          this.onlineTotal = Math.max(1, Number(msg.online) || 1);
          this.onlineByGame = msg.byGame || {};
          this.leaderboard = msg.leaderboard || [];
          if (Array.isArray(msg.chatMessages)) this.chatMessages = msg.chatMessages;
          if (msg.weekly) this.weeklyInfo = msg.weekly;
          this.emit('welcome', msg);
          break;
        case 'online':
          this.hasOnlineData = true;
          this.onlineTotal = Math.max(1, Number(msg.online) || 1);
          this.onlineByGame = msg.byGame || {};
          this.emit('online', msg);
          break;
        case 'drop': this.emit('drop', msg); break;
        case 'leaderboard': this.leaderboard = msg.list || []; if (msg.weekly) this.weeklyInfo = msg.weekly; this.emit('leaderboard', this.leaderboard); break;
        case 'rocket_state': this.emit('rocket_state', msg); break;
        case 'arena_state': this.emit('arena_state', msg); break;
        case 'arena_payout': this.emit('arena_payout', msg); break;
        case 'banned': this.emit('banned', msg); break;
        case 'unbanned': this.emit('unbanned', msg); break;
        case 'account_deleted': this.emit('account_deleted', msg); break;
        case 'password_reset': this.emit('password_reset', msg); break;
        case 'account_patch': this.emit('account_patch', msg); break;
        case 'account_sync': this.emit('account_sync', msg); break;
        case 'ticket_update': this.emit('ticket_update', msg); break;
        case 'chat_message':
          if (msg.message) {
            if (!this.chatMessages.some(m => m.id === msg.message.id)) {
              this.chatMessages.push(msg.message);
              if (this.chatMessages.length > 80) this.chatMessages = this.chatMessages.slice(-80);
            }
            this.emit('chat_message', msg.message);
          }
          break;
        case 'chat_delete':
          this.chatMessages = this.chatMessages.filter(m => Number(m.id) !== Number(msg.id));
          this.emit('chat_delete', msg);
          break;
        case 'chat_cleared':
          this.chatMessages = [];
          this.emit('chat_cleared', msg);
          break;
        case 'chat_error':
          this.emit('chat_error', msg);
          break;
      }
    },

    async fetchChat() {
      const resp = await this.apiGet('/api/chat');
      if (resp && resp.ok && Array.isArray(resp.messages)) {
        this.chatMessages = resp.messages;
        this.emit('chat_history', this.chatMessages);
      }
      return this.chatMessages;
    },

    async sendChat(user, text) {
      if (!user || !text) return { ok: false, error: 'Пустое сообщение' };
      if (this.isConnected()) {
        this.send('chat_send', {
          accountId: user.id,
          passHash: user.passHash || '',
          text: String(text).trim().slice(0, 300)
        });
        return { ok: true, viaWs: true };
      }
      if (this.httpBase) {
        const resp = await this.apiPost('/api/chat/send', {
          accountId: user.id,
          passHash: user.passHash || '',
          text: String(text).trim().slice(0, 300)
        });
        if (resp && resp.ok && resp.message) {
          if (!this.chatMessages.some(m => m.id === resp.message.id)) {
            this.chatMessages.push(resp.message);
            if (this.chatMessages.length > 80) this.chatMessages = this.chatMessages.slice(-80);
          }
          this.emit('chat_message', resp.message);
        }
        return resp || { ok: false, error: 'Сервер недоступен' };
      }
      return { ok: false, error: 'Нет подключения к серверу' };
    },

    identify(user) {
      if (!user) return;
      this.send('identify', {
        accountId: user.id,
        nickname: user.nickname,
        passHash: user.passHash || '',
        deviceHash: getDeviceFingerprintHash(),
        balance: user.balance,
        netWorth: user.balance + (user.inventory || []).reduce((a, e) => a + (window.SU_DATA.getSkin(e.skinId)?.price || 0), 0)
      });
    },

    syncAccount(user) {
      if (!user) return;
      const payload = { account: user, passHash: user.passHash || '', deviceHash: getDeviceFingerprintHash() };
      if (!this.send('sync_account', payload) && this.httpBase && user.id && user.passHash) {
        this.apiPost('/api/account/sync', payload);
      }
    },

    syncAccountKeepalive(user) {
      if (!user || !this.httpBase || !user.id || !user.passHash) return;
      try {
        fetch(this.httpBase + '/api/account/sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ account: user, passHash: user.passHash }),
          keepalive: true
        }).catch(() => {});
      } catch (e) {}
    },

    logAction(user, category, action, details = '') {
      const payload = {
        accountId: user ? user.id : 0,
        nickname: user ? user.nickname : 'Guest',
        deviceHash: getDeviceFingerprintHash(),
        category, action, details
      };
      if (this.isConnected()) this.send('action_log', payload);
      else if (this.httpBase) this.apiPost('/api/log', payload);
    },

    setRoom(room) { this.send('room', { room: room || 'GAMES' }); },
    broadcastDrop(nick, skinId, mult) { this.send('drop', { nick, skinId, mult }); }
  };

  const Yandex = {
    isYandex: false,
    playerName: '',
    async init() { window.addEventListener('contextmenu', e => e.preventDefault()); return false; },
    ready() {}, gameplayStart() {}, gameplayStop() {},
    async cloudLoad() { return null; }, cloudSave() {}, submitScore() {},
    showRewarded(onReward, onDone) { if (onReward) onReward(); if (onDone) onDone(true); }
  };

  return { sha256, constEq, generateSalt, hashUserPassword, verifyAdminLocal, generateLocalPlayerId, getDeviceFingerprintHash, Yandex, Net };
})();
