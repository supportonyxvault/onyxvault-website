// onyx-progress.js - shared progress overlay for Nostr actions
'use strict';
window.OnyxProgress = (function() {
  let overlay = null;
  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'nostrProgressOverlay';
    overlay.innerHTML =
      '<div class="nostr-progress-box">' +
        '<img src="logo.png" class="nostr-progress-icon" alt="">' +
        '<h3 class="nostr-progress-title">Wird gesendet</h3>' +
        '<div class="nostr-progress-bar-wrap">' +
          '<div class="nostr-progress-bar" id="nostrProgressBar"></div>' +
          '<div class="nostr-progress-percent" id="nostrProgressPercent">0%</div>' +
        '</div>' +
        '<div class="nostr-progress-status" id="nostrProgressStatus">Starte...</div>' +
        '<ul class="nostr-progress-log" id="nostrProgressLog"></ul>' +
      '</div>';
    document.body.appendChild(overlay);
    return overlay;
  }
  return {
    show: function(title, color) {
      ensureOverlay();
      overlay.style.display = 'flex';
      overlay.querySelector('.nostr-progress-title').textContent = title;
      overlay.querySelector('.nostr-progress-box').style.borderColor = color || '#2dd4ea';
      const bar = document.getElementById('nostrProgressBar');
      bar.style.width = '0%';
      bar.style.background = 'linear-gradient(90deg, ' + (color || '#2dd4ea') + ', #ffffff44)';
      document.getElementById('nostrProgressPercent').textContent = '0%';
      document.getElementById('nostrProgressStatus').textContent = 'Starte...';
      document.getElementById('nostrProgressLog').innerHTML = '';
    },
    set: function(pct, status) {
      if (!overlay) return;
      document.getElementById('nostrProgressBar').style.width = pct + '%';
      document.getElementById('nostrProgressPercent').textContent = pct + '%';
      if (status) document.getElementById('nostrProgressStatus').textContent = status;
    },
    log: function(msg) {
      if (!overlay) return;
      const li = document.createElement('li');
      li.textContent = msg;
      document.getElementById('nostrProgressLog').appendChild(li);
      const logEl = document.getElementById('nostrProgressLog');
      logEl.scrollTop = logEl.scrollHeight;
    },
    animate: function(from, to, durationMs) {
      // Returns interval id - caller must clearInterval
      const steps = 40;
      const increment = (to - from) / steps;
      let current = from;
      let i = 0;
      const stepTime = durationMs / steps;
      const self = this;
      return setInterval(function() {
        if (i++ >= steps) return;
        current += increment;
        self.set(Math.min(Math.round(current), to));
      }, stepTime);
    },
    hide: function() {
      if (overlay) overlay.style.display = 'none';
    }
  };
})();