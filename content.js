(function () {
  'use strict';

  const OriginalRTCPeerConnection = window.RTCPeerConnection;
  const OriginalWebkitRTCPeerConnection = window.webkitRTCPeerConnection;

  let isBlocking = true;

  function overrideConstructors() {
    const blockedError = () => {
      throw new DOMException(
        'WebRTC is blocked by WebRTC Blocker',
        'NotAllowedError'
      );
    };
    try {
      Object.defineProperty(window, 'RTCPeerConnection', {
        value: blockedError,
        writable: true,
        configurable: true
      });
    } catch (e) { /* ignore */ }
    try {
      Object.defineProperty(window, 'webkitRTCPeerConnection', {
        value: blockedError,
        writable: true,
        configurable: true
      });
    } catch (e) { /* ignore */ }
  }

  function restoreConstructors() {
    if (typeof OriginalRTCPeerConnection !== 'undefined') {
      try {
        Object.defineProperty(window, 'RTCPeerConnection', {
          value: OriginalRTCPeerConnection,
          writable: true,
          configurable: true
        });
      } catch (e) { /* ignore */ }
    }
    if (typeof OriginalWebkitRTCPeerConnection !== 'undefined') {
      try {
        Object.defineProperty(window, 'webkitRTCPeerConnection', {
          value: OriginalWebkitRTCPeerConnection,
          writable: true,
          configurable: true
        });
      } catch (e) { /* ignore */ }
    }
  }

  function isDomainWhitelisted(domain, list) {
    if (!list || list.length === 0) return false;
    domain = domain.toLowerCase();
    return list.some(function (wl) {
      wl = wl.toLowerCase();
      return domain === wl || domain.endsWith('.' + wl);
    });
  }

  function applyState(enabled, list) {
    isBlocking = enabled;
    if (enabled) {
      var hostname = window.location.hostname;
      if (isDomainWhitelisted(hostname, list)) {
        restoreConstructors();
      } else {
        overrideConstructors();
      }
    } else {
      restoreConstructors();
    }
  }

  // Security-first: block WebRTC immediately before any page JS runs
  overrideConstructors();

  // Async load settings and apply
  chrome.storage.local.get(['enabled', 'whitelist'], function (data) {
    var enabled = data.enabled !== undefined ? data.enabled : true;
    var whitelist = data.whitelist || [];
    applyState(enabled, whitelist);
  });

  // Live update: react to storage changes without page refresh
  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== 'local') return;

    chrome.storage.local.get(['enabled', 'whitelist'], function (data) {
      var enabled = data.enabled !== undefined ? data.enabled : true;
      var whitelist = data.whitelist || [];
      applyState(enabled, whitelist);
    });
  });
})();
