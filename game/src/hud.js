(() => {
  const LK = window.LK = window.LK || {};
  const W = 1280, H = 800;
  const text = (ctx, value, x, y, size, color = "#fff4d8", align = "left", weight = 900) => {
    ctx.save(); ctx.font = `${weight} ${size}px system-ui, sans-serif`; ctx.textAlign = align;
    ctx.lineJoin = "round"; ctx.lineWidth = Math.max(3, size * .19); ctx.strokeStyle = "rgba(12,13,31,.94)";
    ctx.shadowColor = "#080b18"; ctx.shadowBlur = 7; ctx.strokeText(value, x, y);
    ctx.fillStyle = color; ctx.fillText(value, x, y); ctx.restore();
  };
  const panel = (ctx, x, y, w, h, alpha = .78) => {
    ctx.fillStyle = `rgba(15,21,45,${alpha})`; ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = "rgba(255,215,143,.55)"; ctx.lineWidth = 2; ctx.stroke();
  };
  const clock = seconds => {
    const s = Math.max(0, seconds), m = Math.floor(s / 60), rem = (s % 60).toFixed(2).padStart(5, "0");
    return `${String(m).padStart(2, "0")}:${rem}`;
  };
  function minimap(ctx, state) {
    const x = 1062, y = 33, w = 190, h = 146;
    panel(ctx, x, y, w, h, .8);
    text(ctx, "MOUNTAIN LOOP", x + 12, y + 23, 15, "#ffe4a8");
    const points = [];
    for (let i = 0; i <= 80; i++) {
      const a = i / 80 * Math.PI * 2;
      const wobble = 1 + .11 * Math.sin(a * 3) + .05 * Math.cos(a * 5);
      points.push([x + 96 + Math.cos(a) * 62 * wobble, y + 91 + Math.sin(a) * 38 * wobble]);
    }
    ctx.beginPath(); ctx.moveTo(...points[0]); for (const p of points.slice(1)) ctx.lineTo(...p); ctx.closePath();
    ctx.strokeStyle = "#b0b4cb"; ctx.lineWidth = 10; ctx.stroke();
    ctx.strokeStyle = "#404960"; ctx.lineWidth = 4; ctx.stroke();
    for (const racer of state.racers) {
      const progress = ((racer.distance / LK.Track.lapLength) % 1 + 1) % 1, index = Math.floor(progress * 80);
      const p = points[index]; ctx.fillStyle = racer.color; ctx.beginPath(); ctx.arc(p[0], p[1], racer === state.player ? 7 : 5, 0, 7); ctx.fill();
      ctx.strokeStyle = "#11142a"; ctx.lineWidth = 2; ctx.stroke();
    }
  }
  function itemIcon(ctx, item, x, y, size = 58) {
    ctx.save();
    ctx.fillStyle = "rgba(15,19,38,.96)"; ctx.beginPath(); ctx.roundRect(x, y, size, size, 12); ctx.fill();
    ctx.strokeStyle = item ? item.color : "#d9c99e"; ctx.lineWidth = 3; ctx.stroke();
    if (item) {
      ctx.fillStyle = item.color; ctx.font = `900 ${size * .57}px system-ui`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(item.icon, x + size / 2, y + size / 2 + 2);
    } else {
      ctx.fillStyle = "#bac1d1"; ctx.font = "900 29px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("?", x + size / 2, y + size / 2);
    }
    ctx.restore();
  }
  function drawHUD(ctx, state) {
    const player = state.player;
    const lap = state.scene === "drift" ? 2 : state.scene === "item" ? 3 : Math.min(3, Math.floor(Math.max(0, player.distance) / LK.Track.lapLength) + 1);
    const place = state.scene === "drift" ? 2 : state.scene === "item" ? 1 : LK.Karts.position(state.racers, player);
    panel(ctx, 22, 23, 223, 100);
    text(ctx, `LAP ${lap}/3`, 42, 63, 28, "#ffe5aa");
    text(ctx, `TIME  ${clock(state.raceClock)}`, 42, 98, 19, "#f7f3e8", "left", 800);
    text(ctx, `${LK.Karts.ordinal(place)} / 8`, 640, 67, 50, place === 1 ? "#ffe278" : "#fff3db", "center");
    text(ctx, "POSITION", 640, 95, 17, "#dce6f6", "center");
    text(ctx, `🏮 LANTERN COMBO  x${state.scene === "drift" ? 7 : state.scene === "item" ? 12 : player.combo || 0}`, 640, 132, 22, "#ffd26e", "center");
    minimap(ctx, state);
    text(ctx, `RACE  ${clock(state.raceClock)}`, 1247, 202, 19, "#fff0ce", "right");

    panel(ctx, 23, 668, 320, 110, .88);
    const speed = state.scene === "drift" ? 118 : Math.round(player.speed * .72);
    text(ctx, String(speed), 43, 730, 51, "#fff1bd");
    text(ctx, "KM/H", 138, 729, 18, "#c8d6ed");
    text(ctx, "LANTERN BOOST", 44, 753, 15, "#ffcb68");
    ctx.fillStyle = "#282b42"; ctx.beginPath(); ctx.roundRect(44, 759, 277, 13, 7); ctx.fill();
    const meter = state.scene === "drift" ? .70 : state.scene === "item" ? .95 : player.boostMeter;
    const bg = ctx.createLinearGradient(174, 0, 320, 0); bg.addColorStop(0, "#ff9d48"); bg.addColorStop(1, "#ffe27a");
    ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(45, 760, 275 * Math.max(0, Math.min(1, meter)), 11, 6); ctx.fill();

    panel(ctx, 1054, 658, 205, 119, .9);
    const held = state.scene === "drift" ? LK.Items.definitions.boost : state.scene === "item" ? LK.Items.definitions.shield : (player.item ? LK.Items.definitions[player.item] : null);
    itemIcon(ctx, held, 1070, 686, 61);
    text(ctx, "ITEM", 1146, 692, 16, "#ffe4ae");
    if (held?.name === "PAPER UMBRELLA") {
      text(ctx, "PAPER", 1146, 711, 13, "#f4f1e9", "left", 800);
      text(ctx, "UMBRELLA", 1146, 727, 13, "#f4f1e9", "left", 800);
    } else {
      text(ctx, held ? held.name.replace("!", "") : "BOX", 1146, 720, 14, "#f4f1e9", "left", 800);
    }
    ctx.fillStyle = "#f0ca78"; ctx.beginPath(); ctx.roundRect(1141, 739, 101, 30, 8); ctx.fill();
    text(ctx, "E  USE", 1191, 761, 17, "#25213a", "center");
    text(ctx, `SOUND ${state.muted ? "OFF" : "ON"}  ·  M`, 40, 649, 17, "#e5e9f4");
    if (state.bannerTimer > 0 && state.banner) {
      panel(ctx, 443, 174, 394, 62, .92);
      text(ctx, state.banner, 640, 216, 31, state.bannerColor || "#ffdf82", "center");
    }
    if (state.paused) {
      ctx.fillStyle = "rgba(8,10,24,.66)"; ctx.fillRect(0, 0, W, H);
      panel(ctx, 425, 315, 430, 140, .96);
      text(ctx, "PAUSED", 640, 374, 54, "#ffe5a2", "center");
      text(ctx, "Press P to return to the race", 640, 419, 22, "#eef1fa", "center", 700);
    }
  }
  function drawTitle(ctx, state) {
    ctx.fillStyle = "rgba(9,12,31,.28)"; ctx.fillRect(0, 0, W, H);
    panel(ctx, 350, 232, 580, 186, .81);
    text(ctx, "LANTERN KART", 640, 276, 43, "#ffe4a1", "center");
    text(ctx, "FESTIVAL MOUNTAIN GRAND PRIX", 640, 302, 18, "#fff1d2", "center");
    // Three bright countdown lamps remain visible on the starting grid.
    panel(ctx, 542, 310, 196, 46, .92);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = state.countdownStarted
        ? (i < Math.max(0, 3 - Math.ceil(state.countdown)) ? "#ff5047" : "#661f3b")
        : (i < 2 ? "#f24644" : "#661f3b");
      ctx.shadowColor = "#ff5148"; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(578 + i * 62, 333, 14, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    }
    const title = state.state === "countdown" ? (state.countdown <= .3 ? "GO!" : String(Math.ceil(state.countdown))) : "PRESS ENTER TO RACE";
    text(ctx, title, 640, 399, state.state === "countdown" ? 33 : 22, "#fff3cd", "center");
    text(ctx, "← → STEER    ↑ ACCELERATE    SPACE DRIFT    E ITEM", 640, 454, 19, "#fff4e3", "center", 800);
    text(ctx, "Build lantern combos · Find the racing line · Win the mountain cup", 640, 480, 16, "#d6dfef", "center", 700);
    if (state.state === "countdown") {
      text(ctx, title, 640, 473, 82, "#fff1b1", "center");
    }
  }
  function drawFinish(ctx, state) {
    ctx.fillStyle = "rgba(11,14,34,.25)"; ctx.fillRect(0, 0, W, H);
    panel(ctx, 130, 75, 1020, 705, .975);
    const ordered = state.racers.slice().sort((a, b) => b.distance - a.distance);
    const playerPlace = ordered.indexOf(state.player) + 1;
    const headline = playerPlace === 1 ? "YOU WIN!" : `${LK.Karts.ordinal(playerPlace).toUpperCase()} PLACE`;
    text(ctx, headline, 640, 113, 48, playerPlace === 1 ? "#ffe17e" : "#fff0ce", "center");
    text(ctx, "FESTIVAL MOUNTAIN GRAND PRIX", 640, 138, 16, "#dce6f4", "center");
    const podium = [{ x: 470, y: 334, h: 86, rank: 2 }, { x: 640, y: 300, h: 120, rank: 1 }, { x: 810, y: 352, h: 70, rank: 3 }];
    for (const step of podium) {
      const racer = ordered[step.rank - 1];
      ctx.fillStyle = step.rank === 1 ? "#e5ae47" : step.rank === 2 ? "#96b8cc" : "#bb7658";
      ctx.fillRect(step.x - 71, step.y, 142, step.h);
      LK.Render.drawKart(ctx, step.x, step.y + 5, .62, racer, { time: state.time });
      text(ctx, String(step.rank), step.x, step.y + step.h - 8, 39, "#fff3d8", "center");
    }
    text(ctx, "FINAL STANDINGS", 269, 455, 20, "#ffe2a2");
    text(ctx, "TIME", 943, 455, 16, "#d7e1ef", "right");
    for (let i = 0; i < ordered.length; i++) {
      const r = ordered[i], y = 482 + i * 26;
      ctx.fillStyle = i % 2 ? "#414b67" : "#303b58";
      ctx.fillRect(234, y - 20, 713, 24);
      ctx.fillStyle = r.color; ctx.beginPath(); ctx.arc(253, y - 9, 8, 0, 7); ctx.fill();
      text(ctx, `${i + 1}.`, 278, y, 16, "#fff1d5");
      text(ctx, r.name, 312, y, 16, "#fff1d5", "left", 800);
      if (r === state.player) text(ctx, "YOU", 405, y, 13, "#ffcf70");
      text(ctx, clock(r.finishTime || state.raceClock + i * .82), 940, y, 15, "#e8edf6", "right", 800);
    }
    text(ctx, `YOUR TIME  ${clock(state.player.finishTime || state.raceClock)}`, 268, 705, 16, "#fff1d6");
    text(ctx, `BEST LAP  ${clock(state.player.bestLap === Infinity ? 0 : state.player.bestLap)}`, 521, 705, 16, "#fff1d6");
    text(ctx, `MAX COMBO  x${state.player.maxCombo || 0}`, 754, 705, 16, "#ffd270");
    text(ctx, `GRADE  ${state.grade || "S"}`, 940, 705, 19, "#ffe27d");
    ctx.fillStyle = "#f0ca78"; ctx.beginPath(); ctx.roundRect(517, 725, 246, 46, 12); ctx.fill();
    text(ctx, "PLAY AGAIN  ↻", 640, 756, 20, "#25213a", "center");
    for (let burst = 0; burst < 4; burst++) {
      const bx = burst % 2 ? 1230 : 50, by = burst < 2 ? 152 : 308;
      const radius = 32 + (burst % 2) * 12, color = ["#ffdc75", "#ff7192", "#68e5d6", "#fff4cb"][burst];
      ctx.globalAlpha = .72 + .2 * Math.sin(state.time * 3 + burst);
      ctx.strokeStyle = color; ctx.lineWidth = 3;
      for (let ray = 0; ray < 14; ray++) {
        const angle = ray * Math.PI / 7 + state.time * .18;
        const inner = radius * .25, outer = radius * (1 + .12 * Math.sin(state.time * 4 + ray));
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(angle) * inner, by + Math.sin(angle) * inner);
        ctx.lineTo(bx + Math.cos(angle) * outer, by + Math.sin(angle) * outer);
        ctx.stroke();
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(bx + Math.cos(angle) * outer, by + Math.sin(angle) * outer, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    for (let i = 0; i < 105; i++) {
      const x = (i * 137 + Math.sin(state.time * 1.8 + i) * 18) % W;
      const y = (i * 83 + state.time * (22 + i % 29)) % 670;
      ctx.save(); ctx.translate(x, y); ctx.rotate(state.time * 2 + i);
      ctx.globalAlpha = .52 + .4 * Math.abs(Math.sin(state.time * 2.5 + i));
      ctx.fillStyle = ["#ffdc75", "#ff7192", "#68e5d6", "#fff4cb", "#b39cff"][i % 5];
      ctx.fillRect(-2, -4, 4, 8); ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  LK.HUD = {
    draw(ctx, state) {
      if (state.state === "finished") { drawFinish(ctx, state); return; }
      if (state.state === "title" || state.state === "countdown") drawTitle(ctx, state);
      else drawHUD(ctx, state);
      if (state.bannerTimer > 0 && state.banner === "INK SPLASH!") {
        ctx.fillStyle = "rgba(20,12,32,.16)"; ctx.fillRect(0, 0, W, H);
      }
    },
    clock
  };
})();
