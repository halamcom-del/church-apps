/* =========================================================================
   찬양 콘티 2.0 — audio (Web Audio: 메트로놈 · 카운트인 · 시작음)
   소리 파일 없이 발진기로 만듭니다. 첫 터치 뒤에만 소리가 납니다(브라우저 정책).
   ========================================================================= */
(function (root) {
  'use strict';
  var PC = root.PC;
  var ctx = null, timer = null, nextAt = 0, beat = 0, cfg = null, listeners = [];

  function ac() {
    var C = root.AudioContext || root.webkitAudioContext;
    if (!C) return null;
    if (!ctx) ctx = new C();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function click(t, accent) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = accent ? 1760 : 1175;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.28, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.06);
  }
  function tick() {
    while (nextAt < ctx.currentTime + 0.12) {
      var b = beat % cfg.beats;
      click(nextAt, b === 0);
      (function (bb, at) { setTimeout(function () { emit(bb); }, Math.max(0, (at - ctx.currentTime) * 1000)); })(b, nextAt);
      nextAt += 60 / cfg.bpm;
      beat++;
      if (cfg.limit && beat >= cfg.limit) { stop(); return; }
    }
  }
  function start(bpm, beats, limit) {
    if (!ac()) return false;
    stop();
    cfg = { bpm: Math.max(30, Math.min(260, bpm || 76)), beats: Math.max(1, Math.min(12, beats || 4)), limit: limit || 0 };
    beat = 0; nextAt = ctx.currentTime + 0.06;
    timer = setInterval(tick, 25); tick();
    return true;
  }
  function stop() { if (timer) clearInterval(timer); timer = null; cfg = null; emit(-1); }
  function running() { return !!timer; }
  function countIn(bpm, beats) { return start(bpm, beats, beats || 4); }
  function on(fn) { listeners.push(fn); }
  function emit(b) { listeners.forEach(function (fn) { try { fn(b); } catch (e) {} }); }

  /* 시작음: 으뜸음 한 번, 이어서 으뜸화음 */
  function freqOf(pc, octave) { return 440 * Math.pow(2, (pc + 12 * (octave + 1) - 69) / 12); }
  function tone(f, t, len, vol) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + len + 0.05);
  }
  function playKey(key) {
    var p = PC.Music.parseKey(key);
    if (!p || !ac()) return false;
    var t = ctx.currentTime + 0.03, oct = p.pc >= 8 ? 3 : 4;
    var root0 = freqOf(p.pc, oct);
    tone(root0, t, 0.9, 0.32);
    [0, p.minor ? 3 : 4, 7].forEach(function (iv) { tone(freqOf(p.pc + iv, oct), t + 0.95, 2.2, 0.16); });
    tone(freqOf(p.pc, oct - 1), t + 0.95, 2.2, 0.14);
    return true;
  }

  PC.Audio = { start: start, stop: stop, running: running, countIn: countIn, playKey: playKey, on: on, available: function () { return !!(root.AudioContext || root.webkitAudioContext); } };
})(typeof window !== 'undefined' ? window : globalThis);
