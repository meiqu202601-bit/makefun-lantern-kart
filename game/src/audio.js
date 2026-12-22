(() => {
  const LK = window.LK = window.LK || {};
  let context = null, engine = null, engineGain = null, driftOsc = null, master = null, muted = true;
  function activate() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain(); master.gain.value = muted ? 0 : .22; master.connect(context.destination);
      engine = context.createOscillator(); engine.type = "sawtooth";
      engineGain = context.createGain(); engineGain.gain.value = .025;
      engine.connect(engineGain); engineGain.connect(master); engine.start();
      driftOsc = context.createOscillator(); driftOsc.type = "triangle";
      const dg = context.createGain(); dg.gain.value = 0; driftOsc.connect(dg); dg.connect(master); driftOsc.start();
      LK.Audio.driftGain = dg;
    }
    if (context.state === "suspended") context.resume();
  }
  function tone(freq, duration, type = "sine", volume = .17, delay = 0) {
    if (!context || muted) return;
    const osc = context.createOscillator(), gain = context.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, context.currentTime + delay);
    gain.gain.setValueAtTime(volume, context.currentTime + delay);
    gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + delay + duration);
    osc.connect(gain); gain.connect(master); osc.start(context.currentTime + delay); osc.stop(context.currentTime + delay + duration);
  }
  LK.Audio = {
    driftGain: null,
    activate,
    toggle() {
      muted = !muted; if (!context) activate();
      if (master) master.gain.setTargetAtTime(muted ? 0 : .22, context.currentTime, .04);
      return muted;
    },
    get muted() { return muted; },
    update(speed, drifting) {
      if (!context || !engine) return;
      engine.frequency.setTargetAtTime(54 + speed * .74, context.currentTime, .08);
      if (this.driftGain) this.driftGain.gain.setTargetAtTime(drifting && !muted ? .035 : 0, context.currentTime, .05);
      if (this.driftGain) driftOsc.frequency.setTargetAtTime(350 + speed, context.currentTime, .08);
    },
    beep(n) { tone(n ? 580 : 920, .24, "square", .13); },
    pickup() { tone(790, .12, "sine", .2); tone(1180, .2, "sine", .14, .09); },
    boost() { tone(180, .35, "sawtooth", .18); tone(360, .42, "triangle", .16, .08); },
    finish() { [523, 659, 784, 1047].forEach((n, i) => tone(n, .55, "triangle", .15, i * .13)); }
  };
})();
