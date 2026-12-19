(function () {
  'use strict';

  var fragment = new URLSearchParams(location.hash.slice(1));
  var existing = {};
  try { existing = JSON.parse(fragment.get('data') || '{}'); } catch (_) {}

  // Thermostat metadata and the (old) OAuth state must not remain in browser
  // history after this page has read them.
  if (location.search || location.hash) {
    history.replaceState(null, document.title, location.pathname);
  }

  var tokenInput = document.getElementById('refreshToken');
  var thermostat = document.getElementById('thermostat');
  var deviceSection = document.getElementById('deviceSection');
  var oauthError = document.getElementById('oauthError');

  // Clean up anything a previous version of this page left behind. This page
  // never writes the pasted token to browser storage.
  localStorage.removeItem('resideo.pending');

  (existing.thermostats || []).forEach(function (item) {
    var option = document.createElement('option');
    option.value = JSON.stringify({ deviceId: item.deviceId, locationId: item.locationId });
    option.textContent = item.locationName + ' — ' + item.name;
    if (item.deviceId === existing.deviceId && String(item.locationId) === String(existing.locationId)) option.selected = true;
    thermostat.appendChild(option);
  });
  deviceSection.hidden = thermostat.options.length === 0;

  function showError(message) {
    oauthError.textContent = message;
    oauthError.hidden = false;
  }

  function closeWith(value) {
    location.href = 'pebblejs://close#' + encodeURIComponent(JSON.stringify(value));
  }

  document.getElementById('connect').addEventListener('click', function () {
    var token = tokenInput.value.trim();
    if (!token) {
      showError('Paste the Resideo refresh token first.');
      return;
    }
    tokenInput.value = '';
    closeWith({ refreshToken: token });
  });

  document.getElementById('save').addEventListener('click', function () {
    var selected = JSON.parse(thermostat.value);
    closeWith({ deviceId: selected.deviceId, locationId: selected.locationId });
  });

  document.getElementById('disconnect').addEventListener('click', function () {
    closeWith({ disconnect: true });
  });

  document.getElementById('clearBrowser').addEventListener('click', function () {
    tokenInput.value = '';
    showError('Cleared the token from this page.');
  });
}());
