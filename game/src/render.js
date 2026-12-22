(() => {
  const LK = window.LK = window.LK || {};
  const W = 1280, H = 800, horizon = 286;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const polygon = (ctx, points, fill, stroke, lineWidth = 1) => {
    ctx.beginPath(); ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  };
  function sky(ctx, state, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, 390);
    grad.addColorStop(0, "#111735"); grad.addColorStop(.55, "#23395e"); grad.addColorStop(1, "#b15d6d");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, 430);
    const curve = LK.Track.curveAt(state.player.distance);
    const shift = Math.sin(time * .04) * 9 + curve * 2100;
    const moonX = 1010 - shift * .16, moonY = 112;
    const halo = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 122);
    halo.addColorStop(0, "rgba(255,235,180,.50)"); halo.addColorStop(1, "rgba(255,199,143,0)");
    ctx.fillStyle = halo; ctx.fillRect(moonX - 130, 0, 260, 250);
    ctx.fillStyle = "#fff1bd"; ctx.beginPath(); ctx.arc(moonX, moonY, 39, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(205,174,151,.35)";
    ctx.beginPath(); ctx.arc(moonX - 11, moonY - 5, 6, 0, 7); ctx.arc(moonX + 13, moonY + 13, 4, 0, 7); ctx.fill();
    for (let i = 0; i < 76; i++) {
      const x = ((i * 197 + 29) % W + shift * ((i % 3 + 1) * .06) + W) % W;
      const y = 16 + (i * 71 % 210);
      ctx.globalAlpha = .35 + (i % 4) * .14;
      ctx.fillStyle = i % 7 === 0 ? "#ffc77e" : "#e4eeff";
      ctx.beginPath(); ctx.arc(x, y, i % 6 === 0 ? 2 : 1, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    const mountain = (base, amp, period, color, depth) => {
      ctx.beginPath(); ctx.moveTo(0, 370);
      for (let x = 0; x <= W; x += 16) {
        const px = x + shift * depth;
        const y = base - Math.sin(px / period) * amp - Math.sin(px / (period * .42)) * amp * .31;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W, 450); ctx.lineTo(0, 450); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    };
    mountain(238, 92, 116, "#344465", .25);
    mountain(292, 86, 79, "#273451", .55);
    mountain(341, 74, 54, "#1a2841", .9);
    // Ridge pagoda, village lights and festival silhouettes.
    const px = 194 + shift * .38, py = 300;
    ctx.fillStyle = "#111c32";
    ctx.fillRect(px - 15, py - 55, 30, 58); ctx.fillRect(px - 24, py - 51, 48, 7);
    ctx.fillRect(px - 31, py - 63, 62, 8); ctx.fillRect(px - 24, py - 75, 48, 8);
    polygon(ctx, [[px - 39, py - 63], [px, py - 78], [px + 39, py - 63]], "#101a2d");
    polygon(ctx, [[px - 31, py - 75], [px, py - 91], [px + 31, py - 75]], "#111b31");
    ctx.fillStyle = "#ffcf73";
    for (let i = 0; i < 62; i++) {
      const x = (i * 53 + shift * .48 + W) % W, y = 300 + (i * 37 % 98);
      ctx.globalAlpha = .36 + (i % 3) * .16; ctx.fillRect(x, y, 3, 5);
    }
    ctx.globalAlpha = 1;
  }
  function projection(z, center, curveOffset, closeCamera = false) {
    const f = 1 / (z / 900 + (closeCamera ? .16 : .22));
    const depth = Math.max(0, z);
    return {
      y: horizon + (H - horizon) * f / 4.5 - (center.hill - center.cameraHill) * f * .11,
      x: W / 2 + curveOffset * f, f, depth
    };
  }
  function road(ctx, state, time) {
    const segs = LK.Track.segments, player = state.player;
    const baseIndex = Math.floor(Math.max(0, player.distance) / LK.Track.segmentLength) % segs.length;
    const local = Math.max(0, player.distance) % LK.Track.segmentLength;
    let cOffset = -player.offset * 32, hill = segs[baseIndex].hill, curveAccum = 0;
    const ground = ctx.createLinearGradient(0, horizon, 0, H);
    ground.addColorStop(0, "#263e43"); ground.addColorStop(.38, "#244238"); ground.addColorStop(1, "#17362f");
    ctx.fillStyle = ground; ctx.fillRect(0, horizon, W, H - horizon);
    const strips = [];
    for (let n = 0; n < 135; n++) {
      const seg = segs[(baseIndex + n) % segs.length];
      const zNear = n * LK.Track.segmentLength - local;
      const zFar = zNear + LK.Track.segmentLength;
      const closeCamera = state.state === "title" || state.state === "countdown";
      const near = projection(zNear, { hill: seg.hill, cameraHill: hill }, cOffset + curveAccum, closeCamera);
      const next = segs[(baseIndex + n + 1) % segs.length];
      const far = projection(zFar, { hill: next.hill, cameraHill: hill }, cOffset + curveAccum + seg.curve * 1800, closeCamera);
      if (near.y < horizon - 12 || far.y > H + 40) { cOffset += seg.curve * 32; continue; }
      const widthN = 100 * near.f, widthF = 100 * far.f;
      const y1 = clamp(far.y, horizon, H), y2 = clamp(near.y, horizon, H);
      const x1 = far.x, x2 = near.x;
      const shade = seg.color;
      polygon(ctx, [[0, y1], [W, y1], [W, y2], [0, y2]], shade ? "#244138" : "#2b493e");
      for (const side of [-1, 1]) {
        const outerFar = x1 + side * widthF * 1.48;
        const outerNear = x2 + side * widthN * 1.48;
        polygon(ctx, [
          [x1 + side * widthF * 1.12, y1], [outerFar, y1],
          [outerNear, y2], [x2 + side * widthN * 1.12, y2]
        ], shade ? "#315044" : "#244438");
      }
      polygon(ctx, [[x1 - widthF * 1.08, y1], [x1 + widthF * 1.08, y1], [x2 + widthN * 1.08, y2], [x2 - widthN * 1.08, y2]], shade ? "#bc5562" : "#f08c62");
      polygon(ctx, [[x1 - widthF, y1], [x1 + widthF, y1], [x2 + widthN, y2], [x2 - widthN, y2]], shade ? "#343748" : "#3e4050");
      // Fine glowing edge paint keeps the road readable at thumbnail scale.
      ctx.strokeStyle = "rgba(91,239,213,.83)"; ctx.lineWidth = Math.max(1, widthN * .035);
      ctx.beginPath(); ctx.moveTo(x1 - widthF * .94, y1); ctx.lineTo(x2 - widthN * .94, y2); ctx.moveTo(x1 + widthF * .94, y1); ctx.lineTo(x2 + widthN * .94, y2); ctx.stroke();
      const laneW1 = widthF * .58, laneW2 = widthN * .58;
      if (n % 8 < 4) {
        ctx.fillStyle = "rgba(255,239,194,.72)";
        for (const lane of [-1, 1]) {
          polygon(ctx, [[x1 + lane * laneW1 - widthF * .014, y1], [x1 + lane * laneW1 + widthF * .014, y1], [x2 + lane * laneW2 + widthN * .014, y2], [x2 + lane * laneW2 - widthN * .014, y2]], "#f5d894");
        }
      }
      if (seg.start && n < 2) {
        for (let j = 0; j < 12; j++) {
          const a = j / 12, b = (j + 1) / 12, col = (j + n) % 2 ? "#f8dfb2" : "#293044";
          polygon(ctx, [[x1 - widthF + a * 2 * widthF, y1], [x1 - widthF + b * 2 * widthF, y1], [x2 - widthN + b * 2 * widthN, y2], [x2 - widthN + a * 2 * widthN, y2]], col);
        }
      }
      strips.push({ seg, n, x: x2, y: y2, width: widthN, f: near.f, z: Math.max(0, zNear) });
      curveAccum += seg.curve * 1800;
      if (n > 0 && n % 2 === 0 && near.f > .4) {
        for (const side of [-1, 1]) {
          const edge = x2 + side * widthN * 1.42;
          const seed = seg.index * 19 + (side + 1) * 7;
          ctx.globalAlpha = .35;
          ctx.strokeStyle = seed % 3 ? "#91aa69" : "#b6a879";
          ctx.lineWidth = Math.max(1, near.f * .9);
          ctx.beginPath();
          ctx.moveTo(edge + side * (seed % 23), y2 - near.f * (8 + seed % 13));
          ctx.lineTo(edge + side * (seed % 23 + 4), y2 - near.f * 2);
          ctx.stroke();
          if (n % 6 === 0) {
            const poolX = edge + side * near.f * 31;
            const pool = ctx.createRadialGradient(poolX, y2 - near.f * 3, 1, poolX, y2 - near.f * 3, near.f * 23);
            pool.addColorStop(0, "rgba(255,190,89,.30)"); pool.addColorStop(1, "rgba(255,190,89,0)");
            ctx.fillStyle = pool; ctx.fillRect(poolX - near.f * 24, y2 - near.f * 28, near.f * 48, near.f * 48);
            ctx.fillStyle = "#b4a07b"; ctx.beginPath(); ctx.ellipse(edge + side * near.f * 15, y2 - near.f * 5, near.f * 3, near.f * 2, .3, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }
    }
    scenery(ctx, strips, time, state);
    return strips;
  }
  function lantern(ctx, x, y, size, color, bright = 1) {
    ctx.save(); ctx.globalAlpha = bright;
    const glow = ctx.createRadialGradient(x, y, size * .1, x, y, size * 2.4);
    glow.addColorStop(0, color); glow.addColorStop(1, "rgba(255,180,90,0)");
    ctx.fillStyle = glow; ctx.fillRect(x - size * 2.5, y - size * 2.5, size * 5, size * 5);
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, size * .68, size, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#fff2be"; ctx.fillRect(x - size * .45, y - size * .7, size * .9, size * 1.35);
    ctx.fillStyle = "#704437"; ctx.fillRect(x - size * .75, y - size * .92, size * 1.5, size * .17);
    ctx.restore();
  }
  function tree(ctx, x, ground, scale, hue) {
    if (scale < .05) return;
    const h = 70 * scale, w = 34 * scale;
    ctx.fillStyle = "#171b31"; ctx.fillRect(x - 3 * scale, ground - h * .22, 6 * scale, h * .28);
    polygon(ctx, [[x, ground - h], [x - w, ground - h * .28], [x + w, ground - h * .28]], hue);
    polygon(ctx, [[x, ground - h * .72], [x - w * .84, ground - h * .05], [x + w * .84, ground - h * .05]], "#152b34");
    if (scale > .5) lantern(ctx, x + w * .55, ground - h * .4, 5 * scale, "#ffb552", .9);
  }
  function scenery(ctx, strips, time, state) {
    const colors = ["#ff795e", "#ffd16d", "#55d9c4"];
    for (let i = strips.length - 1; i >= 0; i--) {
      const p = strips[i], s = p.f;
      if (s < .02) continue;
      for (const side of [-1, 1]) {
        const edge = p.x + side * (p.width * 1.05 + 4 * s);
        if (p.seg.lantern) {
          const h = 94 * s, poleX = edge + side * 12 * s;
          ctx.strokeStyle = "#382c37"; ctx.lineWidth = Math.max(1, 4 * s);
          ctx.beginPath(); ctx.moveTo(poleX, p.y); ctx.lineTo(poleX, p.y - h); ctx.lineTo(poleX + side * 11 * s, p.y - h); ctx.stroke();
          lantern(ctx, poleX + side * 14 * s, p.y - h + 14 * s, 9 * s, colors[Math.floor(i / 2) % 3], 1);
        }
        if (p.seg.stall && s > .15) {
          const sceneryScale = Math.min(1.8, s);
          const sx = edge + side * 74 * sceneryScale, sh = 59 * sceneryScale, sw = 55 * sceneryScale;
          ctx.fillStyle = "#36263b"; ctx.fillRect(sx - sw / 2, p.y - sh, sw, sh);
          polygon(ctx, [[sx - sw * .65, p.y - sh], [sx, p.y - sh - 21 * s], [sx + sw * .65, p.y - sh]], "#eb7668");
          ctx.fillStyle = "#ffd277"; ctx.fillRect(sx - sw * .37, p.y - sh * .55, sw * .74, 5 * s);
          for (let j = 0; j < 3; j++) lantern(ctx, sx - sw * .28 + j * sw * .28, p.y - sh * .72, 4 * sceneryScale, colors[j], .9);
        } else if (p.seg.banner && i % 3 === 0 && s > .12) {
          const bx = edge + side * 45 * s;
          ctx.fillStyle = "#3c2938"; ctx.fillRect(bx, p.y - 63 * s, 3 * s, 63 * s);
          ctx.fillStyle = i % 2 ? "#f4bf55" : "#df6171"; ctx.fillRect(bx, p.y - 61 * s, 20 * s, 26 * s);
        }
        if (p.seg.index % 5 === 0) {
          const treeScale = Math.min(1.7, s * .75);
          tree(ctx, edge + side * 120 * treeScale, p.y, treeScale, "#1e3038");
        }
      }
    }
    // Occasional scalloped strings over the road make the festival canopy read at a glance.
    for (let i = 13; i < strips.length; i += 28) {
      const p = strips[i];
      if (!p || p.f < .38) continue;
      const span = p.width * 1.04, sag = 24 * p.f, cordY = p.y - 168 * p.f;
      ctx.strokeStyle = "rgba(53,38,53,.9)"; ctx.lineWidth = Math.max(1, 2 * p.f);
      ctx.beginPath(); ctx.moveTo(p.x - span, cordY); ctx.quadraticCurveTo(p.x, cordY + sag, p.x + span, cordY); ctx.stroke();
      for (let j = 0; j < 9; j++) {
        const t = j / 8, x = p.x - span + span * 2 * t, y = cordY + sag * Math.sin(t * Math.PI);
        lantern(ctx, x, y + 7 * p.f, 4.5 * p.f, colors[(j + i) % colors.length], .95);
      }
    }
    // Start gantry and banner recede into the road when approaching the line.
    const distToStart = LK.Track.lapLength - (state.player.distance % LK.Track.lapLength);
    if (state.state === "title" || distToStart < 1700) {
      const f = state.state === "title" ? 3.45 : clamp(1 / (distToStart / 900 + .22), .45, 4.5), y = horizon + f * 112;
      const x = W / 2 + Math.sin(time * .2) * 2, half = 145 * f;
      ctx.fillStyle = "#262438"; ctx.fillRect(x - half * 1.18, y - 164 * f, 13 * f, 164 * f);
      ctx.fillRect(x + half * 1.08, y - 164 * f, 13 * f, 164 * f);
      ctx.fillStyle = "#922f57"; ctx.fillRect(x - half * 1.25, y - 164 * f, half * 2.5, 33 * f);
      if (f > .9) {
        ctx.fillStyle = "#fff1d2"; ctx.textAlign = "center"; ctx.font = `900 ${Math.max(12, 14 * f)}px system-ui`;
        ctx.fillText("LANTERN KART GRAND PRIX", x, y - 142 * f);
      }
      for (let j = 0; j < 7; j++) lantern(ctx, x - half * .8 + j * half * .267, y - 173 * f, 7 * f, colors[j % 3]);
    }
  }
  function drawKart(ctx, x, y, scale, racer, options = {}) {
    if (scale < .015) return;
    ctx.save(); ctx.translate(x, y);
    const lean = options.lean || (options.drift ? -.12 : 0);
    ctx.rotate(lean); ctx.scale(scale, scale);
    const sway = racer.wobble > 0 ? Math.sin(options.time * 28 + racer.id) * 7 : 0;
    ctx.translate(sway, 0);
    const pool = ctx.createRadialGradient(0, 29, 8, 0, 29, options.lantern ? 154 : 94);
    pool.addColorStop(0, options.lantern ? "rgba(255,195,88,.42)" : "rgba(244,181,91,.18)");
    pool.addColorStop(1, "rgba(245,174,79,0)");
    ctx.fillStyle = pool; ctx.beginPath(); ctx.ellipse(0, 34, 145, 52, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(8,12,24,.56)"; ctx.beginPath(); ctx.ellipse(0, 37, 76, 25, 0, 0, Math.PI * 2); ctx.fill();
    if (options.lantern && scale > .45) {
      const glow = ctx.createRadialGradient(0, -180, 8, 0, -180, 130);
      glow.addColorStop(0, "rgba(255,195,82,.35)"); glow.addColorStop(1, "rgba(255,180,70,0)");
      ctx.fillStyle = glow; ctx.fillRect(-145, -300, 290, 280);
      ctx.strokeStyle = "#523a35"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(48, -49); ctx.lineTo(71, -186); ctx.stroke();
      lantern(ctx, 71, -200, 21, "#ffb649", 1.2);
    }
    if (options.boost) {
      for (let j = 0; j < 4; j++) {
        const flame = 40 + Math.sin(options.time * 28 + j) * 13;
        polygon(ctx, [[-47 + j * 24, 1], [-38 + j * 24, 1], [-42 + j * 24, flame]], j % 2 ? "#ffb847" : "#ff6844");
      }
    }
    // Exhaust tails and smoke sit behind the broad rear axle.
    ctx.fillStyle = "#9ca7a9"; ctx.strokeStyle = "#353442"; ctx.lineWidth = 4;
    for (const ex of [-37, 37]) {
      ctx.beginPath(); ctx.roundRect(ex - 8, -71, 16, 29, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffb969"; ctx.beginPath(); ctx.arc(ex, -78, 4 + Math.sin(options.time * 15 + ex) * 2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#9ca7a9";
      if (options.boost) {
        polygon(ctx, [[ex - 7, -78], [ex + 7, -78], [ex, -111 - Math.sin(options.time * 20 + ex) * 10]], "#ff7044");
      } else {
        ctx.fillStyle = "rgba(210,218,216,.45)";
        ctx.beginPath(); ctx.arc(ex, -93, 7, 0, Math.PI * 2); ctx.arc(ex + 4, -105, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#9ca7a9";
      }
    }
    // Four separate tires: broad rear slicks and smaller steerable fronts, each with a hub.
    ctx.fillStyle = "#111524";
    for (const wx of [-58, 58]) {
      ctx.beginPath(); ctx.roundRect(wx - 17, -31, 34, 39, 9); ctx.fill();
      ctx.beginPath(); ctx.roundRect(wx - 20, 12, 40, 49, 10); ctx.fill();
      ctx.fillStyle = "#747e87";
      ctx.beginPath(); ctx.arc(wx, -12, 8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(wx, 37, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#c5c6b8"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(wx - 5, -12); ctx.lineTo(wx + 5, -12); ctx.moveTo(wx, -17); ctx.lineTo(wx, -7);
      ctx.moveTo(wx - 6, 37); ctx.lineTo(wx + 6, 37); ctx.moveTo(wx, 31); ctx.lineTo(wx, 43); ctx.stroke();
      ctx.fillStyle = "#111524";
    }
    // Spoiler, struts, rear deck and a seat back break up the body silhouette.
    ctx.strokeStyle = "#333143"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-44, -43); ctx.lineTo(-48, -72); ctx.moveTo(44, -43); ctx.lineTo(48, -72); ctx.stroke();
    polygon(ctx, [[-72, -79], [-59, -89], [59, -89], [72, -79], [66, -70], [-66, -70]], "#28283a", "#171927", 4);
    polygon(ctx, [[-58, -52], [-44, -66], [44, -66], [58, -52], [68, 28], [47, 55], [-47, 55], [-68, 28]], racer.color, "#27202d", 5);
    polygon(ctx, [[-55, -47], [-44, -59], [44, -59], [55, -47], [49, -32], [-50, -32]], racer.trim);
    ctx.fillStyle = "#fff4d8"; ctx.beginPath(); ctx.arc(0, -25, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#292841"; ctx.font = "900 17px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(String(racer.id === 0 ? 7 : racer.id), 0, -24);
    ctx.fillStyle = "#24263a"; ctx.beginPath(); ctx.roundRect(-29, -106, 58, 49, 13); ctx.fill();
    ctx.fillStyle = "#36435a"; ctx.fillRect(-22, -100, 44, 34);
    // Driver torso, arms, gloves and a steering wheel.
    polygon(ctx, [[-23, -91], [-31, -71], [-23, -54], [23, -54], [31, -71], [23, -91]], racer.trim, "#20243a", 3);
    ctx.strokeStyle = racer.helmet; ctx.lineWidth = 9; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-19, -82); ctx.lineTo(-34, -67); ctx.lineTo(-19, -59);
    ctx.moveTo(19, -82); ctx.lineTo(34, -67); ctx.lineTo(19, -59); ctx.stroke();
    ctx.fillStyle = "#ffe5bb"; ctx.beginPath(); ctx.arc(-19, -59, 7, 0, Math.PI * 2); ctx.arc(19, -59, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#202334"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -57, 18, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = "#303446"; ctx.fillRect(-3, -58, 6, 10);
    // Flowing scarf trails out beside the helmet.
    polygon(ctx, [[22, -117], [52, -111], [79, -94], [100, -102], [83, -83], [61, -82], [38, -96], [17, -93]], "#f5d266", "#a74f48", 2);
    ctx.fillStyle = "#202437"; ctx.beginPath(); ctx.ellipse(0, -111, 32, 38, 0, 0, 7); ctx.fill();
    ctx.fillStyle = racer.helmet; ctx.beginPath(); ctx.ellipse(0, -119, 30, 29, 0, Math.PI, 7); ctx.fill();
    ctx.strokeStyle = "#fff2ca"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -119, 26, Math.PI * 1.08, Math.PI * 1.93); ctx.stroke();
    ctx.fillStyle = "#a9f4ed"; ctx.beginPath(); ctx.ellipse(2, -110, 22, 8, -.1, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff5d1"; ctx.fillRect(-5, -113, 9, 4);
    ctx.fillStyle = "#f8eab9"; ctx.fillRect(-55, 3, 12, 11); ctx.fillRect(43, 3, 12, 11);
    ctx.fillStyle = "#bb3952"; ctx.fillRect(-57, 14, 15, 8); ctx.fillRect(42, 14, 15, 8);
    if (options.drift) {
      const smokeSide = options.driftSide || -1;
      for (let j = 0; j < 9; j++) {
        const sx = smokeSide * (61 + j * 23) + Math.sin(options.time * 13 + j) * 8;
        ctx.globalAlpha = .7 - j * .058; ctx.fillStyle = j % 2 ? "#e8f0f0" : "#b9cad0";
        ctx.beginPath(); ctx.arc(sx, 17 + j * 8, 19 + j * 4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (let j = 0; j < 12; j++) {
        const a = options.time * 17 + j * 1.05, side = j % 2 ? -1 : 1;
        const sx = side * (57 + Math.cos(a) * (11 + j * 2)), sy = 24 + Math.sin(a) * 19;
        ctx.fillStyle = j % 2 ? "#fff08c" : "#ff713f"; ctx.beginPath(); ctx.arc(sx, sy, 3 + j % 3, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (racer.shield > 0 || options.shield) {
      ctx.strokeStyle = "rgba(102,231,247,.88)"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(0, -48, 88, 125, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = "rgba(99,214,239,.12)"; ctx.beginPath(); ctx.ellipse(0, -48, 88, 125, 0, 0, 7); ctx.fill();
      for (let j = 0; j < 8; j++) lantern(ctx, Math.cos(j * .785) * 73, -48 + Math.sin(j * .785) * 105, 3.5, "#a9f7ff", .7);
    }
    if (racer.ink > 0) {
      ctx.fillStyle = "rgba(12,10,26,.76)";
      for (let j = 0; j < 9; j++) { const a = j * Math.PI / 4.5; ctx.beginPath(); ctx.arc(Math.cos(a) * 37, -67 + Math.sin(a) * 28, 22, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.restore();
  }
  function drawItems(ctx, state, strips) {
    const playerDistance = state.player.distance;
    for (const row of LK.Track.itemRows) {
      if (row.taken) continue;
      const rowDistance = row.segment * LK.Track.segmentLength;
      let ahead = (rowDistance - (playerDistance % LK.Track.lapLength) + LK.Track.lapLength) % LK.Track.lapLength;
      if (ahead < 200 || ahead > 14500) continue;
      const n = Math.floor(ahead / LK.Track.segmentLength);
      const p = strips[n]; if (!p || p.f < .08) continue;
      for (let j = 0; j < 3; j++) {
        const x = p.x + row.lanes[j] * p.width * .7, y = p.y - 27 * p.f + Math.sin(state.time * 2 + j) * 3 * p.f, s = 12 * p.f;
        ctx.save(); ctx.translate(x, y); ctx.rotate(state.time * 1.1 + j * .24);
        ctx.shadowColor = "#ffe178"; ctx.shadowBlur = 11 * p.f;
        ctx.fillStyle = "rgba(255,215,119,.18)"; ctx.beginPath(); ctx.arc(0, 0, s * 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#e95e62"; ctx.fillRect(-s, -s * .67, s * 2, s * 1.5);
        ctx.fillStyle = "#ffcf70"; ctx.fillRect(-s, -s * .82, s * 2, s * .3);
        ctx.fillStyle = "#fff0b3"; ctx.fillRect(-s * .13, -s * .67, s * .26, s * 1.5);
        ctx.fillRect(-s, -s * .08, s * 2, s * .25);
        ctx.fillStyle = "#f8b451"; ctx.fillRect(-s * .12, -s * .9, s * .24, s * .25);
        ctx.restore();
      }
    }
  }
  function drawRacers(ctx, state, strips) {
    const pDist = state.player.distance;
    for (const racer of state.racers) {
      if (racer === state.player) continue;
      let delta = racer.distance - pDist;
      while (delta < -LK.Track.lapLength * .5) delta += LK.Track.lapLength;
      while (delta > LK.Track.lapLength * .5) delta -= LK.Track.lapLength;
      if (delta < 230 || delta > 17000) continue;
      const segIndex = Math.min(strips.length - 1, Math.max(0, Math.floor(delta / LK.Track.segmentLength)));
      const p = strips[segIndex]; if (!p || p.f < .07) continue;
      const x = p.x + racer.offset * p.width * 1.05, y = p.y - 10 * p.f;
      const size = Math.min(.46, p.f * .62);
      drawKart(ctx, x, y, size, racer, { time: state.time, boost: racer.boost > 0, shield: state.scene === "item" && racer.id === 2 });
      if (delta < 4300 && p.f > .16) {
        ctx.font = `900 ${Math.max(13, 18 * p.f)}px system-ui`; ctx.textAlign = "center";
        ctx.lineWidth = 4; ctx.strokeStyle = "#15152a"; ctx.strokeText(racer.name, x, y - 145 * size);
        ctx.fillStyle = "#fff0d4"; ctx.fillText(racer.name, x, y - 145 * size);
      }
    }
    drawItems(ctx, state, strips);
  }
  function effects(ctx, state) {
    if (state.player.ink > 0) {
      ctx.save(); ctx.fillStyle = "rgba(16,12,30,.76)";
      const splats = [[38,45,43],[112,30,27],[1242,42,51],[1211,84,28],[23,167,34],[1254,220,38],[43,735,48],[1230,730,56]];
      for (const [x,y,r] of splats) {
        ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.fill();
        for(let i=0;i<5;i++){const a=i*1.25;ctx.beginPath();ctx.arc(x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9,r*.3,0,7);ctx.fill();}
      }
      ctx.restore();
    }
  }
  LK.Render = {
    frame(ctx, state) {
      ctx.clearRect(0, 0, W, H);
      sky(ctx, state, state.time);
      const strips = road(ctx, state, state.time);
      if (state.state !== "title" && state.state !== "countdown") drawRacers(ctx, state, strips);
      if (state.state === "title" || state.state === "countdown") {
        const grid = [
          { x: 520, y: 764, scale: .58 }, { x: 760, y: 764, scale: .58 },
          { x: 535, y: 704, scale: .52 }, { x: 745, y: 704, scale: .52 },
          { x: 548, y: 635, scale: .45 }, { x: 732, y: 635, scale: .45 },
          { x: 561, y: 570, scale: .38 }, { x: 719, y: 570, scale: .38 }
        ];
        state.racers.forEach((r, i) => {
          const spot = grid[i];
          drawKart(ctx, spot.x, spot.y, spot.scale, r, { time: state.time, lantern: i === 0 });
        });
      } else {
        const drift = state.player.drift > 0 || state.isPresetDrift;
        drawKart(ctx, W / 2 + state.player.offset * 60, 710, 1.12, state.player, {
          time: state.time, lantern: true, drift, driftSide: -1, lean: state.isPresetDrift ? -.38 : undefined,
          boost: state.player.boost > 0 || state.isPresetDrift,
          shield: state.isPresetItem && state.player.shield > 0
        });
      }
      effects(ctx, state);
      LK.HUD.draw(ctx, state);
    },
    drawKart
  };
})();
