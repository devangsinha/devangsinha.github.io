(function () {
  'use strict';

  var PENDING_KEY = 'resideo.pending';
  var query = new URLSearchParams(location.search);
  var fragment = new URLSearchParams(location.hash.slice(1));
  var existing = {};
  try { existing = JSON.parse(fragment.get('data') || '{}'); } catch (_) {}

  var code = query.get('code');
  var returnedState = query.get('state');
  var oauthFailure = query.get('error_description') || query.get('error');

  // OAuth codes, errors, state, and configuration metadata must not remain in
  // browser history after this page has read them.
  if (location.search || location.hash) {
    history.replaceState(null, document.title, location.pathname);
  }

  var clientId = document.getElementById('clientId');
  var clientSecret = document.getElementById('clientSecret');
  var redirectUri = document.getElementById('redirectUri');
  var thermostat = document.getElementById('thermostat');
  var deviceSection = document.getElementById('deviceSection');
  var oauthError = document.getElementById('oauthError');

  clientId.value = existing.clientId || '';
  redirectUri.value = location.origin + location.pathname;

  // Remove pending credentials left by the older persistent-storage version.
  localStorage.removeItem(PENDING_KEY);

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

  function clearPending() {
    sessionStorage.removeItem(PENDING_KEY);
    localStorage.removeItem(PENDING_KEY);
    clientSecret.value = '';
  }

  function readPending() {
    try { return JSON.parse(sessionStorage.getItem(PENDING_KEY) || '{}'); }
    catch (_) { return {}; }
  }

  function closeWith(value) {
    location.href = 'pebblejs://close#' + encodeURIComponent(JSON.stringify(value));
  }

  function randomState() {
    var values = new Uint32Array(4);
    crypto.getRandomValues(values);
    return Array.prototype.map.call(values, function (value) { return value.toString(16); }).join('');
  }

  if (oauthFailure) {
    clearPending();
    showError(oauthFailure);
  } else if (code) {
    var pending = readPending();
    if (!pending.state || !returnedState || pending.state !== returnedState) {
      clearPending();
      showError('OAuth state mismatch. Temporary credentials were cleared; start the connection again.');
    } else {
      sessionStorage.removeItem(PENDING_KEY);
      closeWith({
        clientId: pending.clientId,
        clientSecret: pending.clientSecret,
        redirectUri: pending.redirectUri,
        authorizationCode: code
      });
      return;
    }
  } else if (returnedState) {
    clearPending();
    showError('OAuth returned without an authorization code. Temporary credentials were cleared.');
  }

  document.getElementById('connect').addEventListener('click', function () {
    if (!clientId.value.trim() || !clientSecret.value || !redirectUri.value.trim()) {
      showError('Consumer Key, Consumer Secret, and callback URL are required.');
      return;
    }
    var pending = {
      clientId: clientId.value.trim(),
      clientSecret: clientSecret.value,
      redirectUri: redirectUri.value,
      state: randomState()
    };
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
    clientSecret.value = '';
    location.href = 'https://api.honeywellhome.com/oauth2/authorize?' + new URLSearchParams({
      response_type: 'code',
      client_id: pending.clientId,
      redirect_uri: pending.redirectUri,
      state: pending.state
    }).toString();
  });

  document.getElementById('save').addEventListener('click', function () {
    var selected = JSON.parse(thermostat.value);
    clearPending();
    closeWith({ deviceId: selected.deviceId, locationId: selected.locationId });
  });

  document.getElementById('disconnect').addEventListener('click', function () {
    clearPending();
    closeWith({ disconnect: true });
  });

  document.getElementById('clearBrowser').addEventListener('click', function () {
    clearPending();
    showError('Temporary browser credentials cleared.');
  });
}());
