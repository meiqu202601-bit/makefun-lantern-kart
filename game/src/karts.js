(() => {
  const LK = window.LK = window.LK || {};
  const palette = [
    { name: "You", color: "#f36a39", trim: "#ffd166", helmet: "#ffb043" },
    { name: "Momo", color: "#ec4e78", trim: "#ffe38a", helmet: "#f8a5b7" },
    { name: "Jin", color: "#34c7c2", trim: "#dcfff2", helmet: "#7ce6dd" },
    { name: "Sora", color: "#618af5", trim: "#fff1a6", helmet: "#9bbcff" },
    { name: "Puck", color: "#9c66e8", trim: "#ffd890", helmet: "#c1a0ff" },
    { name: "Tansy", color: "#f2b638", trim: "#fff0a8", helmet: "#ffe18d" },
    { name: "Rook", color: "#68bb62", trim: "#e8ffbd", helmet: "#a7e886" },
    { name: "Bibi", color: "#ed6fae", trim: "#fff0cf", helmet: "#ffa9d2" }
  ];
  const names = palette.map(k => k.name);
  const ordinal = n => n === 1 ? "1st" : n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`;
  function makeRacers() {
    return palette.map((style, i) => ({
      ...style, id: i, distance: -i * 34, offset: (i % 2 ? 0.22 : -0.22), speed: i ? 118 + (i % 4) * 2 : 0,
      maxSpeed: i ? 268 : 285, drift: 0, driftCharge: 0, boost: 0, item: null, shield: 0,
      wobble: 0, ink: 0, finished: false, finishTime: 0, lapTimes: [], lapStart: 0,
      bestLap: Infinity, line: (i % 3 - 1) * 0.16
    }));
  }
  function makeGrid() {
    const racers = makeRacers();
    racers.forEach((r, i) => { r.distance = 500 - Math.floor(i / 2) * 260; r.offset = i % 2 ? 0.34 : -0.34; r.speed = 0; });
    return racers;
  }
  LK.Karts = {
    palette, names, ordinal, makeRacers, makeGrid,
    updateAI(racer, dt, player, raceClock) {
      const curve = LK.Track.curveAt(Math.max(0, racer.distance));
      const target = 166 + (racer.id % 3) * 8 + Math.sin(raceClock * 0.31 + racer.id * 3) * 7;
      const gap = player.distance - racer.distance;
      const rubber = Math.max(-12, Math.min(13, gap / LK.Track.lapLength * 1500));
      racer.speed += (target + rubber - racer.speed) * Math.min(1, dt * 0.34);
      racer.speed = Math.max(110, Math.min(225, racer.speed));
      racer.offset += ((racer.line - curve * 78) - racer.offset) * Math.min(1, dt * 0.55);
      racer.offset = Math.max(-1.28, Math.min(1.28, racer.offset));
      racer.distance += racer.speed * dt;
      if (Math.random() < dt * 0.09 && !racer.item) racer.item = ["boost", "shield", "ink"][Math.floor(Math.random() * 3)];
      if (racer.item && Math.random() < dt * 0.035) {
        if (racer.item === "boost") racer.boost = 1.8;
        racer.item = null;
      }
      if (racer.boost > 0) { racer.speed = Math.min(260, racer.speed + 70 * dt); racer.boost -= dt; }
      if (racer.wobble > 0) racer.wobble -= dt;
    },
    position(racers, player) {
      const sorted = racers.slice().sort((a, b) => b.distance - a.distance);
      return sorted.indexOf(player) + 1;
    },
    rankFor(distance, total) {
      const progress = distance / LK.Track.lapLength;
      const place = Math.max(1, Math.min(8, Math.ceil(8 - progress * 0.1)));
      return ordinal(place);
    }
  };
})();
