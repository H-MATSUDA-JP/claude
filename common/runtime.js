/* Shared, dependency-free browser runtime; game rules remain in each game. */
(function(root) {
  'use strict';
  function fixedLoop(update, draw, {active = () => true, step = 1000 / 60, maxSteps = 5} = {}) {
    let id = null, last = null, acc = 0, running = false;
    const reset = () => { last = null; acc = 0; };
    function tick(now) {
      if (!running) return;
      if (!active() || document.hidden) reset();
      else {
        if (last === null) last = now;
        acc += Math.min(Math.max(0, now - last), step * maxSteps);
        last = now;
        while (acc + 1e-7 >= step && active()) { update(step); acc -= step; }
      }
      if (!document.hidden) draw();
      if (running) id = requestAnimationFrame(tick);
    }
    return {
      start() { if (running) return; running = true; reset(); id = requestAnimationFrame(tick); },
      stop() { running = false; if (id !== null) cancelAnimationFrame(id); id = null; reset(); },
      reset
    };
  }
  function readScore(key) {
    try { const n = Number(localStorage.getItem(key)); return Number.isSafeInteger(n) && n >= 0 ? n : 0; }
    catch (_) { return 0; }
  }
  function saveScore(key, score) {
    const best = Math.max(readScore(key), Number.isSafeInteger(score) && score >= 0 ? score : 0);
    try { localStorage.setItem(key, String(best)); } catch (_) {}
    return best;
  }
  function canvasScale(canvas, width, height = width) {
    const rect = canvas.getBoundingClientRect();
    return { x: width / (rect.width || width), y: height / (rect.height || height), left: rect.left, top: rect.top };
  }
  function onReset(fn) {
    window.addEventListener('blur', fn);
    document.addEventListener('visibilitychange', () => { if (document.hidden) fn(); });
  }
  function clearKeys(keys) { for (const key of Object.keys(keys)) keys[key] = false; }
  let audio;
  function audioContext() {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended' && !document.hidden && !muted) audio.resume().catch(() => {});
    return audio;
  }
  let muted = false;
  function tone(ctx, freq, dur, type = 'square', vol = 0.1, when = 0, endFreq) {
    if (!ctx || muted || document.hidden) return;
    const t = ctx.currentTime + when, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    gain.gain.setValueAtTime(vol, t); gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(t); osc.stop(t + dur);
  }
  function setMuted(value) {
    muted = !!value;
    if (audio) (muted ? audio.suspend() : audio.resume()).catch(() => {});
  }
  if (typeof window !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (audio) (document.hidden || muted ? audio.suspend() : audio.resume()).catch(() => {});
    });
  }
  function show(id, visible, display = 'flex') {
    const el = document.getElementById(id); if (el) el.style.display = visible ? display : 'none';
  }
  function updateText(id, value) {
    const el = document.getElementById(id); if (el && el.textContent !== String(value)) el.textContent = value;
  }
  root.GameCommon = {show, updateText, fixedLoop, readScore, saveScore, canvasScale, onReset, clearKeys, audioContext, tone, setMuted};
  if (typeof module !== 'undefined') module.exports = root.GameCommon;
})(typeof globalThis !== 'undefined' ? globalThis : this);
