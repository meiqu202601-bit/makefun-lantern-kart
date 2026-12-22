(() => {
  const LK = window.LK = window.LK || {};
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d", { alpha: false });
  const pressed = Object.create(null), touch = Object.create(null);
  const params = new URLSearchParams(location.search);
  const scene = params.get("scene");
  let firstInteraction = false, previousTime = 0, lastCountdown = 4;
  function presetState(name) {
    const racers = LK.Karts.makeRacers(), player = racers[0];
    const state = {
      scene: name, state: "racing", racers, player, time: 0, raceClock: 74.2, countdown: 0,
      countdownStarted: false, paused: false, muted: true, banner: "", bannerTimer: 0, bannerColor: "",
      combo: 0, boostMeter: 0, staticPreset: true, isPresetDrift: name === "drift",
      isPresetItem: name === "item", fireworks: name === "finish", grade: "S"
    };
    LK.Track.resetItems();
    if (name === "drift") {
      player.distance = LK.Track.lapLength + 110 * LK.Track.segmentLength + 30; player.speed = 164; player.offset = -.18;
      player.drift = 1; player.combo = player.maxCombo = 7; player.boostMeter = .70; player.item = "boost";
      racers[1].distance = player.distance + 1050; racers[1].offset = -1.04;
      racers[2].distance = player.distance + 1420; racers[2].offset = 1.04;
      racers[3].distance = player.distance + 1860; racers[3].offset = .08;
      racers[4].distance = player.distance - 1900; state.raceClock = 91.8;
      for (const row of LK.Track.itemRows) row.taken = true;
      const pickupRow = LK.Track.itemRows[0];
      pickupRow.segment = (110 + 7) % LK.Track.segmentCount; pickupRow.taken = false;
    } else if (name === "item") {
      player.distance = LK.Track.lapLength * 2 + 4500; player.speed = 148; player.combo = player.maxCombo = 12;
      player.boostMeter = .94; player.item = "shield"; player.shield = 4;
      for (let i = 1; i < racers.length; i++) racers[i].distance = player.distance - 850 - i * 360;
      racers[1].distance = player.distance + 1020; racers[1].offset = .03;
      racers[1].ink = 4; racers[1].wobble = 3;
      state.banner = "INK SPLASH!"; state.bannerTimer = 99; state.bannerColor = "#ddc2ff";
      for (const row of LK.Track.itemRows) row.taken = true;
      const pickupRow = LK.Track.itemRows[0];
      pickupRow.segment = (Math.floor((player.distance % LK.Track.lapLength) / LK.Track.segmentLength) + 6) % LK.Track.segmentCount;
      pickupRow.taken = false; state.raceClock = 122.6;
    } else if (name === "finish") {
      state.state = "finished"; state.raceClock = 186.42; player.distance = LK.Track.lapLength * 3;
      player.finishTime = 186.42; player.bestLap = 59.31; player.maxCombo = 14; player.combo = 14;
      racers.slice(1).forEach((r, i) => { r.distance = player.distance - 400 - i * 560; r.finishTime = 187.4 + i * 1.2; });
      state.grade = "S";
    }
    return state;
  }
  const state = scene === "drift" || scene === "item" || scene === "finish" ? presetState(scene) : {
    scene: scene === "grid" ? "grid" : "", state: "title", racers: LK.Karts.makeGrid(), player: null,
    time: 0, raceClock: 0, countdown: 0, countdownStarted: false, paused: false, muted: true,
    banner: "", bannerTimer: 0, bannerColor: "", staticPreset: scene === "grid", fireworks: false
  };
  if (!state.player) state.player = state.racers[0];
  if (scene === "grid") {
    state.player.distance = 0; state.racers.forEach((r, i) => { r.offset = i % 2 ? .38 : -.38; });
  }

  function resize() {
    const dpr = Math.max(1, Math.min(2.5, window.devicePixelRatio || 1));
    canvas.width = Math.round(1280 * dpr); canvas.height = Math.round(800 * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
  }
  window.addEventListener("resize", resize); resize();

  function unlockAudio() {
    if (firstInteraction) return;
    firstInteraction = true; LK.Audio.activate();
    if (LK.Audio.muted) LK.Audio.toggle();
    state.muted = LK.Audio.muted;
  }
  function startCountdown() {
    if (state.state !== "title") return;
    if (state.staticPreset) return;
    unlockAudio();
    state.state = "countdown"; state.countdown = 3.05; state.countdownStarted = true;
    lastCountdown = 4; state.racers = LK.Karts.makeGrid(); state.player = state.racers[0];
    state.raceClock = 0; state.player.distance = 0; state.player.lapStart = 0;
    LK.Track.resetItems();
    LK.Audio.beep(1);
  }
  function actionItem() {
    if (state.state !== "racing" || state.paused || state.staticPreset) return;
    const effect = LK.Items.useItem(state.player, state.racers);
    if (effect) {
      state.banner = effect.name; state.bannerColor = effect.color; state.bannerTimer = 1.8;
      if (state.player.boost > 0) LK.Audio.boost();
    }
  }
  function down(code) { return !!pressed[code] || !!touch[code]; }
  function setTouch(name, active) {
    if (name === "item") { if (active) actionItem(); return; }
    touch[name] = active;
  }
  window.addEventListener("keydown", event => {
    const key = event.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    pressed[key] = true;
    if (!firstInteraction) unlockAudio();
    if (key === "enter" && state.state === "title") startCountdown();
    else if (key === "enter" && state.state === "finished") location.reload();
    else if (key === "e" || key === "enter") actionItem();
    else if (key === "r") location.reload();
    else if (key === "m") { state.muted = LK.Audio.toggle(); }
    else if (key === "p" && state.state === "racing" && !state.staticPreset) state.paused = !state.paused;
  });
  window.addEventListener("keyup", event => { pressed[event.key.toLowerCase()] = false; });
  canvas.addEventListener("pointerdown", event => {
    unlockAudio();
    const rect = canvas.getBoundingClientRect(), x = (event.clientX - rect.left) / rect.width * 1280, y = (event.clientY - rect.top) / rect.height * 800;
    if (state.state === "finished") {
      if (x > 430 && x < 850 && y > 700) location.reload();
    } else if (state.state === "title") startCountdown();
  });
  document.querySelectorAll("[data-control]").forEach(button => {
    const name = button.dataset.control;
    button.addEventListener("pointerdown", e => { e.preventDefault(); unlockAudio(); button.setPointerCapture(e.pointerId); setTouch(name, true); });
    const release = e => { e.preventDefault(); setTouch(name, false); };
    button.addEventListener("pointerup", release); button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });

  function recordLaps(oldDistance, newDistance) {
    const oldLap = Math.floor(Math.max(0, oldDistance) / LK.Track.lapLength);
    const newLap = Math.floor(Math.max(0, newDistance) / LK.Track.lapLength);
    if (newLap > oldLap) {
      const lapTime = state.raceClock - state.player.lapStart;
      if (lapTime > 5) { state.player.lapTimes.push(lapTime); state.player.bestLap = Math.min(state.player.bestLap, lapTime); }
      state.player.lapStart = state.raceClock;
      for (const row of LK.Track.itemRows) row.taken = false;
      if (newLap >= 3 && !state.player.finished) {
        state.player.finished = true; state.player.finishTime = state.raceClock;
        state.player.distance = LK.Track.lapLength * 3;
        state.state = "finished"; state.fireworks = true;
        const pos = LK.Karts.position(state.racers, state.player);
        state.grade = pos === 1 ? "S" : pos <= 3 ? "A" : pos <= 5 ? "B" : "C";
        state.banner = pos === 1 ? "YOU WIN!" : "FINISH!"; LK.Audio.finish();
      }
    }
  }
  function pickUpBox() {
    if (state.player.item) return;
    const pos = state.player.distance % LK.Track.lapLength;
    for (const row of LK.Track.itemRows) {
      if (row.taken) continue;
      const rowDistance = row.segment * LK.Track.segmentLength;
      let delta = rowDistance - pos;
      if (delta < -LK.Track.lapLength / 2) delta += LK.Track.lapLength;
      if (delta >= -55 && delta < 150 && Math.min(...row.lanes.map(l => Math.abs(l - state.player.offset))) < .34) {
        row.taken = true;
        const roll = Math.random();
        state.player.item = roll < .36 ? "boost" : roll < .68 ? "shield" : "ink";
        state.banner = "ITEM GET!"; state.bannerColor = "#ffe27d"; state.bannerTimer = 1.4;
        LK.Audio.pickup(); break;
      }
    }
  }
  function update(dt) {
    state.time += dt;
    if (state.staticPreset) return;
    if (state.bannerTimer > 0) state.bannerTimer -= dt;
    if (state.state === "title" || state.state === "finished" || state.paused) return;
    if (state.state === "countdown") {
      state.countdown -= dt;
      const number = Math.max(0, Math.ceil(state.countdown));
      if (number !== lastCountdown && number > 0) { LK.Audio.beep(number); lastCountdown = number; }
      if (state.countdown <= 0) {
        state.state = "racing"; state.banner = "GO!"; state.bannerTimer = 1.1;
        LK.Audio.beep(0); state.player.speed = 75;
      }
      return;
    }
    state.raceClock += dt;
    const player = state.player;
    const accel = down("arrowup") || down("w") || down("gas");
    const brake = down("arrowdown") || down("s") || down("brake");
    const left = down("arrowleft") || down("a") || down("left");
    const right = down("arrowright") || down("d") || down("right");
    const drift = down(" ") || down("shift") || down("drift");
    const steer = (right ? 1 : 0) - (left ? 1 : 0);
    if (accel) player.speed += 134 * dt;
    else player.speed -= 24 * dt;
    if (brake) player.speed -= 210 * dt;
    const boosting = player.boost > 0;
    if (boosting) { player.speed = Math.min(player.maxSpeed + 94, player.speed + 130 * dt); player.boost -= dt; }
    player.speed = Math.max(0, Math.min(player.maxSpeed, player.speed));
    const curve = LK.Track.curveAt(player.distance);
    player.offset += steer * dt * (1.45 + player.speed / 160) - curve * (player.speed / 150) * dt * 1.6;
    if (drift && steer && player.speed > 70) {
      player.drift = Math.min(1.5, player.drift + dt); player.driftCharge += dt * (.16 + player.speed / 1200);
      player.offset += steer * dt * .42;
    } else {
      if (player.drift > 0 && player.driftCharge > .42) {
        player.boost = Math.max(player.boost, Math.min(1.5, player.driftCharge * .6));
        player.boostMeter = Math.min(1, player.boostMeter + player.driftCharge * .11);
      }
      player.drift = 0; player.driftCharge = Math.max(0, player.driftCharge - dt * .5);
    }
    player.offset = Math.max(-1.65, Math.min(1.65, player.offset));
    if (Math.abs(player.offset) > 1.04) player.speed = Math.max(36, player.speed - (80 + player.speed * .28) * dt);
    const oldDistance = player.distance;
    player.distance += player.speed * dt;
    recordLaps(oldDistance, player.distance);
    if (state.state === "finished") return;

    const seg = LK.Track.at(player.distance);
    if (player.drift > 0 && seg.lantern && player.lastLantern !== seg.index) {
      player.lastLantern = seg.index; player.combo = (player.combo || 0) + 1;
      player.maxCombo = Math.max(player.maxCombo || 0, player.combo);
      player.boostMeter = Math.min(1, player.boostMeter + .115);
      if (player.boostMeter >= 1) {
        player.boostMeter = 0; player.boost = Math.max(player.boost, 1.3);
        state.banner = "LANTERN BOOST!"; state.bannerColor = "#ffe17d"; state.bannerTimer = 1.5; LK.Audio.boost();
      }
    }
    if (player.drift <= 0) {
      player.comboIdle = (player.comboIdle || 0) + dt;
      if (player.comboIdle > 2.4) player.combo = 0;
    } else player.comboIdle = 0;
    if (player.shield > 0) player.shield -= dt;
    if (player.ink > 0) player.ink -= dt;
    if (player.wobble > 0) player.wobble -= dt;
    pickUpBox();

    for (const rival of state.racers) {
      if (rival === player || rival.finished) continue;
      const before = rival.distance;
      LK.Karts.updateAI(rival, dt, player, state.raceClock);
      let gap = Math.abs(rival.distance - player.distance);
      gap = Math.min(gap, Math.abs(gap - LK.Track.lapLength));
      if (gap < 128 && Math.abs(rival.offset - player.offset) < .33) {
        player.speed = Math.max(55, player.speed - 48);
        player.offset += (player.offset >= rival.offset ? 1 : -1) * .22;
        rival.offset += (rival.offset >= player.offset ? 1 : -1) * .12;
      }
      if (rival.item === "ink" && gap < 170 && Math.random() < dt * .18) {
        if (LK.Items.hitWithInk(player)) { state.banner = "INKED!"; state.bannerColor = "#c8adff"; state.bannerTimer = 1.1; }
        rival.item = null;
      }
      if (Math.floor(rival.distance / LK.Track.lapLength) >= 3 && !rival.finished) {
        rival.finished = true; rival.finishTime = state.raceClock + Math.max(.2, (player.distance - before) / Math.max(1, rival.speed));
      }
    }
    LK.Audio.update(player.speed, player.drift > 0);
  }

  function loop(now) {
    const dt = Math.min(.035, previousTime ? (now - previousTime) / 1000 : 0);
    previousTime = now;
    update(dt);
    LK.Render.frame(ctx, state);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
