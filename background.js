'use strict';

// Initialize defaults on install
chrome.runtime.onInstalled.addListener(function () {
  chrome.storage.local.get(['enabled', 'whitelist'], function (data) {
    var defaults = {};
    if (data.enabled === undefined) {
      defaults.enabled = true;
    }
    if (data.whitelist === undefined) {
      defaults.whitelist = [];
    }
    if (Object.keys(defaults).length > 0) {
      chrome.storage.local.set(defaults);
    }
  });
});

function isWhitelisted(hostname, whitelist) {
  if (!whitelist || whitelist.length === 0) return false;
  hostname = hostname.toLowerCase();
  return whitelist.some(function (wl) {
    wl = wl.toLowerCase();
    return hostname === wl || hostname.endsWith('.' + wl);
  });
}

function updateBadge(tabId, url) {
  if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
    chrome.action.setBadgeText({ text: '', tabId: tabId });
    return;
  }

  chrome.storage.local.get(['enabled', 'whitelist'], function (data) {
    var enabled = data.enabled !== undefined ? data.enabled : true;
    var whitelist = data.whitelist || [];

    if (!enabled) {
      chrome.action.setBadgeText({ text: '', tabId: tabId });
      return;
    }

    try {
      var hostname = new URL(url).hostname;
      if (isWhitelisted(hostname, whitelist)) {
        chrome.action.setBadgeText({ text: 'OK', tabId: tabId });
        chrome.action.setBadgeBackgroundColor({ color: '#22c55e', tabId: tabId });
      } else {
        chrome.action.setBadgeText({ text: 'ON', tabId: tabId });
        chrome.action.setBadgeBackgroundColor({ color: '#ef4444', tabId: tabId });
      }
    } catch (e) {
      chrome.action.setBadgeText({ text: '', tabId: tabId });
    }
  });
}

// Tab navigation
chrome.tabs.onUpdated.addListener(function (tabId, changeInfo, tab) {
  if (changeInfo.status === 'loading') {
    updateBadge(tabId, tab.url || changeInfo.url);
  }
});

// Tab switching
chrome.tabs.onActivated.addListener(function (activeInfo) {
  chrome.tabs.get(activeInfo.tabId, function (tab) {
    updateBadge(activeInfo.tabId, tab.url);
  });
});

// Update all active tab badges when settings change
chrome.storage.onChanged.addListener(function (changes, area) {
  if (area !== 'local') return;
  if (!changes.enabled && !changes.whitelist) return;

  chrome.tabs.query({}, function (tabs) {
    tabs.forEach(function (tab) {
      if (tab.active) {
        updateBadge(tab.id, tab.url);
      }
    });
  });
});
