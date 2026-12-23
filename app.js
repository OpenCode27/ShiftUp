if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const rad = Math.min(typeof r === 'number' ? r : (Array.isArray(r) ? r[0] : 0), Math.abs(w) / 2, Math.abs(h) / 2);
    this.moveTo(x + rad, y);
    this.arcTo(x + w, y, x + w, y + h, rad);
    this.arcTo(x + w, y + h, x, y + h, rad);
    this.arcTo(x, y + h, x, y, rad);
    this.arcTo(x, y, x + w, y, rad);
    this.closePath();
    return this;
  };
}

(() => {
  const { ASSET_BASE, RARITIES, GAMES, SKINS, CASES, QUESTS, STR, getSkin, dropChance, rollCase, oneLiveDrop, fakeTicker } = window.SU_DATA;
  const IS_HTTP_ORIGIN = typeof location !== 'undefined' && (location.protocol === 'http:' || location.protocol === 'https:');
  const APP_BASE_PATH = (() => {
    if (!IS_HTTP_ORIGIN) return '/';
    try {
      const u = new URL(window.SU_BASE || './', location.href);
      return u.pathname.endsWith('/') ? u.pathname : (u.pathname + '/');
    } catch (e) { return '/'; }
  })();
  const DAY_MS = 24 * 60 * 60 * 1000;

  const Plat = window.SU_PLATFORM;
  const Yandex = Plat.Yandex;
  const Net = Plat.Net;

  const Bridge = {
    loadDb() {
      try {
        const raw = window.AndroidBridge ? window.AndroidBridge.loadDb() : localStorage.getItem('opencode27_shiftup_v1');
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },
    saveDb(obj) {
      const str = JSON.stringify(obj);
      try {
        if (window.AndroidBridge) window.AndroidBridge.saveDb(str);
        else localStorage.setItem('opencode27_shiftup_v1', str);
      } catch (e) {}
      Yandex.cloudSave(obj);
    },
    wipeDb() {
      try {
        if (window.AndroidBridge) window.AndroidBridge.wipeDb();
        else localStorage.removeItem('opencode27_shiftup_v1');
      } catch (e) {}
    },
    salt() {
      if (window.AndroidBridge) return window.AndroidBridge.generateSalt();
      return Plat.generateSalt();
    },
    hashPass(p, salt) {
      if (window.AndroidBridge) return window.AndroidBridge.hashPassword(p, salt);
      return Plat.hashUserPassword(p, salt);
    },
    verifyPass(p, salt, hash) {
      if (window.AndroidBridge) return !!window.AndroidBridge.verifyPassword(p, salt, hash);
      return Plat.constEq(Plat.hashUserPassword(p, salt), hash);
    },
    verifyAdmin(p) {
      if (window.AndroidBridge) return !!window.AndroidBridge.verifyAdmin(p);
      return Plat.verifyAdminLocal(p);
    },
    vaultStatus() {
      try {
        if (window.AndroidBridge && window.AndroidBridge.getVaultStatus) return window.AndroidBridge.getVaultStatus();
        return `Web SHA-256 | Yandex:${Yandex.isYandex} | Server:${Net.isConnected()}`;
      } catch (e) { return 'Web Local'; }
    },
    setTheme(isDark) {
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
      try { if (window.AndroidBridge) window.AndroidBridge.setSystemTheme(isDark); } catch (e) {}
    }
  };

  // ==================== BROWSER COOKIES & CONSENT MANAGER ====================
  const COOKIE_LS_KEY = 'su_cookie_consent_v1';
  const Cookies = {
    get(name) {
      try {
        const prefix = encodeURIComponent(name) + '=';
        const parts = (document.cookie || '').split(';');
        for (let i = 0; i < parts.length; i++) {
          const item = parts[i].trim();
          if (item.indexOf(prefix) === 0) {
            return decodeURIComponent(item.slice(prefix.length));
          }
        }
      } catch (e) {}
      return null;
    },
    set(name, value, days = 365) {
      try {
        const ms = Math.max(0, Math.floor(days * 86400 * 1000));
        const maxAge = Math.floor(ms / 1000);
        const expires = new Date(Date.now() + ms).toUTCString();
        const isHttps = typeof location !== 'undefined' && location.protocol === 'https:';
        const sec = isHttps ? '; Secure' : '';
        document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(String(value))}; expires=${expires}; max-age=${maxAge}; path=/; SameSite=Lax${sec}`;
      } catch (e) {}
    },
    remove(name) {
      try {
        const isHttps = typeof location !== 'undefined' && location.protocol === 'https:';
        const sec = isHttps ? '; Secure' : '';
        document.cookie = `${encodeURIComponent(name)}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/; SameSite=Lax${sec}`;
      } catch (e) {}
    },
    getConsent() {
      const raw = this.get('su_cookie_consent');
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed.essential === 'boolean') return parsed;
        } catch (e) {}
      }
      try {
        const lsRaw = localStorage.getItem(COOKIE_LS_KEY);
        if (lsRaw) {
          const parsed = JSON.parse(lsRaw);
          if (parsed && typeof parsed.essential === 'boolean') return parsed;
        }
      } catch (e) {}
      if (typeof db !== 'undefined' && db && db.cookieConsent && typeof db.cookieConsent.essential === 'boolean') {
        return db.cookieConsent;
      }
      return null;
    },
    saveConsent(analyticsAllowed) {
      const consent = {
        essential: true,
        analytics: !!analyticsAllowed,
        updatedAt: Date.now(),
        v: 2
      };
      const serialized = JSON.stringify(consent);
      this.set('su_cookie_consent', serialized, 365);
      try { localStorage.setItem(COOKIE_LS_KEY, serialized); } catch (e) {}
      db.cookieConsent = consent;
      persist();
      this.syncEssential();
      if (consent.analytics) {
        this.recordAnalyticsVisit();
      } else {
        this.clearOptional();
      }
      return consent;
    },
    resetConsent() {
      this.remove('su_cookie_consent');
      try { localStorage.removeItem(COOKIE_LS_KEY); } catch (e) {}
      delete db.cookieConsent;
      this.clearOptional();
      persist();
    },
    syncEssential() {
      if (typeof db === 'undefined' || !db) return;
      this.set('su_theme', db.theme === 'dark' ? 'dark' : 'light', 365);
      this.set('su_lang', db.lang === 'en' ? 'en' : 'ru', 365);
      this.set('su_sound', db.sound === false ? '0' : '1', 365);
      if (db.activeNick) this.set('su_session', db.activeNick, 30);
      else this.remove('su_session');
    },
    recordAnalyticsVisit() {
      const c = this.getConsent();
      if (!c || !c.analytics) return;
      const prev = parseInt(this.get('su_visits') || '0', 10) || 0;
      this.set('su_visits', String(prev + 1), 180);
      this.set('su_last_tab', typeof currentTab !== 'undefined' ? (currentTab || 'GAMES') : 'GAMES', 30);
    },
    saveOptionalTab(tab) {
      const c = this.getConsent();
      if (!c || !c.analytics) return;
      this.set('su_last_tab', String(tab || 'GAMES'), 30);
    },
    clearOptional() {
      this.remove('su_visits');
      this.remove('su_last_tab');
    },
    listActivePairs() {
      const keys = ['su_cookie_consent', 'su_theme', 'su_lang', 'su_sound', 'su_session', 'su_visits', 'su_last_tab'];
      const out = [];
      for (const k of keys) {
        const v = this.get(k);
        if (v !== null) out.push({ key: k, val: v.length > 36 ? v.slice(0, 35) + '…' : v });
      }
      return out;
    }
  };

  let db = Bridge.loadDb() || {
    theme: Cookies.get('su_theme') === 'dark' ? 'dark' : 'light',
    lang: Cookies.get('su_lang') === 'en' ? 'en' : 'ru',
    sound: Cookies.get('su_sound') !== '0',
    activeNick: null,
    accounts: {}
  };
  if (!db.accounts) db.accounts = {};
  if (!db.activeNick) {
    const sessNick = Cookies.get('su_session');
    if (sessNick && db.accounts[sessNick.toLowerCase()]) {
      db.activeNick = db.accounts[sessNick.toLowerCase()].nickname;
    }
  }
  Cookies.syncEssential();
  window.SU_SOUND_ON = db.sound !== false;

  // ==================== REAL-TIME LIVE ONLINE & DROPS ENGINE ====================
  const liveOnline = {
    total: 5842,
    byGame: Object.fromEntries(GAMES.map(g => [g.id, g.online]))
  };
  let liveFeed = fakeTicker(8);

  function fmt(n) { return Math.floor(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function s() { return STR[db.lang === 'en' ? 'en' : 'ru']; }
  function lang() { return db.lang === 'en' ? 'en' : 'ru'; }

  function buildTickerCardHtml(x) {
    return `
      <div class="ticker-card">
        <img src="${x.skin.img}" />
        <div style="line-height:1.15">
          <div style="font-size:11px;font-weight:900">${fmt(x.skin.price)} SU</div>
          <div style="font-size:10px;font-weight:800;color:var(--mint)">x${x.mult} • ${x.nick}</div>
        </div>
      </div>`;
  }

  function pushDropToFeed(dropObj) {
    liveFeed.unshift(dropObj);
    if (liveFeed.length > 10) liveFeed.pop();
    document.querySelectorAll('[data-live-ticker]').forEach(container => {
      const tmp = document.createElement('div');
      tmp.innerHTML = buildTickerCardHtml(dropObj);
      const node = tmp.firstElementChild;
      if (node) {
        container.prepend(node);
        while (container.children.length > 9) container.lastElementChild.remove();
      }
    });
  }

  function getDisplayOnlineTotal() {
    const realExtra = Net.isConnected() ? Math.max(0, Number(Net.onlineTotal) || 0) : 0;
    return liveOnline.total + realExtra;
  }

  function getDisplayGameOnline(gameId) {
    const base = liveOnline.byGame[gameId] || 0;
    const realExtra = (Net.isConnected() && typeof Net.onlineByGame[gameId] === 'number') ? Net.onlineByGame[gameId] : 0;
    return base + realExtra;
  }

  function paintOnlineNumbers() {
    const totStr = fmt(getDisplayOnlineTotal());
    const hdrEl = document.getElementById('hdr-online-num');
    if (hdrEl && hdrEl.textContent !== totStr) {
      hdrEl.textContent = totStr;
      hdrEl.classList.remove('online-bump');
      void hdrEl.offsetWidth;
      hdrEl.classList.add('online-bump');
    }
    const playingLbl = s().playing;
    GAMES.forEach(g => {
      const cntStr = `${fmt(getDisplayGameOnline(g.id))} ${playingLbl}`;
      const tileEl = document.querySelector(`[data-game-online="${g.id}"]`);
      if (tileEl && tileEl.textContent !== cntStr) tileEl.textContent = cntStr;
    });
  }

  // Subscribe to real-time Multiplayer Server events
  Net.on('status', isOn => {
    if (isOn && user()) {
      Net.identify(user());
      Net.setRoom(activeGame || currentTab);
    }
    paintOnlineNumbers();
  });
  Net.on('welcome', msg => {
    if (Array.isArray(msg.recentDrops)) {
      msg.recentDrops.forEach(d => {
        const sk = getSkin(d.skinId);
        if (sk) pushDropToFeed({ nick: d.nick, color: '#6355FF', skin: sk, mult: d.mult || '2.0', win: sk.price });
      });
    }
    paintOnlineNumbers();
  });
  Net.on('online', () => paintOnlineNumbers());
  let activeBan = null;

  function formatBanRemaining(banUntil, tr) {
    if (banUntil === -1) return tr.bannedForever;
    const rem = Math.max(0, banUntil - Date.now());
    if (rem <= 0) return '';
    const hrs = Math.floor(rem / 3600000);
    const mins = Math.floor((rem % 3600000) / 60000);
    if (hrs >= 24) return `${Math.floor(hrs / 24)}d ${hrs % 24}${tr.hS}`;
    return `${hrs}${tr.hS} ${mins}${tr.mS}`;
  }

  function showBanScreen(info) {
    const tr = s();
    activeBan = info;
    const untilTxt = info.ban_until === -1 ? tr.bannedForever : new Date(info.ban_until).toLocaleString();
    openModal(`
      <div style="text-align:center">
        <div style="width:64px;height:64px;border-radius:50%;margin:0 auto 12px;background:rgba(239,68,68,0.18);border:2px solid var(--danger);display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:900;color:var(--danger)">!</div>
        <div class="sec-title" style="color:var(--danger)">${tr.bannedTitle}</div>
        ${info.ipBanned ? `<div class="chip" style="margin-bottom:10px;background:rgba(239,68,68,.2);color:#EF4444">IP БЛОКИРОВКА${info.ip ? ' • ' + info.ip : ''}</div>` : ''}${info.accountId ? `<div class="chip" style="margin-bottom:10px">ID: ${info.accountId}</div>` : ''}
        <div class="card" style="text-align:left;background:var(--surface-2)">
          <div style="font-size:12px;color:var(--text-sub);font-weight:700">${tr.bannedReason}</div>
          <div style="font-size:14px;font-weight:900;margin:4px 0 10px">${info.ban_reason || 'Нарушение правил'}</div>
          <div style="font-size:12px;color:var(--text-sub);font-weight:700">${tr.bannedUntil}</div>
          <div style="font-size:13.5px;font-weight:900;color:var(--danger);margin-top:3px">${untilTxt}</div>
        </div>
        <div class="row" style="gap:8px;margin-top:8px">
          <button id="ban-chk" class="btn btn-primary" style="flex:1">${tr.checkUnban || 'Проверить разбан'}</button>
          <button id="ban-out" class="btn btn-danger" style="flex:1">${tr.logout}</button>
        </div>
      </div>`, false);
    document.getElementById('ban-chk').onclick = async () => {
      const btn = document.getElementById('ban-chk');
      btn.disabled = true;
      const u = user();
      const resp = await Net.apiPost('/api/ban-status', { accountId: info.accountId || u?.id || 0, nickname: u?.nickname || '' });
      btn.disabled = false;
      if (resp && resp.ok && !resp.banned) {
        activeBan = null;
        closeModal();
        if (u && Net.isConnected()) Net.identify(u);
        window.SoundFX.win();
        toast(tr.unbannedMsg || 'Блокировка снята!', 'win');
        render();
      } else if (resp && resp.banned) {
        toast(tr.stillBanned || 'Блокировка ещё активна', 'err');
      } else {
        toast(tr.errSrvWake || 'Сервер недоступен', 'err');
      }
    };
    document.getElementById('ban-out').onclick = () => {
      activeBan = null;
      db.activeNick = null; activeGame = null; activeCaseId = null;
      persist(); closeModal(); render();
    };
  }

  Net.on('banned', msg => {
    window.SoundFX.fail();
    showBanScreen({
      accountId: msg.accountId || user()?.id,
      ipBanned: !!msg.ipBanned,
      ip: msg.ip || '',
      ban_until: msg.ban_until ?? -1,
      ban_reason: msg.ban_reason || 'Blocked by administrator'
    });
  });

  Net.on('unbanned', msg => {
    if (!activeBan) return;
    const u = user();
    const matchAcc = msg.accountId && (String(msg.accountId) === String(activeBan.accountId) || (u && String(msg.accountId) === String(u.id)));
    const matchIp = msg.ipBanned && activeBan.ipBanned;
    if (matchAcc || matchIp) {
      activeBan = null;
      closeModal();
      if (u && Net.isConnected()) Net.identify(u);
      window.SoundFX.win();
      toast(s().unbannedMsg || 'Блокировка снята администратором!', 'win');
      render();
    }
  });

  Net.on('account_deleted', msg => {
    const u = user();
    if (!u || String(u.id) !== String(msg.accountId)) return;
    delete db.accounts[u.nickname.toLowerCase()];
    db.activeNick = null; activeGame = null; activeCaseId = null; activeBan = null;
    persist(); closeModal();
    window.SoundFX.fail();
    toast(msg.reason || 'Аккаунт удалён администратором', 'err');
    render();
  });

  Net.on('password_reset', msg => {
    const u = user();
    if (!u || String(u.id) !== String(msg.accountId)) return;
    delete db.accounts[u.nickname.toLowerCase()];
    db.activeNick = null; activeGame = null; activeCaseId = null;
    persist(); closeModal();
    window.SoundFX.fail();
    toast('Пароль изменён администратором. Войди с новым паролем.', 'err');
    render();
  });

  Net.on('account_patch', msg => {
    const u = user();
    if (!u || String(u.id) !== String(msg.accountId)) return;
    clearTimeout(syncAccTimer);
    let needRender = false;
    if (typeof msg.balance === 'number') {
      u.balance = Math.max(0, Math.floor(msg.balance));
      persist();
      syncHeaderBalance();
      toast(msg.notice || `Баланс обновлён: ${fmt(u.balance)} SU`, 'win');
    }
    if (typeof msg.customRank === 'string') {
      u.customRank = msg.customRank;
      persist();
      needRender = true;
      toast(`Ранг обновлён: ${getRank(u)}`, 'win');
    }
    if (Array.isArray(msg.inventory)) {
      u.inventory = msg.inventory;
      if (msg.bestSkinId !== undefined) u.bestSkinId = msg.bestSkinId;
      persist();
      needRender = true;
      window.SoundFX.win();
      toast(msg.notice || `Инвентарь обновлён (${u.inventory.length} шт.)`, 'win');
    }
    if (needRender) render();
  });

  // Authoritative sync from DB on connect/reload so stale localStorage NEVER wipes DB progress
  Net.on('account_sync', msg => {
    const u = user();
    const srv = msg && msg.account;
    if (!u || !srv || String(u.id) !== String(srv.id)) return;
    clearTimeout(syncAccTimer);
    const merged = {
      ...u,
      ...srv,
      inventory: Array.isArray(srv.inventory) ? srv.inventory : [],
      claimedQuests: Array.isArray(srv.claimedQuests) ? srv.claimedQuests : []
    };
    db.accounts[merged.nickname.toLowerCase()] = merged;
    db.activeNick = merged.nickname;
    persist();
    syncHeaderBalance();
    if (!activeGame && !activeCaseId) render(true);
  });

  // Online Chat state & live WebSocket listeners
  let onlineChatOpen = false;
  let chatUnreadCount = 0;

  function updateChatBadge() {
    const btn = document.getElementById('header-chat');
    const bdg = document.getElementById('chat-unread-badge');
    if (btn) btn.classList.toggle('has-unread', chatUnreadCount > 0);
    if (bdg) {
      if (chatUnreadCount > 0) {
        bdg.textContent = chatUnreadCount > 99 ? '99+' : String(chatUnreadCount);
        bdg.classList.remove('hidden');
      } else {
        bdg.classList.add('hidden');
      }
    }
  }

  function renderOnlineChatMessages() {
    const box = document.getElementById('gchat-list');
    if (!box) return;
    const u = user();
    const tr = s();
    const list = Array.isArray(Net.chatMessages) ? Net.chatMessages : [];
    if (!list.length) {
      box.innerHTML = `<div class="sub-label" style="text-align:center;padding:28px 10px">${tr.chatEmpty || 'В чате пока тихо. Напиши первым!'}</div>`;
      return;
    }
    box.innerHTML = list.map(m => {
      const isMine = u && !m.is_admin && Number(m.account_id) === Number(u.id);
      const isAdm = !!m.is_admin;
      const nick = m.nickname || 'Player';
      const ava = isAdm ? '🛡️' : nick.slice(0, 2).toUpperCase();
      let timeStr = '';
      try {
        timeStr = new Date(m.created_at).toLocaleTimeString(db.lang === 'en' ? 'en-US' : 'ru-RU', { hour: '2-digit', minute: '2-digit' });
      } catch (e) {}
      return `<div class="gchat-item ${isAdm ? 'is-admin' : (isMine ? 'mine' : '')}">
        <div class="gchat-ava">${escHtml(ava)}</div>
        <div class="gchat-content">
          <div class="gchat-top">
            <span class="gchat-nick">${escHtml(nick)}</span>
            <span class="rank-pill ${(isAdm || m.is_custom_rank) ? 'custom' : ''}" style="font-size:9.5px;padding:1px 6px">${escHtml(m.rank || 'Новичок')}</span>
            <span class="gchat-time">${escHtml(timeStr)}</span>
          </div>
          <div class="gchat-text">${escHtml(m.text || '')}</div>
        </div>
      </div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function openOnlineChatModal() {
    const u = user();
    if (!u) return;
    const tr = s();
    onlineChatOpen = true;
    chatUnreadCount = 0;
    updateChatBadge();

    openModal(`
      <div>
        <div class="row-between" style="margin-bottom:6px">
          <div style="font-size:18px;font-weight:900">💬 ${tr.chatTitle || 'Онлайн-чат'}</div>
          <span class="chip mint active" style="padding:3px 9px;font-size:10.5px"><span class="pulse-dot" style="width:6px;height:6px;display:inline-block;margin-right:4px"></span>${fmt(getDisplayOnlineTotal())}</span>
        </div>
        <div class="sub-label" style="margin-bottom:10px">${tr.chatSub || 'Общий чат всех игроков ShiftUp в реальном времени'}</div>
        <div id="gchat-list" class="global-chat-box"></div>
        <div class="row" style="gap:7px;margin-top:10px;flex-wrap:nowrap">
          <input id="gchat-in" class="field-input" style="margin:0;flex:1" maxlength="300" placeholder="${tr.chatPh || 'Напиши сообщение в чат...'}" />
          <button id="gchat-go" type="button" class="btn btn-primary" style="width:auto;padding:12px 15px">${tr.chatSend || 'Отправить'}</button>
        </div>
        <div id="gchat-err" class="hidden" style="color:var(--danger);font-size:12px;font-weight:800;margin-top:6px"></div>
        <button id="gchat-cls" type="button" class="btn btn-ghost" style="margin-top:10px">${tr.close}</button>
      </div>`, true);

    renderOnlineChatMessages();
    Net.fetchChat().then(() => { if (onlineChatOpen) renderOnlineChatMessages(); });

    const inp = document.getElementById('gchat-in');
    const go = document.getElementById('gchat-go');
    const errEl = document.getElementById('gchat-err');
    document.getElementById('gchat-cls').onclick = () => { onlineChatOpen = false; closeModal(); };

    const doSend = async () => {
      const txt = (inp.value || '').trim();
      if (!txt) return;
      errEl.classList.add('hidden');
      go.disabled = true;
      const r = await Net.sendChat(user(), txt);
      go.disabled = false;
      if (r && r.ok) {
        inp.value = '';
        window.SoundFX.click();
        if (!r.viaWs) renderOnlineChatMessages();
      } else {
        errEl.textContent = (r && r.error) || tr.errSrvWake;
        errEl.classList.remove('hidden');
        window.SoundFX.fail();
      }
    };
    go.onclick = doSend;
    inp.onkeydown = e => { if (e.key === 'Enter') doSend(); };
  }

  Net.on('chat_message', msg => {
    if (onlineChatOpen && document.getElementById('gchat-list')) {
      renderOnlineChatMessages();
    } else if (user()) {
      const u = user();
      if (!u || Number(msg?.account_id) !== Number(u.id)) {
        chatUnreadCount = Math.min(99, chatUnreadCount + 1);
        updateChatBadge();
      }
    }
  });
  Net.on('chat_delete', () => { if (onlineChatOpen) renderOnlineChatMessages(); });
  Net.on('chat_cleared', () => { if (onlineChatOpen) renderOnlineChatMessages(); });
  Net.on('chat_error', msg => {
    const errEl = document.getElementById('gchat-err');
    if (errEl) {
      errEl.textContent = msg?.error || 'Ошибка чата';
      errEl.classList.remove('hidden');
    } else if (msg?.error) {
      toast(msg.error, 'err');
    }
  });

  Net.on('drop', d => {
    const sk = getSkin(d.skinId);
    if (sk) pushDropToFeed({ nick: d.nick, color: '#10E5A8', skin: sk, mult: d.mult || '2.0', win: sk.price });
  });

  let activeTicketModalNum = null;
  Net.on('ticket_update', msg => {
    if (msg && msg.notice) {
      window.SoundFX.win();
      toast(msg.notice, 'win');
    }
    if (activeTicketModalNum && msg?.ticket && msg.ticket.ticket_number === activeTicketModalNum) {
      openSupportChatModal(msg.ticket);
    }
  });

  Net.on('leaderboard', () => {
    if (currentTab === 'BONUSES' && !activeGame && !activeCaseId && user()) {
      paintRealLeaderboardSection();
    }
  });

  // Runs continuously: smooth lively online (+ real players on top) and live drop feed; pauses when tab hidden!
  setInterval(() => {
    if (typeof document !== 'undefined' && document.hidden) return;
    const delta = Math.floor(Math.random() * 21) - 10;
    liveOnline.total = Math.max(4950, Math.min(7150, liveOnline.total + delta));
    GAMES.forEach(g => {
      const step = Math.max(2, Math.floor(g.online * 0.025));
      const d = Math.floor(Math.random() * (step * 2 + 1)) - step;
      const minG = Math.max(25, Math.floor(g.online * 0.65));
      const maxG = Math.max(minG + 40, Math.floor(g.online * 1.35));
      liveOnline.byGame[g.id] = Math.max(minG, Math.min(maxG, liveOnline.byGame[g.id] + d));
    });
    paintOnlineNumbers();
    pushDropToFeed(oneLiveDrop());
  }, 2400);

  // ==================== APP NAVIGATION & STRICT URL ROUTER ====================
  let currentTab = 'GAMES';
  let activeGame = null;
  let activeCaseId = null;
  let activeDocKey = null;
  let docReturnLoggedIn = false;

  const DOC_ROUTES = {
    public_offer:    { titleKey: 'offerT',  bodyKey: 'offerTxt' },
    privacy_policy:  { titleKey: 'privT',   bodyKey: 'privTxt' },
    simulator_rules: { titleKey: 'virtT',   bodyKey: 'virtTxt' },
    cookie_policy:   { titleKey: 'cookieT', bodyKey: 'cookieTxt' }
  };

  function getRelativeRouteFromUrl() {
    if (!IS_HTTP_ORIGIN) return '';
    let p = window.location.pathname || '/';
    if (APP_BASE_PATH !== '/' && p.startsWith(APP_BASE_PATH)) {
      p = p.slice(APP_BASE_PATH.length);
    } else if (p.startsWith('/')) {
      p = p.slice(1);
    }
    return p.replace(/index\.html$/i, '').replace(/^\/+|\/+$/g, '').toLowerCase();
  }

  function computeRoutePathForState() {
    if (activeDocKey && DOC_ROUTES[activeDocKey]) return `${activeDocKey}/`;
    if (!user()) return 'auth/';
    if (activeCaseId) {
      const cs = CASES.find(c => c.id === activeCaseId);
      if (cs && cs.slug) return `games/cases/${cs.slug}/`;
      return 'games/cases/';
    }
    if (activeGame) {
      const gm = GAMES.find(g => g.id === activeGame);
      if (gm && gm.slug) return `games/${gm.slug}/`;
      return 'games/';
    }
    if (currentTab === 'CASES') return 'games/cases/';
    if (currentTab === 'INVENTORY') return 'inventory/';
    if (currentTab === 'BONUSES') return 'bonuses/';
    if (currentTab === 'PROFILE') return 'profile/';
    return 'games/';
  }

  let suppressHistoryPush = false;
  function syncBrowserUrl(replace = false) {
    if (!IS_HTTP_ORIGIN || suppressHistoryPush) return;
    const rel = computeRoutePathForState();
    const target = APP_BASE_PATH + rel;
    if (window.location.pathname !== target) {
      try {
        if (replace) window.history.replaceState({ rel }, '', target);
        else window.history.pushState({ rel }, '', target);
      } catch (e) {}
    }
  }

  function applyRouteFromUrl(isLoggedIn) {
    const rel = getRelativeRouteFromUrl();
    const parts = rel ? rel.split('/').filter(Boolean) : [];

    // 4 Legal pages are publicly accessible even before login
    if (parts.length === 1 && DOC_ROUTES[parts[0]]) {
      activeDocKey = parts[0];
      docReturnLoggedIn = !!isLoggedIn;
      return;
    }
    activeDocKey = null;

    // STRICT AUTH GUARD: unauthenticated visitors can ONLY view /auth/ (or legal docs)
    if (!isLoggedIn) {
      currentTab = 'GAMES';
      activeGame = null;
      activeCaseId = null;
      return;
    }

    if (!parts.length || parts[0] === 'auth') {
      currentTab = 'GAMES'; activeGame = null; activeCaseId = null;
      return;
    }
    if (parts[0] === 'inventory' || parts[0] === 'lnventory') {
      currentTab = 'INVENTORY'; activeGame = null; activeCaseId = null;
      return;
    }
    if (parts[0] === 'bonuses') {
      currentTab = 'BONUSES'; activeGame = null; activeCaseId = null;
      return;
    }
    if (parts[0] === 'profile') {
      currentTab = 'PROFILE'; activeGame = null; activeCaseId = null;
      return;
    }
    if (parts[0] === 'games') {
      if (parts.length === 1) {
        currentTab = 'GAMES'; activeGame = null; activeCaseId = null;
        return;
      }
      if (parts[1] === 'cases') {
        currentTab = 'CASES'; activeGame = null;
        if (parts[2]) {
          const cs = CASES.find(c => c.slug === parts[2] || c.id === parts[2]);
          activeCaseId = cs ? cs.id : null;
        } else {
          activeCaseId = null;
        }
        return;
      }
      const gSlug = parts[1] === 'blackiack' ? 'blackjack' : parts[1];
      const gm = GAMES.find(g => g.slug === gSlug || g.id.toLowerCase() === gSlug);
      if (gm && gm.id !== 'CASES') {
        currentTab = 'GAMES'; activeGame = gm.id; activeCaseId = null;
        return;
      }
    }
    currentTab = 'GAMES'; activeGame = null; activeCaseId = null;
  }

  function openLegalDocPage(docKey) {
    if (!DOC_ROUTES[docKey]) return;
    closeModal();
    activeDocKey = docKey;
    docReturnLoggedIn = !!user();
    render();
  }

  function renderLegalDocScreen() {
    const tr = s();
    const spec = DOC_ROUTES[activeDocKey] || DOC_ROUTES.public_offer;
    const title = tr[spec.titleKey];
    const body = tr[spec.bodyKey];
    $header.classList.add('hidden');
    $nav.classList.add('hidden');
    $vp.scrollTop = 0;
    $vp.innerHTML = `
      <div class="auth-wrap" style="max-width:520px;padding-bottom:24px">
        <div class="row-between" style="margin-bottom:12px">
          <button id="lg-back-btn" type="button" class="back-btn">← ${tr.back}</button>
          <div class="row">
            <button class="chip ${db.lang === 'ru' ? 'active' : ''}" id="lg-ru">RU</button>
            <button class="chip ${db.lang === 'en' ? 'active' : ''}" id="lg-en">EN</button>
          </div>
        </div>
        <div class="card">
          <div class="sec-title" style="font-size:20px;margin-bottom:12px">${title}</div>
          <div style="font-size:13.5px;line-height:1.65;color:var(--text-sub);white-space:pre-line">${body}</div>
        </div>
        <button id="lg-done-btn" type="button" class="btn btn-primary">${tr.back}</button>
      </div>`;
    const goBack = () => {
      activeDocKey = null;
      window.SoundFX.click();
      if (user() && docReturnLoggedIn && currentTab !== 'PROFILE') {
        currentTab = 'PROFILE';
      }
      render();
    };
    document.getElementById('lg-back-btn').onclick = goBack;
    document.getElementById('lg-done-btn').onclick = goBack;
    document.getElementById('lg-ru').onclick = () => { db.lang = 'ru'; db.langManuallySet = true; persist(); render(); };
    document.getElementById('lg-en').onclick = () => { db.lang = 'en'; db.langManuallySet = true; persist(); render(); };
  }
  let cleanups = [];
  let adminLuck = null;

  const $header = document.getElementById('top-header');
  const $headerLeft = document.getElementById('header-left');
  const $balVal = document.getElementById('balance-val');
  const $hdrPlus = document.getElementById('hdr-plus');
  const $hdrAva = document.getElementById('header-avatar');
  const $vp = document.getElementById('viewport');
  const $nav = document.getElementById('bottom-nav');
  const $modalBg = document.getElementById('modal-backdrop');
  const $modalSheet = document.getElementById('modal-sheet');
  const $toastHost = document.getElementById('toast-host');

  function persist() { Bridge.saveDb(db); Cookies.syncEssential(); }
  function user() {
    const u = db.activeNick ? db.accounts[db.activeNick.toLowerCase()] || null : null;
    if (u && !u.id) {
      const existingIds = Object.values(db.accounts).map(a => a.id).filter(Boolean);
      u.id = Plat.generateLocalPlayerId(existingIds);
      u.deviceHash = u.deviceHash || Plat.getDeviceFingerprintHash();
      persist();
    }
    return u;
  }

  let syncAccTimer = null;
  function updateUser(fn) {
    const u = user(); if (!u) return;
    fn(u); persist(); syncHeaderBalance();
    if (Net.isConnected()) {
      clearTimeout(syncAccTimer);
      syncAccTimer = setTimeout(() => {
        const cur = user();
        if (cur && Net.isConnected()) {
          Net.syncAccount({ ...cur, rank: getRank(cur) });
        }
      }, 900);
    }
    const nw = u.balance + (u.inventory || []).reduce((a, e) => a + (getSkin(e.skinId)?.price || 0), 0);
    Yandex.submitScore(nw);
  }
  function syncHeaderBalance() {
    const u = user();
    if (u && $balVal) $balVal.textContent = fmt(u.balance);
  }
  function trackBest(u, skin) {
    const cur = u.bestSkinId ? getSkin(u.bestSkinId) : null;
    if (!cur || skin.price >= cur.price) u.bestSkinId = skin.id;
  }
  function createInvEntry(skin) {
    return { uid: 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6), skinId: skin.id, at: Date.now() };
  }

  function toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = `toast-item ${type}`;
    el.textContent = msg;
    $toastHost.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }
  function runCleanups() {
    cleanups.forEach(fn => { try { fn(); } catch (e) {} });
    cleanups = [];
  }
  function openModal(html, cancelable = true) {
    $modalSheet.innerHTML = `<div class="sheet-handle"></div>` + html;
    $modalBg.classList.remove('hidden');
    $modalBg.onclick = e => { if (cancelable && e.target === $modalBg) closeModal(); };
  }
  function closeModal() {
    onlineChatOpen = false;
    activeTicketModalNum = null;
    $modalBg.classList.add('hidden');
    $modalSheet.innerHTML = '';
  }

  window.suHandleBack = () => {
    if (!$modalBg.classList.contains('hidden')) { closeModal(); return true; }
    if (activeDocKey) { activeDocKey = null; render(); return true; }
    if (activeGame) { activeGame = null; render(); return true; }
    if (activeCaseId) { activeCaseId = null; render(); return true; }
    if (currentTab !== 'GAMES' && user()) { currentTab = 'GAMES'; render(); return true; }
    return false;
  };

  function ensureWave(u) {
    if (!u.wave || !u.wave.phase) {
      // Старт на тёплой волне: первые 3-4 раунда даёт умеренно заработать, потом спад, затем снова рост
      u.wave = { phase: 'HOT', left: 4, streakWins: 0, lossStreak: 0, cycle: 1 };
    }
    if (typeof u.wave.lossStreak !== 'number') u.wave.lossStreak = 0;
    return u.wave;
  }

  function getWave(betAmt = 0) {
    const u = user();
    if (!u) return { phase: 'HOT', mult: 1.15, isHot: true, reckless: false, smart: true };
    const w = ensureWave(u);
    const totalBal = Math.max(100, u.balance + (betAmt || 0));
    const betShare = (betAmt || 0) / totalBal;
    const smart = betShare <= 0.25;
    const reckless = betShare > 0.45;
    const isHot = w.phase === 'HOT';
    let mult;
    if (isHot) {
      // Умеренный заработок на тёплой волне: при разумных ставках даёт уверенно поднять, но без бесконечных иксов
      mult = smart ? 1.32 : (reckless ? 0.96 : 1.15);
    } else {
      // На холодной волне баланс ощутимо проседает, но при нормальных ставках не сливает всё в ноль
      mult = smart ? 0.78 : (reckless ? 0.42 : 0.62);
    }
    return { phase: w.phase, mult, isHot, reckless, smart, left: w.left, lossStreak: w.lossStreak || 0 };
  }

  function stepWave(won, betAmt = 0) {
    updateUser(acc => {
      const w = ensureWave(acc);
      const totalBal = Math.max(100, acc.balance + (betAmt || 0));
      const betShare = (betAmt || 0) / totalBal;
      const smart = betShare <= 0.25;
      const reckless = betShare > 0.45;

      if (won) {
        w.streakWins = (w.streakWins || 0) + 1;
        w.lossStreak = 0;
      } else {
        w.lossStreak = (w.lossStreak || 0) + 1;
      }

      w.left -= reckless ? 2 : 1;

      if (w.phase === 'HOT') {
        // Дали умеренно заработать (3 победы или кончилось окно) -> уходим в холодную фазу (просадка)
        if (w.left <= 0 || w.streakWins >= 3) {
          w.phase = 'COLD';
          w.left = smart ? (2 + Math.floor(Math.random() * 2)) : (3 + Math.floor(Math.random() * 3));
          w.streakWins = 0;
        }
      } else {
        // При разумной игре после 3 проигрышей подряд или окончания спада возвращаем тёплую волну роста!
        if (w.left <= 0 || (smart && w.lossStreak >= 3)) {
          w.phase = 'HOT';
          w.left = smart ? (3 + Math.floor(Math.random() * 3)) : (2 + Math.floor(Math.random() * 2));
          w.streakWins = 0;
          w.lossStreak = 0;
          w.cycle = (w.cycle || 1) + 1;
        }
      }
    });
  }

  const appApi = {
    s, lang, fmt, user, toast,
    get adminLuck() { return adminLuck; },
    getWave, stepWave,
    preselectedUpgradeUid: null,
    onCleanup(fn) { cleanups.push(fn); },
    placeBet(amt) {
      const u = user();
      if (!u || activeBan || amt <= 0 || amt > u.balance) return false;
      updateUser(acc => { acc.balance -= amt; acc.gamesPlayed = (acc.gamesPlayed || 0) + 1; });
      Net.logAction(u, 'game', `Ставка ${fmt(amt)} SU`, activeGame || currentTab);
      return true;
    },
    addCoins(amt) {
      if (!amt) return;
      updateUser(acc => { acc.balance = Math.max(0, acc.balance + amt); });
    },
    consumeInvSkin(uid) {
      const u = user(); if (!u) return false;
      const idx = u.inventory.findIndex(e => e.uid === uid);
      if (idx < 0) return false;
      updateUser(acc => { acc.inventory.splice(idx, 1); });
      return true;
    },
    incUpgradeTotal() {
      updateUser(acc => { acc.upgradesTotal = (acc.upgradesTotal || 0) + 1; });
    },
    grantUpgradeWin(skin) {
      updateUser(acc => {
        acc.inventory.unshift(createInvEntry(skin));
        acc.upgradesWon = (acc.upgradesWon || 0) + 1;
        trackBest(acc, skin);
      });
      Net.logAction(user(), 'upgrade', `Апгрейд выигран: ${skin.ru}`, `Цена: ${fmt(skin.price)} SU`);
    }
  };

  const NAV_SVG = {
    GAMES: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5S14.67 12 15.5 12s1.5.67 1.5 1.5S16.33 15 15.5 15zm4-3c-.83 0-1.5-.67-1.5-1.5S18.67 9 19.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>`,
    CASES: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 6h-3V4c0-1.1-.9-2-2-2H9c-1.1 0-2 .9-2 2v2H4c-1.1 0-2 .9-2 2v11c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zM9 4h6v2H9V4zm11 15H4v-5h6v1.5h4V14h6v5zm0-7H4V8h16v4z"/></svg>`,
    INVENTORY: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z"/></svg>`,
    BONUSES: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 6h-2.18c.11-.31.18-.65.18-1 0-1.66-1.34-3-3-3-1.05 0-1.96.54-2.5 1.35l-.5.67-.5-.68C10.96 2.54 10.05 2 9 2 7.34 2 6 3.34 6 5c0 .35.07.69.18 1H4c-1.11 0-2 .89-2 2v11c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-5-2c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zM9 4c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm11 15H4v-2h16v2zm0-5H4V8h5.08L7 10.83 8.62 12 11 8.76l1-1.36 1 1.36L15.38 12 17 10.83 14.92 8H20v6z"/></svg>`,
    PROFILE: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2.5c-3.33 0-10 1.67-10 5V22h20v-2.5c0-3.33-6.67-5-10-5z"/></svg>`
  };

  function showDoc(title, body) {
    openModal(`
      <div class="sec-title" style="font-size:17px">${title}</div>
      <div style="font-size:13px;line-height:1.55;color:var(--text-sub);white-space:pre-line;max-height:54vh;overflow-y:auto;margin-bottom:14px">${body}</div>
      <button id="doc-ok" class="btn btn-primary">${s().close}</button>`);
    document.getElementById('doc-ok').onclick = closeModal;
  }

  function openCookieSettingsModal() {
    const tr = s();
    const cur = Cookies.getConsent();
    const anaChecked = cur ? !!cur.analytics : true;
    openModal(`
      <div>
        <div class="sec-title" style="font-size:18px;margin-bottom:4px">🍪 ${tr.cookieModalTitle}</div>
        <div class="sub-label" style="margin-bottom:12px">${tr.cookieModalDesc}</div>

        <div class="cookie-cat-card">
          <div class="row-between" style="gap:10px;margin-bottom:4px">
            <div style="font-weight:900;font-size:13.5px">${tr.cookieCatEssTitle}</div>
            <span class="chip mint active" style="padding:3px 9px;font-size:10.5px">${tr.cookieAlwaysOn}</span>
          </div>
          <div style="font-size:11.5px;color:var(--text-sub);line-height:1.4">${tr.cookieCatEssDesc}</div>
        </div>

        <div class="cookie-cat-card">
          <div class="row-between" style="gap:10px;margin-bottom:4px">
            <div style="font-weight:900;font-size:13.5px">${tr.cookieCatAnaTitle}</div>
            <label class="cookie-toggle">
              <input id="ck-ana-sw" type="checkbox" ${anaChecked ? 'checked' : ''} />
              <span class="cookie-slider"></span>
            </label>
          </div>
          <div style="font-size:11.5px;color:var(--text-sub);line-height:1.4">${tr.cookieCatAnaDesc}</div>
        </div>

        <div class="cookie-cat-card" style="font-size:11px;font-family:monospace">
          <div style="font-weight:800;font-family:inherit;margin-bottom:4px;color:var(--text)">${tr.cookieActiveList || 'Активные cookie:'}</div>
          ${(() => {
            const pairs = Cookies.listActivePairs();
            if (!pairs.length) return `<div style="color:var(--text-sub)">WebView / localStorage режим</div>`;
            return pairs.map(p => `<div style="color:var(--text-sub);word-break:break-all"><strong style="color:var(--mint)">${p.key}</strong> = ${p.val}</div>`).join('');
          })()}
        </div>

        <button id="ck-policy-lnk" type="button" class="btn btn-ghost" style="margin-bottom:8px;font-size:12.5px">${tr.cookieT}</button>

        <div class="row" style="gap:8px;margin-bottom:8px">
          <button id="ck-save" type="button" class="btn btn-primary" style="flex:1">${tr.cookieSaveBtn}</button>
          <button id="ck-all" type="button" class="btn btn-mint" style="flex:1">${tr.cookieAcceptAll}</button>
        </div>
        <button id="ck-reset" type="button" class="btn btn-ghost" style="font-size:12px;color:var(--danger);border-color:var(--danger)">${tr.cookieResetBtn || 'Сбросить согласие Cookie'}</button>
      </div>`);

    document.getElementById('ck-policy-lnk').onclick = () => {
      window.SoundFX.click();
      openLegalDocPage('cookie_policy');
    };
    document.getElementById('ck-save').onclick = () => {
      const ana = !!document.getElementById('ck-ana-sw').checked;
      Cookies.saveConsent(ana);
      window.SoundFX.win();
      closeModal();
      syncCookieBanner();
      toast(ana ? tr.cookieSavedAll : tr.cookieSavedEss, 'win');
      if (currentTab === 'PROFILE' && user()) render();
    };
    document.getElementById('ck-all').onclick = () => {
      Cookies.saveConsent(true);
      window.SoundFX.win();
      closeModal();
      syncCookieBanner();
      toast(tr.cookieSavedAll, 'win');
      if (currentTab === 'PROFILE' && user()) render();
    };
    document.getElementById('ck-reset').onclick = () => {
      Cookies.resetConsent();
      window.SoundFX.click();
      closeModal();
      syncCookieBanner();
      if (currentTab === 'PROFILE' && user()) render();
    };
  }

  function syncCookieBanner() {
    let el = document.getElementById('su-cookie-banner');
    const consent = Cookies.getConsent();
    if (consent) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement('div');
      el.id = 'su-cookie-banner';
      document.body.appendChild(el);
    }
    const tr = s();
    const navVisible = !$nav.classList.contains('hidden');
    el.className = 'cookie-banner' + (navVisible ? ' above-nav' : '');
    el.innerHTML = `
      <div class="cookie-banner-head">
        <span class="cookie-banner-title">🍪 ${tr.cookieBannerTitle}</span>
        <span class="doc-link" id="ck-b-pol" style="font-size:11.5px">${tr.read}</span>
      </div>
      <div class="cookie-banner-text">${tr.cookieBannerText}</div>
      <div class="cookie-banner-actions">
        <button id="ck-b-all" type="button" class="btn btn-primary" style="flex:1.2">${tr.cookieAcceptAll}</button>
        <button id="ck-b-ess" type="button" class="btn btn-ghost" style="flex:1">${tr.cookieEssentialOnly}</button>
        <button id="ck-b-cfg" type="button" class="btn btn-ghost" style="width:auto;padding:9px 12px">${tr.cookieSettingsBtn}</button>
      </div>`;

    document.getElementById('ck-b-pol').onclick = () => { window.SoundFX.click(); openLegalDocPage('cookie_policy'); };
    document.getElementById('ck-b-all').onclick = () => {
      Cookies.saveConsent(true);
      window.SoundFX.win();
      syncCookieBanner();
      toast(tr.cookieSavedAll, 'win');
      if (currentTab === 'PROFILE' && user()) render();
    };
    document.getElementById('ck-b-ess').onclick = () => {
      Cookies.saveConsent(false);
      window.SoundFX.click();
      syncCookieBanner();
      toast(tr.cookieSavedEss, '');
      if (currentTab === 'PROFILE' && user()) render();
    };
    document.getElementById('ck-b-cfg').onclick = () => {
      window.SoundFX.click();
      openCookieSettingsModal();
    };
  }

  function showSkinPreview(skin) {
    const tr = s(), lg = lang();
    openModal(`
      <div style="text-align:center">
        <div style="width:100%;max-width:265px;aspect-ratio:4/3;margin:0 auto 12px;border-radius:18px;overflow:hidden;border:2.5px solid ${RARITIES[skin.rar].color};box-shadow:0 0 28px ${RARITIES[skin.rar].color}55">
          <img src="${skin.img}" style="width:100%;height:100%;object-fit:cover" />
        </div>
        <span class="chip active" style="background:${RARITIES[skin.rar].color}">${RARITIES[skin.rar][lg]}</span>
        <div style="font-size:19px;font-weight:900;margin-top:8px">${skin[lg]}</div>
        <div class="sub-label">${lg === 'ru' ? skin.catRu : skin.catEn}</div>
        <div style="font-size:19px;font-weight:900;color:var(--gold);margin:8px 0 14px">${fmt(skin.price)} SU</div>
        <button id="sp-cls" class="btn btn-primary">${tr.close}</button>
      </div>`);
    document.getElementById('sp-cls').onclick = closeModal;
  }

  // ==================== AUTH SCREEN ====================
  const WEAK_PASS_SET = new Set([
    '123456', '1234567', '12345678', '123456789', '1234567890',
    'qwerty', 'qwerty123', 'qwertyuiop', 'password', 'password1', 'password123',
    'admin123', 'admin1234', 'shiftup', 'shiftup123', '111111', '000000',
    'abcdef', 'abc123', 'iloveyou', 'parol123', 'пароль123', 'йцукен', 'йцукен123'
  ]);

  function checkNickClient(raw) {
    const nick = String(raw || '').trim();
    if (nick.length < 3 || nick.length > 16) return false;
    if (nick.includes('@') || /\s{2,}/.test(nick)) return false;
    return /^[a-zA-Zа-яА-ЯёЁ0-9 _-]+$/.test(nick);
  }

  function evalPassClient(pass, nick, email) {
    const p = String(pass || '');
    const lenOk = p.length >= 6 && p.length <= 32;
    const noSpace = !/\s/.test(p);
    const hasLetter = /[a-zA-Zа-яА-ЯёЁ]/.test(p);
    const hasDigit = /\d/.test(p);
    const hasUpper = /[A-ZА-ЯЁ]/.test(p);
    const hasLower = /[a-zа-яё]/.test(p);
    const hasSymbol = /[^a-zA-Zа-яА-ЯёЁ0-9]/.test(p);
    const low = p.toLowerCase();
    const emUser = String(email || '').split('@')[0].toLowerCase();
    const isCommon = WEAK_PASS_SET.has(low)
      || (nick && low === String(nick).trim().toLowerCase())
      || (emUser.length >= 4 && low === emUser);

    const mixOk = hasLetter && hasDigit && noSpace && !isCommon;
    const strongExtra = (p.length >= 8 && ((hasUpper && hasLower) || hasSymbol)) || p.length >= 12;

    let score = 0;
    if (p.length > 0) score = 1;
    if (lenOk && mixOk) score = strongExtra ? 3 : 2;
    return {
      ok: lenOk && mixOk,
      score,
      lenOk,
      mixOk: hasLetter && hasDigit && noSpace,
      strongExtra,
      isCommon,
      noSpace
    };
  }

  function renderAuth() {
    const tr = s();
    let isReg = true;
    let resendTimer = null;
    let cooldownLeft = 0;

    $header.classList.add('hidden');
    $nav.classList.add('hidden');
    $vp.innerHTML = `
      <div class="auth-wrap">
        <div class="row-between">
          <span class="chip ${db.theme === 'dark' ? 'active' : ''}" id="au-th">${db.theme === 'dark' ? tr.tDark : tr.tLight}</span>
          <div class="row">
            <button class="chip ${db.lang === 'ru' ? 'active' : ''}" id="au-ru">RU</button>
            <button class="chip ${db.lang === 'en' ? 'active' : ''}" id="au-en">EN</button>
          </div>
        </div>
        <div class="auth-logo-wrap"><img src="${ASSET_BASE}img/ic_su_logo.png" class="auth-logo" /></div>
        <div style="text-align:center;font-size:28px;font-weight:900;letter-spacing:-0.5px">${tr.appTitle}</div>
        <div style="text-align:center;font-size:13px;color:var(--text-sub);font-weight:600;margin-bottom:10px">${tr.tagline}</div>
        <div style="text-align:center;margin-bottom:14px">
          <span class="chip active" style="background:linear-gradient(90deg,#F59E0B,#FBBF24);color:#2A1200">${tr.startBonus}</span>
        </div>
        <div class="card">
          <div class="row" style="margin-bottom:14px">
            <button id="au-t-reg" class="chip active" style="flex:1;padding:10px">${tr.reg}</button>
            <button id="au-t-log" class="chip" style="flex:1;padding:10px">${tr.login}</button>
          </div>

          <div style="position:relative">
            <input id="au-nick" class="field-input" maxlength="16" placeholder="${tr.nick}" value="${(Yandex.playerName || '').slice(0, 16)}" style="padding-right:52px" />
            <span id="au-nick-cnt" style="position:absolute;right:12px;top:12px;font-size:11px;color:var(--text-sub);font-weight:700">0/16</span>
          </div>
          <div id="au-nick-rule" style="font-size:11px;color:var(--text-sub);margin:-4px 0 8px 2px">${tr.nickRule}</div>

          <div id="au-email-box">
            <input id="au-email" class="field-input" type="email" maxlength="120" autocomplete="email" placeholder="${tr.emailPh}" />
            <div class="row" style="gap:8px;align-items:stretch;margin-bottom:8px">
              <input id="au-code" class="field-input" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="${tr.codePh}" style="flex:1;margin-bottom:0;letter-spacing:2px;font-weight:800" />
              <button id="au-send-code" type="button" class="btn btn-primary" style="width:auto;white-space:nowrap;padding:0 14px;font-size:12.5px">${tr.sendCode}</button>
            </div>
            <div id="au-spam-hint" class="hidden" style="font-size:11.5px;color:#10B981;font-weight:700;margin:-2px 0 8px">${tr.spamHint}</div>
          </div>

          <div style="position:relative">
            <input id="au-pass" class="field-input" type="password" maxlength="32" placeholder="${tr.pass}" style="padding-right:78px" />
            <span id="au-pass-cnt" style="position:absolute;right:38px;top:12px;font-size:11px;color:var(--text-sub);font-weight:700">0/32</span>
            <button id="au-pass-eye" type="button" style="position:absolute;right:8px;top:7px;background:none;border:none;color:var(--text-sub);font-size:16px;cursor:pointer;padding:4px">👁</button>
          </div>
          <div id="au-forgot-row" class="hidden" style="text-align:right;margin:-4px 0 8px">
            <button id="au-forgot" type="button" style="background:none;border:none;color:var(--primary);font-size:12.5px;font-weight:800;cursor:pointer;padding:2px 4px">${tr.forgotBtn}</button>
          </div>

          <div id="au-pass-meter" style="margin:-2px 0 10px">
            <div style="display:flex;gap:5px;margin-bottom:5px">
              <div id="pm-b1" style="flex:1;height:5px;border-radius:4px;background:var(--surface-2);transition:.2s"></div>
              <div id="pm-b2" style="flex:1;height:5px;border-radius:4px;background:var(--surface-2);transition:.2s"></div>
              <div id="pm-b3" style="flex:1;height:5px;border-radius:4px;background:var(--surface-2);transition:.2s"></div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:800;margin-bottom:4px">
              <span style="color:var(--text-sub)">${tr.passLbl}</span>
              <span id="pm-lbl" style="color:var(--text-sub)">—</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;font-size:11px;color:var(--text-sub)">
              <span id="pm-r1">• ${tr.pRuleLen}</span>
              <span id="pm-r2">• ${tr.pRuleMix}</span>
              <span id="pm-r3">• ${tr.pRuleStrong}</span>
            </div>
          </div>

          <div style="font-weight:900;font-size:14px;margin:8px 0 4px">${tr.legalTitle}</div>
          <label class="legal-row"><input id="cb1" type="checkbox" /><div><div>${tr.cOffer}</div><span class="doc-link" id="lk1">${tr.read}</span></div></label>
          <label class="legal-row"><input id="cb2" type="checkbox" /><div><div>${tr.cPriv}</div><span class="doc-link" id="lk2">${tr.read}</span></div></label>
          <label class="legal-row"><input id="cb3" type="checkbox" /><div><div>${tr.cVirt}</div><span class="doc-link" id="lk3">${tr.read}</span></div></label>
          <label id="cb4-wrap" class="legal-row" style="border-top:1px dashed rgba(148,163,184,0.25);padding-top:8px;margin-top:6px"><input id="cb4" type="checkbox" /><div><div style="color:var(--text-sub)">${tr.cMarketing}</div></div></label>

          <div id="au-err" class="hidden" style="color:var(--danger);font-size:12.5px;font-weight:800;margin:6px 0"></div>
          <button id="au-go" class="btn btn-primary" style="margin-top:10px" disabled>${tr.createBtn}</button>
          <div id="au-hint" class="sub-label" style="text-align:center;margin-top:8px">${tr.checkHint}</div>
        </div>
      </div>`;

    document.getElementById('au-ru').onclick = () => { clearInterval(resendTimer); db.lang = 'ru'; db.langManuallySet = true; persist(); render(); };
    document.getElementById('au-en').onclick = () => { clearInterval(resendTimer); db.lang = 'en'; db.langManuallySet = true; persist(); render(); };
    document.getElementById('au-th').onclick = () => { clearInterval(resendTimer); db.theme = db.theme === 'dark' ? 'light' : 'dark'; persist(); Bridge.setTheme(db.theme === 'dark'); render(); };
    document.getElementById('lk1').onclick = e => { e.preventDefault(); openLegalDocPage('public_offer'); };
    document.getElementById('lk2').onclick = e => { e.preventDefault(); openLegalDocPage('privacy_policy'); };
    document.getElementById('lk3').onclick = e => { e.preventDefault(); openLegalDocPage('simulator_rules'); };

    const cb1 = document.getElementById('cb1'), cb2 = document.getElementById('cb2'), cb3 = document.getElementById('cb3'), cb4 = document.getElementById('cb4'), cb4Wrap = document.getElementById('cb4-wrap');
    const goBtn = document.getElementById('au-go'), hint = document.getElementById('au-hint'), err = document.getElementById('au-err');
    const tReg = document.getElementById('au-t-reg'), tLog = document.getElementById('au-t-log');
    const nickInp = document.getElementById('au-nick');
    const nickCnt = document.getElementById('au-nick-cnt');
    const nickRule = document.getElementById('au-nick-rule');
    const emailBox = document.getElementById('au-email-box');
    const emailInp = document.getElementById('au-email');
    const codeInp = document.getElementById('au-code');
    const sendBtn = document.getElementById('au-send-code');
    const spamHint = document.getElementById('au-spam-hint');
    const passInp = document.getElementById('au-pass');
    const passCnt = document.getElementById('au-pass-cnt');
    const passEye = document.getElementById('au-pass-eye');
    const passMeter = document.getElementById('au-pass-meter');
    const forgotRow = document.getElementById('au-forgot-row');
    const forgotBtn = document.getElementById('au-forgot');
    const pmB1 = document.getElementById('pm-b1'), pmB2 = document.getElementById('pm-b2'), pmB3 = document.getElementById('pm-b3');
    const pmLbl = document.getElementById('pm-lbl');
    const pmR1 = document.getElementById('pm-r1'), pmR2 = document.getElementById('pm-r2'), pmR3 = document.getElementById('pm-r3');

    function showErr(m) { err.textContent = m; err.classList.remove('hidden'); window.SoundFX.fail(); }
    function clearErr() { err.classList.add('hidden'); }

    function updateCountersAndMeter() {
      const nv = nickInp.value;
      nickCnt.textContent = `${nv.length}/${isReg ? 16 : 120}`;
      const pv = passInp.value;
      passCnt.textContent = `${pv.length}/32`;

      if (!isReg) return;
      const st = evalPassClient(pv, nv, emailInp.value);
      const cOff = 'var(--surface-2)';
      const col = st.score === 1 ? '#EF4444' : (st.score === 2 ? '#F59E0B' : (st.score === 3 ? '#10B981' : cOff));
      pmB1.style.background = st.score >= 1 ? col : cOff;
      pmB2.style.background = st.score >= 2 ? col : cOff;
      pmB3.style.background = st.score >= 3 ? col : cOff;
      pmLbl.textContent = st.score === 0 ? '—' : (st.score === 1 ? tr.passWeak : (st.score === 2 ? tr.passMid : tr.passStrong));
      pmLbl.style.color = st.score === 0 ? 'var(--text-sub)' : col;

      pmR1.textContent = `${st.lenOk ? '✓' : '•'} ${tr.pRuleLen}`;
      pmR1.style.color = st.lenOk ? '#10B981' : 'var(--text-sub)';
      pmR2.textContent = `${st.mixOk ? '✓' : '•'} ${tr.pRuleMix}`;
      pmR2.style.color = st.mixOk ? '#10B981' : 'var(--text-sub)';
      pmR3.textContent = `${st.strongExtra ? '✓' : '•'} ${tr.pRuleStrong}`;
      pmR3.style.color = st.strongExtra ? '#10B981' : 'var(--text-sub)';
    }

    nickInp.oninput = updateCountersAndMeter;
    passInp.oninput = updateCountersAndMeter;
    emailInp.oninput = updateCountersAndMeter;
    updateCountersAndMeter();

    passEye.onclick = () => {
      passInp.type = passInp.type === 'password' ? 'text' : 'password';
      passEye.style.opacity = passInp.type === 'text' ? '1' : '0.6';
    };

    function startCooldown(sec) {
      clearInterval(resendTimer);
      cooldownLeft = Math.max(1, Number(sec) || 60);
      sendBtn.disabled = true;
      sendBtn.textContent = `${tr.resendIn} (${cooldownLeft}s)`;
      resendTimer = setInterval(() => {
        cooldownLeft -= 1;
        if (cooldownLeft <= 0) {
          clearInterval(resendTimer);
          sendBtn.disabled = false;
          sendBtn.textContent = tr.sendCode;
        } else {
          sendBtn.textContent = `${tr.resendIn} (${cooldownLeft}s)`;
        }
      }, 1000);
    }

    codeInp.oninput = () => {
      codeInp.value = codeInp.value.replace(/\D/g, '').slice(0, 6);
    };

    sendBtn.onclick = async () => {
      clearErr();
      const email = (emailInp.value || '').trim().toLowerCase();
      const nick = (nickInp.value || '').trim();
      if (!nick || !checkNickClient(nick)) return showErr(tr.errNick);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return showErr(tr.errEmail);
      if (!Net.httpBase) return showErr(tr.errSrvWake);

      sendBtn.disabled = true;
      sendBtn.textContent = tr.sendingCode;
      const resp = await Net.apiPost('/api/send-code', { email, nickname: nick });
      if (!resp) {
        sendBtn.disabled = false;
        sendBtn.textContent = tr.sendCode;
        return showErr(tr.errSrvWake);
      }
      if (resp.banned) {
        sendBtn.disabled = false;
        sendBtn.textContent = tr.sendCode;
        return showBanScreen(resp);
      }
      if (!resp.ok) {
        if (resp.code === 'COOLDOWN') {
          startCooldown(resp.retryAfterSec || 60);
          return showErr(resp.error || `${tr.resendIn} (${resp.retryAfterSec || 60}s)`);
        }
        sendBtn.disabled = false;
        sendBtn.textContent = tr.sendCode;
        if (resp.code === 'NICK_EXISTS') return showErr(resp.error || tr.errExists);
        if (resp.code === 'EMAIL_EXISTS') return showErr(resp.error || tr.errEmailExists);
        if (resp.code === 'MAIL_SEND_FAILED') return showErr(resp.error || tr.errMailFail);
        return showErr(resp.error || tr.errMailFail);
      }

      spamHint.classList.remove('hidden');
      toast(tr.spamHint, 'win');
      window.SoundFX.win();
      startCooldown(resp.cooldownSec || 60);
      codeInp.focus();
    };

    function sync() { const ok = cb1.checked && cb2.checked && cb3.checked; goBtn.disabled = !ok; hint.classList.toggle('hidden', ok); }
    [cb1, cb2, cb3].forEach(c => c.onchange = sync);

    tReg.onclick = () => {
      isReg = true;
      tReg.classList.add('active'); tLog.classList.remove('active');
      emailBox.classList.remove('hidden');
      passMeter.classList.remove('hidden');
      nickRule.classList.remove('hidden');
      forgotRow.classList.add('hidden');
      if (cb4Wrap) cb4Wrap.classList.remove('hidden');
      nickInp.maxLength = 16;
      nickInp.placeholder = tr.nick;
      goBtn.textContent = tr.createBtn;
      clearErr();
      updateCountersAndMeter();
    };
    tLog.onclick = () => {
      isReg = false;
      tLog.classList.add('active'); tReg.classList.remove('active');
      emailBox.classList.add('hidden');
      passMeter.classList.add('hidden');
      nickRule.classList.add('hidden');
      forgotRow.classList.remove('hidden');
      if (cb4Wrap) cb4Wrap.classList.add('hidden');
      nickInp.maxLength = 120;
      nickInp.placeholder = tr.nickOrEmail;
      goBtn.textContent = tr.loginBtn;
      clearErr();
      updateCountersAndMeter();
    };

    function openForgotPasswordModal(prefillIdent) {
      let fpTimer = null;
      let fpLeft = 0;
      openModal(`
        <div>
          <div style="font-size:19px;font-weight:900;margin-bottom:4px">${tr.forgotTitle}</div>
          <div class="sub-label" style="margin-bottom:12px">${tr.forgotDesc}</div>

          <input id="fp-ident" class="field-input" maxlength="120" placeholder="${tr.forgotNickPh}" value="${(prefillIdent || '').replace(/"/g, '&quot;')}" />

          <div class="row" style="gap:8px;align-items:stretch;margin-bottom:8px">
            <input id="fp-code" class="field-input" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="${tr.codePh}" style="flex:1;margin-bottom:0;letter-spacing:2px;font-weight:800" />
            <button id="fp-send" type="button" class="btn btn-primary" style="width:auto;white-space:nowrap;padding:0 14px;font-size:12.5px">${tr.sendCode}</button>
          </div>
          <div id="fp-sent" class="hidden" style="font-size:11.5px;color:#10B981;font-weight:700;margin:-2px 0 10px">${tr.forgotSent}</div>

          <div style="position:relative">
            <input id="fp-pass" class="field-input" type="password" maxlength="32" placeholder="${tr.forgotNewPass}" style="padding-right:78px" />
            <span id="fp-pass-cnt" style="position:absolute;right:38px;top:12px;font-size:11px;color:var(--text-sub);font-weight:700">0/32</span>
            <button id="fp-eye" type="button" style="position:absolute;right:8px;top:7px;background:none;border:none;color:var(--text-sub);font-size:16px;cursor:pointer;padding:4px">👁</button>
          </div>
          <div style="margin:-2px 0 10px">
            <div style="display:flex;gap:5px;margin-bottom:5px">
              <div id="fp-b1" style="flex:1;height:5px;border-radius:4px;background:var(--surface-2);transition:.2s"></div>
              <div id="fp-b2" style="flex:1;height:5px;border-radius:4px;background:var(--surface-2);transition:.2s"></div>
              <div id="fp-b3" style="flex:1;height:5px;border-radius:4px;background:var(--surface-2);transition:.2s"></div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:800">
              <span style="color:var(--text-sub)">${tr.passLbl}</span>
              <span id="fp-lbl" style="color:var(--text-sub)">—</span>
            </div>
          </div>

          <div id="fp-err" class="hidden" style="color:var(--danger);font-size:12.5px;font-weight:800;margin:6px 0"></div>

          <div class="row" style="gap:8px;margin-top:10px">
            <button id="fp-go" type="button" class="btn btn-primary" style="flex:1">${tr.forgotSubmit}</button>
            <button id="fp-cls" type="button" class="btn btn-ghost">${tr.cancel}</button>
          </div>
        </div>`, false);

      const fpIdent = document.getElementById('fp-ident');
      const fpCode = document.getElementById('fp-code');
      const fpSend = document.getElementById('fp-send');
      const fpSent = document.getElementById('fp-sent');
      const fpPass = document.getElementById('fp-pass');
      const fpPassCnt = document.getElementById('fp-pass-cnt');
      const fpEye = document.getElementById('fp-eye');
      const fpB1 = document.getElementById('fp-b1'), fpB2 = document.getElementById('fp-b2'), fpB3 = document.getElementById('fp-b3');
      const fpLbl = document.getElementById('fp-lbl');
      const fpErr = document.getElementById('fp-err');
      const fpGo = document.getElementById('fp-go');
      const fpCls = document.getElementById('fp-cls');

      function showFpErr(m) { fpErr.textContent = m; fpErr.classList.remove('hidden'); window.SoundFX.fail(); }
      function clearFpErr() { fpErr.classList.add('hidden'); }

      function startFpCooldown(sec) {
        clearInterval(fpTimer);
        fpLeft = Math.max(1, Number(sec) || 60);
        fpSend.disabled = true;
        fpSend.textContent = `${tr.resendIn} (${fpLeft}s)`;
        fpTimer = setInterval(() => {
          fpLeft -= 1;
          if (fpLeft <= 0) {
            clearInterval(fpTimer);
            fpSend.disabled = false;
            fpSend.textContent = tr.sendCode;
          } else {
            fpSend.textContent = `${tr.resendIn} (${fpLeft}s)`;
          }
        }, 1000);
      }

      function updateFpMeter() {
        const pv = fpPass.value;
        fpPassCnt.textContent = `${pv.length}/32`;
        const st = evalPassClient(pv, fpIdent.value, '');
        const cOff = 'var(--surface-2)';
        const col = st.score === 1 ? '#EF4444' : (st.score === 2 ? '#F59E0B' : (st.score === 3 ? '#10B981' : cOff));
        fpB1.style.background = st.score >= 1 ? col : cOff;
        fpB2.style.background = st.score >= 2 ? col : cOff;
        fpB3.style.background = st.score >= 3 ? col : cOff;
        fpLbl.textContent = st.score === 0 ? '—' : (st.score === 1 ? tr.passWeak : (st.score === 2 ? tr.passMid : tr.passStrong));
        fpLbl.style.color = st.score === 0 ? 'var(--text-sub)' : col;
      }

      fpPass.oninput = updateFpMeter;
      fpIdent.oninput = updateFpMeter;
      fpCode.oninput = () => { fpCode.value = fpCode.value.replace(/\D/g, '').slice(0, 6); };
      fpEye.onclick = () => {
        fpPass.type = fpPass.type === 'password' ? 'text' : 'password';
        fpEye.style.opacity = fpPass.type === 'text' ? '1' : '0.6';
      };

      fpCls.onclick = () => { clearInterval(fpTimer); closeModal(); };

      fpSend.onclick = async () => {
        clearFpErr();
        const ident = fpIdent.value.trim();
        if (ident.length < 3) return showFpErr(tr.errNick);
        if (!Net.httpBase) return showFpErr(tr.errSrvWake);

        fpSend.disabled = true;
        fpSend.textContent = tr.sendingCode;
        const resp = await Net.apiPost('/api/forgot-password/send-code', { identifier: ident });
        if (!resp) {
          fpSend.disabled = false;
          fpSend.textContent = tr.sendCode;
          return showFpErr(tr.errSrvWake);
        }
        if (resp.banned) {
          clearInterval(fpTimer);
          closeModal();
          return showBanScreen(resp);
        }
        if (!resp.ok) {
          if (resp.code === 'COOLDOWN') {
            startFpCooldown(resp.retryAfterSec || 60);
            return showFpErr(resp.error || `${tr.resendIn} (${resp.retryAfterSec || 60}s)`);
          }
          fpSend.disabled = false;
          fpSend.textContent = tr.sendCode;
          if (resp.code === 'ACCOUNT_NOT_FOUND') return showFpErr(tr.forgotNotFound);
          if (resp.code === 'NO_EMAIL') return showFpErr(tr.forgotNoEmail);
          return showFpErr(resp.error || tr.errMailFail);
        }

        fpSent.classList.remove('hidden');
        toast(tr.forgotSent, 'win');
        window.SoundFX.win();
        startFpCooldown(resp.cooldownSec || 60);
        fpCode.focus();
      };

      fpGo.onclick = async () => {
        clearFpErr();
        const ident = fpIdent.value.trim();
        const code = fpCode.value.replace(/\D/g, '').trim();
        const nextPass = fpPass.value;

        if (ident.length < 3) return showFpErr(tr.errNick);
        if (code.length !== 6) return showFpErr(tr.errCode);
        const pv = evalPassClient(nextPass, ident, '');
        if (!pv.lenOk) return showFpErr(tr.errPass);
        if (!pv.ok) return showFpErr(tr.errPassWeak);
        if (!Net.httpBase) return showFpErr(tr.errSrvWake);

        fpGo.disabled = true;
        const resp = await Net.apiPost('/api/forgot-password/confirm', { identifier: ident, code, newPassword: nextPass });
        fpGo.disabled = false;
        if (!resp) return showFpErr(tr.errSrvWake);
        if (resp.banned) {
          clearInterval(fpTimer);
          closeModal();
          return showBanScreen(resp);
        }
        if (!resp.ok) {
          if (resp.code === 'CODE_EXPIRED') return showFpErr(tr.errCodeExpired);
          if (resp.code === 'CODE_TOO_MANY_TRIES') return showFpErr(tr.errCodeTries);
          if (resp.code === 'ACCOUNT_NOT_FOUND') return showFpErr(tr.forgotNotFound);
          return showFpErr(resp.error || tr.errCode);
        }

        clearInterval(fpTimer);
        delete db.accounts[ident.toLowerCase()];
        persist();
        closeModal();
        nickInp.value = ident;
        passInp.value = '';
        updateCountersAndMeter();
        window.SoundFX.win();
        toast(tr.forgotOk, 'win');
        passInp.focus();
      };
    }

    forgotBtn.onclick = () => {
      window.SoundFX.click();
      openForgotPasswordModal(nickInp.value.trim());
    };

    goBtn.onclick = async () => {
      clearErr();
      const nick = nickInp.value.trim();
      const pass = passInp.value;
      if (!nick || !pass) return showErr(tr.errEmpty);

      if (isReg) {
        const email = (emailInp.value || '').trim().toLowerCase();
        const emailCode = (codeInp.value || '').replace(/\D/g, '').trim();
        if (!checkNickClient(nick)) return showErr(tr.errNick);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return showErr(tr.errEmail);
        if (emailCode.length !== 6) return showErr(tr.errCode);

        const pv = evalPassClient(pass, nick, email);
        if (!pv.lenOk) return showErr(tr.errPass);
        if (!pv.ok) return showErr(tr.errPassWeak);

        if (!Net.httpBase) {
          const localSameEmail = Object.values(db.accounts).find(a => (a.email || '').toLowerCase() === email);
          if (localSameEmail) return showErr(tr.errEmailExists);
          if (db.accounts[nick.toLowerCase()]) return showErr(tr.errExists);
        }

        goBtn.disabled = true;

        let serverAcc = null;
        if (Net.httpBase) {
          const imeiCode = Plat.getDeviceFingerprintHash();
          const marketingOptIn = !!(cb4 && cb4.checked);
          const resp = await Net.apiPost('/api/register', { nickname: nick, email, emailCode, password: pass, imeiCode, marketingOptIn });
          if (!resp) {
            goBtn.disabled = false;
            return showErr(tr.errSrvWake);
          }
          if (resp.banned) { goBtn.disabled = false; return showBanScreen(resp); }
          if (!resp.ok) {
            goBtn.disabled = false;
            if (resp.code === 'NICK_EXISTS') return showErr(tr.errExists);
            if (resp.code === 'EMAIL_EXISTS') return showErr(tr.errEmailExists);
            if (resp.code === 'CODE_EXPIRED') return showErr(tr.errCodeExpired);
            if (resp.code === 'CODE_TOO_MANY_TRIES') return showErr(tr.errCodeTries);
            if (resp.code === 'CODE_INVALID') return showErr(resp.error || tr.errCode);
            if (resp.code === 'INVALID_EMAIL') return showErr(tr.errEmail);
            return showErr(resp.error || tr.errExists);
          }
          serverAcc = resp.account || null;
        }

        const salt = serverAcc?.salt || Bridge.salt();
        const passHash = serverAcc?.passHash || Bridge.hashPass(pass, salt);
        const assignedId = serverAcc?.id || Plat.generateLocalPlayerId(Object.values(db.accounts).map(a => a.id).filter(Boolean));

        clearInterval(resendTimer);
        const newAcc = {
          id: assignedId,
          nickname: nick,
          email,
          marketingOptIn: serverAcc ? !!serverAcc.marketingOptIn : !!(cb4 && cb4.checked),
          customRank: serverAcc?.customRank || '',
          salt,
          passHash,
          balance: serverAcc?.balance ?? 10000,
          inventory: [],
          casesOpened: 0,
          gamesPlayed: 0,
          upgradesTotal: 0,
          upgradesWon: 0,
          contractsDone: 0,
          bestSkinId: null,
          lastDailyAt: 0,
          lastFreeCaseAt: 0,
          claimedQuests: []
        };
        db.accounts[nick.toLowerCase()] = newAcc;
        db.activeNick = nick;
        persist();
        if (Net.isConnected()) { Net.identify(newAcc); Net.syncAccount({ ...newAcc, rank: getRank(newAcc) }); }
        window.SoundFX.win();
        toast(`${tr.yourIdLabel} ${assignedId}`, 'win');
        currentTab = 'GAMES';
        render();
      } else {
        goBtn.disabled = true;
        if (Net.httpBase) {
          const imeiCode = Plat.getDeviceFingerprintHash();
          const resp = await Net.apiPost('/api/login', { nickname: nick, password: pass, imeiCode });
          if (resp) {
            if (resp.banned) { goBtn.disabled = false; return showBanScreen(resp); }
            if (resp.ok && resp.needEmailCode && resp.challengeId) {
              goBtn.disabled = false;
              let lcTimer = null;
              let lcLeft = Math.max(1, Number(resp.cooldownSec) || 60);
              openModal(`
                <div>
                  <div style="font-size:19px;font-weight:900;margin-bottom:4px">${tr.loginCodeTitle}</div>
                  <div class="sub-label" style="margin-bottom:12px">${tr.loginCodeDesc}</div>
                  <div class="row" style="gap:8px;align-items:stretch;margin-bottom:8px">
                    <input id="lc-code" class="field-input" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="${tr.codePh}" style="flex:1;margin-bottom:0;letter-spacing:2px;font-weight:800" />
                    <button id="lc-resend" type="button" class="btn btn-ghost" style="width:auto;white-space:nowrap;padding:0 12px;font-size:12px" disabled>${tr.resendIn} (${lcLeft}s)</button>
                  </div>
                  <div id="lc-err" class="hidden" style="color:var(--danger);font-size:12.5px;font-weight:800;margin:6px 0"></div>
                  <div class="row" style="gap:8px;margin-top:10px">
                    <button id="lc-go" type="button" class="btn btn-primary" style="flex:1">${tr.loginCodeConfirm}</button>
                    <button id="lc-cls" type="button" class="btn btn-ghost">${tr.cancel}</button>
                  </div>
                </div>`, false);

              const lcCode = document.getElementById('lc-code');
              const lcResend = document.getElementById('lc-resend');
              const lcErr = document.getElementById('lc-err');
              const lcGo = document.getElementById('lc-go');
              const lcCls = document.getElementById('lc-cls');

              function showLcErr(m) { lcErr.textContent = m; lcErr.classList.remove('hidden'); window.SoundFX.fail(); }
              function startLcCooldown(sec) {
                clearInterval(lcTimer);
                lcLeft = Math.max(1, Number(sec) || 60);
                lcResend.disabled = true;
                lcResend.textContent = `${tr.resendIn} (${lcLeft}s)`;
                lcTimer = setInterval(() => {
                  lcLeft -= 1;
                  if (lcLeft <= 0) {
                    clearInterval(lcTimer);
                    lcResend.disabled = false;
                    lcResend.textContent = tr.sendCode;
                  } else {
                    lcResend.textContent = `${tr.resendIn} (${lcLeft}s)`;
                  }
                }, 1000);
              }
              startLcCooldown(lcLeft);
              lcCode.oninput = () => { lcCode.value = lcCode.value.replace(/\D/g, '').slice(0, 6); };
              lcCode.focus();

              lcCls.onclick = () => { clearInterval(lcTimer); closeModal(); };
              lcResend.onclick = async () => {
                lcErr.classList.add('hidden');
                lcResend.disabled = true;
                lcResend.textContent = tr.sendingCode;
                const rr = await Net.apiPost('/api/login/resend-code', { challengeId: resp.challengeId });
                if (!rr) { lcResend.disabled = false; lcResend.textContent = tr.sendCode; return showLcErr(tr.errSrvWake); }
                if (!rr.ok) {
                  if (rr.code === 'COOLDOWN') { startLcCooldown(rr.retryAfterSec || 60); return showLcErr(rr.error || tr.errRateLimit); }
                  lcResend.disabled = false; lcResend.textContent = tr.sendCode;
                  return showLcErr(rr.error || tr.errMailFail);
                }
                toast(tr.loginCodeDesc, 'win');
                window.SoundFX.win();
                startLcCooldown(rr.cooldownSec || 60);
              };

              lcGo.onclick = async () => {
                lcErr.classList.add('hidden');
                const code = lcCode.value.replace(/\D/g, '').trim();
                if (code.length !== 6) return showLcErr(tr.errCode);
                lcGo.disabled = true;
                const cf = await Net.apiPost('/api/login/confirm', { challengeId: resp.challengeId, code, imeiCode });
                lcGo.disabled = false;
                if (!cf) return showLcErr(tr.errSrvWake);
                if (cf.banned) { clearInterval(lcTimer); closeModal(); return showBanScreen(cf); }
                if (!cf.ok || !cf.account) {
                  if (cf.code === 'CODE_EXPIRED') return showLcErr(tr.errCodeExpired);
                  if (cf.code === 'CODE_TOO_MANY_TRIES') return showLcErr(tr.errCodeTries);
                  return showLcErr(cf.error || tr.errCode);
                }
                clearInterval(lcTimer);
                closeModal();
                const merged = {
                  ...cf.account,
                  inventory: Array.isArray(cf.account.inventory) ? cf.account.inventory : [],
                  claimedQuests: Array.isArray(cf.account.claimedQuests) ? cf.account.claimedQuests : []
                };
                db.accounts[merged.nickname.toLowerCase()] = merged;
                db.activeNick = merged.nickname;
                persist();
                if (Net.isConnected()) Net.identify(merged);
                window.SoundFX.win();
                currentTab = 'GAMES';
                render();
              };
              return;
            }
            if (resp.ok && resp.account) {
              const merged = {
                ...resp.account,
                inventory: Array.isArray(resp.account.inventory) ? resp.account.inventory : [],
                claimedQuests: Array.isArray(resp.account.claimedQuests) ? resp.account.claimedQuests : []
              };
              db.accounts[merged.nickname.toLowerCase()] = merged;
              db.activeNick = merged.nickname;
              persist();
              if (Net.isConnected()) Net.identify(merged);
              window.SoundFX.win();
              currentTab = 'GAMES';
              render();
              return;
            }
            if (resp.code === 'INVALID_CREDENTIALS') {
              goBtn.disabled = false;
              return showErr(tr.errLogin);
            }
            if (!resp.ok) {
              goBtn.disabled = false;
              return showErr(resp.error || tr.errLogin);
            }
          }
        }
        goBtn.disabled = false;
        const lowKey = nick.toLowerCase();
        const acc = db.accounts[lowKey] || Object.values(db.accounts).find(a => (a.email || '').toLowerCase() === lowKey);
        if (!acc && Net.httpBase) return showErr(tr.errSrvWake);
        if (!acc || !Bridge.verifyPass(pass, acc.salt, acc.passHash)) return showErr(tr.errLogin);
        if (!acc.id) acc.id = Plat.generateLocalPlayerId(Object.values(db.accounts).map(a => a.id).filter(Boolean));
        db.activeNick = acc.nickname;
        persist();
        if (Net.isConnected()) Net.identify(acc);
        window.SoundFX.win();
        currentTab = 'GAMES';
        render();
      }
    };
  }

  // ==================== GAMES LOBBY (LIVE MOVING ONLINE + LIVE SKIN DROPS) ====================
  function renderGamesHub() {
    const tr = s(), lg = lang();
    $vp.innerHTML = `
      <div class="live-ticker" data-live-ticker="hub">${liveFeed.map(buildTickerCardHtml).join('')}</div>
      <div class="sec-title">${tr.tabGames}</div>
      <div class="games-grid">
        ${GAMES.map(g => `
          <div class="game-tile" data-gm="${g.id}">
            <img src="${g.img}" alt="${g[lg]}" />
            <div class="tile-online"><span class="pulse-dot"></span><span data-game-online="${g.id}">${fmt(getDisplayGameOnline(g.id))} ${tr.playing}</span></div>
            ${g.badge ? `<div class="tile-badge">${g.badge}</div>` : ''}
            <div class="tile-title">${g[lg]}</div>
          </div>`).join('')}
      </div>`;

    $vp.querySelectorAll('.game-tile').forEach(t => t.onclick = () => {
      window.SoundFX.click();
      const id = t.dataset.gm;
      if (id === 'CASES') { currentTab = 'CASES'; activeGame = null; activeCaseId = null; }
      else { activeGame = id; }
      render();
    });
  }

  // ==================== CASES SHOWCASE (PIXEL-PERFECT 320:228 RATIO + LIVE SEARCH WITHOUT BLUR) ====================
  let caseFilter = { cat: 'ALL', q: '', desc: false };
  function renderCasesShowcase() {
    const tr = s(), lg = lang();
    const cats = [['ALL',tr.catAll],['FREE',tr.catFree],['CLASSIC',tr.catClassic],['CYBER',tr.catCyber],['ELITE',tr.catElite],['LEGEND',tr.catLegend]];

    $vp.innerHTML = `
      <div class="search-bar">
        <input id="cs-q" class="search-in" placeholder="${tr.searchCases}" value="${caseFilter.q}" />
        <button id="cs-sort" class="chip active">${caseFilter.desc ? tr.sortExp : tr.sortCheap}</button>
      </div>
      <div class="chips-scroll" style="margin-bottom:10px" id="cs-cats">
        ${cats.map(([id, nm]) => `<button class="chip ${caseFilter.cat === id ? 'active' : ''}" data-cat="${id}">${nm}</button>`).join('')}
      </div>
      <div id="cs-body"></div>`;

    const bodyEl = document.getElementById('cs-body');
    const sortBtn = document.getElementById('cs-sort');

    function paintCasesBody() {
      const list = CASES.filter(c => {
        if (caseFilter.cat !== 'ALL' && c.cat !== caseFilter.cat) return false;
        if (caseFilter.q && !c[lg].toLowerCase().includes(caseFilter.q.toLowerCase())) return false;
        return true;
      }).sort((a, b) => caseFilter.desc ? b.price - a.price : a.price - b.price);

      bodyEl.innerHTML = `
        <div class="sec-title" style="font-size:16px">${tr.casesTitle} • ${list.length}</div>
        <div class="two-grid">
          ${list.map(c => `
            <div class="case-card" style="border-color:${c.accent}66" data-open-case="${c.id}">
              <div class="case-img-wrap">
                <img src="${c.img}" />
              </div>
              <div class="case-card-foot">
                <div class="skin-name" style="margin:0">${c[lg]}</div>
                <span class="case-price-pill ${c.free ? 'free' : ''}">${c.free ? tr.freeBadge : fmt(c.price) + ' SU'}</span>
              </div>
            </div>`).join('')}
        </div>`;

      bodyEl.querySelectorAll('[data-open-case]').forEach(el => el.onclick = () => {
        activeCaseId = el.dataset.openCase;
        window.SoundFX.click();
        render();
      });
    }

    document.getElementById('cs-q').oninput = e => { caseFilter.q = e.target.value; paintCasesBody(); };
    sortBtn.onclick = () => {
      caseFilter.desc = !caseFilter.desc;
      sortBtn.textContent = caseFilter.desc ? tr.sortExp : tr.sortCheap;
      window.SoundFX.click();
      paintCasesBody();
    };
    $vp.querySelectorAll('#cs-cats button').forEach(b => b.onclick = () => {
      caseFilter.cat = b.dataset.cat;
      $vp.querySelectorAll('#cs-cats button').forEach(x => x.classList.toggle('active', x.dataset.cat === caseFilter.cat));
      window.SoundFX.click();
      paintCasesBody();
    });
    paintCasesBody();
  }

  // ==================== DEDICATED CASE OPEN SCREEN (1:1 HiDPI EXACT 4:3 ROULETTE + MULTI-REEL x1/x2/x3!) ====================
  let caseOpenFast = false;
  let caseMulti = 1;
  function renderCaseDetail(caseId) {
    const tr = s(), lg = lang(), u = user();
    const selCase = CASES.find(c => c.id === caseId) || CASES[0];
    if (selCase.free) caseMulti = 1;
    const pool = selCase.skins.map(getSkin).filter(Boolean).sort((a, b) => a.price - b.price);
    const freeRem = Math.max(0, DAY_MS - (Date.now() - (u.lastFreeCaseAt || 0)));
    const totalCost = selCase.free ? 0 : selCase.price * caseMulti;
    const canOpen = selCase.free ? freeRem === 0 : u.balance >= totalCost;
    const openLbl = selCase.free
      ? (freeRem === 0 ? tr.openFree : `${tr.readyIn} ${Math.floor(freeRem/3600000)}${tr.hS} ${Math.floor((freeRem%3600000)/60000)}${tr.mS}`)
      : `${tr.open} x${caseMulti} • ${fmt(totalCost)} SU`;

    const reelCount = selCase.free ? 1 : caseMulti;
    const reelH = reelCount === 1 ? 152 : (reelCount === 2 ? 120 : 108);

    $vp.innerHTML = `
      <div class="stage-card" style="border-color:${selCase.accent}">
        <div class="row-between" style="margin-bottom:10px">
          <div class="row" style="gap:10px;min-width:0;flex:1">
            <img src="${selCase.img}" style="width:56px;height:40px;border-radius:9px;object-fit:cover;flex-shrink:0;border:1px solid ${selCase.accent}" />
            <div style="min-width:0">
              <div style="font-size:17px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${selCase[lg]}</div>
              <div style="font-size:11px;color:#94A3B8;font-weight:700">${lg === 'ru' ? selCase.subRu : selCase.subEn}</div>
            </div>
          </div>
          <button id="cd-fast" class="chip mint ${caseOpenFast ? 'active' : ''}" style="padding:5px 11px;font-size:11px;flex-shrink:0">${tr.fast}</button>
        </div>

        <div id="cd-reels" class="reels-stack">
          ${Array.from({ length: reelCount }, (_, rIdx) => `
            <div class="reel-viewport">
              <canvas id="cd-cv-${rIdx}" style="width:100%;height:${reelH}px;display:block"></canvas>
            </div>`).join('')}
        </div>

        ${!selCase.free ? `
          <div class="row" style="margin-top:10px" id="cd-multi">
            ${[1, 2, 3].map(n => `<button class="chip ${caseMulti === n ? 'active' : ''}" style="flex:1" data-m="${n}">x${n}</button>`).join('')}
          </div>` : ''}

        <button id="cd-open" class="btn btn-primary" style="margin-top:10px;background:linear-gradient(180deg,${selCase.accent},${selCase.accent}cc)" ${canOpen ? '' : 'disabled'}>${openLbl}</button>
      </div>

      <div class="sec-title" style="font-size:16px">${tr.contents}</div>
      <div class="two-grid">
        ${pool.map(sk => {
          const ch = dropChance(selCase, sk);
          const chStr = ch < 0.01 ? '0.01%' : (ch < 1 ? ch.toFixed(2) + '%' : ch.toFixed(1) + '%');
          return `<div class="skin-card" style="border-color:${RARITIES[sk.rar].color}" data-inspect="${sk.id}">
            <div class="skin-img-wrap">
              <img src="${sk.img}" />
              <span class="rar-tag" style="background:${RARITIES[sk.rar].color}">${RARITIES[sk.rar][lg]}</span>
              <span class="chance-tag">${chStr}</span>
            </div>
            <div class="skin-name">${sk[lg]}</div>
            <div class="skin-price">${fmt(sk.price)} SU</div>
          </div>`;
        }).join('')}
      </div>`;

    const canvases = Array.from({ length: reelCount }, (_, i) => document.getElementById(`cd-cv-${i}`));
    let reelsData = Array.from({ length: reelCount }, (_, rIdx) =>
      Array.from({ length: 16 }, (_, i) => pool[(i + rIdx * 3) % pool.length])
    );
    let scrollXs = Array(reelCount).fill(0);
    let spinning = false, alive = true, rafId = 0;

    // Exact 4:3 card geometry in real CSS pixels -> ZERO stretching!
    const imgH = reelCount === 1 ? 86 : (reelCount === 2 ? 66 : 58);
    const imgW = Math.round(imgH * (4 / 3)); // 115x86, 88x66, 77x58 — EXACT 4:3!
    const cW = imgW + 12;
    const gap = 8;
    const step = cW + gap;

    function drawSingleReel(rIdx) {
      if (!alive) return;
      const cv = canvases[rIdx];
      if (!cv) return;
      const { ctx, W, H } = window.CanvasKit.fit(cv, reelH);
      const reel = reelsData[rIdx];
      const scrollX = scrollXs[rIdx];

      ctx.fillStyle = '#0B1020';
      ctx.fillRect(0, 0, W, H);

      const topPad = 8;
      const cardH = H - topPad * 2;
      const first = Math.max(0, Math.floor(scrollX / step) - 1);
      const last = Math.min(reel.length - 1, Math.ceil((scrollX + W) / step) + 1);

      for (let i = first; i <= last; i++) {
        const sk = reel[i];
        const x = i * step - scrollX;
        const rarCol = RARITIES[sk.rar].color;

        // Card container
        ctx.fillStyle = '#171F36';
        ctx.beginPath(); ctx.roundRect(x, topPad, cW, cardH, 12); ctx.fill();

        // Exact 4:3 skin image via drawCover (NEVER stretched!)
        const im = imgMap[sk.id];
        const ix = x + 6, iy = topPad + 6;
        if (im && im.complete && im.naturalWidth) {
          ctx.save();
          ctx.beginPath(); ctx.roundRect(ix, iy, imgW, imgH, 8); ctx.clip();
          window.CanvasKit.drawCover(ctx, im, ix, iy, imgW, imgH);
          ctx.restore();
        }

        // Skin title & price below image
        ctx.textAlign = 'center';
        if (reelCount === 1) {
          ctx.fillStyle = '#E2E8F0';
          ctx.font = '700 10.5px -apple-system, sans-serif';
          const shortName = sk[lg].length > 14 ? sk[lg].slice(0, 13) + '…' : sk[lg];
          ctx.fillText(shortName, x + cW / 2, iy + imgH + 14);
          ctx.fillStyle = '#FBBF24';
          ctx.font = '900 11.5px -apple-system, sans-serif';
          ctx.fillText(`${fmt(sk.price)} SU`, x + cW / 2, iy + imgH + 29);
        } else {
          ctx.fillStyle = '#FBBF24';
          ctx.font = '900 10.5px -apple-system, sans-serif';
          ctx.fillText(`${fmt(sk.price)} SU`, x + cW / 2, topPad + cardH - 7);
        }

        // Crisp rarity outline
        ctx.strokeStyle = rarCol;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(x + 0.5, topPad + 0.5, cW - 1, cardH - 1, 12); ctx.stroke();
      }

      // Crisp gold center needle + triangles
      ctx.save();
      ctx.strokeStyle = '#FBBF24'; ctx.lineWidth = 2.5;
      ctx.shadowColor = '#FBBF24'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke();
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath(); ctx.moveTo(W/2 - 7, 0); ctx.lineTo(W/2 + 7, 0); ctx.lineTo(W/2, 9); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(W/2 - 7, H); ctx.lineTo(W/2 + 7, H); ctx.lineTo(W/2, H - 9); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    function drawAllReels() {
      for (let i = 0; i < reelCount; i++) drawSingleReel(i);
    }

    const imgMap = {};
    pool.forEach(sk => { const im = new Image(); im.onload = () => { if (!spinning) drawAllReels(); }; im.src = sk.img; imgMap[sk.id] = im; });
    requestAnimationFrame(drawAllReels);

    function showDropsModal(wonList) {
      const sum = wonList.reduce((a, b) => a + b.price, 0);
      openModal(`
        <div style="text-align:center">
          <div class="sec-title">${tr.yourDrop}</div>
          ${wonList.length === 1 ? `
            <div class="modal-skin-hero" style="border:2.5px solid ${RARITIES[wonList[0].rar].color};box-shadow:0 0 28px ${RARITIES[wonList[0].rar].color}66">
              <img src="${wonList[0].img}" />
            </div>
            <span class="chip active" style="background:${RARITIES[wonList[0].rar].color}">${RARITIES[wonList[0].rar][lg]}</span>
            <div style="font-size:19px;font-weight:900;margin-top:8px">${wonList[0][lg]}</div>
            <div style="font-size:18px;font-weight:900;color:var(--gold);margin:4px 0 16px">${fmt(sum)} SU</div>` : `
            <div class="multi-drop-grid">
              ${wonList.map(sk => `
                <div class="skin-card" style="border-color:${RARITIES[sk.rar].color}">
                  <div class="skin-img-wrap"><img src="${sk.img}" /><span class="rar-tag" style="background:${RARITIES[sk.rar].color}">${RARITIES[sk.rar][lg]}</span></div>
                  <div class="skin-name">${sk[lg]}</div>
                  <div class="skin-price">${fmt(sk.price)} SU</div>
                </div>`).join('')}
            </div>`}
          <button id="dr-keep" class="btn btn-primary" style="margin-bottom:8px">${wonList.length > 1 ? tr.keepAll : tr.keep}</button>
          <button id="dr-sell" class="btn btn-ghost" style="border-color:var(--gold);color:var(--gold)">${tr.sellFor} ${fmt(sum)} SU</button>
        </div>`, false);
      document.getElementById('dr-keep').onclick = () => {
        updateUser(acc => { wonList.forEach(sk => { acc.inventory.unshift(createInvEntry(sk)); trackBest(acc, sk); }); });
        const bestWon = [...wonList].sort((a, b) => b.price - a.price)[0];
        if (bestWon) {
          Net.logAction(user(), 'case', `Открыт кейс ${selCase.ru} x${wonList.length}`, `Дроп: ${bestWon.ru} (${fmt(bestWon.price)} SU)`);
          if (Net.isConnected()) Net.broadcastDrop(user().nickname, bestWon.id, selCase.price > 0 ? (bestWon.price / selCase.price).toFixed(1) : '1.0');
        }
        window.SoundFX.click(); closeModal(); render();
      };
      document.getElementById('dr-sell').onclick = () => {
        updateUser(acc => { acc.balance += sum; });
        window.SoundFX.click(); closeModal(); render();
      };
    }

    document.getElementById('cd-fast').onclick = () => { if (!spinning) { caseOpenFast = !caseOpenFast; window.SoundFX.click(); render(); } };
    $vp.querySelectorAll('#cd-multi button').forEach(b => b.onclick = () => { if (!spinning) { caseMulti = Number(b.dataset.m); window.SoundFX.click(); render(); } });
    $vp.querySelectorAll('[data-inspect]').forEach(el => el.onclick = () => { const sk = getSkin(el.dataset.inspect); if (sk) { window.SoundFX.click(); showSkinPreview(sk); } });

    document.getElementById('cd-open').onclick = () => {
      if (spinning) return;
      const cu = user();
      const count = reelCount;
      const cost = selCase.free ? 0 : selCase.price * count;
      if (selCase.free) {
        if (Math.max(0, DAY_MS - (Date.now() - (cu.lastFreeCaseAt || 0))) > 0) return;
      } else if (cu.balance < cost) { toast(tr.noCoins, 'err'); return; }

      const wv = getWave(cost);
      const caseWaveMult = wv.isHot ? (wv.reckless ? 1.05 : 1.55) : (wv.reckless ? 0.48 : 0.72);
      const wonList = Array.from({ length: count }, () => rollCase(selCase, adminLuck, caseWaveMult));
      const wonSum = wonList.reduce((a, b) => a + b.price, 0);
      stepWave(wonSum > cost, cost);
      updateUser(acc => {
        if (!selCase.free) acc.balance -= cost; else acc.lastFreeCaseAt = Date.now();
        acc.casesOpened = (acc.casesOpened || 0) + count;
        wonList.forEach(sk => trackBest(acc, sk));
      });

      if (caseOpenFast) { window.SoundFX.win(); showDropsModal(wonList); return; }

      spinning = true;
      const ob = document.getElementById('cd-open'); ob.disabled = true; ob.textContent = tr.spinning;
      const winIdx = 34;
      const viewW = canvases[0].getBoundingClientRect().width || 320;
      reelsData = wonList.map(won => Array.from({ length: 44 }, (_, i) => i === winIdx ? won : pool[Math.floor(Math.random() * pool.length)]));
      const targets = wonList.map(() => Math.max(0, winIdx * step + cW / 2 - viewW / 2 + (Math.random() - 0.5) * cW * 0.42));
      const t0 = performance.now(), dur = 3100;
      let lastI = -1;

      function anim(now) {
        if (!alive) return;
        const p = Math.min(1, (now - t0) / dur);
        const ease = 1 - Math.pow(1 - p, 3.8);
        for (let i = 0; i < count; i++) scrollXs[i] = targets[i] * ease;
        const ci = Math.floor((scrollXs[0] + viewW / 2) / step);
        if (ci !== lastI) { lastI = ci; window.SoundFX.tick(); }
        drawAllReels();
        if (p < 1) rafId = requestAnimationFrame(anim);
        else { spinning = false; window.SoundFX.win(); showDropsModal(wonList); }
      }
      rafId = requestAnimationFrame(anim);
    };
    appApi.onCleanup(() => { alive = false; cancelAnimationFrame(rafId); });
  }

  // ==================== INVENTORY + CRAFT 3-TO-1 ====================
  let invState = { rar: 'ALL', sortNew: false };
  function renderInventory() {
    const tr = s(), lg = lang(), u = user();
    const totalVal = u.inventory.reduce((a, e) => a + (getSkin(e.skinId)?.price || 0), 0);
    const resolved = u.inventory.map(e => ({ e, sk: getSkin(e.skinId) })).filter(x => x.sk && (invState.rar === 'ALL' || x.sk.rar === invState.rar))
      .sort((a, b) => invState.sortNew ? b.e.at - a.e.at : b.sk.price - a.sk.price);

    $vp.innerHTML = `
      <div class="card">
        <div class="row-between">
          <div class="sec-title" style="margin:0">${tr.invTitle}</div>
          <span class="chip active">${u.inventory.length} ${tr.pcs}</span>
        </div>
        <div style="font-size:15px;font-weight:900;color:var(--gold);margin:6px 0 12px">${tr.invVal}: ${fmt(totalVal)} SU</div>
        <div class="row">
          <button id="iv-craft" class="btn btn-primary" style="flex:1" ${u.inventory.length >= 3 ? '' : 'disabled'}>${tr.craftBtn}</button>
          <button id="iv-sellall" class="btn btn-ghost" style="flex:1;border-color:var(--danger);color:var(--danger)" ${u.inventory.length ? '' : 'disabled'}>${tr.sellAll}</button>
        </div>
      </div>

      <div class="chips-scroll" style="margin-bottom:12px" id="iv-filters">
        <button class="chip mint active" id="iv-sort">${invState.sortNew ? tr.sortNew : tr.sortPrice}</button>
        <button class="chip ${invState.rar === 'ALL' ? 'active' : ''}" data-r="ALL">${tr.all}</button>
        ${Object.values(RARITIES).map(r => `<button class="chip ${invState.rar === r.id ? 'active' : ''}" style="${invState.rar === r.id ? 'background:' + r.color : ''}" data-r="${r.id}">${r[lg]}</button>`).join('')}
      </div>

      ${resolved.length === 0 ? `<div class="card" style="text-align:center;padding:28px"><div class="sub-label">${tr.invEmpty}</div></div>` : `
        <div class="two-grid">
          ${resolved.map(({ e, sk }) => `
            <div class="skin-card" style="border-color:${RARITIES[sk.rar].color}" data-uid="${e.uid}">
              <div class="skin-img-wrap">
                <img src="${sk.img}" />
                <span class="rar-tag" style="background:${RARITIES[sk.rar].color}">${RARITIES[sk.rar][lg]}</span>
              </div>
              <div class="skin-name">${sk[lg]}</div>
              <div class="skin-price">${fmt(sk.price)} SU</div>
            </div>`).join('')}
        </div>`}`;

    document.getElementById('iv-sort').onclick = () => { invState.sortNew = !invState.sortNew; window.SoundFX.click(); render(); };
    $vp.querySelectorAll('#iv-filters [data-r]').forEach(b => b.onclick = () => { invState.rar = b.dataset.r; window.SoundFX.click(); render(); });
    document.getElementById('iv-sellall').onclick = () => {
      openModal(`
        <div class="sec-title">${tr.sellAll}</div>
        <div class="sub-label" style="margin-bottom:14px">${tr.sellAllMsg} +${fmt(totalVal)} SU</div>
        <div class="row">
          <button id="sa-no" class="btn btn-ghost" style="flex:1">${tr.cancel}</button>
          <button id="sa-yes" class="btn btn-danger" style="flex:1">${tr.confirm}</button>
        </div>`);
      document.getElementById('sa-no').onclick = closeModal;
      document.getElementById('sa-yes').onclick = () => {
        Net.logAction(user(), 'inventory', `Проданы все скины (${u.inventory.length} шт.)`, `+${fmt(totalVal)} SU`);
        updateUser(acc => { acc.balance += totalVal; acc.inventory = []; });
        window.SoundFX.win(); closeModal(); render();
      };
    };

    document.getElementById('iv-craft').onclick = () => {
      const picked = new Set();
      function renderCraft() {
        const sum = u.inventory.filter(e => picked.has(e.uid)).reduce((a, e) => a + (getSkin(e.skinId)?.price || 0), 0);
        openModal(`
          <div class="sec-title">${tr.craftTitle}</div>
          <div class="sub-label" style="margin-bottom:8px">${tr.craftHint}</div>
          <div style="font-weight:900;color:var(--gold);margin-bottom:10px">${picked.size} / 3 • ${fmt(sum)} SU</div>
          <div style="max-height:42vh;overflow-y:auto;margin-bottom:12px">
            ${u.inventory.map(e => {
              const sk = getSkin(e.skinId); if (!sk) return '';
              const on = picked.has(e.uid);
              return `<div class="fp-row" style="cursor:pointer;${on ? 'border:1.5px solid var(--mint)' : ''}" data-cu="${e.uid}">
                <img src="${sk.img}" style="width:48px;height:36px;border-radius:7px;object-fit:cover" />
                <div class="fp-name">${sk[lg]}</div>
                <div style="font-weight:900;color:var(--gold)">${fmt(sk.price)} SU</div>
              </div>`;
            }).join('')}
          </div>
          <button id="cr-exec" class="btn btn-mint" ${picked.size === 3 ? '' : 'disabled'}>${tr.craftGo}</button>`);
        $modalSheet.querySelectorAll('[data-cu]').forEach(el => el.onclick = () => {
          const id = el.dataset.cu;
          if (picked.has(id)) picked.delete(id); else if (picked.size < 3) picked.add(id);
          window.SoundFX.click(); renderCraft();
        });
        document.getElementById('cr-exec').onclick = () => {
          const wvC = getWave(sum);
          const factor = (adminLuck && adminLuck >= 75) ? (1.25 + Math.random() * 0.55) : (wvC.isHot ? (wvC.reckless ? 0.75 + Math.random() * 0.45 : 0.86 + Math.random() * 0.56) : (wvC.reckless ? 0.40 + Math.random() * 0.35 : 0.56 + Math.random() * 0.44));
          stepWave(factor > 1.0, sum);
          const targetP = Math.max(180, Math.floor(sum * factor));
          const rew = SKINS.reduce((best, sk) => Math.abs(sk.price - targetP) < Math.abs(best.price - targetP) ? sk : best, SKINS[0]);
          updateUser(acc => {
            acc.inventory = [createInvEntry(rew), ...acc.inventory.filter(e => !picked.has(e.uid))];
            acc.contractsDone = (acc.contractsDone || 0) + 1;
            trackBest(acc, rew);
          });
          Net.logAction(user(), 'craft', `Крафт-контракт -> ${rew.ru}`, `Цена: ${fmt(rew.price)} SU`);
          window.SoundFX.win(); closeModal(); toast(`${rew[lg]} • ${fmt(rew.price)} SU`, 'win'); render();
        };
      }
      renderCraft();
    };

    $vp.querySelectorAll('.skin-card[data-uid]').forEach(el => el.onclick = () => {
      const uid = el.dataset.uid;
      const entry = u.inventory.find(x => x.uid === uid);
      const sk = entry ? getSkin(entry.skinId) : null;
      if (!sk) return;
      openModal(`
        <div style="text-align:center">
          <div class="modal-skin-hero" style="border:2.5px solid ${RARITIES[sk.rar].color}">
            <img src="${sk.img}" />
          </div>
          <span class="chip active" style="background:${RARITIES[sk.rar].color}">${RARITIES[sk.rar][lg]}</span>
          <div style="font-size:19px;font-weight:900;margin-top:8px">${sk[lg]}</div>
          <div class="sub-label">${lg === 'ru' ? sk.catRu : sk.catEn}</div>
          <div style="font-size:19px;font-weight:900;color:var(--gold);margin:6px 0 14px">${fmt(sk.price)} SU</div>
          <button id="in-upg" class="btn btn-primary" style="margin-bottom:8px">${tr.toUpgrade}</button>
          <button id="in-sell" class="btn btn-ghost" style="border-color:var(--gold);color:var(--gold)">${tr.sellFor} ${fmt(sk.price)} SU</button>
        </div>`);
      document.getElementById('in-upg').onclick = () => { closeModal(); appApi.preselectedUpgradeUid = uid; activeGame = 'UPGRADE'; render(); };
      document.getElementById('in-sell').onclick = () => {
        updateUser(acc => { acc.balance += sk.price; acc.inventory = acc.inventory.filter(x => x.uid !== uid); });
        window.SoundFX.click(); closeModal(); render();
      };
    });
  }

  // ==================== BONUSES & QUESTS ====================
  function renderBonuses() {
    const tr = s(), lg = lang(), u = user();
    const dRem = Math.max(0, DAY_MS - (Date.now() - (u.lastDailyAt || 0)));
    function qProg(q) {
      if (q.id === 'q_case_3') return u.casesOpened || 0;
      if (q.id === 'q_games_5' || q.id === 'q_games_20') return u.gamesPlayed || 0;
      if (q.id === 'q_upg_3') return u.upgradesWon || 0;
      if (q.id === 'q_craft_1') return u.contractsDone || 0;
      return 0;
    }

    $vp.innerHTML = `
      <div class="sec-title">${tr.bonusesTitle}</div>
      <div class="card" style="border-color:var(--gold)">
        <div style="font-size:16px;font-weight:900">${tr.dailyTitle}</div>
        <div class="sub-label" style="margin:4px 0 12px">${tr.dailyDesc}</div>
        ${dRem === 0
          ? `<button id="bn-daily" class="btn btn-gold">${tr.dailyBtn}</button>`
          : `<div style="font-weight:900;color:var(--gold);font-size:13.5px">${tr.nextIn} ${Math.floor(dRem/3600000)}${tr.hS} ${Math.floor((dRem%3600000)/60000)}${tr.mS}</div>`}
      </div>
      <div class="card" style="border-color:var(--mint)">
        <div style="font-size:16px;font-weight:900;color:var(--mint)">${tr.refillTitle}</div>
        <div class="sub-label" style="margin:4px 0 12px">${tr.refillDesc}</div>
        <button id="bn-refill" class="btn btn-mint" ${u.balance < 500 ? '' : 'disabled'}>${tr.refillBtn}</button>
      </div>
      <div class="sec-title" style="font-size:17px;margin-top:14px">${tr.questsTitle}</div>
      ${QUESTS.map(q => {
        const pr = Math.min(q.target, qProg(q));
        const cl = (u.claimedQuests || []).includes(q.id);
        const rdy = !cl && pr >= q.target;
        return `<div class="card" style="padding:12px;${rdy ? 'border-color:var(--mint)' : ''}">
          <div class="row-between">
            <div>
              <div style="font-weight:900;font-size:14px">${q[lg]}</div>
              <div style="font-size:12px;font-weight:800;color:var(--gold);margin-top:3px">${pr} / ${q.target} • +${fmt(q.reward)} SU</div>
            </div>
            <button class="btn ${rdy ? 'btn-mint' : 'btn-ghost'}" style="width:auto;padding:9px 14px;font-size:12.5px" data-qid="${q.id}" ${rdy ? '' : 'disabled'}>${cl ? tr.done : tr.claim}</button>
          </div>
        </div>`;
      }).join('')}`;

    const dBtn = document.getElementById('bn-daily');
    if (dBtn) dBtn.onclick = () => {
      updateUser(acc => { acc.balance += 2500; acc.lastDailyAt = Date.now(); });
      window.SoundFX.win(); toast('+2 500 SU', 'win'); render();
    };
    document.getElementById('bn-refill').onclick = () => {
      if (user().balance >= 500) return;
      updateUser(acc => { acc.balance += 1000; });
      window.SoundFX.win(); toast('+1 000 SU', 'win'); render();
    };
    // 100% Real Players Rating with Visible Ranks (NO bots!)
    const extraWrap = document.createElement('div');
    extraWrap.id = 'real-lb-host';
    $vp.appendChild(extraWrap);
    paintRealLeaderboardSection();
    Net.fetchLeaderboard().then(() => paintRealLeaderboardSection());

    $vp.querySelectorAll('[data-qid]').forEach(b => b.onclick = () => {
      const q = QUESTS.find(x => x.id === b.dataset.qid); if (!q) return;
      updateUser(acc => { acc.balance += q.reward; if (!acc.claimedQuests) acc.claimedQuests = []; acc.claimedQuests.push(q.id); });
      window.SoundFX.win(); toast(`+${fmt(q.reward)} SU`, 'win'); render();
    });
  }

  function escHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
  }

  function buildRealLeaderboardHtml(tr, u, list) {
    const myNet = u.balance + (u.inventory || []).reduce((a, e) => a + (getSkin(e.skinId)?.price || 0), 0);
    const myRank = getRank(u);
    const rows = Array.isArray(list) && list.length
      ? list
      : [{ pos: 1, id: u.id, nickname: u.nickname, rank: myRank, isCustomRank: !!u.customRank, netWorth: myNet, online: true }];

    const meRow = rows.find(r => (r.id && String(r.id) === String(u.id)) || (r.nickname || '').toLowerCase() === u.nickname.toLowerCase());
    const myPos = meRow ? (meRow.topHidden ? (tr.topHiddenMyPos || 'Вне топа') : ('#' + meRow.pos)) : '—';
    const myTopHidden = !!(meRow && meRow.topHidden);

    const wk = Net.weeklyInfo || { weeklyReward: 15000, nextResetAt: 0, lastWinner: null };
    const wkPrize = fmt(wk.weeklyReward || 15000);
    let wkRemStr = '';
    if (wk.nextResetAt && wk.nextResetAt > Date.now()) {
      const rem = wk.nextResetAt - Date.now();
      const dd = Math.floor(rem / 86400000);
      const hh = Math.floor((rem % 86400000) / 3600000);
      const mm = Math.floor((rem % 3600000) / 60000);
      wkRemStr = dd > 0 ? `${dd}${tr.dS || 'д'} ${hh}${tr.hS}` : `${hh}${tr.hS} ${mm}${tr.mS}`;
    }

    return `
      <div class="row-between" style="margin-top:14px;margin-bottom:8px">
        <div class="sec-title" style="font-size:17px;margin:0">🏆 ${tr.ratingTitle}</div>
        <button id="lb-ref-btn" type="button" class="chip" style="padding:4px 10px;font-size:11px">${tr.ratingRefresh}</button>
      </div>
      <div class="card" style="border-color:var(--gold);background:linear-gradient(135deg, rgba(245,158,11,0.16), rgba(99,85,255,0.10));padding:11px 13px">
        <div class="row-between">
          <div>
            <div style="font-size:12px;font-weight:900;color:var(--gold)">👑 ${tr.weeklyPrizeTitle}</div>
            <div style="font-size:16px;font-weight:900;margin-top:2px">+${wkPrize} SU coins</div>
          </div>
          ${wkRemStr ? `<div style="text-align:right"><div style="font-size:10px;color:var(--text-sub);font-weight:700">${tr.weeklyPrizeIn}</div><div style="font-size:13px;font-weight:900;color:var(--mint)">${wkRemStr}</div></div>` : ''}
        </div>
        ${wk.lastWinner && wk.lastWinner.nickname ? `<div style="font-size:11.5px;color:var(--text-sub);margin-top:6px;padding-top:6px;border-top:1px dashed var(--border-strong)">${tr.weeklyLastWin} <strong style="color:var(--text)">${escHtml(wk.lastWinner.nickname)}</strong> (+${fmt(wk.lastWinner.reward || 15000)} SU)</div>` : ''}
      </div>
      <div class="card ${myTopHidden ? 'top-hidden-card' : ''}" style="${myTopHidden ? 'border-color:#64748B;background:rgba(100,116,139,0.12);opacity:0.75' : 'border-color:var(--mint);background:linear-gradient(135deg, rgba(16,229,168,0.10), rgba(99,85,255,0.08))'};padding:11px 13px">
        <div style="font-size:11px;font-weight:800;color:${myTopHidden ? '#94A3B8' : 'var(--mint)'};margin-bottom:4px">${tr.ratingMyPos}</div>
        <div class="row-between">
          <div style="min-width:0">
            <div style="font-weight:900;font-size:15px">${escHtml(String(myPos))} • ${escHtml(u.nickname)}</div>
            <div style="margin-top:4px"><span class="rank-pill ${u.customRank ? 'custom' : ''}">${escHtml(myRank)}</span></div>
          </div>
          <div style="text-align:right">
            <div style="font-weight:900;color:var(--gold);font-size:15px">${fmt(myNet)} SU</div>
            <div style="font-size:10.5px;color:var(--text-sub);font-weight:700">ID ${u.id}</div>
          </div>
        </div>
      </div>
      <div class="card" style="padding:10px">
        ${rows.slice(0, 80).map((row, idx) => {
          const isHidden = !!row.topHidden;
          const pos = isHidden ? null : (row.pos || (idx + 1));
          const isMe = (row.id && String(row.id) === String(u.id)) || (row.nickname || '').toLowerCase() === u.nickname.toLowerCase();
          const medal = isHidden ? '—' : (pos === 1 ? '🥇' : (pos === 2 ? '🥈' : (pos === 3 ? '🥉' : `#${pos}`)));
          const rName = row.rank || 'Новичок';
          const rowCls = 'lb-row' + (isHidden ? ' lb-row-muted' : '');
          const rowStyle = isHidden
            ? (isMe ? 'border:1.5px solid #64748B' : '')
            : (isMe ? 'border:1.5px solid var(--mint);background:rgba(16,229,168,0.09)' : '');
          return `<div class="${rowCls}" style="${rowStyle}">
            <div class="lb-rank" style="min-width:28px;font-size:${(!isHidden && pos <= 3) ? '16px' : '12.5px'};${isHidden ? 'color:#64748B' : ''}">${medal}</div>
            <div style="flex:1;min-width:0">
              <div style="display:flex;align-items:center;gap:5px;min-width:0">
                ${(!isHidden && row.online) ? '<span class="pulse-dot" style="width:6px;height:6px;flex-shrink:0"></span>' : ''}
                <span class="fp-name" style="font-size:13px;${isHidden ? 'color:#94A3B8' : ''}">${escHtml(row.nickname)}</span>
              </div>
              <div style="margin-top:2px;display:flex;flex-wrap:wrap;gap:4px;align-items:center">
                <span class="rank-pill ${(!isHidden && row.isCustomRank) ? 'custom' : ''}" style="${isHidden ? 'background:rgba(100,116,139,0.2);color:#94A3B8;border-color:rgba(100,116,139,0.35)' : ''}">${escHtml(rName)}</span>
                ${isHidden ? `<span style="font-size:9.5px;font-weight:800;color:#64748B">${tr.topHiddenTag || 'Скрыт в топе'}</span>` : ''}
              </div>
            </div>
            <div style="text-align:right;flex-shrink:0">
              <div style="font-weight:900;color:${isHidden ? '#94A3B8' : 'var(--gold)'};font-size:12.5px">${fmt(row.netWorth)} SU</div>
            </div>
          </div>`;
        }).join('')}
      </div>`;
  }

  function paintRealLeaderboardSection() {
    const host = document.getElementById('real-lb-host');
    const u = user();
    if (!host || !u) return;
    const tr = s();
    host.innerHTML = buildRealLeaderboardHtml(tr, u, Net.leaderboard);
    const refBtn = document.getElementById('lb-ref-btn');
    if (refBtn) {
      refBtn.onclick = async () => {
        refBtn.disabled = true;
        await Net.fetchLeaderboard();
        window.SoundFX.click();
        paintRealLeaderboardSection();
      };
    }
  }

  async function openRatingModal() {
    const u = user();
    if (!u) return;
    const tr = s();
    const draw = (list) => {
      openModal(`
        <div>
          <div style="max-height:70vh;overflow-y:auto">${buildRealLeaderboardHtml(tr, u, list)}</div>
          <button id="rt-cls" class="btn btn-primary" style="margin-top:10px">${tr.close}</button>
        </div>`);
      document.getElementById('rt-cls').onclick = closeModal;
      const refBtn = document.getElementById('lb-ref-btn');
      if (refBtn) refBtn.onclick = async () => {
        refBtn.disabled = true;
        const fresh = await Net.fetchLeaderboard();
        window.SoundFX.click();
        draw(fresh);
      };
    };
    draw(Net.leaderboard);
    const fresh = await Net.fetchLeaderboard();
    if (!$modalBg.classList.contains('hidden') && document.getElementById('rt-cls')) {
      draw(fresh);
    }
  }

  // ==================== ON-SITE TECH SUPPORT TICKETS & LIVE CHAT ====================
  function fmtTicketTime(iso) {
    if (!iso) return '';
    try { return new Date(iso).toLocaleString(db.lang === 'en' ? 'en-US' : 'ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return ''; }
  }

  function openSupportChatModal(ticket) {
    const tr = s(), u = user();
    if (!u || !ticket) return;
    activeTicketModalNum = ticket.ticket_number;
    const isClosed = ticket.status === 'closed';
    const msgs = Array.isArray(ticket.messages) ? ticket.messages : [];

    openModal(`
      <div>
        <div class="row-between" style="margin-bottom:8px">
          <button id="sp-back" type="button" class="chip" style="padding:5px 10px;font-size:11.5px">${tr.supportBackList}</button>
          <span class="chip ${isClosed ? '' : 'mint active'}" style="padding:4px 10px;font-size:11px;${isClosed ? 'background:rgba(239,68,68,0.18);color:var(--danger);border-color:var(--danger)' : ''}">${isClosed ? tr.supportClosed : tr.supportOpen}</span>
        </div>
        <div style="font-size:17px;font-weight:900;margin-bottom:2px">Обращение ${escHtml(ticket.ticket_number)}</div>
        <div class="sub-label" style="margin-bottom:10px">${escHtml(ticket.subject || '')} • ${tr.supportTTL}</div>

        <div id="sp-chat-box" class="support-chat-box">
          ${msgs.map(m => {
            const cls = m.sender === 'user' ? 'me' : (m.sender === 'system' ? 'sys' : 'adm');
            return `<div class="chat-msg ${cls}">
              ${m.sender !== 'system' ? `<div class="chat-msg-head">${escHtml(m.name || (m.sender === 'admin' ? 'Поддержка' : u.nickname))} • ${fmtTicketTime(m.at)}</div>` : ''}
              <div class="chat-msg-body">${escHtml(m.text)}</div>
            </div>`;
          }).join('')}
        </div>

        ${isClosed
          ? `<div style="font-size:12px;color:var(--danger);font-weight:700;text-align:center;margin:10px 0">${tr.supportClosedHint}</div>`
          : `<div class="row" style="gap:7px;margin-top:10px;flex-wrap:nowrap">
              <input id="sp-reply-in" class="field-input" style="margin:0;flex:1" maxlength="2000" placeholder="${tr.supportReplyPh}" />
              <button id="sp-reply-go" type="button" class="btn btn-primary" style="width:auto;padding:12px 15px">${tr.supportReplyBtn}</button>
            </div>
            <div id="sp-reply-err" class="hidden" style="color:var(--danger);font-size:12px;font-weight:800;margin-top:6px"></div>`}

        <button id="sp-close-md" type="button" class="btn btn-ghost" style="margin-top:10px">${tr.close}</button>
      </div>`, false);

    const box = document.getElementById('sp-chat-box');
    if (box) box.scrollTop = box.scrollHeight;

    document.getElementById('sp-back').onclick = () => { activeTicketModalNum = null; window.SoundFX.click(); openSupportCenterModal(); };
    document.getElementById('sp-close-md').onclick = () => { activeTicketModalNum = null; closeModal(); };

    const sendBtn = document.getElementById('sp-reply-go');
    const inp = document.getElementById('sp-reply-in');
    const errEl = document.getElementById('sp-reply-err');
    if (sendBtn && inp) {
      const doSend = async () => {
        const text = inp.value.trim();
        if (!text) return;
        errEl.classList.add('hidden');
        sendBtn.disabled = true;
        const resp = await Net.apiPost('/api/support/reply', {
          accountId: u.id,
          passHash: u.passHash,
          ticketNumber: ticket.ticket_number,
          text
        });
        sendBtn.disabled = false;
        if (!resp || !resp.ok || !resp.ticket) {
          errEl.textContent = resp?.error || tr.errSrvWake;
          errEl.classList.remove('hidden');
          window.SoundFX.fail();
          return;
        }
        window.SoundFX.click();
        openSupportChatModal(resp.ticket);
      };
      sendBtn.onclick = doSend;
      inp.onkeydown = e => { if (e.key === 'Enter') doSend(); };
    }
  }

  function openNewTicketModal() {
    const tr = s(), u = user();
    if (!u) return;
    activeTicketModalNum = null;
    openModal(`
      <div>
        <div class="row-between" style="margin-bottom:8px">
          <button id="nt-back" type="button" class="chip" style="padding:5px 10px;font-size:11.5px">${tr.supportBackList}</button>
          <span class="sub-label">${tr.supportTTL}</span>
        </div>
        <div style="font-size:18px;font-weight:900;margin-bottom:10px">${tr.supportNewBtn}</div>
        <input id="nt-subj" class="field-input" maxlength="120" placeholder="${tr.supportSubjPh}" />
        <textarea id="nt-msg" class="field-input" rows="4" maxlength="2000" style="resize:vertical;font-family:inherit" placeholder="${tr.supportMsgPh}"></textarea>
        <div id="nt-err" class="hidden" style="color:var(--danger);font-size:12.5px;font-weight:800;margin-bottom:8px"></div>
        <div class="row" style="gap:8px">
          <button id="nt-go" type="button" class="btn btn-primary" style="flex:1">${tr.supportSendBtn}</button>
          <button id="nt-cls" type="button" class="btn btn-ghost">${tr.cancel}</button>
        </div>
      </div>`, false);

    document.getElementById('nt-back').onclick = () => { window.SoundFX.click(); openSupportCenterModal(); };
    document.getElementById('nt-cls').onclick = closeModal;
    document.getElementById('nt-go').onclick = async () => {
      const subj = document.getElementById('nt-subj').value.trim();
      const message = document.getElementById('nt-msg').value.trim();
      const errEl = document.getElementById('nt-err');
      const btn = document.getElementById('nt-go');
      errEl.classList.add('hidden');
      if (message.length < 3) {
        errEl.textContent = tr.supportMsgPh;
        errEl.classList.remove('hidden');
        window.SoundFX.fail();
        return;
      }
      btn.disabled = true;
      const resp = await Net.apiPost('/api/support/create', {
        accountId: u.id,
        passHash: u.passHash,
        subject: subj,
        message
      });
      btn.disabled = false;
      if (!resp || !resp.ok || !resp.ticket) {
        errEl.textContent = resp?.error || tr.errSrvWake;
        errEl.classList.remove('hidden');
        window.SoundFX.fail();
        return;
      }
      window.SoundFX.win();
      toast(`${tr.supportCreatedOk} ${resp.ticket.ticket_number}`, 'win');
      openSupportChatModal(resp.ticket);
    };
  }

  async function openSupportCenterModal() {
    const tr = s(), u = user();
    if (!u) return;
    activeTicketModalNum = null;
    openModal(`
      <div>
        <div class="sec-title" style="font-size:18px;margin-bottom:4px">💬 ${tr.supportTitle}</div>
        <div class="sub-label" style="margin-bottom:12px">${tr.supportSub}</div>
        <button id="sc-new" type="button" class="btn btn-primary" style="margin-bottom:12px">${tr.supportNewBtn}</button>
        <div id="sc-list" style="max-height:46vh;overflow-y:auto">
          <div class="sub-label" style="text-align:center;padding:18px">Загрузка обращений...</div>
        </div>
        <button id="sc-cls" type="button" class="btn btn-ghost" style="margin-top:12px">${tr.close}</button>
      </div>`);

    document.getElementById('sc-new').onclick = () => { window.SoundFX.click(); openNewTicketModal(); };
    document.getElementById('sc-cls').onclick = closeModal;

    const listEl = document.getElementById('sc-list');
    const resp = await Net.apiPost('/api/support/tickets', { accountId: u.id, passHash: u.passHash });
    if (!listEl || !document.getElementById('sc-list')) return;
    if (!resp || !resp.ok) {
      listEl.innerHTML = `<div style="color:var(--danger);font-size:12.5px;font-weight:800;text-align:center;padding:16px">${escHtml(resp?.error || tr.errSrvWake)}</div>`;
      return;
    }
    const tickets = resp.tickets || [];
    if (!tickets.length) {
      listEl.innerHTML = `<div class="sub-label" style="text-align:center;padding:20px">${tr.supportEmpty}</div>`;
      return;
    }
    listEl.innerHTML = tickets.map((t, idx) => {
      const closed = t.status === 'closed';
      const msgs = Array.isArray(t.messages) ? t.messages : [];
      const last = msgs[msgs.length - 1];
      return `<div class="ticket-row" data-tidx="${idx}">
        <div class="row-between" style="margin-bottom:4px">
          <span style="font-weight:900;font-size:13.5px;color:var(--primary)">${escHtml(t.ticket_number)}</span>
          <span class="chip ${closed ? '' : 'mint active'}" style="padding:2px 8px;font-size:10px;${closed ? 'background:rgba(239,68,68,0.16);color:var(--danger);border-color:var(--danger)' : ''}">${closed ? tr.supportClosed : tr.supportOpen}</span>
        </div>
        <div style="font-weight:800;font-size:13px">${escHtml(t.subject || 'Обращение')}</div>
        ${last ? `<div style="font-size:11.5px;color:var(--text-sub);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escHtml(last.text)}</div>` : ''}
        <div style="font-size:10.5px;color:var(--text-sub);margin-top:4px">${fmtTicketTime(t.updated_at || t.created_at)} • Сообщений: ${msgs.length}</div>
      </div>`;
    }).join('');

    listEl.querySelectorAll('[data-tidx]').forEach(el => {
      el.onclick = () => {
        const tk = tickets[Number(el.dataset.tidx)];
        if (tk) { window.SoundFX.click(); openSupportChatModal(tk); }
      };
    });
  }

  // ==================== PROFILE + SETTINGS + PERMANENT SHA-256 ADMIN CONSOLE ====================
  function getRank(u) {
    if (u && u.customRank) return u.customRank;
    const w = u.balance + u.inventory.reduce((a, e) => a + (getSkin(e.skinId)?.price || 0), 0);
    const ru = db.lang !== 'en';
    if (w >= 500000) return ru ? 'Властелин ShiftUp' : 'ShiftUp Overlord';
    if (w >= 150000) return ru ? 'Легенда SU' : 'SU Legend';
    if (w >= 50000)  return ru ? 'Мастер Игр' : 'Game Master';
    if (w >= 15000)  return ru ? 'Охотник за дропом' : 'Drop Hunter';
    if (w >= 7000)   return ru ? 'Искатель' : 'Seeker';
    return ru ? 'Новичок' : 'Rookie';
  }

  function renderProfile() {
    const tr = s(), lg = lang(), u = user();
    const best = u.bestSkinId ? getSkin(u.bestSkinId) : null;

    $vp.innerHTML = `
      <div class="card">
        <div class="row" style="gap:14px;margin-bottom:14px">
          <div style="width:58px;height:58px;border-radius:18px;background:linear-gradient(135deg,var(--primary),var(--mint));color:#fff;font-size:22px;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 20px var(--primary-shadow);flex-shrink:0">${u.nickname.slice(0,2).toUpperCase()}</div>
          <div style="min-width:0;flex:1">
            <div style="font-size:20px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${u.nickname}</div>
            <div class="row" style="margin-top:5px;flex-wrap:wrap;gap:6px">
              <button id="pf-copy-id" class="chip mint active" style="padding:4px 10px;font-size:11.5px;font-family:monospace">${tr.yourIdLabel} ${u.id}</button>
              <span class="chip active" style="padding:4px 10px;font-size:11px">${tr.rank}: ${getRank(u)}</span>
            </div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:7px">
          ${[[u.casesOpened||0,tr.stCases],[u.gamesPlayed||0,tr.stGames],[`${u.upgradesWon||0}/${u.upgradesTotal||0}`,tr.stUpg],[u.contractsDone||0,tr.stCraft]].map(([v,l]) =>
            `<div style="background:var(--surface-2);border-radius:13px;padding:10px 4px;text-align:center"><div style="font-weight:900;font-size:15px">${v}</div><div style="font-size:10.5px;color:var(--text-sub);font-weight:700">${l}</div></div>`).join('')}
        </div>
      </div>

      <div class="card">
        <div style="font-weight:900;font-size:15px;margin-bottom:8px">${tr.bestDrop}</div>
        ${best ? `<div class="row" style="gap:12px">
          <img src="${best.img}" style="width:108px;aspect-ratio:4/3;border-radius:12px;object-fit:cover;border:1.5px solid ${RARITIES[best.rar].color}" />
          <div>
            <span class="chip active" style="background:${RARITIES[best.rar].color};padding:3px 9px;font-size:10px">${RARITIES[best.rar][lg]}</span>
            <div style="font-weight:900;font-size:15.5px;margin-top:4px">${best[lg]}</div>
            <div style="font-weight:900;color:var(--gold);font-size:14.5px">${fmt(best.price)} SU</div>
          </div>
        </div>` : `<div class="sub-label">${tr.noDropYet}</div>`}
      </div>

      <button id="pf-rating" class="btn btn-gold" style="margin-bottom:12px">${tr.ratingBtn}</button>

      <div class="sec-title" style="font-size:18px;margin-top:6px">${tr.settings}</div>
      <div class="card">
        <div style="font-weight:800;font-size:13.5px;margin-bottom:8px">${tr.themeSec}</div>
        <div class="row" style="margin-bottom:14px">
          <button id="st-tl" class="chip ${db.theme === 'light' ? 'active' : ''}" style="flex:1">${tr.tLight}</button>
          <button id="st-td" class="chip ${db.theme === 'dark' ? 'active' : ''}" style="flex:1">${tr.tDark}</button>
        </div>
        <div style="font-weight:800;font-size:13.5px;margin-bottom:8px">${tr.langSec}</div>
        <div class="row" style="margin-bottom:14px">
          <button id="st-ru" class="chip ${db.lang === 'ru' ? 'active' : ''}" style="flex:1">Русский</button>
          <button id="st-en" class="chip ${db.lang === 'en' ? 'active' : ''}" style="flex:1">English</button>
        </div>
        <div style="font-weight:800;font-size:13.5px;margin-bottom:8px">${tr.soundSec}</div>
        <div class="row" style="margin-bottom:14px">
          <button id="st-son" class="chip mint ${db.sound !== false ? 'active' : ''}" style="flex:1">${tr.on}</button>
          <button id="st-soff" class="chip ${db.sound === false ? 'active' : ''}" style="flex:1">${tr.off}</button>
        </div>
        <div style="font-weight:800;font-size:13.5px;margin-bottom:8px">${tr.marketingSec}</div>
        <div class="row" style="margin-bottom:14px">
          <button id="st-mkon" class="chip ${u.marketingOptIn ? 'active' : ''}" style="flex:1;${u.marketingOptIn ? 'background:#2563EB;border-color:#2563EB;color:#fff' : ''}">${tr.on}</button>
          <button id="st-mkoff" class="chip ${!u.marketingOptIn ? 'active' : ''}" style="flex:1">${tr.off}</button>
        </div>
        <div style="font-weight:800;font-size:13.5px;margin-bottom:8px">🎄 ${tr.nySec || 'Новогодний дизайн'}</div>
        <div class="row" style="margin-bottom:14px">
          <button id="st-nyon" class="chip mint ${db.nyTheme !== false ? 'active' : ''}" style="flex:1">${tr.on}</button>
          <button id="st-nyoff" class="chip ${db.nyTheme === false ? 'active' : ''}" style="flex:1">${tr.off}</button>
        </div>
        <div class="row-between" style="margin-bottom:8px">
          <span style="font-weight:800;font-size:13.5px">🍪 ${tr.cookieSec}</span>
          <span class="sub-label">${(() => { const c = Cookies.getConsent(); return !c ? tr.cookieStatusNone : (c.analytics ? tr.cookieStatusAll : tr.cookieStatusEss); })()}</span>
        </div>
        <button id="st-cookies" class="btn btn-ghost">${tr.cookieManageBtn}</button>
      </div>

      <div class="card col">
        <div style="font-weight:900;font-size:14.5px">${tr.contactSec}</div>
        <div id="st-mail-row" class="contact-mail-box">
          <div style="font-size:22px;line-height:1">✉️</div>
          <div style="min-width:0;flex:1">
            <div style="font-weight:900;font-size:13.5px;color:var(--primary);word-break:break-all">support@shiftup.space</div>
            <div style="font-size:11.5px;color:var(--text-sub);margin-top:2px">${tr.contactMailDesc}</div>
          </div>
          <a href="mailto:support@shiftup.space" onclick="event.stopPropagation()" class="chip active" style="text-decoration:none;padding:5px 10px;font-size:11px">Написать</a>
        </div>
        <button id="st-support" class="btn btn-primary">💬 ${tr.supportBtn}</button>
      </div>

      <div class="card col">
        <div style="font-weight:800;font-size:13.5px">${tr.docsSec}</div>
        <button id="dc-1" class="btn btn-ghost">${tr.offerT}</button>
        <button id="dc-2" class="btn btn-ghost">${tr.privT}</button>
        <button id="dc-3" class="btn btn-ghost">${tr.virtT}</button>
        <button id="dc-4" class="btn btn-ghost">${tr.cookieT}</button>
      </div>

      <button id="st-chpass" class="btn btn-ghost" style="border-color:var(--primary);color:var(--primary);margin-bottom:8px">🔑 ${tr.changePassBtn}</button>
      <button id="st-out" class="btn btn-ghost" style="border-color:var(--danger);color:var(--danger);margin-bottom:8px">${tr.logout}</button>
      <button id="st-del" class="btn btn-danger">${tr.deleteAccBtn}</button>`;

    document.getElementById('st-tl').onclick = () => { db.theme = 'light'; persist(); Bridge.setTheme(false); window.SoundFX.click(); render(); };
    document.getElementById('st-td').onclick = () => { db.theme = 'dark'; persist(); Bridge.setTheme(true); window.SoundFX.click(); render(); };
    document.getElementById('st-ru').onclick = () => { db.lang = 'ru'; db.langManuallySet = true; persist(); window.SoundFX.click(); render(); };
    document.getElementById('st-en').onclick = () => { db.lang = 'en'; db.langManuallySet = true; persist(); window.SoundFX.click(); render(); };
    document.getElementById('st-son').onclick = () => { db.sound = true; window.SU_SOUND_ON = true; persist(); window.SoundFX.click(); render(); };
    document.getElementById('st-soff').onclick = () => { db.sound = false; window.SU_SOUND_ON = false; persist(); render(); };
    const setMkt = async (val) => {
      updateUser(acc => { acc.marketingOptIn = val; });
      if (Net.httpBase) {
        await Net.apiPost('/api/account/marketing', { accountId: u.id, passHash: u.passHash, marketingOptIn: val });
      }
      window.SoundFX.click();
      toast(val ? tr.marketingOnToast : tr.marketingOffToast, val ? 'win' : '');
      render();
    };
    document.getElementById('st-mkon').onclick = () => setMkt(true);
    document.getElementById('st-mkoff').onclick = () => setMkt(false);
    document.getElementById('st-nyon').onclick = () => { db.nyTheme = true; persist(); syncNewYearDecor(); window.SoundFX.click(); render(); };
    document.getElementById('st-nyoff').onclick = () => { db.nyTheme = false; persist(); syncNewYearDecor(); window.SoundFX.click(); render(); };
    document.getElementById('st-cookies').onclick = () => { window.SoundFX.click(); openCookieSettingsModal(); };
    document.getElementById('pf-rating').onclick = () => { window.SoundFX.click(); openRatingModal(); };
    document.getElementById('st-mail-row').onclick = () => {
      try { navigator.clipboard.writeText('support@shiftup.space'); } catch (e) {}
      window.SoundFX.click();
      toast(tr.contactMailCopied, 'win');
    };
    document.getElementById('st-support').onclick = () => { window.SoundFX.click(); openSupportCenterModal(); };
    document.getElementById('dc-1').onclick = () => openLegalDocPage('public_offer');
    document.getElementById('dc-2').onclick = () => openLegalDocPage('privacy_policy');
    document.getElementById('dc-3').onclick = () => openLegalDocPage('simulator_rules');
    document.getElementById('dc-4').onclick = () => openLegalDocPage('cookie_policy');
    document.getElementById('st-chpass').onclick = () => {
      window.SoundFX.click();
      let cpTimer = null;
      let cpLeft = 0;

      openModal(`
        <div>
          <div style="font-size:19px;font-weight:900;margin-bottom:4px">🔑 ${tr.changePassTitle}</div>
          <div class="sub-label" style="margin-bottom:12px">${tr.changePassDesc}</div>

          <div style="position:relative">
            <input id="cp-cur" class="field-input" type="password" maxlength="32" placeholder="${tr.changePassCurPh}" style="padding-right:42px" />
            <button id="cp-cur-eye" type="button" style="position:absolute;right:8px;top:7px;background:none;border:none;color:var(--text-sub);font-size:16px;cursor:pointer;padding:4px">👁</button>
          </div>

          <div class="row" style="gap:8px;align-items:stretch;margin-bottom:8px">
            <input id="cp-code" class="field-input" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="${tr.codePh}" style="flex:1;margin-bottom:0;letter-spacing:2px;font-weight:800" />
            <button id="cp-send" type="button" class="btn btn-primary" style="width:auto;white-space:nowrap;padding:0 14px;font-size:12.5px">${tr.sendCode}</button>
          </div>
          <div id="cp-sent" class="hidden" style="font-size:11.5px;color:#10B981;font-weight:700;margin:-2px 0 10px">${tr.changePassSent}</div>

          <div style="position:relative">
            <input id="cp-new" class="field-input" type="password" maxlength="32" placeholder="${tr.changePassNewPh}" style="padding-right:78px" />
            <span id="cp-cnt" style="position:absolute;right:38px;top:12px;font-size:11px;color:var(--text-sub);font-weight:700">0/32</span>
            <button id="cp-new-eye" type="button" style="position:absolute;right:8px;top:7px;background:none;border:none;color:var(--text-sub);font-size:16px;cursor:pointer;padding:4px">👁</button>
          </div>

          <div style="margin:-2px 0 10px">
            <div style="display:flex;gap:5px;margin-bottom:5px">
              <div id="cp-b1" style="flex:1;height:5px;border-radius:4px;background:var(--surface-2);transition:.2s"></div>
              <div id="cp-b2" style="flex:1;height:5px;border-radius:4px;background:var(--surface-2);transition:.2s"></div>
              <div id="cp-b3" style="flex:1;height:5px;border-radius:4px;background:var(--surface-2);transition:.2s"></div>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:800;margin-bottom:4px">
              <span style="color:var(--text-sub)">${tr.passLbl}</span>
              <span id="cp-lbl" style="color:var(--text-sub)">—</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;font-size:11px;color:var(--text-sub)">
              <span id="cp-r1">• ${tr.pRuleLen}</span>
              <span id="cp-r2">• ${tr.pRuleMix}</span>
              <span id="cp-r3">• ${tr.pRuleStrong}</span>
            </div>
          </div>

          <div id="cp-err" class="hidden" style="color:var(--danger);font-size:12.5px;font-weight:800;margin:6px 0"></div>

          <div class="row" style="gap:8px;margin-top:10px">
            <button id="cp-go" type="button" class="btn btn-primary" style="flex:1">${tr.changePassSubmit}</button>
            <button id="cp-cls" type="button" class="btn btn-ghost">${tr.cancel}</button>
          </div>
        </div>`, false);

      const cpCur = document.getElementById('cp-cur');
      const cpCurEye = document.getElementById('cp-cur-eye');
      const cpCode = document.getElementById('cp-code');
      const cpSend = document.getElementById('cp-send');
      const cpSent = document.getElementById('cp-sent');
      const cpNew = document.getElementById('cp-new');
      const cpCnt = document.getElementById('cp-cnt');
      const cpNewEye = document.getElementById('cp-new-eye');
      const cpB1 = document.getElementById('cp-b1'), cpB2 = document.getElementById('cp-b2'), cpB3 = document.getElementById('cp-b3');
      const cpLbl = document.getElementById('cp-lbl');
      const cpR1 = document.getElementById('cp-r1'), cpR2 = document.getElementById('cp-r2'), cpR3 = document.getElementById('cp-r3');
      const cpErr = document.getElementById('cp-err');
      const cpGo = document.getElementById('cp-go');
      const cpCls = document.getElementById('cp-cls');

      function showCpErr(m) { cpErr.textContent = m; cpErr.classList.remove('hidden'); window.SoundFX.fail(); }
      function clearCpErr() { cpErr.classList.add('hidden'); }

      function startCpCooldown(sec) {
        clearInterval(cpTimer);
        cpLeft = Math.max(1, Number(sec) || 60);
        cpSend.disabled = true;
        cpSend.textContent = `${tr.resendIn} (${cpLeft}s)`;
        cpTimer = setInterval(() => {
          cpLeft -= 1;
          if (cpLeft <= 0) {
            clearInterval(cpTimer);
            cpSend.disabled = false;
            cpSend.textContent = tr.sendCode;
          } else {
            cpSend.textContent = `${tr.resendIn} (${cpLeft}s)`;
          }
        }, 1000);
      }

      function updateCpMeter() {
        const pv = cpNew.value;
        cpCnt.textContent = `${pv.length}/32`;
        const st = evalPassClient(pv, u.nickname, u.email || '');
        const cOff = 'var(--surface-2)';
        const col = st.score === 1 ? '#EF4444' : (st.score === 2 ? '#F59E0B' : (st.score === 3 ? '#10B981' : cOff));
        cpB1.style.background = st.score >= 1 ? col : cOff;
        cpB2.style.background = st.score >= 2 ? col : cOff;
        cpB3.style.background = st.score >= 3 ? col : cOff;
        cpLbl.textContent = st.score === 0 ? '—' : (st.score === 1 ? tr.passWeak : (st.score === 2 ? tr.passMid : tr.passStrong));
        cpLbl.style.color = st.score === 0 ? 'var(--text-sub)' : col;
        cpR1.textContent = `${st.lenOk ? '✓' : '•'} ${tr.pRuleLen}`;
        cpR1.style.color = st.lenOk ? '#10B981' : 'var(--text-sub)';
        cpR2.textContent = `${st.mixOk ? '✓' : '•'} ${tr.pRuleMix}`;
        cpR2.style.color = st.mixOk ? '#10B981' : 'var(--text-sub)';
        cpR3.textContent = `${st.strongExtra ? '✓' : '•'} ${tr.pRuleStrong}`;
        cpR3.style.color = st.strongExtra ? '#10B981' : 'var(--text-sub)';
      }

      cpNew.oninput = updateCpMeter;
      cpCode.oninput = () => { cpCode.value = cpCode.value.replace(/\D/g, '').slice(0, 6); };
      cpCurEye.onclick = () => { cpCur.type = cpCur.type === 'password' ? 'text' : 'password'; cpCurEye.style.opacity = cpCur.type === 'text' ? '1' : '0.6'; };
      cpNewEye.onclick = () => { cpNew.type = cpNew.type === 'password' ? 'text' : 'password'; cpNewEye.style.opacity = cpNew.type === 'text' ? '1' : '0.6'; };
      cpCls.onclick = () => { clearInterval(cpTimer); closeModal(); };

      cpSend.onclick = async () => {
        clearCpErr();
        const currentPassword = cpCur.value;
        if (!currentPassword) return showCpErr(tr.changePassWrongCur);
        if (!Net.httpBase) return showCpErr(tr.errSrvWake);

        cpSend.disabled = true;
        cpSend.textContent = tr.sendingCode;
        const resp = await Net.apiPost('/api/account/change-password-send-code', {
          accountId: u.id,
          passHash: u.passHash,
          currentPassword
        });
        if (!resp) {
          cpSend.disabled = false;
          cpSend.textContent = tr.sendCode;
          return showCpErr(tr.errSrvWake);
        }
        if (resp.banned) { clearInterval(cpTimer); closeModal(); return showBanScreen(resp); }
        if (!resp.ok) {
          if (resp.code === 'COOLDOWN') { startCpCooldown(resp.retryAfterSec || 60); return showCpErr(resp.error || tr.errRateLimit); }
          cpSend.disabled = false;
          cpSend.textContent = tr.sendCode;
          if (resp.code === 'WRONG_CURRENT_PASSWORD') return showCpErr(tr.changePassWrongCur);
          if (resp.code === 'NO_EMAIL') return showCpErr(tr.forgotNoEmail);
          return showCpErr(resp.error || tr.errMailFail);
        }

        cpSent.classList.remove('hidden');
        toast(tr.changePassSent, 'win');
        window.SoundFX.win();
        startCpCooldown(resp.cooldownSec || 60);
        cpCode.focus();
      };

      cpGo.onclick = async () => {
        clearCpErr();
        const currentPassword = cpCur.value;
        const newPassword = cpNew.value;
        const code = cpCode.value.replace(/\D/g, '').trim();

        if (!currentPassword) return showCpErr(tr.changePassWrongCur);
        if (code.length !== 6) return showCpErr(tr.errCode);
        if (newPassword === currentPassword) return showCpErr(tr.changePassSame);
        const pv = evalPassClient(newPassword, u.nickname, u.email || '');
        if (!pv.lenOk) return showCpErr(tr.errPass);
        if (!pv.ok) return showCpErr(tr.errPassWeak);
        if (!Net.httpBase) return showCpErr(tr.errSrvWake);

        cpGo.disabled = true;
        const resp = await Net.apiPost('/api/account/change-password-confirm', {
          accountId: u.id,
          passHash: u.passHash,
          currentPassword,
          newPassword,
          code
        });
        cpGo.disabled = false;
        if (!resp) return showCpErr(tr.errSrvWake);
        if (resp.banned) { clearInterval(cpTimer); closeModal(); return showBanScreen(resp); }
        if (!resp.ok) {
          if (resp.code === 'WRONG_CURRENT_PASSWORD') return showCpErr(tr.changePassWrongCur);
          if (resp.code === 'SAME_PASSWORD') return showCpErr(tr.changePassSame);
          if (resp.code === 'CODE_EXPIRED') return showCpErr(tr.errCodeExpired);
          if (resp.code === 'CODE_TOO_MANY_TRIES') return showCpErr(tr.errCodeTries);
          return showCpErr(resp.error || tr.errCode);
        }

        clearInterval(cpTimer);
        updateUser(acc => {
          acc.salt = resp.salt;
          acc.passHash = resp.passHash;
        });
        closeModal();
        window.SoundFX.win();
        toast(tr.changePassOk, 'win');
      };
    };

    document.getElementById('st-out').onclick = () => { db.activeNick = null; activeGame = null; activeCaseId = null; persist(); render(); };

    document.getElementById('st-del').onclick = async () => {
      window.SoundFX.click();
      let dlTimer = null;
      let dlLeft = 0;

      openModal(`
        <div>
          <div style="font-size:19px;font-weight:900;color:var(--danger);margin-bottom:4px">${tr.deleteAccTitle}</div>
          <div class="sub-label" style="margin-bottom:12px">${tr.deleteAccDesc}</div>
          <div id="dl-status" style="font-size:12px;color:#10B981;font-weight:700;margin-bottom:10px">${tr.deleteAccSending}</div>
          <div class="row" style="gap:8px;align-items:stretch;margin-bottom:8px">
            <input id="dl-code" class="field-input" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="${tr.codePh}" style="flex:1;margin-bottom:0;letter-spacing:2px;font-weight:800" />
            <button id="dl-resend" type="button" class="btn btn-ghost" style="width:auto;white-space:nowrap;padding:0 12px;font-size:12px" disabled>${tr.sendingCode}</button>
          </div>
          <div id="dl-err" class="hidden" style="color:var(--danger);font-size:12.5px;font-weight:800;margin:6px 0"></div>
          <div class="row" style="gap:8px;margin-top:10px">
            <button id="dl-go" type="button" class="btn btn-danger" style="flex:1">${tr.deleteAccConfirm}</button>
            <button id="dl-cls" type="button" class="btn btn-ghost">${tr.cancel}</button>
          </div>
        </div>`, false);

      const dlStatus = document.getElementById('dl-status');
      const dlCode = document.getElementById('dl-code');
      const dlResend = document.getElementById('dl-resend');
      const dlErr = document.getElementById('dl-err');
      const dlGo = document.getElementById('dl-go');
      const dlCls = document.getElementById('dl-cls');

      function showDlErr(m) { dlErr.textContent = m; dlErr.classList.remove('hidden'); window.SoundFX.fail(); }
      function startDlCooldown(sec) {
        clearInterval(dlTimer);
        dlLeft = Math.max(1, Number(sec) || 60);
        dlResend.disabled = true;
        dlResend.textContent = `${tr.resendIn} (${dlLeft}s)`;
        dlTimer = setInterval(() => {
          dlLeft -= 1;
          if (dlLeft <= 0) {
            clearInterval(dlTimer);
            dlResend.disabled = false;
            dlResend.textContent = tr.sendCode;
          } else {
            dlResend.textContent = `${tr.resendIn} (${dlLeft}s)`;
          }
        }, 1000);
      }

      async function requestDeleteCode() {
        dlErr.classList.add('hidden');
        dlStatus.textContent = tr.deleteAccSending;
        dlStatus.style.color = 'var(--text-sub)';
        dlResend.disabled = true;
        dlResend.textContent = tr.sendingCode;

        const resp = await Net.apiPost('/api/account/delete-send-code', { accountId: u.id, passHash: u.passHash });
        if (!resp) {
          dlStatus.textContent = '';
          dlResend.disabled = false;
          dlResend.textContent = tr.sendCode;
          return showDlErr(tr.errSrvWake);
        }
        if (resp.banned) { clearInterval(dlTimer); closeModal(); return showBanScreen(resp); }
        if (!resp.ok) {
          dlStatus.textContent = '';
          if (resp.code === 'COOLDOWN') { startDlCooldown(resp.retryAfterSec || 60); return showDlErr(resp.error || tr.errRateLimit); }
          dlResend.disabled = false;
          dlResend.textContent = tr.sendCode;
          return showDlErr(resp.error || tr.errMailFail);
        }
        dlStatus.textContent = tr.deleteAccSent;
        dlStatus.style.color = '#10B981';
        startDlCooldown(resp.cooldownSec || 60);
        dlCode.focus();
      }

      dlCode.oninput = () => { dlCode.value = dlCode.value.replace(/\D/g, '').slice(0, 6); };
      dlCls.onclick = () => { clearInterval(dlTimer); closeModal(); };
      dlResend.onclick = requestDeleteCode;

      dlGo.onclick = async () => {
        dlErr.classList.add('hidden');
        const code = dlCode.value.replace(/\D/g, '').trim();
        if (code.length !== 6) return showDlErr(tr.errCode);
        dlGo.disabled = true;
        const cf = await Net.apiPost('/api/account/delete-confirm', { accountId: u.id, passHash: u.passHash, code });
        dlGo.disabled = false;
        if (!cf) return showDlErr(tr.errSrvWake);
        if (cf.banned) { clearInterval(dlTimer); closeModal(); return showBanScreen(cf); }
        if (!cf.ok) {
          if (cf.code === 'CODE_EXPIRED') return showDlErr(tr.errCodeExpired);
          if (cf.code === 'CODE_TOO_MANY_TRIES') return showDlErr(tr.errCodeTries);
          return showDlErr(cf.error || tr.errCode);
        }
        clearInterval(dlTimer);
        closeModal();
        delete db.accounts[u.nickname.toLowerCase()];
        db.activeNick = null; activeGame = null; activeCaseId = null; activeBan = null;
        persist();
        window.SoundFX.win();
        toast(tr.deleteAccOk, 'win');
        render();
      };

      requestDeleteCode();
    };

    document.getElementById('pf-copy-id').onclick = () => {
      try { navigator.clipboard.writeText(String(u.id)); } catch (e) {}
      window.SoundFX.click();
      toast(`${tr.idCopied} ${u.id}`, 'win');
    };


  }

  // ==================== AAA ENHANCED UPGRADER (EXACT CENTER BULLSEYE + SUSPENSE) ====================
  function mountUpgradeEnhanced($root, api) {
    const tr = api.s(), lg = api.lang();
    const sortedTargets = [...SKINS].sort((a, b) => a.price - b.price);

    let mode = api.preselectedUpgradeUid ? 'SKIN' : 'COINS';
    let selectedUid = api.preselectedUpgradeUid || null;
    api.preselectedUpgradeUid = null;

    const u0 = api.user();
    let coinBet = Math.min(Math.max(100, Math.floor((u0?.balance || 500) * 0.12 / 10) * 10), Math.max(100, u0?.balance || 100));
    if (coinBet > (u0?.balance || 0)) coinBet = Math.max(10, u0?.balance || 0);

    let targetSkin = sortedTargets.find(sk => sk.price >= coinBet * 1.8) || sortedTargets[Math.min(8, sortedTargets.length - 1)];
    if (mode === 'SKIN' && selectedUid && u0) {
      const ent = (u0.inventory || []).find(e => e.uid === selectedUid);
      const bSk = ent ? getSkin(ent.skinId) : null;
      if (bSk) targetSkin = sortedTargets.find(sk => sk.price > bSk.price * 1.35) || sortedTargets[sortedTargets.length - 1];
      else { mode = 'COINS'; selectedUid = null; }
    }

    let targetQuery = '';
    let targetDesc = false;
    let spinning = false;
    let alive = true;
    let rafId = 0;

    // Wheel visual state
    let needleAngle = -Math.PI / 2; // 12 o'clock = exact center of green win sector!
    let trailAngles = [];
    let glowFlash = 0;
    let glowColor = '#10E5A8';
    let lastResultBadge = '';
    let particles = [];

    function getBetValue() {
      const cu = api.user();
      if (!cu) return 0;
      if (mode === 'COINS') return Math.max(0, Math.min(cu.balance, Math.floor(coinBet || 0)));
      const ent = (cu.inventory || []).find(e => e.uid === selectedUid);
      const sk = ent ? getSkin(ent.skinId) : null;
      return sk ? sk.price : 0;
    }

    function getDisplayChance() {
      const bv = getBetValue();
      if (!bv || !targetSkin || targetSkin.price <= 0) return 0;
      // Максимум отображаемого шанса — ровно 75%
      const raw = (bv / targetSkin.price) * 96;
      return Math.max(4, Math.min(75, raw));
    }

    function getEffectiveWinChance(displayCh, betVal) {
      if (api.adminLuck && api.adminLuck >= 1) return Math.min(99, api.adminLuck);
      const wv = api.getWave(betVal);
      // Чуть чаще попадает в цель на тёплой волне и мягкая просадка на холодной при нормальных ставках
      const factor = wv.isHot
        ? (wv.reckless ? 1.05 : 1.28)
        : (wv.reckless ? 0.62 : 0.88);
      return Math.max(4, Math.min(82, displayCh * factor));
    }

    function pickTargetByMult(mult) {
      const bv = Math.max(50, getBetValue());
      const want = bv * mult;
      const eligible = sortedTargets.filter(sk => sk.price > bv * 1.06);
      const pool = eligible.length ? eligible : sortedTargets;
      targetSkin = pool.reduce((best, sk) => Math.abs(sk.price - want) < Math.abs(best.price - want) ? sk : best, pool[0]);
      paintAll();
    }

    function spawnParticles(cx, cy, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 4.4;
        particles.push({
          x: cx, y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 1,
          size: 2.2 + Math.random() * 3.4,
          color: i % 3 === 0 ? '#FBBF24' : color
        });
      }
    }

    $root.innerHTML = `
      <div class="stage-card" style="padding:12px 12px 14px">
        <div class="ug-duel-bar" id="ug-duel"></div>
        <div class="ug-wheel-box">
          <canvas id="ug-cv" style="width:100%;height:262px;display:block"></canvas>
          <div id="ug-badge" class="ug-res-badge hidden"></div>
        </div>
        <div class="row" style="margin-top:8px;justify-content:center;flex-wrap:wrap" id="ug-mults">
          ${[1.5, 2, 3, 5, 10].map(m => `<button type="button" class="chip" style="padding:5px 11px;font-size:11.5px;background:rgba(255,255,255,0.08);color:#E2E8F0;border-color:rgba(255,255,255,0.14)" data-um="${m}">x${m}</button>`).join('')}
        </div>
        <button id="ug-go" type="button" class="btn btn-mint" style="margin-top:10px;font-size:15.5px">${tr.upgradeBtn}</button>
      </div>

      <div class="card">
        <div class="row" style="margin-bottom:10px">
          <button id="ug-m-coins" type="button" class="chip ${mode === 'COINS' ? 'active' : ''}" style="flex:1">${tr.betCoins}</button>
          <button id="ug-m-skin" type="button" class="chip ${mode === 'SKIN' ? 'active' : ''}" style="flex:1">${tr.betSkin}</button>
        </div>
        <div id="ug-bet-area"></div>
      </div>

      <div class="sec-title" style="font-size:16px">${tr.target}</div>
      <div class="search-bar">
        <input id="ug-q" class="search-in" placeholder="${tr.searchSkins}" value="" />
        <button id="ug-sort" type="button" class="chip active">${tr.sortCheap}</button>
      </div>
      <div id="ug-targets" class="two-grid"></div>`;

    const cv = document.getElementById('ug-cv');
    const duelEl = document.getElementById('ug-duel');
    const badgeEl = document.getElementById('ug-badge');
    const goBtn = document.getElementById('ug-go');
    const betArea = document.getElementById('ug-bet-area');
    const targetsEl = document.getElementById('ug-targets');
    const mCoinsBtn = document.getElementById('ug-m-coins');
    const mSkinBtn = document.getElementById('ug-m-skin');
    const qInput = document.getElementById('ug-q');
    const sortBtn = document.getElementById('ug-sort');

    function fitWheelCanvas() {
      const rect = cv.getBoundingClientRect();
      const W = Math.max(240, Math.round(rect.width || 320));
      const H = 262;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== W * dpr || cv.height !== H * dpr) {
        cv.width = W * dpr;
        cv.height = H * dpr;
      }
      const ctx = cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { ctx, W, H };
    }

    function drawWheel() {
      if (!alive || !cv) return;
      const { ctx, W, H } = fitWheelCanvas();
      ctx.clearRect(0, 0, W, H);

      const cx = W / 2;
      const cy = H / 2 + 2;
      const R = Math.min(W, H) * 0.42;
      const ch = getDisplayChance();
      const arcRad = (ch / 100) * Math.PI * 2;
      const centerTop = -Math.PI / 2;
      const winStart = centerTop - arcRad / 2;
      const winEnd = centerTop + arcRad / 2;

      // Ambient glow behind wheel
      const bgGrad = ctx.createRadialGradient(cx, cy, R * 0.25, cx, cy, R * 1.25);
      if (glowFlash > 0.02) {
        bgGrad.addColorStop(0, glowColor === '#FBBF24' ? `rgba(251,191,36,${0.32 * glowFlash})` : (glowColor === '#10E5A8' ? `rgba(16,229,168,${0.28 * glowFlash})` : `rgba(239,68,68,${0.26 * glowFlash})`));
      } else {
        bgGrad.addColorStop(0, 'rgba(99,85,255,0.16)');
      }
      bgGrad.addColorStop(1, 'rgba(13,18,33,0)');
      ctx.fillStyle = bgGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.25, 0, Math.PI * 2);
      ctx.fill();

      // 60 precision rim ticks
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const isMajor = i % 5 === 0;
        const r1 = R + 12;
        const r2 = R + (isMajor ? 20 : 16);
        ctx.strokeStyle = i === 0 ? '#FBBF24' : (isMajor ? 'rgba(226,232,240,0.42)' : 'rgba(148,163,184,0.18)');
        ctx.lineWidth = i === 0 ? 2.6 : (isMajor ? 1.6 : 1);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }

      // Base dark track ring
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 20;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      // Glowing target WIN sector (centered symmetrically at 12 o'clock)
      if (ch > 0) {
        ctx.save();
        const gArc = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
        gArc.addColorStop(0, '#00C48C');
        gArc.addColorStop(0.5, '#10E5A8');
        gArc.addColorStop(1, '#38BDF8');
        ctx.strokeStyle = gArc;
        ctx.lineWidth = 20;
        ctx.lineCap = 'butt';
        ctx.shadowColor = '#10E5A8';
        ctx.shadowBlur = spinning ? 18 : 12;
        ctx.beginPath();
        ctx.arc(cx, cy, R, winStart, winEnd);
        ctx.stroke();

        // Crisp sector boundary ticks
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        [winStart, winEnd].forEach(edgeA => {
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(edgeA) * (R - 11), cy + Math.sin(edgeA) * (R - 11));
          ctx.lineTo(cx + Math.cos(edgeA) * (R + 11), cy + Math.sin(edgeA) * (R + 11));
          ctx.stroke();
        });

        // Golden exact-center bullseye marker right at 12 o'clock (exact middle of win sector!)
        ctx.strokeStyle = '#FBBF24';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#FBBF24';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(cx, cy - R - 11);
        ctx.lineTo(cx, cy - R + 11);
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(cx, cy - R, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Luminous comet trail behind pointer during spin
      if (trailAngles.length > 1) {
        for (let i = 0; i < trailAngles.length; i++) {
          const frac = (i + 1) / trailAngles.length;
          const a = trailAngles[i];
          ctx.fillStyle = `rgba(251, 191, 36, ${frac * 0.45})`;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 2.2 + frac * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Inner dark metallic hub
      const hubR = R - 20;
      const hubGrad = ctx.createRadialGradient(cx, cy - hubR * 0.25, 6, cx, cy, hubR);
      hubGrad.addColorStop(0, '#1D2744');
      hubGrad.addColorStop(1, '#0E1426');
      ctx.fillStyle = hubGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = glowFlash > 0.05 ? glowColor : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Center Chance % & Multiplier readout
      const bv = getBetValue();
      const multTxt = (bv > 0 && targetSkin) ? `x${(targetSkin.price / bv).toFixed(2)}` : '—';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 28px -apple-system, sans-serif';
      ctx.fillText(`${ch.toFixed(1)}%`, cx, cy + 4);
      ctx.fillStyle = '#FBBF24';
      ctx.font = '800 13px -apple-system, sans-serif';
      ctx.fillText(multTxt, cx, cy + 24);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 10px -apple-system, sans-serif';
      ctx.fillText(tr.chance.toUpperCase(), cx, cy - 22);

      // Rotating pointer arrow on the track!
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(needleAngle);
      ctx.shadowColor = '#FBBF24';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.moveTo(R + 14, 0);
      ctx.lineTo(R - 13, -9);
      ctx.lineTo(R - 8, 0);
      ctx.lineTo(R - 13, 9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // Celebration sparks / particles
      if (particles.length) {
        particles = particles.filter(p => p.life > 0.03);
        particles.forEach(p => {
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.96;
          p.vy *= 0.96;
          p.life -= 0.024;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }

      if (glowFlash > 0) glowFlash = Math.max(0, glowFlash - 0.025);
    }

    function paintDuelHeader() {
      const cu = api.user();
      const bv = getBetValue();
      const betSkin = (mode === 'SKIN' && cu) ? getSkin((cu.inventory || []).find(e => e.uid === selectedUid)?.skinId) : null;
      const tCol = targetSkin ? RARITIES[targetSkin.rar].color : 'var(--primary)';

      duelEl.innerHTML = `
        <div class="ug-side">
          <div class="ug-side-lbl">${tr.yourBet}</div>
          ${betSkin
            ? `<img src="${betSkin.img}" class="ug-duel-img" style="border:1.5px solid ${RARITIES[betSkin.rar].color}" />
               <div class="ug-side-name">${escHtml(betSkin[lg])}</div>`
            : `<div class="ug-coin-hero"><img src="${ASSET_BASE}img/ic_su_coin.png" /><span>${api.fmt(bv)} SU</span></div>`}
          <div class="ug-side-price">${api.fmt(bv)} SU</div>
        </div>
        <div style="font-size:18px;font-weight:900;color:#FBBF24;flex-shrink:0">➔</div>
        <div class="ug-side" style="border-color:${tCol}">
          <div class="ug-side-lbl">${tr.target}</div>
          ${targetSkin
            ? `<img src="${targetSkin.img}" class="ug-duel-img" style="border:1.5px solid ${tCol}" />
               <div class="ug-side-name">${escHtml(targetSkin[lg])}</div>
               <div class="ug-side-price" style="color:var(--gold)">${api.fmt(targetSkin.price)} SU</div>`
            : '<div class="ug-side-name">—</div>'}
        </div>`;

      const canSpin = !spinning && bv > 0 && targetSkin && targetSkin.price > bv * 1.02;
      goBtn.disabled = !canSpin;
    }

    function paintBetArea() {
      const cu = api.user();
      if (!cu) return;
      mCoinsBtn.classList.toggle('active', mode === 'COINS');
      mSkinBtn.classList.toggle('active', mode === 'SKIN');

      if (mode === 'COINS') {
        const maxBet = Math.max(10, Math.min(cu.balance, targetSkin ? Math.floor(targetSkin.price * 0.78) : cu.balance));
        if (coinBet > maxBet) coinBet = maxBet;
        if (coinBet < 10 && cu.balance >= 10) coinBet = 10;
        betArea.innerHTML = `
          <div class="bet-box">
            <input id="ug-bet-in" class="bet-input" type="number" min="10" max="${maxBet}" value="${coinBet}" />
            <button id="ug-b-half" type="button" class="bet-mini-btn">1/2</button>
            <button id="ug-b-2x" type="button" class="bet-mini-btn">x2</button>
            <button id="ug-b-max" type="button" class="bet-mini-btn">${tr.max}</button>
          </div>
          <input id="ug-slider" class="su-range" type="range" min="10" max="${Math.max(10, maxBet)}" step="10" value="${coinBet}" />
          <div class="quick-bets">
            ${[100, 500, 1000, 5000, 15000].map(v => `<button type="button" class="qbet" data-qb="${v}">${api.fmt(v)}</button>`).join('')}
          </div>`;

        const inp = document.getElementById('ug-bet-in');
        const sld = document.getElementById('ug-slider');
        const setB = v => {
          const clamped = Math.max(10, Math.min(maxBet, Math.floor(Number(v) || 10)));
          coinBet = clamped;
          inp.value = clamped;
          sld.value = clamped;
          paintDuelHeader();
          drawWheel();
        };
        inp.oninput = () => setB(inp.value);
        sld.oninput = () => setB(sld.value);
        document.getElementById('ug-b-half').onclick = () => { window.SoundFX.click(); setB(Math.max(10, Math.floor(coinBet / 2))); };
        document.getElementById('ug-b-2x').onclick = () => { window.SoundFX.click(); setB(coinBet * 2); };
        document.getElementById('ug-b-max').onclick = () => { window.SoundFX.click(); setB(maxBet); };
        betArea.querySelectorAll('[data-qb]').forEach(b => b.onclick = () => { window.SoundFX.click(); setB(Number(b.dataset.qb)); });
      } else {
        const inv = (cu.inventory || []).map(e => ({ e, sk: getSkin(e.skinId) })).filter(x => x.sk).sort((a, b) => b.sk.price - a.sk.price);
        if (!inv.length) {
          betArea.innerHTML = `<div class="sub-label" style="text-align:center;padding:12px">${tr.upgNoSkin || tr.invEmpty}</div>`;
        } else {
          if (!selectedUid || !inv.some(x => x.e.uid === selectedUid)) selectedUid = inv[0].e.uid;
          betArea.innerHTML = `
            <div style="display:flex;gap:8px;overflow-x:auto;padding-bottom:4px">
              ${inv.map(({ e, sk }) => `
                <div class="skin-card ${e.uid === selectedUid ? 'selected' : ''}" style="min-width:118px;max-width:118px;border-color:${RARITIES[sk.rar].color}" data-suid="${e.uid}">
                  <div class="skin-img-wrap"><img src="${sk.img}" /></div>
                  <div class="skin-name">${escHtml(sk[lg])}</div>
                  <div class="skin-price">${api.fmt(sk.price)} SU</div>
                </div>`).join('')}
            </div>`;
          betArea.querySelectorAll('[data-suid]').forEach(el => el.onclick = () => {
            if (spinning) return;
            selectedUid = el.dataset.suid;
            const sk = getSkin((cu.inventory || []).find(e => e.uid === selectedUid)?.skinId);
            if (sk && (!targetSkin || targetSkin.price <= sk.price * 1.05)) {
              targetSkin = sortedTargets.find(x => x.price > sk.price * 1.3) || sortedTargets[sortedTargets.length - 1];
            }
            window.SoundFX.click();
            paintAll();
          });
        }
      }
    }

    function paintTargets() {
      const bv = getBetValue();
      const list = sortedTargets.filter(sk => {
        if (bv > 0 && sk.price <= bv * 1.04) return false;
        if (targetQuery && !sk[lg].toLowerCase().includes(targetQuery.toLowerCase()) && !sk.id.toLowerCase().includes(targetQuery.toLowerCase())) return false;
        return true;
      }).sort((a, b) => targetDesc ? b.price - a.price : a.price - b.price);

      if (list.length && (!targetSkin || !list.some(x => x.id === targetSkin.id))) {
        targetSkin = list[0];
      }

      targetsEl.innerHTML = list.map(sk => `
        <div class="skin-card ${targetSkin && targetSkin.id === sk.id ? 'selected' : ''}" style="border-color:${RARITIES[sk.rar].color}" data-tid="${sk.id}">
          <div class="skin-img-wrap">
            <img src="${sk.img}" />
            <span class="rar-tag" style="background:${RARITIES[sk.rar].color}">${RARITIES[sk.rar][lg]}</span>
          </div>
          <div class="skin-name">${escHtml(sk[lg])}</div>
          <div class="skin-price">${api.fmt(sk.price)} SU</div>
        </div>`).join('');

      targetsEl.querySelectorAll('[data-tid]').forEach(el => el.onclick = () => {
        if (spinning) return;
        const found = getSkin(el.dataset.tid);
        if (found) {
          targetSkin = found;
          window.SoundFX.click();
          paintAll();
        }
      });
    }

    function paintAll() {
      paintBetArea();
      paintTargets();
      paintDuelHeader();
      drawWheel();
    }

    mCoinsBtn.onclick = () => { if (!spinning) { mode = 'COINS'; window.SoundFX.click(); paintAll(); } };
    mSkinBtn.onclick = () => { if (!spinning) { mode = 'SKIN'; window.SoundFX.click(); paintAll(); } };
    qInput.oninput = e => { targetQuery = e.target.value; paintTargets(); };
    sortBtn.onclick = () => {
      targetDesc = !targetDesc;
      sortBtn.textContent = targetDesc ? tr.sortExp : tr.sortCheap;
      window.SoundFX.click();
      paintTargets();
    };
    $root.querySelectorAll('[data-um]').forEach(b => b.onclick = () => {
      if (spinning) return;
      window.SoundFX.click();
      pickTargetByMult(Number(b.dataset.um));
    });

    goBtn.onclick = () => {
      if (spinning || !targetSkin) return;
      const bv = getBetValue();
      if (!bv || targetSkin.price <= bv * 1.02) return;

      if (mode === 'COINS') {
        if (!api.placeBet(bv)) { api.toast(tr.noCoins, 'err'); return; }
      } else {
        if (!api.consumeInvSkin(selectedUid)) return;
        selectedUid = null;
      }
      api.incUpgradeTotal();

      const dispCh = getDisplayChance();
      const effCh = getEffectiveWinChance(dispCh, bv);
      const won = Math.random() * 100 < effCh;
      api.stepWave(won, bv);

      const arcRad = (dispCh / 100) * Math.PI * 2;
      const halfArc = arcRad / 2;
      const centerTop = -Math.PI / 2;

      // Exact landing offset relative to 12 o'clock (exact midpoint = 0!)
      let finalOffset = 0;
      let isBullseye = false;
      let isNearMiss = false;

      if (won) {
        const styleRoll = Math.random();
        if (styleRoll < 0.55) {
          // 🎯 EXACT CENTER BULLSEYE! Stops dead-center on the golden line!
          finalOffset = (Math.random() - 0.5) * Math.min(0.010, halfArc * 0.07);
          isBullseye = true;
        } else if (styleRoll < 0.84) {
          // Confident inner zone hit
          finalOffset = (Math.random() - 0.5) * (halfArc * 1.10);
        } else {
          // Heart-pounding edge crawl inside win zone!
          const side = Math.random() < 0.5 ? -1 : 1;
          finalOffset = side * (halfArc * (0.76 + Math.random() * 0.18));
        }
      } else {
        const missHalf = Math.PI - halfArc;
        if (missHalf > 0.18 && Math.random() < 0.48) {
          // Dramatic near-miss right next to the green border!
          const side = Math.random() < 0.5 ? -1 : 1;
          const extra = 0.035 + Math.random() * Math.min(0.16, missHalf * 0.45);
          finalOffset = side * (halfArc + extra);
          isNearMiss = true;
        } else {
          const side = Math.random() < 0.5 ? -1 : 1;
          finalOffset = side * (halfArc + 0.12 + Math.random() * Math.max(0.08, missHalf - 0.14));
        }
      }

      const startAngle = ((needleAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      let goalMod = ((centerTop + finalOffset) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      let delta = goalMod - startAngle;
      if (delta <= 0) delta += Math.PI * 2;
      const fullSpins = 5 + Math.floor(Math.random() * 2); // 5..6 full dramatic rotations
      const totalRotation = fullSpins * Math.PI * 2 + delta;

      spinning = true;
      goBtn.disabled = true;
      goBtn.textContent = tr.spinning;
      badgeEl.classList.add('hidden');
      trailAngles = [];

      const t0 = performance.now();
      const dur = 4250;
      let lastTickIdx = -1;
      const lockedTarget = targetSkin;

      function frame(now) {
        if (!alive) return;
        const p = Math.min(1, (now - t0) / dur);
        // Smooth high-suspense quartic ease-out
        const ease = 1 - Math.pow(1 - p, 4.15);
        needleAngle = startAngle + totalRotation * ease;

        trailAngles.push(needleAngle);
        if (trailAngles.length > (p < 0.85 ? 14 : 6)) trailAngles.shift();

        const tickIdx = Math.floor(needleAngle / (Math.PI * 2 / 48));
        if (tickIdx !== lastTickIdx) {
          lastTickIdx = tickIdx;
          window.SoundFX.tick();
        }

        drawWheel();

        if (p < 1) {
          rafId = requestAnimationFrame(frame);
        } else {
          spinning = false;
          trailAngles = [];
          goBtn.textContent = tr.upgradeBtn;
          const rect = cv.getBoundingClientRect();
          const cx = (rect.width || 320) / 2;
          const cy = 133;

          if (won) {
            api.grantUpgradeWin(lockedTarget);
            glowColor = isBullseye ? '#FBBF24' : '#10E5A8';
            glowFlash = 1;
            spawnParticles(cx, cy, glowColor, isBullseye ? 42 : 26);
            window.SoundFX.win();
            lastResultBadge = isBullseye ? (tr.upgBullseye || tr.upgWin) : tr.upgWin;
            badgeEl.textContent = lastResultBadge;
            badgeEl.className = 'ug-res-badge ' + (isBullseye ? 'bullseye' : 'win');
            api.toast(lastResultBadge, 'win');
          } else {
            glowColor = '#EF4444';
            glowFlash = 0.85;
            window.SoundFX.fail();
            lastResultBadge = isNearMiss ? (tr.upgNearMiss || tr.upgFail) : tr.upgFail;
            badgeEl.textContent = lastResultBadge;
            badgeEl.className = 'ug-res-badge fail';
            api.toast(lastResultBadge, 'err');
          }

          // Animate post-result glow & particles smoothly
          let settleFrames = 55;
          function settle() {
            if (!alive || spinning) return;
            drawWheel();
            if (--settleFrames > 0) rafId = requestAnimationFrame(settle);
          }
          rafId = requestAnimationFrame(settle);
          paintAll();
        }
      }
      rafId = requestAnimationFrame(frame);
    };

    paintAll();
    api.onCleanup(() => { alive = false; cancelAnimationFrame(rafId); });
  }

  // ==================== MASTER RENDER ====================
  function render() {
    runCleanups();
    Bridge.setTheme(db.theme === 'dark');
    if (activeDocKey && DOC_ROUTES[activeDocKey]) {
      renderLegalDocScreen();
      return;
    }
    const u = user();
    if (!u) {
      activeGame = null; activeCaseId = null;
      renderAuth();
      return;
    }

    const tr = s(), lg = lang();
    $header.classList.remove('hidden');
    $nav.classList.remove('hidden');
    syncHeaderBalance();
    $hdrPlus.onclick = () => { activeGame = null; activeCaseId = null; currentTab = 'BONUSES'; window.SoundFX.click(); render(); };
    $hdrAva.textContent = u.nickname.slice(0, 2).toUpperCase();
    $hdrAva.onclick = () => { activeGame = null; activeCaseId = null; currentTab = 'PROFILE'; window.SoundFX.click(); render(); };

    // Ensure Online Chat button is mounted in top header
    let $hdrChat = document.getElementById('header-chat');
    if (!$hdrChat && $hdrAva && $hdrAva.parentElement) {
      $hdrChat = document.createElement('button');
      $hdrChat.id = 'header-chat';
      $hdrChat.className = 'chat-hdr-btn';
      $hdrChat.type = 'button';
      $hdrChat.title = tr.chatTitle || 'Онлайн-чат';
      $hdrChat.innerHTML = `💬<span id="chat-unread-badge" class="chat-unread-badge hidden">0</span>`;
      $hdrAva.parentElement.insertBefore($hdrChat, $hdrAva);
    }
    if ($hdrChat) {
      $hdrChat.onclick = () => { window.SoundFX.click(); openOnlineChatModal(); };
      updateChatBadge();
    }

    if (activeGame) {
      const gm = GAMES.find(g => g.id === activeGame);
      $headerLeft.innerHTML = `<button id="hdr-back" class="back-btn">← ${gm ? gm[lg] : tr.back}</button>`;
      document.getElementById('hdr-back').onclick = () => { activeGame = null; window.SoundFX.click(); render(); };
    } else if (activeCaseId) {
      const cs = CASES.find(c => c.id === activeCaseId);
      $headerLeft.innerHTML = `<button id="hdr-back" class="back-btn">← ${cs ? cs[lg] : tr.tabCases}</button>`;
      document.getElementById('hdr-back').onclick = () => { activeCaseId = null; window.SoundFX.click(); render(); };
    } else {
      $headerLeft.innerHTML = `
        <span class="brand-logo-wrap"><img src="${ASSET_BASE}img/ic_su_logo.png" class="brand-logo" /></span>
        <div class="brand-meta">
          <span class="brand-title">${tr.appTitle}</span>
          <span class="online-line"><span class="pulse-dot"></span><span id="hdr-online-num">${fmt(getDisplayOnlineTotal())}</span> ${tr.playing}</span>
        </div>`;
    }

    const navTabs = [['GAMES',tr.tabGames],['CASES',tr.tabCases],['INVENTORY',tr.tabInv],['BONUSES',tr.tabBonus],['PROFILE',tr.tabProfile]];
    $nav.innerHTML = navTabs.map(([id, lbl]) => `
      <button class="nav-item ${!activeGame && currentTab === id ? 'active' : ''}" data-nt="${id}">
        ${id === 'CASES' ? `<span class="nav-free-pill">${tr.freeBadge}</span>` : ''}
        ${NAV_SVG[id]}
        <span>${lbl}</span>
      </button>`).join('');
    $nav.querySelectorAll('[data-nt]').forEach(b => b.onclick = () => {
      activeGame = null; activeCaseId = null; currentTab = b.dataset.nt; window.SoundFX.click(); render();
    });

    $vp.scrollTop = 0;
    if (activeGame) {
      const G = window.SU_GAMES;
      if (activeGame === 'ROCKET') G.mountRocket($vp, appApi);
      else if (activeGame === 'CAT_ROAD') G.mountCatRoad($vp, appApi);
      else if (activeGame === 'FLIGHT') G.mountFlight($vp, appApi);
      else if (activeGame === 'MANSION') G.mountMansion($vp, appApi);
      else if (activeGame === 'MINES') G.mountMines($vp, appApi);
      else if (activeGame === 'BLACKJACK') G.mountBlackjack($vp, appApi);
      else if (activeGame === 'PLINKO') G.mountPlinko($vp, appApi);
      else if (activeGame === 'GIFT_MERGE') G.mountMerge($vp, appApi);
      else if (activeGame === 'ARENA') G.mountArena($vp, appApi);
      else if (activeGame === 'STORM') G.mountStorm($vp, appApi);
      else if (activeGame === 'UPGRADE') mountUpgradeEnhanced($vp, appApi);
      else renderCasesShowcase();
    } else if (activeCaseId) {
      renderCaseDetail(activeCaseId);
    } else {
      if (currentTab === 'GAMES') renderGamesHub();
      else if (currentTab === 'CASES') renderCasesShowcase();
      else if (currentTab === 'INVENTORY') renderInventory();
      else if (currentTab === 'BONUSES') renderBonuses();
      else renderProfile();
    }
  }

  // Sync URL, Cookie Banner, Yandex GameplayAPI & Multiplayer room on screen transitions
  const origRender = render;
  render = function(replaceUrl = false) {
    origRender();
    syncBrowserUrl(replaceUrl === true);
    syncCookieBanner();
    Cookies.saveOptionalTab(activeGame || currentTab);
    if (activeGame || activeCaseId) Yandex.gameplayStart();
    else Yandex.gameplayStop();
    if (Net.isConnected()) Net.setRoom(activeGame || currentTab);
  };

  if (IS_HTTP_ORIGIN) {
    window.addEventListener('popstate', () => {
      applyRouteFromUrl(!!user());
      suppressHistoryPush = true;
      render();
      suppressHistoryPush = false;
      syncBrowserUrl(true);
    });
  }

  // ==================== NEW YEAR SNOWFLAKES & GARLAND ENGINE ====================
  let snowRaf = 0;
  function syncNewYearDecor() {
    const enabled = db.nyTheme !== false;
    document.documentElement.setAttribute('data-ny', enabled ? 'on' : 'off');
    const appShell = document.getElementById('app');

    // Remove existing decor if disabled
    if (!enabled) {
      cancelAnimationFrame(snowRaf);
      snowRaf = 0;
      document.querySelectorAll('.su-snow-canvas, .su-snow-inner, .ny-garland').forEach(el => el.remove());
      return;
    }

    // 1) Mount glowing garland at top of app-shell
    if (appShell && !document.getElementById('su-ny-garland')) {
      const gar = document.createElement('div');
      gar.id = 'su-ny-garland';
      gar.className = 'ny-garland';
      const colors = ['#FF4D6D', '#FBBF24', '#10E5A8', '#38BDF8', '#A855F7', '#FB7185', '#34D399', '#FCD34D', '#60A5FA', '#F472B6', '#22D3EE', '#F59E0B', '#A78BFA', '#FB923C'];
      gar.innerHTML =
        `<svg class="ny-garland-wire" viewBox="0 0 460 18" preserveAspectRatio="none"><path d="M0,2 Q38,16 76,5 Q115,17 154,5 Q192,16 230,5 Q268,17 306,5 Q344,16 382,5 Q421,17 460,3" fill="none" stroke="rgba(148,163,184,0.45)" stroke-width="1.8"/></svg>` +
        colors.map((c, idx) => `<span class="ny-bulb" style="--bulb-col:${c};--bulb-delay:${(idx * 0.19).toFixed(2)}s"></span>`).join('');
      appShell.prepend(gar);
    }

    // 2) Mount falling snowflakes canvas behind UI (inside app-shell + outer backdrop on desktop)
    if (snowRaf) return;
    let cvOuter = document.getElementById('su-snow-outer');
    if (!cvOuter) {
      cvOuter = document.createElement('canvas');
      cvOuter.id = 'su-snow-outer';
      cvOuter.className = 'su-snow-canvas';
      document.body.prepend(cvOuter);
    }
    let cvInner = document.getElementById('su-snow-inner');
    if (appShell && !cvInner) {
      cvInner = document.createElement('canvas');
      cvInner.id = 'su-snow-inner';
      cvInner.className = 'su-snow-inner';
      appShell.prepend(cvInner);
    }

    const mkFlakes = (count, w, h) => Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.4 + Math.random() * 3.1,
      vy: 0.35 + Math.random() * 0.85,
      vx: (Math.random() - 0.5) * 0.35,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpd: 0.01 + Math.random() * 0.02,
      alpha: 0.35 + Math.random() * 0.55,
      crystal: Math.random() < 0.32
    }));

    const outerFlakes = mkFlakes(42, window.innerWidth || 420, window.innerHeight || 800);
    const innerFlakes = mkFlakes(34, 460, 860);

    function drawSnowLayer(cv, flakes, isDark) {
      if (!cv) return;
      const rect = cv.getBoundingClientRect();
      const W = Math.max(100, Math.round(rect.width || window.innerWidth || 360));
      const H = Math.max(100, Math.round(rect.height || window.innerHeight || 640));
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, W, H);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.swayPhase += f.swaySpd;
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.swayPhase) * 0.38;
        if (f.y > H + 8) { f.y = -8; f.x = Math.random() * W; }
        if (f.x < -8) f.x = W + 8;
        if (f.x > W + 8) f.x = -8;

        const col = isDark ? `rgba(224,242,254,${f.alpha})` : `rgba(56,189,248,${f.alpha * 0.65})`;
        if (f.crystal && f.r >= 2.2) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.swayPhase * 0.6);
          ctx.strokeStyle = col;
          ctx.lineWidth = 1;
          const arm = f.r * 1.45;
          for (let k = 0; k < 3; k++) {
            const ang = (k * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(-Math.cos(ang) * arm, -Math.sin(ang) * arm);
            ctx.lineTo(Math.cos(ang) * arm, Math.sin(ang) * arm);
            ctx.stroke();
          }
          ctx.restore();
        } else {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function stepSnow() {
      if (db.nyTheme === false) { snowRaf = 0; return; }
      if (!document.hidden) {
        const isDark = db.theme === 'dark';
        drawSnowLayer(cvOuter, outerFlakes, true);
        drawSnowLayer(cvInner, innerFlakes, isDark);
      }
      snowRaf = requestAnimationFrame(stepSnow);
    }
    snowRaf = requestAnimationFrame(stepSnow);
  }

  // Reliable DB flush when player switches tab or closes browser
  window.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      const cur = user();
      if (cur && Net.httpBase) Net.syncAccountKeepalive({ ...cur, rank: getRank(cur) });
    }
  });
  window.addEventListener('beforeunload', () => {
    const cur = user();
    if (cur && Net.httpBase) Net.syncAccountKeepalive({ ...cur, rank: getRank(cur) });
  });

  // Boot sequence: apply initial URL route with strict auth guard + start server connection
  const DEFAULT_SERVER_URL = window.SHIFTUP_SERVER_URL || 'https://opencode27-shiftup-server.onrender.com';
  Cookies.recordAnalyticsVisit();
  syncNewYearDecor();
  Net.connect(DEFAULT_SERVER_URL);
  applyRouteFromUrl(!!user());
  render(true);
  Yandex.init().then(async isYa => {
    if (isYa) {
      if (!db.langManuallySet && Yandex.detectedLang) db.lang = Yandex.detectedLang;
      const cloud = await Yandex.cloudLoad();
      if (cloud && cloud.accounts && Object.keys(cloud.accounts).length > Object.keys(db.accounts).length) {
        db = { ...db, ...cloud };
        persist();
      }
      render();
    }
    Yandex.ready();
  });
})();
