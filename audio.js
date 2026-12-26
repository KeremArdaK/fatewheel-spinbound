/* audio.js — v2.1
 * Ses dosyası olmayan ses motoru: her ses Web Audio API ile o an üretilir.
 * Tarayıcılar kullanıcı dokunmadan ses açtırmaz; AudioContext ilk tıklama ya da tuşta kurulur, öncesinde her çağrı sessizce atlanır. */
(function (PI) {
  'use strict';
  const Context = window.AudioContext || window.webkitAudioContext;
  const GESTURES = ['pointerdown', 'pointerup', 'click', 'keydown'];
  const TICK_GAP = 0.035; /* hızlı dönüşte tıklar birbirine karışmasın */
  let ctx = null;
  let out = null;    /* ana çıkış */
  let echo = null;   /* çan ve Rebirth için yankı hattı */
  let noise = null;  /* bir saniyelik beyaz gürültü */
  let enabled = true;
  let lastTick = 0;

  function build() {
    ctx = new Context();
    const limiter = ctx.createDynamicsCompressor();
    out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(limiter).connect(ctx.destination);

    echo = ctx.createGain();
    const delay = ctx.createDelay(1);
    const feedback = ctx.createGain();
    delay.delayTime.value = 0.19;
    feedback.gain.value = 0.42;
    echo.connect(delay).connect(feedback).connect(delay);
    delay.connect(out);

    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  function wake() {
    if (!enabled || !Context) return;
    if (!ctx) build();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    else GESTURES.forEach((type) => document.removeEventListener(type, wake, true));
  }
  GESTURES.forEach((type) => document.addEventListener(type, wake, true));

  const ready = () => enabled && ctx && !document.hidden;

  /* Hızla açılıp üstel sönen ses zarfı */
  function envelope(level, decay, at, target) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(level, at + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    g.connect(target || out);
    return g;
  }

  function tone(type, from, to, level, decay, delay, target) {
    const at = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + decay);
    osc.connect(envelope(level, decay, at, target));
    osc.start(at);
    osc.stop(at + decay + 0.02);
  }

  function burst(filterType, frequency, q, level, decay) {
    const at = ctx.currentTime;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    src.buffer = noise;
    filter.type = filterType;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    src.connect(filter).connect(envelope(level, decay, at));
    src.start(at, Math.random() * 0.5, decay + 0.02);
  }

  /* Çanın uyumsuz üst sesleri; soğuk tınıyı bunlar verir. */
  const PARTIALS = [[1, 1], [2.01, 0.55], [2.76, 0.4], [5.4, 0.22], [8.93, 0.1]];
  const BELLS = { epic: { base: 392, decay: 1.4 }, legendary: { base: 523, decay: 2.1 }, mythic: { base: 196, decay: 3.2 } };

  /* Çark ibresi bir dilim telini geçti */
  function tick() {
    if (!ready() || ctx.currentTime - lastTick < TICK_GAP) return;
    lastTick = ctx.currentTime;
    burst('bandpass', 2600, 3, 0.5, 0.02);
    tone('triangle', 950, 620, 0.14, 0.03);
  }

  /* Mühür mumuna inen damga */
  function stamp() {
    if (!ready()) return;
    tone('sine', 150, 46, 0.9, 0.2);
    burst('lowpass', 700, 0.7, 0.7, 0.07);
  }

  /* tier: 'epic' | 'legendary' | 'mythic'. Diğer nadirliklerde çan çalmaz. */
  function rare(tier) {
    const bell = BELLS[tier];
    if (!ready() || !bell) return;
    PARTIALS.forEach(([ratio, level]) => {
      tone('sine', bell.base * ratio, bell.base * ratio, 0.2 * level, bell.decay / Math.sqrt(ratio), 0.08);
      tone('sine', bell.base * ratio, bell.base * ratio, 0.07 * level, bell.decay / Math.sqrt(ratio), 0.08, echo);
    });
  }

  function hit(crit) {
    if (!ready()) return;
    burst('lowpass', crit ? 1500 : 900, 0.8, crit ? 0.6 : 0.4, 0.06);
    tone('sine', crit ? 170 : 130, 60, crit ? 0.5 : 0.32, 0.09);
    if (crit) [1870, 2790, 4310].forEach((f) => tone('triangle', f, f * 0.98, 0.07, 0.28));
  }

  function rebirth() {
    if (!ready()) return;
    [55, 82.5, 110].forEach((f, i) => {
      tone('sine', f, f * 0.7, 0.5 / (i + 1), 1.4);
      tone('sine', f * 2, f * 1.4, 0.3 / (i + 1), 0.7, 0, echo);
    });
  }

  function setEnabled(on) {
    enabled = on;
    if (on) wake(); else if (ctx) ctx.suspend();
  }

  PI.audio = { setEnabled, tick, stamp, rare, hit, rebirth };
})(window.ProjectIdle);
