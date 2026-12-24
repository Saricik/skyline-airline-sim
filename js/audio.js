window.FL = window.FL || {};

(function () {
  var ctx = null;
  var muted = false;

  try {
    muted = localStorage.getItem('fl_mute') === '1';
  } catch (e) {}

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) {}
    }
    return ctx;
  }

  function tone(freq, startOffset, dur, gainVal, type) {
    var ac = ensureCtx();
    if (!ac) return;
    try {
      var now = ac.currentTime + (startOffset || 0);
      var osc = ac.createOscillator();
      var gain = ac.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal || 0.06, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  // Pleasant two-tone cabin PA boarding chime (D5 -> A4)
  function playChime() {
    if (muted) return;
    tone(587.33, 0, 0.32, 0.055, 'sine');
    tone(440.00, 0.19, 0.42, 0.050, 'sine');
  }

  // Crisp subtle cockpit click / airport snap
  function playSnap() {
    if (muted) return;
    tone(740, 0, 0.055, 0.032, 'triangle');
  }

  // Gentle operational alert double-tone
  function playAlert() {
    if (muted) return;
    tone(392.00, 0, 0.18, 0.055, 'triangle');
    tone(349.23, 0.18, 0.24, 0.055, 'triangle');
  }

  // Warm ascending chord for CEO milestone unlocks
  function playMilestone() {
    if (muted) return;
    tone(523.25, 0.00, 0.35, 0.05, 'sine');
    tone(659.25, 0.11, 0.38, 0.05, 'sine');
    tone(783.99, 0.22, 0.55, 0.055, 'sine');
  }

  function isMuted() { return muted; }
  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem('fl_mute', muted ? '1' : '0'); } catch (e) {}
    return muted;
  }

  window.FL.Audio = {
    playChime: playChime,
    playSnap: playSnap,
    playAlert: playAlert,
    playMilestone: playMilestone,
    isMuted: isMuted,
    toggleMute: toggleMute
  };
})();
