(() => {
  const LK = window.LK = window.LK || {};
  const SEGMENT_LENGTH = 180;
  const SEGMENTS = 360;
  const sectionCurves = [
    [0, 28, 0.0000], [28, 55, 0.0023], [55, 76, -0.0030], [76, 101, 0.0005],
    [101, 129, -0.0027], [129, 153, 0.0031], [153, 181, 0.0002], [181, 210, 0.0024],
    [210, 239, -0.0030], [239, 265, 0.0004], [265, 293, 0.0029], [293, 322, -0.0024],
    [322, 360, 0.0000]
  ];
  const track = [];
  for (let i = 0; i < SEGMENTS; i++) {
    let curve = 0;
    for (const [from, to, amount] of sectionCurves) {
      if (i >= from && i < to) {
        const t = Math.min(1, (i - from) / 5, (to - i) / 5);
        curve = amount * Math.max(0.35, t);
        break;
      }
    }
    const hill = Math.sin(i / 19) * 210 + Math.sin(i / 47) * 155 + Math.sin(i / 8) * 26;
    track.push({
      index: i, curve, hill, color: Math.floor(i / 3) % 2, length: SEGMENT_LENGTH,
      start: i < 5, lantern: i % 3 === 0, stall: i % 14 === 0, banner: i % 9 === 0
    });
  }
  const itemRows = [];
  for (let i = 12; i < SEGMENTS; i += 30) itemRows.push({ segment: i, taken: false, lanes: [-0.62, 0, 0.62] });
  LK.Track = {
    segments: track, itemRows, segmentLength: SEGMENT_LENGTH,
    lapLength: SEGMENTS * SEGMENT_LENGTH, segmentCount: SEGMENTS,
    at(distance) {
      const n = Math.floor(distance / SEGMENT_LENGTH) % SEGMENTS;
      return track[(n + SEGMENTS) % SEGMENTS];
    },
    curveAt(distance) { return this.at(distance).curve; },
    resetItems() { for (const row of itemRows) row.taken = false; }
  };
})();
