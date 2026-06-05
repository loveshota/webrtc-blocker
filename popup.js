'use strict';

var toggle = document.getElementById('toggle');
var domainInput = document.getElementById('domain-input');
var addBtn = document.getElementById('add-btn');
var domainList = document.getElementById('domain-list');
var emptyMsg = document.getElementById('empty-msg');
var errorMsg = document.getElementById('error-msg');

// Load current state
chrome.storage.local.get(['enabled', 'whitelist'], function (data) {
  toggle.checked = data.enabled !== undefined ? data.enabled : true;
  renderList(data.whitelist || []);
});

// Toggle enabled/disabled
toggle.addEventListener('change', function () {
  chrome.storage.local.set({ enabled: toggle.checked });
});

// Add domain
function addDomain() {
  var raw = domainInput.value.trim();
  hideError();

  if (!raw) return;

  // Strip protocol and path
  var domain = raw.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').trim();

  // Validate: must look like a domain (not IP for simplicity)
  var domainRegex = /^([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
  if (!domainRegex.test(domain)) {
    showError('Invalid domain. Use format: example.com');
    return;
  }

  chrome.storage.local.get(['whitelist'], function (data) {
    var whitelist = data.whitelist || [];
    var lower = whitelist.map(function (d) { return d.toLowerCase(); });

    if (lower.indexOf(domain.toLowerCase()) !== -1) {
      showError('Domain already whitelisted.');
      return;
    }

    whitelist.push(domain);
    chrome.storage.local.set({ whitelist: whitelist }, function () {
      domainInput.value = '';
      renderList(whitelist);
    });
  });
}

// Remove domain
function removeDomain(domain) {
  chrome.storage.local.get(['whitelist'], function (data) {
    var whitelist = data.whitelist || [];
    var idx = whitelist.indexOf(domain);
    if (idx !== -1) {
      whitelist.splice(idx, 1);
      chrome.storage.local.set({ whitelist: whitelist }, function () {
        renderList(whitelist);
      });
    }
  });
}

// Render the whitelist
function renderList(whitelist) {
  domainList.innerHTML = '';

  if (!whitelist || whitelist.length === 0) {
    emptyMsg.classList.remove('hidden');
    domainList.classList.add('hidden');
    return;
  }

  emptyMsg.classList.add('hidden');
  domainList.classList.remove('hidden');

  whitelist.forEach(function (domain) {
    var li = document.createElement('li');

    var span = document.createElement('span');
    span.className = 'domain-text';
    span.textContent = domain;
    span.title = domain;
    li.appendChild(span);

    var btn = document.createElement('button');
    btn.className = 'remove-btn';
    btn.textContent = '\u00D7';
    btn.title = 'Remove ' + domain;
    btn.addEventListener('click', function () {
      removeDomain(domain);
    });
    li.appendChild(btn);

    domainList.appendChild(li);
  });
}

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.classList.remove('hidden');
}

function hideError() {
  errorMsg.textContent = '';
  errorMsg.classList.add('hidden');
}

// Enter key submits
domainInput.addEventListener('keydown', function (e) {
  if (e.key === 'Enter') {
    addDomain();
  }
});

addBtn.addEventListener('click', addDomain);
