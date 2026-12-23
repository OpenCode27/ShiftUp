// ShiftUp Complete Games Engine — CanvasKit + All 10 Arcade Games
window.CanvasKit = {
  fit(cv, heightPx) {
    const rect = cv.getBoundingClientRect();
    const W = Math.max(220, Math.round(rect.width || 320));
    const H = Math.max(80, Math.round(heightPx || rect.height || 180));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, W, H };
  },
  drawCover(ctx, img, x, y, w, h) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const ir = img.naturalWidth / img.naturalHeight;
    const dr = w / h;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (ir > dr) {
      sw = img.naturalHeight * dr;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / dr;
      sy = (img.naturalHeight - sh) / 2;
    }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  }
};

window.SU_GAMES = (() => {
  const { SVG, fakeBets } = window.SU_DATA;
  const Net = window.SU_PLATFORM.Net;

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function makeBetWidget(container, api, initialBet, onChange) {
    const tr = api.s();
    let bet = Math.max(10, Math.floor(initialBet || 100));
    container.innerHTML = `
      <div class="bet-box">
        <input class="bet-input" type="number" min="10" step="10" value="${bet}" />
        <button type="button" class="bet-mini-btn" data-op="half">1/2</button>
        <button type="button" class="bet-mini-btn" data-op="2x">x2</button>
        <button type="button" class="bet-mini-btn" data-op="max">${tr.max}</button>
      </div>
      <div class="quick-bets">
        ${[50, 100, 500, 1000, 5000].map(v => `<button type="button" class="qbet" data-qb="${v}">${api.fmt(v)}</button>`).join('')}
      </div>`;
    const inp = container.querySelector('.bet-input');
    const setBet = v => {
      const bal = Math.max(10, api.user()?.balance || 1000);
      bet = Math.max(10, Math.min(bal, Math.floor(Number(v) || 10)));
      inp.value = bet;
      if (onChange) onChange(bet);
    };
    inp.oninput = () => {
      bet = Math.max(10, Math.floor(Number(inp.value) || 10));
      if (onChange) onChange(bet);
    };
    container.querySelectorAll('[data-op]').forEach(b => b.onclick = () => {
      window.SoundFX.click();
      const op = b.dataset.op;
      if (op === 'half') setBet(Math.max(10, Math.floor(bet / 2)));
      else if (op === '2x') setBet(bet * 2);
      else setBet(api.user()?.balance || 100);
    });
    container.querySelectorAll('[data-qb]').forEach(b => b.onclick = () => {
      window.SoundFX.click();
      setBet(Number(b.dataset.qb));
    });
    return {
      get: () => Math.max(10, Math.floor(Number(inp.value) || bet)),
      set: setBet,
      setDisabled(d) {
        inp.disabled = d;
        container.querySelectorAll('button').forEach(b => b.disabled = d);
      }
    };
  }

  // ==================== 1. ROCKET (CRASH — MULTIPLAYER + OFFLINE) ====================
  function mountRocket($root, api) {
    const tr = api.s();
    let betAmt = 100;
    let autoOut = 2.0;
    let myBet = 0;
    let queuedBet = 0;
    let cashedThisRound = false;
    let alive = true;

    // Local fallback state when server is offline
    let state = {
      phase: 'COUNT',
      countdown: 5,
      mult: 1.0,
      crashAt: 2.4,
      startMs: Date.now(),
      history: [2.14, 1.48, 5.82, 1.15, 3.21],
      players: fakeBets(6, 50, 1800)
    };
    let lastServerTs = 0;

    $root.innerHTML = `
      <div class="stage-card">
        <div id="rk-hist" class="chips-scroll" style="margin-bottom:8px"></div>
        <canvas id="rk-cv" style="width:100%;height:200px;display:block;border-radius:14px"></canvas>
        <div id="rk-status" style="text-align:center;font-weight:900;font-size:13px;margin-top:8px;color:#94A3B8"></div>
      </div>
      <div class="card">
        <div id="rk-bet-wrap"></div>
        <div class="row" style="margin-top:10px">
          <span class="sub-label" style="white-space:nowrap">${tr.autoOut} (x):</span>
          <input id="rk-auto" class="field-input" type="number" min="1.1" max="50" step="0.1" value="2.0" style="margin:0;padding:8px 10px;width:96px" />
          <label class="row" style="font-size:12px;font-weight:800;margin-left:auto"><input id="rk-auto-on" type="checkbox" style="width:16px;height:16px" /> Auto</label>
        </div>
        <button id="rk-btn" class="btn btn-mint" style="margin-top:10px">${tr.placeBet}</button>
      </div>
      <div class="card">
        <div style="font-weight:900;font-size:14px;margin-bottom:8px">${tr.players}</div>
        <div id="rk-players"></div>
      </div>`;

    const cv = document.getElementById('rk-cv');
    const histEl = document.getElementById('rk-hist');
    const stEl = document.getElementById('rk-status');
    const btn = document.getElementById('rk-btn');
    const plEl = document.getElementById('rk-players');
    const autoInp = document.getElementById('rk-auto');
    const autoChk = document.getElementById('rk-auto-on');
    const betCtl = makeBetWidget(document.getElementById('rk-bet-wrap'), api, 100, v => { betAmt = v; });

    function doCashout() {
      if (state.phase !== 'FLY' || myBet <= 0 || cashedThisRound) return;
      cashedThisRound = true;
      const win = Math.floor(myBet * state.mult);
      api.addCoins(win);
      api.stepWave(true, myBet);
      if (Net.isConnected()) Net.send('rocket_cashout', { nickname: api.user()?.nickname });
      window.SoundFX.win();
      api.toast(`+${api.fmt(win)} SU (x${state.mult.toFixed(2)})`, 'win');
      myBet = 0;
      paintBtn();
    }

    function paintBtn() {
      if (state.phase === 'FLY' && myBet > 0 && !cashedThisRound) {
        btn.className = 'btn btn-gold';
        btn.textContent = `${tr.cashout} • ${api.fmt(Math.floor(myBet * state.mult))} SU`;
        btn.disabled = false;
      } else if (myBet > 0 && state.phase === 'COUNT') {
        btn.className = 'btn btn-danger';
        btn.textContent = `${tr.cancelQueue} (${api.fmt(myBet)} SU)`;
        btn.disabled = false;
      } else if (queuedBet > 0) {
        btn.className = 'btn btn-danger';
        btn.textContent = `${tr.cancelQueue} (${api.fmt(queuedBet)} SU)`;
        btn.disabled = false;
      } else if (state.phase === 'COUNT') {
        btn.className = 'btn btn-mint';
        btn.textContent = `${tr.placeBet} • ${api.fmt(betCtl.get())} SU`;
        btn.disabled = false;
      } else {
        btn.className = 'btn btn-primary';
        btn.textContent = `${tr.queueNext} • ${api.fmt(betCtl.get())} SU`;
        btn.disabled = false;
      }
    }

    btn.onclick = () => {
      window.SoundFX.click();
      if (state.phase === 'FLY' && myBet > 0 && !cashedThisRound) {
        doCashout();
        return;
      }
      if (state.phase === 'COUNT' && myBet > 0) {
        api.addCoins(myBet);
        myBet = 0;
        if (Net.isConnected()) Net.send('rocket_cancel', { nickname: api.user()?.nickname });
        paintBtn();
        return;
      }
      if (queuedBet > 0) {
        api.addCoins(queuedBet);
        queuedBet = 0;
        paintBtn();
        return;
      }
      const amt = betCtl.get();
      if (!api.placeBet(amt)) { api.toast(tr.noCoins, 'err'); return; }
      if (state.phase === 'COUNT') {
        myBet = amt;
        cashedThisRound = false;
        if (Net.isConnected()) Net.send('rocket_bet', { nickname: api.user()?.nickname, bet: amt });
      } else {
        queuedBet = amt;
      }
      paintBtn();
    };

    function drawRocket() {
      if (!alive) return;
      const { ctx, W, H } = window.CanvasKit.fit(cv, 200);
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0B1024');
      grad.addColorStop(1, '#181F3D');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Stars
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 73) + (state.phase === 'FLY' ? state.mult * 22 : 0)) % W;
        const sy = (i * 41) % H;
        ctx.fillRect(W - sx, sy, 2, 2);
      }

      if (state.phase === 'FLY' || state.phase === 'CRASH') {
        const prog = Math.min(1, Math.log(Math.max(1, state.mult)) / 2.6);
        const endX = 28 + (W - 64) * prog;
        const endY = H - 28 - (H - 64) * Math.pow(prog, 0.85);

        ctx.strokeStyle = state.phase === 'CRASH' ? '#EF4444' : '#10E5A8';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(22, H - 22);
        ctx.quadraticCurveTo(endX * 0.55, H - 22, endX, endY);
        ctx.stroke();

        // Rocket icon
        ctx.save();
        ctx.translate(endX, endY);
        ctx.fillStyle = state.phase === 'CRASH' ? '#EF4444' : '#FBBF24';
        ctx.beginPath();
        ctx.arc(0, 0, state.phase === 'CRASH' ? 14 : 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(state.phase === 'CRASH' ? '💥' : '🚀', 0, 6);
        ctx.restore();
      }

      ctx.textAlign = 'center';
      if (state.phase === 'COUNT') {
        ctx.fillStyle = '#94A3B8';
        ctx.font = '800 13px -apple-system, sans-serif';
        ctx.fillText('ЗАПУСК ЧЕРЕЗ', W / 2, H / 2 - 14);
        ctx.fillStyle = '#FBBF24';
        ctx.font = '900 40px -apple-system, sans-serif';
        ctx.fillText(`${state.countdown}s`, W / 2, H / 2 + 28);
      } else {
        ctx.fillStyle = state.phase === 'CRASH' ? '#F87171' : '#10E5A8';
        ctx.font = '900 42px -apple-system, sans-serif';
        ctx.fillText(`x${Number(state.mult).toFixed(2)}`, W / 2, H / 2 + 10);
      }
    }

    function paintLists() {
      histEl.innerHTML = (state.history || []).slice(0, 10).map(h => {
        const col = h >= 5 ? '#F59E0B' : (h >= 2 ? '#10E5A8' : '#EF4444');
        return `<span class="chip" style="padding:4px 9px;font-size:11px;background:${col}22;color:${col};border-color:${col}55">x${Number(h).toFixed(2)}</span>`;
      }).join('');

      plEl.innerHTML = (state.players || []).slice(0, 10).map(p => `
        <div class="fp-row">
          <span class="mini-ava" style="background:${p.color || '#6355FF'}">${esc((p.nick || 'P').slice(0, 1).toUpperCase())}</span>
          <span class="fp-name">${esc(p.nick)}</span>
          <span class="fp-bet">${api.fmt(p.bet)} SU</span>
          ${p.cashed ? `<span class="fp-win">+${api.fmt(p.win)}</span>` : (p.burned ? `<span class="fp-burn">${tr.burned}</span>` : '')}
        </div>`).join('');

      stEl.textContent = state.phase === 'CRASH'
        ? `💥 Краш на x${Number(state.mult).toFixed(2)}`
        : (state.phase === 'FLY' ? '🚀 Полёт идёт — успей забрать!' : `⏳ Ставки открыты (${state.countdown}с)`);
      paintBtn();
    }

    function onPhaseTransition(prevPhase, nextPhase) {
      if (prevPhase !== 'COUNT' && nextPhase === 'COUNT') {
        if (queuedBet > 0) {
          myBet = queuedBet;
          queuedBet = 0;
          cashedThisRound = false;
          if (Net.isConnected()) Net.send('rocket_bet', { nickname: api.user()?.nickname, bet: myBet });
        }
      }
      if (prevPhase === 'FLY' && nextPhase === 'CRASH') {
        if (myBet > 0 && !cashedThisRound) {
          api.stepWave(false, myBet);
          myBet = 0;
          window.SoundFX.fail();
        }
      }
    }

    const offWs = Net.on('rocket_state', msg => {
      if (!alive) return;
      lastServerTs = Date.now();
      const prev = state.phase;
      state.phase = msg.phase;
      state.countdown = msg.countdown;
      state.mult = Number(msg.mult || 1);
      state.history = msg.history || state.history;
      state.players = msg.players || state.players;
      onPhaseTransition(prev, state.phase);
      if (state.phase === 'FLY' && myBet > 0 && !cashedThisRound && autoChk.checked) {
        const tgt = Math.max(1.1, Number(autoInp.value) || 2.0);
        if (state.mult >= tgt) doCashout();
      }
      drawRocket();
      paintLists();
    });

    // Offline fallback ticker (only runs if server hasn't sent rocket_state in 2.5s)
    const localTimer = setInterval(() => {
      if (!alive || (Date.now() - lastServerTs) < 2500) return;
      const now = Date.now();
      const prev = state.phase;
      if (state.phase === 'COUNT') {
        state.countdown = Math.max(0, Math.ceil(5 - (now - state.startMs) / 1000));
        if (now - state.startMs >= 5000) {
          state.phase = 'FLY';
          state.startMs = now;
          const wv = api.getWave(myBet);
          const baseCrash = Math.random() < 0.16 ? (1.03 + Math.random() * 0.14) : Math.min(25, Math.max(1.08, 0.85 / (1 - Math.random() * 0.96)));
          state.crashAt = Math.max(1.04, Number((baseCrash * (wv.isHot ? 1.15 : 0.85)).toFixed(2)));
        }
      } else if (state.phase === 'FLY') {
        state.mult = Number(Math.exp(0.165 * ((now - state.startMs) / 1000)).toFixed(2));
        state.players.forEach(p => { if (!p.cashed && state.mult >= p.target) { p.cashed = true; p.win = Math.floor(p.bet * p.target); } });
        if (myBet > 0 && !cashedThisRound && autoChk.checked && state.mult >= Math.max(1.1, Number(autoInp.value) || 2.0)) {
          doCashout();
        }
        if (state.mult >= state.crashAt) {
          state.phase = 'CRASH';
          state.mult = state.crashAt;
          state.startMs = now;
          state.history.unshift(state.crashAt);
          if (state.history.length > 10) state.history.pop();
          state.players.forEach(p => { if (!p.cashed) p.burned = true; });
        }
      } else if (now - state.startMs >= 2400) {
        state.phase = 'COUNT';
        state.countdown = 5;
        state.mult = 1.0;
        state.startMs = now;
        state.players = fakeBets(6, 50, 1800);
      }
      onPhaseTransition(prev, state.phase);
      drawRocket();
      paintLists();
    }, 120);

    drawRocket();
    paintLists();
    api.onCleanup(() => { alive = false; offWs(); clearInterval(localTimer); });
  }

  // ==================== 2. CAT ROAD ====================
  function mountCatRoad($root, api) {
    const tr = api.s();
    const DIFFS = {
      EASY:     { lbl: tr.dEasy,     hitChance: 0.14, stepMult: 1.24 },
      MID:      { lbl: tr.dMid,      hitChance: 0.24, stepMult: 1.46 },
      HARD:     { lbl: tr.dHard,     hitChance: 0.36, stepMult: 1.78 },
      HARDCORE: { lbl: tr.dHardcore, hitChance: 0.50, stepMult: 2.35 }
    };
    let diff = 'EASY', night = true, active = false, bet = 100, step = 0, mult = 1.0, crashed = false;

    $root.innerHTML = `
      <div class="stage-card">
        <div class="row-between" style="margin-bottom:8px">
          <div class="row" id="cr-diffs" style="flex-wrap:wrap">
            ${Object.entries(DIFFS).map(([k, d]) => `<button class="chip ${k === diff ? 'active' : ''}" data-d="${k}" style="padding:5px 10px;font-size:11px">${d.lbl}</button>`).join('')}
          </div>
          <button id="cr-dn" class="chip" style="padding:5px 10px;font-size:11px">🌙 ${tr.roadNight}</button>
        </div>
        <div id="cr-lanes" style="display:flex;gap:6px;overflow-x:auto;padding:10px 4px;border-radius:14px;background:#0B1224;min-height:126px;align-items:center"></div>
        <div id="cr-info" style="text-align:center;font-weight:900;font-size:15px;margin-top:8px;color:#10E5A8">x1.00</div>
      </div>
      <div class="card">
        <div id="cr-bet-wrap"></div>
        <div class="row" style="margin-top:10px">
          <button id="cr-go" class="btn btn-mint" style="flex:1">${tr.start}</button>
          <button id="cr-out" class="btn btn-gold hidden" style="flex:1">${tr.cashout}</button>
        </div>
      </div>`;

    const lanesEl = document.getElementById('cr-lanes');
    const infoEl = document.getElementById('cr-info');
    const goBtn = document.getElementById('cr-go');
    const outBtn = document.getElementById('cr-out');
    const dnBtn = document.getElementById('cr-dn');
    const betCtl = makeBetWidget(document.getElementById('cr-bet-wrap'), api, 100, v => { bet = v; });

    function multAt(n) {
      return n <= 0 ? 1.0 : Number(Math.pow(DIFFS[diff].stepMult, n).toFixed(2));
    }

    function paintRoad() {
      lanesEl.style.background = night ? 'linear-gradient(180deg,#0B1224,#1B243B)' : 'linear-gradient(180deg,#38BDF8,#64748B)';
      const total = Math.max(8, step + 5);
      let html = `<div style="min-width:56px;height:102px;border-radius:12px;background:rgba(16,229,168,0.18);border:1.5px solid #10E5A8;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:24px">${step === 0 ? '🐱' : '🏁'}<span style="font-size:10px;font-weight:800">START</span></div>`;
      for (let i = 1; i <= total; i++) {
        const passed = i < step;
        const isCur = i === step;
        const m = multAt(i);
        const bg = isCur
          ? (crashed ? 'rgba(239,68,68,0.32)' : 'rgba(16,229,168,0.28)')
          : (passed ? 'rgba(16,229,168,0.12)' : 'rgba(255,255,255,0.06)');
        const br = isCur ? (crashed ? '#EF4444' : '#10E5A8') : 'rgba(255,255,255,0.12)';
        const icon = isCur ? (crashed ? '💥' : '🐱') : (passed ? '✅' : '🚗');
        html += `<div style="min-width:64px;height:102px;border-radius:12px;background:${bg};border:1.5px solid ${br};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px">
          <div style="font-size:24px">${icon}</div>
          <div style="font-size:11px;font-weight:900;color:#FBBF24">x${m}</div>
        </div>`;
      }
      lanesEl.innerHTML = html;
      lanesEl.scrollLeft = Math.max(0, (step - 1) * 70);
      infoEl.textContent = crashed ? '💥 Машина сбила котика!' : (active ? `🐱 Шаг ${step} • x${mult.toFixed(2)} (${api.fmt(Math.floor(bet * mult))} SU)` : `Готов к старту (${DIFFS[diff].lbl})`);
      infoEl.style.color = crashed ? '#F87171' : '#10E5A8';
      goBtn.textContent = active ? `${tr.stepFwd} (x${multAt(step + 1)})` : tr.start;
      outBtn.classList.toggle('hidden', !active || step === 0);
      outBtn.textContent = `${tr.cashout} ${api.fmt(Math.floor(bet * mult))} SU`;
      betCtl.setDisabled(active);
    }

    $root.querySelectorAll('#cr-diffs button').forEach(b => b.onclick = () => {
      if (active) return;
      diff = b.dataset.d;
      $root.querySelectorAll('#cr-diffs button').forEach(x => x.classList.toggle('active', x.dataset.d === diff));
      window.SoundFX.click();
      paintRoad();
    });
    dnBtn.onclick = () => {
      night = !night;
      dnBtn.textContent = night ? `🌙 ${tr.roadNight}` : `☀️ ${tr.roadDay}`;
      window.SoundFX.click();
      paintRoad();
    };

    goBtn.onclick = () => {
      if (!active) {
        bet = betCtl.get();
        if (!api.placeBet(bet)) { api.toast(tr.noCoins, 'err'); return; }
        active = true; step = 0; mult = 1.0; crashed = false;
        window.SoundFX.click();
        paintRoad();
        return;
      }
      const wv = api.getWave(bet);
      let hitP = DIFFS[diff].hitChance / (wv.isHot ? 1.18 : 0.86);
      if (api.adminLuck) hitP = (100 - api.adminLuck) / 100;
      step += 1;
      if (Math.random() < Math.min(0.85, Math.max(0.05, hitP))) {
        crashed = true;
        active = false;
        api.stepWave(false, bet);
        window.SoundFX.fail();
      } else {
        mult = multAt(step);
        window.SoundFX.tick();
      }
      paintRoad();
    };

    outBtn.onclick = () => {
      if (!active || step === 0) return;
      const win = Math.floor(bet * mult);
      api.addCoins(win);
      api.stepWave(true, bet);
      active = false;
      window.SoundFX.win();
      api.toast(`+${api.fmt(win)} SU (x${mult.toFixed(2)})`, 'win');
      paintRoad();
    };

    paintRoad();
  }

  // ==================== 3. FLIGHT ====================
  function mountFlight($root, api) {
    const tr = api.s();
    let flying = false, alive = true, rafId = 0, bet = 100;

    $root.innerHTML = `
      <div class="stage-card">
        <canvas id="fl-cv" style="width:100%;height:200px;display:block;border-radius:14px"></canvas>
        <div id="fl-res" style="text-align:center;font-weight:900;font-size:14px;margin-top:8px;color:#94A3B8">✈️ ${tr.launchFlight}</div>
      </div>
      <div class="card">
        <div id="fl-bet-wrap"></div>
        <button id="fl-go" class="btn btn-mint" style="margin-top:10px">${tr.launchFlight}</button>
      </div>`;

    const cv = document.getElementById('fl-cv');
    const resEl = document.getElementById('fl-res');
    const goBtn = document.getElementById('fl-go');
    const betCtl = makeBetWidget(document.getElementById('fl-bet-wrap'), api, 100, v => { bet = v; });

    function drawFlight(p, mult, outcome) {
      if (!alive) return;
      const { ctx, W, H } = window.CanvasKit.fit(cv, 200);
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0C1B3A');
      sky.addColorStop(0.72, '#1D4ED8');
      sky.addColorStop(0.72, '#0369A1');
      sky.addColorStop(1, '#082F49');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Carrier deck at right
      ctx.fillStyle = '#334155';
      ctx.fillRect(W - 88, H * 0.70, 74, 14);
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(W - 80, H * 0.70 + 5, 58, 3);

      const x = 28 + (W - 88) * p;
      const arc = Math.sin(p * Math.PI) * 86;
      const splashDrop = outcome === 'splash' && p > 0.75 ? (p - 0.75) * 160 : 0;
      const y = H * 0.68 - arc + splashDrop;

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(28, H * 0.68);
      ctx.quadraticCurveTo(W / 2, H * 0.14, x, y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = '24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(outcome === 'splash' && p >= 0.98 ? '🌊' : '✈️', x, y + 6);

      ctx.fillStyle = outcome === 'splash' && p >= 0.98 ? '#F87171' : '#FBBF24';
      ctx.font = '900 30px -apple-system, sans-serif';
      ctx.fillText(`x${mult.toFixed(2)}`, W / 2, 42);
    }

    drawFlight(0, 1.0, '');

    goBtn.onclick = () => {
      if (flying) return;
      bet = betCtl.get();
      if (!api.placeBet(bet)) { api.toast(tr.noCoins, 'err'); return; }
      flying = true;
      goBtn.disabled = true;
      betCtl.setDisabled(true);

      const wv = api.getWave(bet);
      const winChance = api.adminLuck ? api.adminLuck / 100 : (wv.isHot ? 0.64 : 0.44);
      const landed = Math.random() < winChance;
      const targetMult = landed ? Number((1.25 + Math.random() * Math.random() * 4.2).toFixed(2)) : 0;
      const t0 = performance.now(), dur = 2100;

      function frame(now) {
        if (!alive) return;
        const p = Math.min(1, (now - t0) / dur);
        const curM = landed ? (1 + (targetMult - 1) * p) : (1 + 1.4 * Math.sin(p * Math.PI * 0.7));
        drawFlight(p, curM, landed ? 'land' : 'splash');
        if (p < 1) {
          rafId = requestAnimationFrame(frame);
        } else {
          flying = false;
          goBtn.disabled = false;
          betCtl.setDisabled(false);
          api.stepWave(landed, bet);
          if (landed) {
            const win = Math.floor(bet * targetMult);
            api.addCoins(win);
            window.SoundFX.win();
            resEl.textContent = `🛬 ${tr.fDeck} +${api.fmt(win)} SU (x${targetMult})`;
            resEl.style.color = '#10E5A8';
            api.toast(`+${api.fmt(win)} SU`, 'win');
          } else {
            window.SoundFX.fail();
            resEl.textContent = `🌊 ${tr.fCrash}`;
            resEl.style.color = '#F87171';
          }
        }
      }
      rafId = requestAnimationFrame(frame);
    };
    api.onCleanup(() => { alive = false; cancelAnimationFrame(rafId); });
  }

  // ==================== 4. MANSION ====================
  function mountMansion($root, api) {
    const tr = api.s();
    const MODES = {
      DUSK:      { lbl: tr.mDiff1, doors: 4, ghosts: 1, stepMult: 1.32 },
      MIDNIGHT:  { lbl: tr.mDiff2, doors: 3, ghosts: 1, stepMult: 1.48 },
      NIGHTMARE: { lbl: tr.mDiff3, doors: 3, ghosts: 2, stepMult: 2.85 }
    };
    let mode = 'DUSK', active = false, bet = 100, floor = 0, mult = 1.0, revealed = null;

    $root.innerHTML = `
      <div class="stage-card">
        <div class="row-between" style="margin-bottom:8px">
          <div class="row" id="mn-modes">
            ${Object.entries(MODES).map(([k, m]) => `<button class="chip ${k === mode ? 'active' : ''}" data-m="${k}" style="padding:5px 10px;font-size:11px">${m.lbl}</button>`).join('')}
          </div>
          <span id="mn-fl" class="chip active" style="padding:4px 10px;font-size:11px">${tr.floor} 1</span>
        </div>
        <div id="mn-msg" style="text-align:center;font-weight:800;font-size:13px;color:#FBBF24;margin:4px 0">${tr.pickDoor}</div>
        <div id="mn-doors" class="doors-row"></div>
      </div>
      <div class="card">
        <div id="mn-bet-wrap"></div>
        <div class="row" style="margin-top:10px">
          <button id="mn-go" class="btn btn-mint" style="flex:1">${tr.start}</button>
          <button id="mn-out" class="btn btn-gold hidden" style="flex:1">${tr.cashout}</button>
        </div>
      </div>`;

    const doorsEl = document.getElementById('mn-doors');
    const flEl = document.getElementById('mn-fl');
    const msgEl = document.getElementById('mn-msg');
    const goBtn = document.getElementById('mn-go');
    const outBtn = document.getElementById('mn-out');
    const betCtl = makeBetWidget(document.getElementById('mn-bet-wrap'), api, 100, v => { bet = v; });

    function paintMansion() {
      const cfg = MODES[mode];
      flEl.textContent = `${tr.floor} ${floor + 1} • x${mult.toFixed(2)}`;
      let html = '';
      for (let i = 0; i < cfg.doors; i++) {
        let cls = 'door-arch', ico = SVG.door;
        if (revealed) {
          const isGhost = revealed.ghosts.includes(i);
          cls += isGhost ? ' ghost' : ' safe';
          ico = isGhost ? SVG.ghost : SVG.treasure;
        }
        html += `<button type="button" class="${cls}" data-di="${i}">${ico}<span style="font-size:11px;font-weight:900;color:#fff">#${i + 1}</span></button>`;
      }
      doorsEl.innerHTML = html;
      doorsEl.querySelectorAll('[data-di]').forEach(el => el.onclick = () => pickDoor(Number(el.dataset.di)));
      goBtn.classList.toggle('hidden', active);
      outBtn.classList.toggle('hidden', !active || floor === 0);
      outBtn.textContent = `${tr.cashout} ${api.fmt(Math.floor(bet * mult))} SU`;
      betCtl.setDisabled(active);
    }

    function pickDoor(idx) {
      if (!active || revealed) return;
      const cfg = MODES[mode];
      const wv = api.getWave(bet);
      let safeChance = (cfg.doors - cfg.ghosts) / cfg.doors;
      safeChance = api.adminLuck ? api.adminLuck / 100 : Math.min(0.92, Math.max(0.15, safeChance * (wv.isHot ? 1.12 : 0.88)));
      const safe = Math.random() < safeChance;
      const ghosts = [];
      if (!safe) {
        ghosts.push(idx);
        while (ghosts.length < cfg.ghosts) {
          const r = Math.floor(Math.random() * cfg.doors);
          if (!ghosts.includes(r)) ghosts.push(r);
        }
        revealed = { ghosts };
        active = false;
        api.stepWave(false, bet);
        msgEl.textContent = `👻 ${tr.ghostHit}`;
        msgEl.style.color = '#F87171';
        window.SoundFX.fail();
        paintMansion();
      } else {
        while (ghosts.length < cfg.ghosts) {
          const r = Math.floor(Math.random() * cfg.doors);
          if (r !== idx && !ghosts.includes(r)) ghosts.push(r);
        }
        revealed = { ghosts };
        floor += 1;
        mult = Number(Math.pow(cfg.stepMult, floor).toFixed(2));
        msgEl.textContent = `💎 ${tr.floor} ${floor} пройден! x${mult}`;
        msgEl.style.color = '#10E5A8';
        window.SoundFX.win();
        paintMansion();
        setTimeout(() => {
          if (active) {
            revealed = null;
            msgEl.textContent = tr.pickDoor;
            msgEl.style.color = '#FBBF24';
            paintMansion();
          }
        }, 650);
      }
    }

    $root.querySelectorAll('#mn-modes button').forEach(b => b.onclick = () => {
      if (active) return;
      mode = b.dataset.m;
      $root.querySelectorAll('#mn-modes button').forEach(x => x.classList.toggle('active', x.dataset.m === mode));
      window.SoundFX.click();
      paintMansion();
    });

    goBtn.onclick = () => {
      bet = betCtl.get();
      if (!api.placeBet(bet)) { api.toast(tr.noCoins, 'err'); return; }
      active = true; floor = 0; mult = 1.0; revealed = null;
      msgEl.textContent = tr.pickDoor;
      msgEl.style.color = '#FBBF24';
      window.SoundFX.click();
      paintMansion();
    };

    outBtn.onclick = () => {
      if (!active || floor === 0) return;
      const win = Math.floor(bet * mult);
      api.addCoins(win);
      api.stepWave(true, bet);
      active = false; revealed = null;
      window.SoundFX.win();
      api.toast(`+${api.fmt(win)} SU (x${mult})`, 'win');
      paintMansion();
    };

    paintMansion();
  }

  // ==================== 5. MINES 5x5 ====================
  function mountMines($root, api) {
    const tr = api.s();
    let mineCount = 3, active = false, bet = 100, opened = new Set(), bombs = new Set(), hitBomb = -1, mult = 1.0;

    $root.innerHTML = `
      <div class="stage-card">
        <div class="row-between" style="margin-bottom:10px">
          <div class="row" id="mi-cnts">
            ${[1, 3, 5, 10, 15].map(c => `<button class="chip ${c === mineCount ? 'active' : ''}" data-mc="${c}" style="padding:4px 10px;font-size:11px">💣 ${c}</button>`).join('')}
          </div>
          <span id="mi-mult" style="font-weight:900;color:#10E5A8;font-size:15px">x1.00</span>
        </div>
        <div id="mi-grid" class="mines-grid"></div>
      </div>
      <div class="card">
        <div id="mi-bet-wrap"></div>
        <div class="row" style="margin-top:10px">
          <button id="mi-go" class="btn btn-mint" style="flex:1">${tr.start}</button>
          <button id="mi-out" class="btn btn-gold hidden" style="flex:1">${tr.cashout}</button>
        </div>
      </div>`;

    const gridEl = document.getElementById('mi-grid');
    const multEl = document.getElementById('mi-mult');
    const goBtn = document.getElementById('mi-go');
    const outBtn = document.getElementById('mi-out');
    const betCtl = makeBetWidget(document.getElementById('mi-bet-wrap'), api, 100, v => { bet = v; });

    function calcMinesMult(k, m) {
      let prob = 1;
      for (let i = 0; i < k; i++) prob *= (25 - m - i) / (25 - i);
      return Number(Math.max(1.01, (0.96 / prob)).toFixed(2));
    }

    function paintMines() {
      multEl.textContent = `x${mult.toFixed(2)}`;
      let html = '';
      for (let i = 0; i < 25; i++) {
        let cls = 'mine-tile', inner = '';
        if (i === hitBomb) { cls += ' bomb'; inner = SVG.bomb; }
        else if (opened.has(i)) { cls += ' safe'; inner = SVG.diamond; }
        else if (!active && bombs.has(i)) { cls += ' bomb-dim'; inner = SVG.bomb; }
        html += `<button type="button" class="${cls}" data-ci="${i}">${inner}</button>`;
      }
      gridEl.innerHTML = html;
      gridEl.querySelectorAll('[data-ci]').forEach(b => b.onclick = () => openCell(Number(b.dataset.ci)));
      goBtn.classList.toggle('hidden', active);
      outBtn.classList.toggle('hidden', !active || opened.size === 0);
      outBtn.textContent = `${tr.cashout} ${api.fmt(Math.floor(bet * mult))} SU`;
      betCtl.setDisabled(active);
    }

    function openCell(idx) {
      if (!active || opened.has(idx)) return;
      if (bombs.has(idx)) {
        hitBomb = idx;
        active = false;
        api.stepWave(false, bet);
        window.SoundFX.fail();
        api.toast(tr.bombHit, 'err');
      } else {
        opened.add(idx);
        mult = calcMinesMult(opened.size, mineCount);
        window.SoundFX.tick();
        if (opened.size >= 25 - mineCount) {
          const win = Math.floor(bet * mult);
          api.addCoins(win);
          api.stepWave(true, bet);
          active = false;
          window.SoundFX.win();
          api.toast(`+${api.fmt(win)} SU!`, 'win');
        }
      }
      paintMines();
    }

    $root.querySelectorAll('#mi-cnts button').forEach(b => b.onclick = () => {
      if (active) return;
      mineCount = Number(b.dataset.mc);
      $root.querySelectorAll('#mi-cnts button').forEach(x => x.classList.toggle('active', Number(x.dataset.mc) === mineCount));
      window.SoundFX.click();
    });

    goBtn.onclick = () => {
      bet = betCtl.get();
      if (!api.placeBet(bet)) { api.toast(tr.noCoins, 'err'); return; }
      opened = new Set(); bombs = new Set(); hitBomb = -1; mult = 1.0; active = true;
      while (bombs.size < mineCount) bombs.add(Math.floor(Math.random() * 25));
      window.SoundFX.click();
      paintMines();
    };

    outBtn.onclick = () => {
      if (!active || opened.size === 0) return;
      const win = Math.floor(bet * mult);
      api.addCoins(win);
      api.stepWave(true, bet);
      active = false;
      window.SoundFX.win();
      api.toast(`+${api.fmt(win)} SU (x${mult})`, 'win');
      paintMines();
    };

    paintMines();
  }

  // ==================== 6. BLACKJACK ====================
  function mountBlackjack($root, api) {
    const tr = api.s();
    const SUITS = ['♠', '♥', '♦', '♣'];
    const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    let deck = [], pHand = [], dHand = [], playing = false, bet = 100, statusMsg = '';

    function newDeck() {
      const d = [];
      for (const s of SUITS) for (const r of RANKS) d.push({ r, s, red: s === '♥' || s === '♦' });
      for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
      return d;
    }
    function handVal(h) {
      let sum = 0, aces = 0;
      for (const c of h) {
        if (c.r === 'A') { sum += 11; aces++; }
        else if (['K', 'Q', 'J'].includes(c.r)) sum += 10;
        else sum += Number(c.r);
      }
      while (sum > 21 && aces > 0) { sum -= 10; aces--; }
      return sum;
    }
    function cardHtml(c, hidden = false) {
      if (hidden) return `<div class="play-card back">SU</div>`;
      return `<div class="play-card ${c.red ? 'red' : ''}"><div>${c.r}</div><div style="font-size:14px">${c.s}</div></div>`;
    }

    $root.innerHTML = `
      <div class="bj-table">
        <div class="sub-label" style="color:#A7F3D0">${tr.dealer}: <strong id="bj-dv">0</strong></div>
        <div id="bj-dh" class="bj-hand"></div>
        <div id="bj-st" style="font-weight:900;font-size:15px;min-height:22px;color:#FBBF24;margin:6px 0"></div>
        <div id="bj-ph" class="bj-hand"></div>
        <div class="sub-label" style="color:#A7F3D0">${tr.you}: <strong id="bj-pv">0</strong></div>
      </div>
      <div class="card">
        <div id="bj-bet-wrap"></div>
        <div id="bj-act-pre" style="margin-top:10px">
          <button id="bj-deal" class="btn btn-mint">${tr.deal}</button>
        </div>
        <div id="bj-act-play" class="row hidden" style="margin-top:10px">
          <button id="bj-hit" class="btn btn-primary" style="flex:1">${tr.hit}</button>
          <button id="bj-stand" class="btn btn-gold" style="flex:1">${tr.stand}</button>
          <button id="bj-dbl" class="btn btn-ghost" style="flex:0.8">${tr.dbl}</button>
        </div>
      </div>`;

    const dhEl = document.getElementById('bj-dh');
    const phEl = document.getElementById('bj-ph');
    const dvEl = document.getElementById('bj-dv');
    const pvEl = document.getElementById('bj-pv');
    const stEl = document.getElementById('bj-st');
    const preEl = document.getElementById('bj-act-pre');
    const playEl = document.getElementById('bj-act-play');
    const betCtl = makeBetWidget(document.getElementById('bj-bet-wrap'), api, 100, v => { bet = v; });

    function paintBj() {
      dhEl.innerHTML = dHand.map((c, i) => cardHtml(c, playing && i === 1)).join('');
      phEl.innerHTML = pHand.map(c => cardHtml(c, false)).join('');
      dvEl.textContent = playing && dHand.length ? handVal([dHand[0]]) : handVal(dHand);
      pvEl.textContent = handVal(pHand);
      stEl.textContent = statusMsg;
      preEl.classList.toggle('hidden', playing);
      playEl.classList.toggle('hidden', !playing);
      betCtl.setDisabled(playing);
    }

    function finishRound() {
      playing = false;
      while (handVal(dHand) < 17) dHand.push(deck.pop());
      const pv = handVal(pHand), dv = handVal(dHand);
      if (pv > 21) {
        statusMsg = tr.bjLose;
        api.stepWave(false, bet);
        window.SoundFX.fail();
      } else if (dv > 21 || pv > dv) {
        const isBj = pv === 21 && pHand.length === 2;
        const win = Math.floor(bet * (isBj ? 2.5 : 2));
        api.addCoins(win);
        api.stepWave(true, bet);
        statusMsg = `${isBj ? tr.bj21 : tr.bjWin} +${api.fmt(win)} SU`;
        window.SoundFX.win();
        api.toast(`+${api.fmt(win)} SU`, 'win');
      } else if (pv === dv) {
        api.addCoins(bet);
        statusMsg = tr.bjPush;
        window.SoundFX.click();
      } else {
        statusMsg = tr.bjLose;
        api.stepWave(false, bet);
        window.SoundFX.fail();
      }
      paintBj();
    }

    document.getElementById('bj-deal').onclick = () => {
      bet = betCtl.get();
      if (!api.placeBet(bet)) { api.toast(tr.noCoins, 'err'); return; }
      deck = newDeck();
      pHand = [deck.pop(), deck.pop()];
      dHand = [deck.pop(), deck.pop()];
      playing = true; statusMsg = '';
      window.SoundFX.click();
      if (handVal(pHand) === 21) finishRound();
      else paintBj();
    };
    document.getElementById('bj-hit').onclick = () => {
      if (!playing) return;
      pHand.push(deck.pop());
      window.SoundFX.tick();
      if (handVal(pHand) >= 21) finishRound();
      else paintBj();
    };
    document.getElementById('bj-stand').onclick = () => { if (playing) finishRound(); };
    document.getElementById('bj-dbl').onclick = () => {
      if (!playing || pHand.length !== 2) return;
      if (!api.placeBet(bet)) { api.toast(tr.noCoins, 'err'); return; }
      bet *= 2;
      pHand.push(deck.pop());
      finishRound();
    };

    paintBj();
  }

  // ==================== 7. PLINKO ====================
  function mountPlinko($root, api) {
    const tr = api.s();
    const MULTS = {
      8:  [5.6, 2.1, 1.1, 0.7, 0.4, 0.7, 1.1, 2.1, 5.6],
      12: [12, 4.2, 1.8, 1.1, 0.7, 0.4, 0.3, 0.4, 0.7, 1.1, 1.8, 4.2, 12],
      16: [28, 9.5, 4.0, 2.0, 1.3, 0.8, 0.5, 0.3, 0.2, 0.3, 0.5, 0.8, 1.3, 2.0, 4.0, 9.5, 28]
    };
    let rows = 12, bet = 100, balls = [], alive = true, rafId = 0;

    $root.innerHTML = `
      <div class="stage-card">
        <div class="row-between" style="margin-bottom:8px">
          <span class="sub-label" style="color:#CBD5E1">${tr.rows}:</span>
          <div class="row" id="pl-rows">
            ${[8, 12, 16].map(r => `<button class="chip ${r === rows ? 'active' : ''}" data-r="${r}" style="padding:4px 10px;font-size:11px">${r}</button>`).join('')}
          </div>
        </div>
        <canvas id="pl-cv" style="width:100%;height:260px;display:block;border-radius:14px"></canvas>
      </div>
      <div class="card">
        <div id="pl-bet-wrap"></div>
        <button id="pl-go" class="btn btn-mint" style="margin-top:10px">${tr.dropBall}</button>
      </div>`;

    const cv = document.getElementById('pl-cv');
    const betCtl = makeBetWidget(document.getElementById('pl-bet-wrap'), api, 100, v => { bet = v; });

    function drawPlinko() {
      if (!alive) return;
      const { ctx, W, H } = window.CanvasKit.fit(cv, 260);
      ctx.fillStyle = '#0D1326';
      ctx.fillRect(0, 0, W, H);

      const topY = 20, botY = H - 34;
      const rowGap = (botY - topY) / rows;
      const colGap = Math.min(24, (W - 26) / (rows + 2));

      // Draw pegs
      ctx.fillStyle = '#94A3B8';
      for (let r = 0; r < rows; r++) {
        const cols = r + 3;
        const y = topY + r * rowGap;
        const startX = W / 2 - ((cols - 1) * colGap) / 2;
        for (let c = 0; c < cols; c++) {
          ctx.beginPath();
          ctx.arc(startX + c * colGap, y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw multiplier buckets
      const arr = MULTS[rows];
      const bw = Math.max(14, colGap - 3);
      const bStart = W / 2 - ((arr.length - 1) * colGap) / 2;
      ctx.textAlign = 'center';
      ctx.font = '900 8.5px -apple-system, sans-serif';
      for (let i = 0; i < arr.length; i++) {
        const m = arr[i];
        const col = m >= 4 ? '#EF4444' : (m >= 1.2 ? '#F59E0B' : (m >= 0.7 ? '#3B82F6' : '#475569'));
        const bx = bStart + i * colGap - bw / 2;
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.roundRect(bx, botY + 4, bw, 22, 5); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillText(m >= 10 ? `${m}x` : `${m}`, bx + bw / 2, botY + 18);
      }

      // Update & draw balls
      const nextBalls = [];
      for (const b of balls) {
        b.step += 0.14;
        const idx = Math.floor(b.step);
        const frac = b.step - idx;
        if (idx >= b.path.length - 1) {
          const slot = b.slot;
          const m = MULTS[b.rows][slot] || 0.5;
          const win = Math.floor(b.bet * m);
          api.addCoins(win);
          api.stepWave(m >= 1, b.bet);
          if (m >= 1.5) { window.SoundFX.win(); api.toast(`Plinko x${m} • +${api.fmt(win)} SU`, 'win'); }
          else window.SoundFX.tick();
          continue;
        }
        const x1 = W / 2 + b.path[idx] * colGap;
        const x2 = W / 2 + b.path[idx + 1] * colGap;
        const y1 = topY + idx * rowGap;
        const y2 = topY + (idx + 1) * rowGap;
        const x = x1 + (x2 - x1) * frac;
        const y = y1 + (y2 - y1) * frac - Math.sin(frac * Math.PI) * 5;
        ctx.fillStyle = '#FBBF24';
        ctx.shadowColor = '#FBBF24';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        nextBalls.push(b);
      }
      balls = nextBalls;
      if (balls.length) rafId = requestAnimationFrame(drawPlinko);
      else rafId = 0;
    }

    $root.querySelectorAll('#pl-rows button').forEach(b => b.onclick = () => {
      if (balls.length) return;
      rows = Number(b.dataset.r);
      $root.querySelectorAll('#pl-rows button').forEach(x => x.classList.toggle('active', Number(x.dataset.r) === rows));
      window.SoundFX.click();
      drawPlinko();
    });

    document.getElementById('pl-go').onclick = () => {
      bet = betCtl.get();
      if (!api.placeBet(bet)) { api.toast(tr.noCoins, 'err'); return; }
      window.SoundFX.click();
      const path = [0];
      let pos = 0;
      let rights = 0;
      for (let r = 0; r < rows; r++) {
        const goRight = Math.random() < 0.5;
        if (goRight) rights++;
        pos += goRight ? 0.5 : -0.5;
        path.push(pos);
      }
      balls.push({ rows, bet, path, slot: rights, step: 0 });
      if (!rafId) rafId = requestAnimationFrame(drawPlinko);
    };

    drawPlinko();
    api.onCleanup(() => { alive = false; cancelAnimationFrame(rafId); });
  }

  // ==================== 8. GIFT MERGE 3x3 ====================
  function mountMerge($root, api) {
    const tr = api.s();
    let risk = 'MID', spinning = false, bet = 100;
    const tiers = SVG.mergeTiers;
    let board = Array.from({ length: 9 }, (_, i) => i % 4);
    let glowSet = new Set();

    $root.innerHTML = `
      <div class="stage-card">
        <div class="row-between" style="margin-bottom:10px">
          <div class="row" id="mg-risk">
            ${[['LOW', tr.mLow], ['MID', tr.mMid], ['HIGH', tr.mHigh]].map(([k, l]) => `<button class="chip ${k === risk ? 'active' : ''}" data-rk="${k}" style="padding:5px 11px;font-size:11px">${l}</button>`).join('')}
          </div>
          <span id="mg-out" style="font-weight:900;color:#FBBF24;font-size:13px">x0.00</span>
        </div>
        <div id="mg-grid" class="merge-grid"></div>
      </div>
      <div class="card">
        <div id="mg-bet-wrap"></div>
        <button id="mg-go" class="btn btn-mint" style="margin-top:10px">${tr.mSpin}</button>
      </div>`;

    const gridEl = document.getElementById('mg-grid');
    const outEl = document.getElementById('mg-out');
    const goBtn = document.getElementById('mg-go');
    const betCtl = makeBetWidget(document.getElementById('mg-bet-wrap'), api, 100, v => { bet = v; });

    function paintMerge() {
      gridEl.innerHTML = board.map((ti, idx) => {
        const t = tiers[Math.min(tiers.length - 1, Math.max(0, ti))];
        return `<div class="merge-cell ${glowSet.has(idx) ? 'glow' : ''}" style="border-color:${glowSet.has(idx) ? '#FBBF24' : t.col + '66'}">
          ${t.svg}
          <span style="font-size:10.5px;font-weight:900;color:${t.col}">${t.label}</span>
        </div>`;
      }).join('');
    }

    $root.querySelectorAll('#mg-risk button').forEach(b => b.onclick = () => {
      if (spinning) return;
      risk = b.dataset.rk;
      $root.querySelectorAll('#mg-risk button').forEach(x => x.classList.toggle('active', x.dataset.rk === risk));
      window.SoundFX.click();
    });

    goBtn.onclick = () => {
      if (spinning) return;
      bet = betCtl.get();
      if (!api.placeBet(bet)) { api.toast(tr.noCoins, 'err'); return; }
      spinning = true; goBtn.disabled = true; glowSet = new Set();
      window.SoundFX.click();

      let ticks = 0;
      const iv = setInterval(() => {
        ticks++;
        const maxTier = risk === 'HIGH' ? 8 : (risk === 'MID' ? 6 : 4);
        board = Array.from({ length: 9 }, () => Math.floor(Math.random() * (maxTier + 1)));
        window.SoundFX.tick();
        paintMerge();
        if (ticks >= 10) {
          clearInterval(iv);
          const counts = {};
          board.forEach((v, idx) => { (counts[v] = counts[v] || []).push(idx); });
          let totalMult = 0;
          Object.entries(counts).forEach(([tv, idxs]) => {
            if (idxs.length >= 3) {
              idxs.forEach(i => glowSet.add(i));
              const base = (Number(tv) + 1) * (risk === 'HIGH' ? 0.55 : (risk === 'MID' ? 0.42 : 0.32));
              totalMult += base * (idxs.length - 1.5);
            }
          });
          totalMult = Number(totalMult.toFixed(2));
          spinning = false; goBtn.disabled = false;
          outEl.textContent = `x${totalMult.toFixed(2)}`;
          api.stepWave(totalMult >= 1, bet);
          if (totalMult > 0) {
            const win = Math.floor(bet * totalMult);
            api.addCoins(win);
            window.SoundFX.win();
            api.toast(`+${api.fmt(win)} SU (x${totalMult})`, 'win');
          } else {
            window.SoundFX.fail();
          }
          paintMerge();
        }
      }, 95);
    };

    paintMerge();
  }

  // ==================== 9. ARENA PvP (MULTIPLAYER + OFFLINE) ====================
  function mountArena($root, api) {
    const tr = api.s();
    let bet = 200, alive = true, lastSrvTs = 0, myBet = 0;
    let state = {
      countdown: 10,
      rolling: false,
      slices: fakeBets(3, 150, 1200).map(p => ({ nick: p.nick, bet: p.bet, color: p.color })),
      bx: 0.5, by: 0.5, winText: null
    };

    $root.innerHTML = `
      <div class="stage-card">
        <div class="row-between" style="margin-bottom:8px">
          <span style="font-weight:900;font-size:14px">⚔️ ${tr.arenaPot}: <span id="ar-pot" style="color:#FBBF24">0 SU</span></span>
          <span id="ar-tm" class="chip active" style="padding:4px 10px;font-size:11px">10s</span>
        </div>
        <canvas id="ar-cv" style="width:100%;height:130px;display:block;border-radius:14px"></canvas>
        <div id="ar-win" style="text-align:center;font-weight:900;font-size:14px;color:#10E5A8;margin-top:8px;min-height:20px"></div>
      </div>
      <div class="card">
        <div id="ar-bet-wrap"></div>
        <button id="ar-go" class="btn btn-mint" style="margin-top:10px">${tr.arenaJoin}</button>
      </div>
      <div class="card">
        <div style="font-weight:900;font-size:14px;margin-bottom:8px">${tr.players}</div>
        <div id="ar-list"></div>
      </div>`;

    const cv = document.getElementById('ar-cv');
    const potEl = document.getElementById('ar-pot');
    const tmEl = document.getElementById('ar-tm');
    const winEl = document.getElementById('ar-win');
    const listEl = document.getElementById('ar-list');
    const goBtn = document.getElementById('ar-go');
    const betCtl = makeBetWidget(document.getElementById('ar-bet-wrap'), api, 200, v => { bet = v; });

    function paintArena() {
      if (!alive) return;
      const pot = (state.slices || []).reduce((a, b) => a + (Number(b.bet) || 0), 0) || 1;
      potEl.textContent = `${api.fmt(pot)} SU`;
      tmEl.textContent = state.rolling ? tr.arenaRoll : `${state.countdown}s`;
      winEl.textContent = state.winText || '';
      goBtn.disabled = state.rolling || !!state.winText;

      const { ctx, W, H } = window.CanvasKit.fit(cv, 130);
      ctx.fillStyle = '#0D1326';
      ctx.fillRect(0, 0, W, H);

      let x = 0;
      (state.slices || []).forEach(s => {
        const w = (s.bet / pot) * W;
        ctx.fillStyle = s.color || '#6355FF';
        ctx.fillRect(x, 12, Math.max(2, w - 1), H - 24);
        if (w > 46) {
          ctx.fillStyle = '#fff';
          ctx.font = '800 11px -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(String(s.nick).slice(0, 8), x + w / 2, H / 2 + 4);
        }
        x += w;
      });

      // Rolling selector ball
      const bx = Math.max(10, Math.min(W - 10, (state.bx || 0.5) * W));
      const by = Math.max(16, Math.min(H - 16, (state.by || 0.5) * H));
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = '#FBBF24';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(bx, by, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      listEl.innerHTML = (state.slices || []).map(s => {
        const pct = ((s.bet / pot) * 100).toFixed(1);
        return `<div class="fp-row">
          <span class="mini-ava" style="background:${s.color || '#6355FF'}">${esc(String(s.nick).slice(0, 1).toUpperCase())}</span>
          <span class="fp-name">${esc(s.nick)}</span>
          <span class="fp-bet">${api.fmt(s.bet)} SU</span>
          <span class="fp-win">${pct}%</span>
        </div>`;
      }).join('');
    }

    goBtn.onclick = () => {
      if (state.rolling || state.winText) return;
      bet = betCtl.get();
      if (!api.placeBet(bet)) { api.toast(tr.noCoins, 'err'); return; }
      myBet += bet;
      window.SoundFX.click();
      const nick = api.user()?.nickname || 'Player';
      if (Net.isConnected()) {
        Net.send('arena_bet', { nickname: nick, bet });
      } else {
        const ex = state.slices.find(s => s.nick.toLowerCase() === nick.toLowerCase());
        if (ex) ex.bet += bet;
        else state.slices.push({ nick, bet, color: '#10E5A8' });
        paintArena();
      }
    };

    const offState = Net.on('arena_state', msg => {
      if (!alive) return;
      lastSrvTs = Date.now();
      if (msg.newRound) myBet = 0;
      state.countdown = msg.countdown;
      state.rolling = !!msg.rolling;
      state.slices = msg.slices || state.slices;
      state.bx = msg.bx;
      state.by = msg.by;
      state.winText = msg.winText;
      paintArena();
    });
    const offPay = Net.on('arena_payout', msg => {
      if (!alive || myBet <= 0) return;
      const myNick = (api.user()?.nickname || '').toLowerCase();
      if (String(msg.winner || '').toLowerCase() === myNick) {
        const win = Math.floor(Number(msg.pot) || 0);
        api.addCoins(win);
        api.stepWave(true, myBet);
        window.SoundFX.win();
        api.toast(`⚔️ ${tr.arenaWin} +${api.fmt(win)} SU!`, 'win');
      } else {
        api.stepWave(false, myBet);
        window.SoundFX.fail();
      }
      myBet = 0;
    });

    const localIv = setInterval(() => {
      if (!alive || (Date.now() - lastSrvTs) < 2500) return;
      if (state.winText) {
        state.countdown--;
        if (state.countdown <= 0) {
          myBet = 0;
          state.countdown = 10;
          state.winText = null;
          state.rolling = false;
          state.bx = 0.5; state.by = 0.5;
          state.slices = fakeBets(3, 150, 1200).map(p => ({ nick: p.nick, bet: p.bet, color: p.color }));
        }
        paintArena();
        return;
      }
      if (!state.rolling) {
        state.countdown--;
        if (state.countdown <= 0) {
          state.rolling = true;
          const pot = state.slices.reduce((a, b) => a + b.bet, 0);
          let r = Math.random() * pot, acc = 0, winIdx = 0;
          for (let i = 0; i < state.slices.length; i++) {
            if (r <= state.slices[i].bet || i === state.slices.length - 1) { winIdx = i; break; }
            r -= state.slices[i].bet; acc += state.slices[i].bet / pot;
          }
          const w = state.slices[winIdx];
          state.bx = Math.min(0.92, Math.max(0.08, acc + (w.bet / pot) * 0.5));
          state.rolling = false;
          state.winText = `★ ${w.nick} • +${api.fmt(pot)} SU`;
          state.countdown = 3;
          if (myBet > 0) {
            if (w.nick.toLowerCase() === (api.user()?.nickname || '').toLowerCase()) {
              api.addCoins(pot);
              api.stepWave(true, myBet);
              window.SoundFX.win();
              api.toast(`+${api.fmt(pot)} SU!`, 'win');
            } else {
              api.stepWave(false, myBet);
              window.SoundFX.fail();
            }
            myBet = 0;
          }
        }
        paintArena();
      }
    }, 1000);

    paintArena();
    api.onCleanup(() => { alive = false; offState(); offPay(); clearInterval(localIv); });
  }

  // ==================== 10. STORM 5x5 ====================
  function mountStorm($root, api) {
    const tr = api.s();
    const syms = SVG.stormSyms;
    let spinning = false, bet = 100;
    let cells = Array.from({ length: 25 }, () => Math.floor(Math.random() * syms.length));
    let hits = new Set();

    $root.innerHTML = `
      <div class="stage-card">
        <div class="row-between" style="margin-bottom:8px">
          <span style="font-weight:900;font-size:14px">⚡ Шторм 5×5</span>
          <span id="st-win" style="font-weight:900;color:#FBBF24;font-size:14px">x0.00</span>
        </div>
        <div id="st-grid" class="storm-grid"></div>
      </div>
      <div class="card">
        <div id="st-bet-wrap"></div>
        <button id="st-go" class="btn btn-gold" style="margin-top:10px;font-size:15.5px">⚡ ${tr.stormSpin}</button>
      </div>`;

    const gridEl = document.getElementById('st-grid');
    const winEl = document.getElementById('st-win');
    const goBtn = document.getElementById('st-go');
    const betCtl = makeBetWidget(document.getElementById('st-bet-wrap'), api, 100, v => { bet = v; });

    function paintStorm() {
      gridEl.innerHTML = cells.map((si, idx) =>
        `<div class="storm-cell ${hits.has(idx) ? 'hit' : ''}">${syms[si].svg}</div>`
      ).join('');
    }

    goBtn.onclick = () => {
      if (spinning) return;
      bet = betCtl.get();
      if (!api.placeBet(bet)) { api.toast(tr.noCoins, 'err'); return; }
      spinning = true; goBtn.disabled = true; hits = new Set();
      window.SoundFX.click();

      let step = 0;
      const iv = setInterval(() => {
        step++;
        cells = Array.from({ length: 25 }, () => Math.floor(Math.random() * syms.length));
        window.SoundFX.tick();
        paintStorm();
        if (step >= 10) {
          clearInterval(iv);
          const counts = {};
          cells.forEach((si, idx) => { (counts[si] = counts[si] || []).push(idx); });
          let totalMult = 0;
          Object.entries(counts).forEach(([si, idxs]) => {
            if (idxs.length >= 6) {
              idxs.forEach(i => hits.add(i));
              totalMult += syms[Number(si)].mult * (idxs.length - 4);
            }
          });
          totalMult = Number(totalMult.toFixed(2));
          spinning = false; goBtn.disabled = false;
          winEl.textContent = `x${totalMult.toFixed(2)}`;
          api.stepWave(totalMult >= 1, bet);
          if (totalMult > 0) {
            const win = Math.floor(bet * totalMult);
            api.addCoins(win);
            window.SoundFX.win();
            api.toast(`⚡ +${api.fmt(win)} SU (x${totalMult})`, 'win');
          } else {
            window.SoundFX.fail();
          }
          paintStorm();
        }
      }, 85);
    };

    paintStorm();
  }

  return {
    mountRocket,
    mountCatRoad,
    mountFlight,
    mountMansion,
    mountMines,
    mountBlackjack,
    mountPlinko,
    mountMerge,
    mountArena,
    mountStorm
  };
})();
