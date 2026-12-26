window.FL = window.FL || {};

(function () {
  var AIRPORTS = window.FL.AIRPORTS;
  var AIRPORT_MAP = window.FL.AIRPORT_MAP;
  var AIRCRAFT_TYPES = window.FL.AIRCRAFT_TYPES;
  var AIRCRAFT_MAP = window.FL.AIRCRAFT_MAP;
  var CURRENCIES = window.FL.CURRENCIES;
  var LIVERY_PATTERNS = window.FL.LIVERY_PATTERNS;
  var FEATURED_HUBS = window.FL.FEATURED_HUBS;
  var H = window.FL.SimHelpers;
  var t = window.FL.t;
  var fmtMoney = window.FL.fmtMoney;
  var fmtCompactMoney = window.FL.fmtCompactMoney;
  var fmtNum = window.FL.fmtNum;
  var fmtHours = window.FL.fmtHours;
  var fmtDist = window.FL.fmtDist;
  var fmtDate = window.FL.fmtDate;

  function svg(paths, size) {
    var s = size || 15;
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }
  var ICONS = {
    routes: svg('<circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="6" r="2.5"/><path d="M7.5 16.5C11 14 13 10 16.5 7.5"/>', 16),
    fleet: svg('<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 4-2.5 2.5-2.5-.5L3 15l4 2 2 4 1-1-.5-2.5L12 15l4 6 1.2-.7c.4-.2.7-.6.6-1.1z"/>', 16),
    gantt: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="6" y1="13" x2="13" y2="13"/><line x1="10" y1="17" x2="18" y2="17"/>', 16),
    market: svg('<path d="M3 12l2-7h14l2 7"/><path d="M5 12v7h14v-7"/><line x1="9" y1="19" x2="9" y2="15"/><line x1="15" y1="19" x2="15" y2="15"/>', 16),
    finance: svg('<line x1="4" y1="20" x2="20" y2="20"/><rect x="5" y="12" width="3" height="8"/><rect x="10.5" y="6" width="3" height="14"/><rect x="16" y="10" width="3" height="10"/>', 16),
    brand: svg('<path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/>', 16),
    bell: svg('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>', 14),
    save: svg('<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/>', 14),
    reset: svg('<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>', 14),
    sun: svg('<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="4.9" y1="4.9" x2="7.1" y2="7.1"/><line x1="16.9" y1="16.9" x2="19.1" y2="19.1"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/>', 13),
    moon: svg('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>', 13),
    skip: svg('<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>', 12),
    pause: svg('<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>', 11),
    close: svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', 13),
    plus: svg('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>', 14),
    minus: svg('<line x1="5" y1="12" x2="19" y2="12"/>', 14),
    target: svg('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/>', 14),
    pen: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>', 13),
    warn: svg('<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>', 13),
    wrench: svg('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>', 11),
    chart: svg('<line x1="3" y1="20" x2="21" y2="20"/><path d="M6 16V10"/><path d="M12 16V6"/><path d="M18 16v-3"/>', 12),
    board: svg('<rect x="2" y="4" width="20" height="16" rx="2"/><line x1="2" y1="9" x2="22" y2="9"/><line x1="6" y1="13" x2="10" y2="13"/><line x1="13" y1="13" x2="18" y2="13"/><line x1="6" y1="16.5" x2="11" y2="16.5"/><line x1="14" y1="16.5" x2="18" y2="16.5"/>', 13),
    volOn: svg('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>', 14),
    volOff: svg('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>', 14),
    award: svg('<circle cx="12" cy="8" r="5"/><path d="M8.5 13L7 22l5-3 5 3-1.5-9"/>', 13),
    ops: svg('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>', 16),
    planeLogo: svg('<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.2-1.1.6L3 8l6 4-2.5 2.5-2.5-.5L3 15l4 2 2 4 1-1-.5-2.5L12 15l4 6 1.2-.7c.4-.2.7-.6.6-1.1z"/>', 20)
  };

  function esc(str) { return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function searchAirports(query, limit) {
    var q = (query || '').trim().toLowerCase(), maxN = limit || 14;
    if (!q) return window.FL.TOP_HUBS.slice(0, limit || 12);
    var scored = [];
    for (var i = 0; i < AIRPORTS.length; i++) {
      var a = AIRPORTS[i];
      var code = a.code.toLowerCase();
      var country = (a.country || '').toLowerCase();
      var city = (a.city || '').toLowerCase();
      var name = (a.name || '').toLowerCase();
      var rank = -1;
      if (code === q) rank = 0;
      else if (q.length === 2 && country === q) rank = 1;
      else if (city.indexOf(q) === 0) rank = 2;
      else if (code.indexOf(q) === 0) rank = 3;
      else if (city.indexOf(q) !== -1 || name.indexOf(q) !== -1) rank = 4;
      if (rank !== -1) scored.push({ ap: a, rank: rank });
    }
    scored.sort(function (x, y) {
      if (x.rank !== y.rank) return x.rank - y.rank;
      var ax = x.ap.annualPaxM || 0, ay = y.ap.annualPaxM || 0;
      if (ax !== ay) return ay - ax;
      return (y.ap.pop || 0) - (x.ap.pop || 0);
    });
    return scored.slice(0, maxN).map(function (item) { return item.ap; });
  }

  function attachAirportPicker(inputEl, listEl, onPick) {
    if (!inputEl || !listEl) return;
    function renderList() {
      var matches = searchAirports(inputEl.value, 14);
      listEl.innerHTML = matches.map(function (ap) {
        return '<div class="ap-opt" data-code="' + ap.code + '"><div><b class="mono">' + ap.code + '</b> ' + esc(ap.city) + ' <span class="muted">(' + ap.country + ')</span></div><small>' + esc(ap.name.slice(0, 34)) + ' · ' + ap.runwayM + 'm</small></div>';
      }).join('') || '<div class="ap-empty">—</div>';
      listEl.classList.remove('hidden');
      listEl.querySelectorAll('.ap-opt').forEach(function (row) {
        row.onmousedown = function (e) {
          e.preventDefault();
          var code = row.getAttribute('data-code');
          inputEl.value = code + ' — ' + (AIRPORT_MAP[code] ? AIRPORT_MAP[code].city : code);
          listEl.classList.add('hidden');
          onPick(code);
        };
      });
    }
    inputEl.onfocus = function () { inputEl.select(); renderList(); };
    inputEl.oninput = renderList;
    inputEl.onblur = function () { setTimeout(function () { listEl.classList.add('hidden'); }, 140); };
  }

  function renderLiverySVG(livery, iata) {
    var isLight = window.FL.getTheme() === 'light';
    var p = livery.primary || '#1d4f91', s = livery.secondary || '#94a3b8', pat = livery.pattern || 'wave';
    var deco = pat === 'stripe'
      ? '<rect x="52" y="42" width="180" height="5.5" fill="' + p + '"/><rect x="52" y="47.5" width="180" height="2.5" fill="' + s + '"/>'
      : (pat === 'wave' ? '<path d="M 48 50 Q 120 30 190 48 T 255 34 L 255 56 L 48 56 Z" fill="' + p + '" opacity="0.92"/><path d="M 48 52 Q 125 38 195 52 L 255 42" stroke="' + s + '" stroke-width="2" fill="none"/>'
        : (pat === 'chevron' ? '<polygon points="215,52 252,14 268,14 238,52" fill="' + p + '"/><polygon points="196,52 214,34 224,34 210,52" fill="' + s + '"/>'
          : '<rect x="44" y="51" width="190" height="3" fill="' + p + '"/>'));
    var gridStroke = isLight ? 'rgba(29,79,145,0.08)' : 'rgba(148,163,184,0.08)';
    return '<svg viewBox="0 0 300 88" class="livery-svg" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><linearGradient id="fuseG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + (isLight ? '#fff' : '#e2e8f0') + '"/><stop offset="100%" stop-color="' + (isLight ? '#d8e0e8' : '#b4c0cd') + '"/></linearGradient>' +
      '<pattern id="bpGrid" width="15" height="15" patternUnits="userSpaceOnUse"><path d="M 15 0 L 0 0 0 15" fill="none" stroke="' + gridStroke + '" stroke-width="0.7"/></pattern></defs>' +
      '<rect width="300" height="88" fill="url(#bpGrid)"/>' +
      '<path d="M 225 34 L 252 10 L 268 10 L 255 40 Z" fill="' + p + '" stroke="#64748b" stroke-width="0.6"/>' +
      '<path d="M 24 47 C 24 37, 46 33, 66 33 L 236 33 C 254 33, 266 40, 268 46 C 266 53, 246 57, 224 57 L 64 57 C 40 57, 24 53, 24 47 Z" fill="url(#fuseG)" stroke="#64748b" stroke-width="0.8"/>' +
      '<clipPath id="fuseClip"><path d="M 24 47 C 24 37, 46 33, 66 33 L 236 33 C 254 33, 266 40, 268 46 C 266 53, 246 57, 224 57 L 64 57 C 40 57, 24 53, 24 47 Z"/></clipPath>' +
      '<g clip-path="url(#fuseClip)">' + deco + '</g>' +
      '<path d="M 38 39 L 48 37 L 48 41 L 35 42 Z" fill="#1e293b"/>' +
      '<line x1="64" y1="41" x2="212" y2="41" stroke="#334155" stroke-width="2.2" stroke-dasharray="2.5,3.5"/>' +
      '<path d="M 122 50 L 166 50 L 182 65 L 146 65 Z" fill="#94a3b8" stroke="#64748b" stroke-width="0.6"/>' +
      '<rect x="132" y="54" width="22" height="10" rx="4" fill="' + p + '"/>' +
      '<text x="247" y="29" fill="#fff" font-size="9.5" font-weight="800" text-anchor="middle" font-family="Consolas, monospace">' + esc(iata) + '</text>' +
      '<text x="8" y="81" fill="' + (isLight ? '#64748b' : '#94a3b8') + '" font-size="8" font-family="Consolas, monospace">SCALE 1:250 · ' + esc(pat.toUpperCase()) + '</text></svg>';
  }

  // Unified Route Profitability Waterfall / Breakdown Chart (used in Planner + Analysis Modal!)
  function drawRouteProfitChart(canvas, data) {
    if (!canvas || !data) return;
    var isLight = window.FL.getTheme() === 'light';
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = canvas.clientWidth || 350;
    var rows = [
      { lbl: t('wfEcoRev'), val: data.ecoRev || 0, type: 'rev' },
      { lbl: t('wfPremRev'), val: data.premRev || 0, type: 'rev' },
      { lbl: t('wfCargoRev'), val: data.cargoRev || 0, type: 'rev' },
      { lbl: t('wfAncRev'), val: data.ancillaryRev !== undefined ? data.ancillaryRev : (data.ancRev || 0), type: 'rev' },
      { lbl: t('wfFuel'), val: -(data.fuelCost || 0), type: 'cost' },
      { lbl: t('wfAirport'), val: -(data.airportCost || 0), type: 'cost' },
      { lbl: t('wfAtc'), val: -(data.atcCost || 0), type: 'cost' }
    ];
    if ((data.deicingCost || 0) > 0) rows.push({ lbl: t('wfDeicing'), val: -(data.deicingCost || 0), type: 'cost' });
    rows.push({ lbl: t('wfCrew'), val: -(data.crewCost || 0), type: 'cost' });
    rows.push({ lbl: t('wfMaint'), val: -(data.maintCost || 0), type: 'cost' });
    rows.push({ lbl: t('wfAmenity'), val: -(data.amenityCost || 0), type: 'cost' });
    rows.push({ lbl: t('wfLease'), val: -(data.leaseAlloc || 0), type: 'cost' });
    if ((data.delayCompCost || 0) > 0) rows.push({ lbl: t('wfDelay'), val: -(data.delayCompCost || 0), type: 'cost' });
    if ((data.curfewCost || 0) > 0) rows.push({ lbl: t('wfCurfew'), val: -(data.curfewCost || 0), type: 'cost' });
    rows.push({ lbl: t('wfNet'), val: data.profit || 0, type: 'net' });

    var rowH = 22, padT = 10, padB = 10, lblW = 138, valW = 64;
    var h = padT + padB + rows.length * rowH;
    canvas.style.height = h + 'px';
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    ctx.fillStyle = isLight ? '#f8fafc' : '#121821';
    ctx.fillRect(0, 0, w, h);

    var maxAbs = 1000;
    rows.forEach(function (r) { maxAbs = Math.max(maxAbs, Math.abs(r.val)); });
    var barArea = Math.max(60, w - lblW - valW - 14);
    var zeroX = lblW + 4;
    var goodCol = isLight ? '#1c7c54' : '#3d9970';
    var badCol = isLight ? '#b83232' : '#c95454';
    var netCol = (data.profit || 0) >= 0 ? (isLight ? '#1d4f91' : '#5b9bd5') : badCol;
    var txtCol = isLight ? '#1e293b' : '#dbe3ec';
    var mutedCol = isLight ? '#64748b' : '#8b98a8';
    var divCol = isLight ? '#e2e8f0' : '#263040';

    rows.forEach(function (r, idx) {
      var y = padT + idx * rowH;
      if (r.type === 'net') {
        ctx.strokeStyle = isLight ? '#94a3b8' : '#4b5a6e';
        ctx.beginPath(); ctx.moveTo(6, y - 2); ctx.lineTo(w - 6, y - 2); ctx.stroke();
      } else if (idx === 4) {
        ctx.strokeStyle = divCol;
        ctx.beginPath(); ctx.moveTo(6, y - 1); ctx.lineTo(w - 6, y - 1); ctx.stroke();
      }
      ctx.font = (r.type === 'net' ? '700 ' : '500 ') + '10.5px "Segoe UI", sans-serif';
      ctx.fillStyle = r.type === 'net' ? txtCol : mutedCol;
      ctx.textAlign = 'left';
      ctx.fillText(r.lbl, 8, y + 14);

      var bw = Math.max(r.val === 0 ? 0 : 2, (Math.abs(r.val) / maxAbs) * barArea);
      ctx.fillStyle = r.type === 'net' ? netCol : (r.type === 'rev' ? goodCol : badCol);
      ctx.fillRect(zeroX, y + 5, bw, 11);

      ctx.font = (r.type === 'net' ? '700 ' : '600 ') + '10.2px Consolas, monospace';
      ctx.fillStyle = r.type === 'net' ? netCol : (r.val >= 0 ? goodCol : badCol);
      ctx.textAlign = 'right';
      ctx.fillText((r.val > 0 ? '+' : '') + fmtCompactMoney(r.val), w - 8, y + 14);
    });
  }

  function formatCoords(lat, lon) {
    return Math.abs(lat).toFixed(2) + '°' + (lat >= 0 ? 'N' : 'S') + '  ' + Math.abs(lon).toFixed(2) + '°' + (lon >= 0 ? 'E' : 'W');
  }

  function UI(sim, map) {
    this.sim = sim; this.map = map;
    this.activeTab = 'routes'; this.drawerOpen = true;
    this.marketTab = 'lease'; this.marketCat = 'all'; this.marketMfr = 'all'; this.marketSearch = ''; this.ganttMode = 'daily';
    this.marketEngines = {}; this.marketOrderQty = {}; this.oppScope = 'hub';
    this.alertsOpen = false; this.autoOpenPlannerOnDraw = false;
    this.routeBuilder = { open: false, from: 'IST', to: 'LHR', testTypeId: 'a320neo', testFreq: 1 };
    this.inspectedAirport = null; this.trackedFlightId = null; this.lastCrisisAlertId = null;
    this.previewModel = 'a320neo';
    this.finChartMode = 'fin';
    this.toastTimer = null; this.cursorText = '41.28°N  28.73°E';
    this.modalClosable = true;

    this.elTopHud = document.getElementById('top-hud');
    this.elRail = document.getElementById('nav-rail');
    this.elDrawer = document.getElementById('side-drawer');
    this.elDrawerBody = document.getElementById('drawer-body');
    this.elDrawerTitle = document.getElementById('drawer-title');
    this.elDrawerClose = document.getElementById('drawer-close');
    this.elMapControls = document.getElementById('map-controls');
    this.elMapLegend = document.getElementById('map-legend');
    this.elAirportCard = document.getElementById('airport-card');
    this.elFlightCard = document.getElementById('flight-card');
    this.elQuickStart = document.getElementById('quickstart-banner');
    this.elTicker = document.getElementById('news-ticker');
    this.elToast = document.getElementById('toast-box');
    this.elWizard = document.getElementById('wizard-modal');
    this.elModal = document.getElementById('generic-modal');
    this.elAlerts = document.getElementById('alerts-popover');
    this.elDrawBanner = document.getElementById('draw-banner');
    if (!this.elDrawBanner) {
      this.elDrawBanner = document.createElement('div');
      this.elDrawBanner.id = 'draw-banner';
      this.elDrawBanner.className = 'draw-banner hidden';
      document.getElementById('workspace').appendChild(this.elDrawBanner);
    }
    var selfUi = this;
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && selfUi.elModal && !selfUi.elModal.classList.contains('hidden') && selfUi.modalClosable) {
        selfUi.elModal.classList.add('hidden');
      }
    });
    if (this.elModal) {
      this.elModal.addEventListener('click', function (e) {
        if (e.target === selfUi.elModal && selfUi.modalClosable) {
          selfUi.elModal.classList.add('hidden');
        }
      });
    }
  }

  UI.prototype.toast = function (msg, kind) {
    if (!this.elToast) return;
    this.elToast.textContent = msg;
    this.elToast.className = 'toast show ' + (kind || 'info');
    clearTimeout(this.toastTimer);
    var self = this;
    this.toastTimer = setTimeout(function () { self.elToast.className = 'toast'; }, 3400);
  };

  UI.prototype.updateCoords = function (lat, lon) {
    this.cursorText = formatCoords(lat, lon);
    var el = document.getElementById('map-coords'); if (el) el.textContent = this.cursorText;
  };

  UI.prototype.renderDrawBanner = function () {
    if (!this.elDrawBanner) return;
    var active = this.map.drawMode || this.map.shiftDragging;
    if (!active) { this.elDrawBanner.classList.add('hidden'); return; }
    var msg = this.map.drawOrigin
      ? (this.map.drawOrigin + ' → ' + t('drawModePickDest'))
      : t('drawModeHint');
    var self = this;
    this.elDrawBanner.innerHTML = ICONS.pen + ' <span>' + esc(msg) + '</span> <button class="icon-btn xs" id="db-exit" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">' + ICONS.close + '</button>';
    this.elDrawBanner.classList.remove('hidden');
    var ex = document.getElementById('db-exit');
    if (ex) ex.onclick = function () { self.map.drawMode = false; self.map.drawOrigin = null; self.renderDrawBanner(); self.renderRoutesTab(); self.renderMapOverlays(); };
  };

  UI.prototype.handleDrawnRoute = function (fromCode, toCode) {
    if (this.autoOpenPlannerOnDraw) {
      this.activeTab = 'routes'; this.drawerOpen = true;
      this.routeBuilder.open = true; this.routeBuilder.from = fromCode; this.routeBuilder.to = toCode;
      this.renderRail(); this.renderDrawer();
      return;
    }
    var res = this.sim.openRoute(fromCode, toCode);
    if (res.ok) {
      if (window.FL.Audio) window.FL.Audio.playChime();
      this.toast(t('routeCreated', { from: fromCode, to: toCode }) + ' (-' + fmtCompactMoney(res.launchCost || 0) + ')', 'ok');
      this.map.selectedRouteId = res.route.id;
      this.renderAll();
    } else this.toast(t(res.error || 'routeExists'), 'warn');
  };

  // ===================== WIZARD (with AI Count Selector 0..100) =====================
  UI.prototype.showWizard = function () {
    var self = this, hasSave = this.sim.hasSavedGame();
    var selHub = 'IST', selColor = '#1d4f91', selDiff = 'normal', selAi = 30;
    var curLang = window.FL.getLang(), curTheme = window.FL.getTheme();
    var featBtns = FEATURED_HUBS.map(function (c) {
      var ap = AIRPORT_MAP[c]; if (!ap) return '';
      return '<button type="button" class="chip-btn' + (c === selHub ? ' active' : '') + '" data-hub="' + c + '">' + c + ' · ' + esc(ap.city.split(',')[0]) + '</button>';
    }).join('');
    var palette = ['#1d4f91', '#1c7c54', '#b83232', '#b4690e', '#4b5563', '#0f766e', '#6d28d9', '#9f1239'];
    var colorDots = palette.map(function (c, i) { return '<button type="button" class="color-dot' + (i === 0 ? ' active' : '') + '" data-color="' + c + '" title="' + esc(t('colorSwatchLbl', { c: c })) + '" aria-label="' + esc(t('colorSwatchLbl', { c: c })) + '" style="background:' + c + '"></button>'; }).join('');

    this.elWizard.innerHTML =
      '<div class="wizard-card">' +
        '<div class="wizard-top-switches">' +
          '<div class="seg-switch"><button type="button" class="' + (curTheme === 'light' ? 'active' : '') + '" data-th="light">' + ICONS.sun + ' ' + esc(t('themeLight')) + '</button><button type="button" class="' + (curTheme === 'dark' ? 'active' : '') + '" data-th="dark">' + ICONS.moon + ' ' + esc(t('themeDark')) + '</button></div>' +
          '<div class="seg-switch"><button type="button" class="' + (curLang === 'tr' ? 'active' : '') + '" data-lg="tr">TR</button><button type="button" class="' + (curLang === 'en' ? 'active' : '') + '" data-lg="en">EN</button></div>' +
        '</div>' +
        '<div class="wizard-head"><div class="wizard-logo">' + ICONS.planeLogo + '</div><div><h1>' + esc(t('wizardTitle')) + '</h1><p>' + esc(t('wizardDesc')) + '</p></div></div>' +
        '<div class="wizard-grid"><label class="field"><span>' + esc(t('airlineName')) + '</span><input id="wiz-name" type="text" maxlength="28" value="Anadolu Air" /></label><label class="field"><span>' + esc(t('airlineIata')) + '</span><input id="wiz-iata" type="text" maxlength="2" value="AA" style="text-transform:uppercase" /></label></div>' +
        '<div class="field"><span>' + esc(t('brandColor')) + '</span><div class="color-row">' + colorDots + '</div></div>' +
        '<div class="field"><span>' + esc(t('startingHub')) + '</span><div class="chip-row">' + featBtns + '</div><div class="ap-picker mt-6"><input id="wiz-hub-search" type="text" value="IST — Istanbul" placeholder="' + esc(t('searchAirportPlaceholder')) + '" autocomplete="off"/><div id="wiz-hub-list" class="ap-dropdown hidden"></div></div><div id="wiz-rw-note"></div></div>' +
        '<div class="field"><span>' + esc(t('aiCountLabel')) + ': <b id="wiz-ai-val" class="mono">' + selAi + '</b> / 100</span>' +
          '<input id="wiz-ai-sl" type="range" min="0" max="100" value="' + selAi + '"/>' +
          '<div class="chip-row"><button type="button" class="chip-btn" data-ai="0">' + esc(t('aiOff')) + '</button><button type="button" class="chip-btn" data-ai="15">' + esc(t('aiLow')) + '</button><button type="button" class="chip-btn" data-ai="40">' + esc(t('aiNormal')) + '</button><button type="button" class="chip-btn" data-ai="70">' + esc(t('aiHigh')) + '</button><button type="button" class="chip-btn" data-ai="100">' + esc(t('aiMax')) + '</button></div>' +
        '</div>' +
        '<div class="field"><span>' + esc(t('difficulty')) + '</span><div class="diff-row"><button type="button" class="diff-btn" data-diff="easy">' + esc(t('diffEasy')) + '</button><button type="button" class="diff-btn active" data-diff="normal">' + esc(t('diffNormal')) + '</button><button type="button" class="diff-btn" data-diff="hard">' + esc(t('diffHard')) + '</button></div></div>' +
        '<div class="wizard-actions">' + (hasSave ? '<button type="button" class="btn ghost" id="wiz-continue">' + esc(t('continueSaved')) + '</button>' : '') + '<button type="button" class="btn primary lg" id="wiz-start">' + esc(t('startAirline')) + '</button></div>' +
      '</div>';
    this.elWizard.classList.remove('hidden');

    var rwNoteEl = document.getElementById('wiz-rw-note');
    var startBtn = document.getElementById('wiz-start');
    function updateRunwayNote() {
      var ap = AIRPORT_MAP[selHub];
      if (!ap || !rwNoteEl || !startBtn) return;
      var rw = ap.runwayM || 0;
      if (rw < 1200) {
        rwNoteEl.innerHTML = '<div class="warn-strip mt-6">' + ICONS.warn + ' ' + esc(t('hubRunwayTooShort', { rw: rw })) + '</div>';
        startBtn.disabled = true;
      } else {
        var baseAc = AIRCRAFT_MAP[selDiff === 'hard' ? 'e195e2' : 'a320neo'];
        if (baseAc && baseAc.minRunwayM > rw) {
          var adaptedId = H.pickStarterTypeForRunway(selDiff, rw);
          var adaptedName = AIRCRAFT_MAP[adaptedId] ? AIRCRAFT_MAP[adaptedId].name : adaptedId;
          rwNoteEl.innerHTML = '<div class="info-strip small mt-6">' + ICONS.warn + ' ' + esc(t('hubRunwayWarn', { rw: rw, ac: adaptedName })) + '</div>';
        } else {
          rwNoteEl.innerHTML = '';
        }
        startBtn.disabled = false;
      }
    }

    this.elWizard.querySelectorAll('[data-th]').forEach(function (b) { b.onclick = function () { window.FL.setTheme(b.getAttribute('data-th')); self.showWizard(); }; });
    this.elWizard.querySelectorAll('[data-lg]').forEach(function (b) { b.onclick = function () { window.FL.setLang(b.getAttribute('data-lg')); self.showWizard(); }; });
    var hubSearch = document.getElementById('wiz-hub-search');
    attachAirportPicker(hubSearch, document.getElementById('wiz-hub-list'), function (code) { selHub = code; self.elWizard.querySelectorAll('[data-hub]').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-hub') === code); }); updateRunwayNote(); });
    this.elWizard.querySelectorAll('[data-hub]').forEach(function (btn) { btn.onclick = function () { selHub = btn.getAttribute('data-hub'); hubSearch.value = selHub + ' — ' + (AIRPORT_MAP[selHub] ? AIRPORT_MAP[selHub].city : selHub); self.elWizard.querySelectorAll('[data-hub]').forEach(function (b) { b.classList.remove('active'); }); btn.classList.add('active'); updateRunwayNote(); }; });
    this.elWizard.querySelectorAll('[data-color]').forEach(function (dot) { dot.onclick = function () { selColor = dot.getAttribute('data-color'); self.elWizard.querySelectorAll('[data-color]').forEach(function (d) { d.classList.remove('active'); }); dot.classList.add('active'); }; });
    this.elWizard.querySelectorAll('[data-diff]').forEach(function (btn) { btn.onclick = function () { selDiff = btn.getAttribute('data-diff'); self.elWizard.querySelectorAll('[data-diff]').forEach(function (b) { b.classList.remove('active'); }); btn.classList.add('active'); updateRunwayNote(); }; });
    updateRunwayNote();

    var aiSl = document.getElementById('wiz-ai-sl'), aiVal = document.getElementById('wiz-ai-val');
    aiSl.oninput = function () { selAi = +aiSl.value; aiVal.textContent = selAi; self.elWizard.querySelectorAll('[data-ai]').forEach(function (b) { b.classList.toggle('active', +b.getAttribute('data-ai') === selAi); }); };
    this.elWizard.querySelectorAll('[data-ai]').forEach(function (b) { b.onclick = function () { selAi = +b.getAttribute('data-ai'); aiSl.value = selAi; aiVal.textContent = selAi; self.elWizard.querySelectorAll('[data-ai]').forEach(function (x) { x.classList.remove('active'); }); b.classList.add('active'); }; });

    var bc = document.getElementById('wiz-continue');
    if (bc) bc.onclick = function () { if (self.sim.load()) { self.elWizard.classList.add('hidden'); self.routeBuilder.from = self.sim.state.airline.hubCode; self.routeBuilder.to = self.sim.state.airline.hubCode === 'LHR' ? 'JFK' : 'LHR'; self.map.focusAirport(self.sim.state.airline.hubCode, 2.8); self.renderAll(); } };
    startBtn.onclick = function () {
      self.sim.createNewGame({ name: document.getElementById('wiz-name').value || 'Anadolu Air', iata: document.getElementById('wiz-iata').value || 'AA', color: selColor, hubCode: selHub, difficulty: selDiff, aiCount: selAi });
      self.elWizard.classList.add('hidden');
      self.routeBuilder.from = selHub; self.routeBuilder.to = selHub === 'LHR' ? 'JFK' : 'LHR'; self.routeBuilder.open = false;
      self.map.selectedAirport = selHub; self.map.focusAirport(selHub, 2.8);
      self.activeTab = 'routes'; self.drawerOpen = true; self.renderAll();
    };
  };

  UI.prototype.renderAll = function () {
    if (!this.sim.state) return;
    this.renderTopHud(); this.renderRail(); this.renderDrawer(); this.renderMapOverlays();
    this.renderQuickStart(); this.renderTicker(); this.renderDrawBanner();
    if (this.inspectedAirport) this.renderAirportCard(this.inspectedAirport);
    if (this.sim.state.activeCrisis) this.showCrisisModal();
  };

  UI.prototype.renderTopHud = function () {
    var s = this.sim.state, net = s.lastPL ? s.lastPL.netProfit : 0, netCls = net > 0 ? 'pos' : (net < 0 ? 'neg' : 'muted');
    var alerts = this.sim.computeAlerts(), sp = s.clock.speed, isPaused = s.clock.paused;
    var curLang = window.FL.getLang(), curTheme = window.FL.getTheme();

    this.elTopHud.innerHTML =
      '<div class="hud-left">' +
        '<div class="brand-badge"><span class="brand-dot mono" style="background:' + esc(s.airline.livery.primary) + '">' + esc(s.airline.iata) + '</span>' +
        '<div class="brand-text"><span class="brand-name">' + esc(s.airline.name) + '</span><span class="brand-hub mono">★ ' + s.airline.rating.toFixed(1) + ' · ' + esc(s.airline.hubCode) + '</span></div></div>' +
        '<div class="hud-stat"><span class="lbl">' + esc(t('cash')) + '</span><span class="val mono">' + fmtCompactMoney(s.airline.cash) + '</span></div>' +
        '<div class="hud-stat"><span class="lbl">' + esc(t('dailyNet')) + '</span><span class="val mono ' + netCls + '">' + (net > 0 ? '+' : '') + fmtCompactMoney(net) + '</span></div>' +
        '<div class="hud-stat hide-sm"><span class="lbl">' + esc(t('fleet')) + '/' + esc(t('routes')) + '</span><span class="val mono">' + s.fleet.length + '/' + s.routes.length + '</span></div>' +
        '<div class="hud-stat hide-md"><span class="lbl">' + esc(t('otp')) + '</span><span class="val mono">' + (s.airline.otpPct || 92) + '%</span></div>' +
        '<div class="hud-stat hide-md"><span class="lbl">' + esc(t('fuel')) + '</span><span class="val mono fuel">$' + s.fuelPrice.toFixed(2) + '</span></div>' +
      '</div>' +
      '<div class="hud-right">' +
        '<div class="layer-group">' +
          '<button class="seg-tab' + (this.map.layers.network ? ' active' : '') + '" data-layer="network">' + esc(t('layerNetwork')) + '</button>' +
          '<button class="seg-tab' + (this.map.layers.rivals ? ' active' : '') + '" data-layer="rivals">' + esc(t('layerRivals')) + '</button>' +
          '<button class="seg-tab' + (this.map.layers.demand ? ' active' : '') + '" data-layer="demand">' + esc(t('layerDemand')) + '</button>' +
          '<button class="seg-tab' + (this.map.layers.heatmap ? ' active' : '') + '" data-layer="heatmap">' + esc(t('layerHeatmap')) + '</button>' +
          '<button class="seg-tab' + (this.map.layers.range ? ' active' : '') + '" data-layer="range">' + esc(t('layerRange')) + '</button>' +
          '<button class="seg-tab' + (this.map.layers.weather ? ' active' : '') + '" data-layer="weather">' + esc(t('layerWeather')) + '</button>' +
        '</div>' +
        '<div class="clock-box"><span class="clock-date mono" id="hud-clock-text">' + esc(fmtDate(s.clock)) + '</span>' +
          '<div class="speed-group">' +
            '<button class="spd-btn' + (isPaused ? ' active warn' : '') + '" data-speed="0" title="' + esc(t('pauseBtn')) + '" aria-label="' + esc(t('pauseBtn')) + '">' + ICONS.pause + '</button>' +
            '<button class="spd-btn' + (!isPaused && sp === 1 ? ' active' : '') + '" data-speed="1">1x</button>' +
            '<button class="spd-btn' + (!isPaused && sp === 3 ? ' active' : '') + '" data-speed="3">3x</button>' +
            '<button class="spd-btn' + (!isPaused && sp === 10 ? ' active' : '') + '" data-speed="10">10x</button>' +
            '<button class="spd-btn' + (!isPaused && sp === 30 ? ' active' : '') + '" data-speed="30">30x</button>' +
          '</div>' +
          '<button class="btn xs primary" id="btn-skip-weeks">' + ICONS.skip + ' <span>' + esc(t('skipWeeksBtn')) + '</span></button>' +
        '</div>' +
        '<div class="util-group">' +
          '<div class="seg-switch compact"><button class="' + (curTheme === 'light' ? 'active' : '') + '" data-set-theme="light" title="' + esc(t('themeLight')) + '" aria-label="' + esc(t('themeLight')) + '">' + ICONS.sun + '</button><button class="' + (curTheme === 'dark' ? 'active' : '') + '" data-set-theme="dark" title="' + esc(t('themeDark')) + '" aria-label="' + esc(t('themeDark')) + '">' + ICONS.moon + '</button></div>' +
          '<div class="seg-switch compact"><button class="' + (curLang === 'tr' ? 'active' : '') + '" data-set-lang="tr">TR</button><button class="' + (curLang === 'en' ? 'active' : '') + '" data-set-lang="en">EN</button></div>' +
          '<button class="btn xs ghost" id="btn-fids" title="' + esc(t('fidsBtn')) + '" aria-label="' + esc(t('fidsBtn')) + '">' + ICONS.board + ' <span class="hide-md">' + esc(t('fidsBtn')) + '</span></button>' +
          '<button class="icon-btn" id="btn-sound" title="' + esc(window.FL.Audio && window.FL.Audio.isMuted() ? t('soundOff') : t('soundOn')) + '" aria-label="' + esc(window.FL.Audio && window.FL.Audio.isMuted() ? t('soundOff') : t('soundOn')) + '">' + (window.FL.Audio && window.FL.Audio.isMuted() ? ICONS.volOff : ICONS.volOn) + '</button>' +
          '<button class="icon-btn badge-host" id="btn-alerts" title="' + esc(t('advisorTitle')) + '" aria-label="' + esc(t('advisorTitle')) + '">' + ICONS.bell + (alerts.length ? '<span class="notif-dot">' + alerts.length + '</span>' : '') + '</button>' +
          '<button class="icon-btn" id="btn-save" title="' + esc(t('save')) + '" aria-label="' + esc(t('save')) + '">' + ICONS.save + '</button>' +
          '<button class="icon-btn" id="btn-new" title="' + esc(t('newGame')) + '" aria-label="' + esc(t('newGame')) + '">' + ICONS.reset + '</button>' +
        '</div>' +
      '</div>';

    var self = this;
    this.elTopHud.querySelectorAll('[data-layer]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-layer'); self.map.layers[k] = !self.map.layers[k]; if (k === 'range' && !self.map.layers.range) self.map.rangePreview = null; self.renderTopHud(); self.renderMapOverlays(); }; });
    this.elTopHud.querySelectorAll('[data-speed]').forEach(function (b) { b.onclick = function () { var v = +b.getAttribute('data-speed'); if (v === 0) self.sim.state.clock.paused = true; else { self.sim.state.clock.paused = false; self.sim.state.clock.speed = v; } self.renderTopHud(); self.renderQuickStart(); }; });
    this.elTopHud.querySelectorAll('[data-set-theme]').forEach(function (b) { b.onclick = function () { window.FL.setTheme(b.getAttribute('data-set-theme')); self.renderAll(); }; });
    this.elTopHud.querySelectorAll('[data-set-lang]').forEach(function (b) { b.onclick = function () { window.FL.setLang(b.getAttribute('data-set-lang')); self.renderAll(); }; });
    document.getElementById('btn-skip-weeks').onclick = function () { self.openWeeklySkipModal(); };
    document.getElementById('btn-fids').onclick = function () { self.openFidsModal(); };
    document.getElementById('btn-sound').onclick = function () { if (window.FL.Audio) window.FL.Audio.toggleMute(); self.renderTopHud(); };
    document.getElementById('btn-alerts').onclick = function () { self.toggleAlertsPopover(); };
    document.getElementById('btn-save').onclick = function () { self.sim.save(); self.toast(t('savedToast'), 'ok'); };
    document.getElementById('btn-new').onclick = function () { if (confirm(t('resetConfirm'))) self.showWizard(); };
  };

  UI.prototype.updateClockTextOnly = function () { var el = document.getElementById('hud-clock-text'); if (el && this.sim.state) el.textContent = fmtDate(this.sim.state.clock); };

  UI.prototype.renderMapOverlays = function () {
    var self = this, ms = this.map.mapStyle;
    this.elMapControls.innerHTML =
      '<div class="mc-style-bar">' +
        '<div class="seg-switch compact">' +
          '<button class="' + (ms === 'voyager' ? 'active' : '') + '" data-ms="voyager">' + esc(t('styleVoyager')) + '</button>' +
          '<button class="' + (ms === 'atlas' ? 'active' : '') + '" data-ms="atlas">' + esc(t('styleAtlas')) + '</button>' +
          '<button class="' + (ms === 'vector' ? 'active' : '') + '" data-ms="vector">' + esc(t('styleVector')) + '</button>' +
        '</div>' +
        '<button class="chip-btn' + (this.map.showAllAirports ? ' active' : '') + '" id="mc-all-ap">' + esc(t('allAirports')) + '</button>' +
        '<button class="btn xs ' + (this.map.drawMode ? 'primary' : 'ghost') + '" id="mc-draw">' + ICONS.pen + ' ' + esc(t('drawRouteBtn')) + '</button>' +
      '</div>' +
      '<div class="mc-btns">' +
        '<button class="mc-btn" id="mc-zin" title="' + esc(t('zoomIn')) + '" aria-label="' + esc(t('zoomIn')) + '">' + ICONS.plus + '</button>' +
        '<button class="mc-btn" id="mc-zout" title="' + esc(t('zoomOut')) + '" aria-label="' + esc(t('zoomOut')) + '">' + ICONS.minus + '</button>' +
        '<button class="mc-btn" id="mc-zfit" title="' + esc(t('zoomReset')) + '" aria-label="' + esc(t('zoomReset')) + '">' + ICONS.target + '</button>' +
      '</div>' +
      '<div class="mc-coords mono" id="map-coords">' + esc(this.cursorText) + '</div>';

    this.elMapControls.querySelectorAll('[data-ms]').forEach(function (b) { b.onclick = function () { self.map.mapStyle = b.getAttribute('data-ms'); self.renderMapOverlays(); }; });
    document.getElementById('mc-all-ap').onclick = function () { self.map.showAllAirports = !self.map.showAllAirports; self.renderMapOverlays(); };
    document.getElementById('mc-draw').onclick = function () { self.map.drawMode = !self.map.drawMode; self.map.drawOrigin = null; self.renderDrawBanner(); self.renderMapOverlays(); if (self.activeTab === 'routes') self.renderRoutesTab(); };
    document.getElementById('mc-zin').onclick = function () { self.map.zoomIn(); };
    document.getElementById('mc-zout').onclick = function () { self.map.zoomOut(); };
    document.getElementById('mc-zfit').onclick = function () { self.map.resetView(); };

    var items = [];
    items.push('<span class="lg-item"><i class="lg-dot ap-high"></i>' + esc(t('legendApHigh')) + '</span>');
    items.push('<span class="lg-item"><i class="lg-dot ap-mid"></i>' + esc(t('legendApMid')) + '</span>');
    items.push('<span class="lg-item"><i class="lg-dot ap-low"></i>' + esc(t('legendApLow')) + '</span>');
    if (this.map.layers.network || this.map.layers.heatmap) {
      items.push('<span class="lg-sep"></span>');
      items.push('<span class="lg-item"><i class="lg-line good"></i>' + esc(t('legendStrong')) + '</span>');
      items.push('<span class="lg-item"><i class="lg-line mid"></i>' + esc(t('legendMid')) + '</span>');
      items.push('<span class="lg-item"><i class="lg-line weak"></i>' + esc(t('legendWeak')) + '</span>');
      items.push('<span class="lg-item"><i class="lg-line loss"></i>' + esc(t('legendLoss')) + '</span>');
    }
    if (this.map.layers.rivals) items.push('<span class="lg-item"><i class="lg-line rival"></i>' + esc(t('legendRival')) + '</span>');
    if (this.map.layers.demand) items.push('<span class="lg-item"><i class="lg-line weak"></i>' + esc(t('legendOpportunity')) + '</span>');
    this.elMapLegend.innerHTML = items.join('');
    this.elMapLegend.classList.toggle('hidden', !items.length || !!this.inspectedAirport || !!this.trackedFlightId);
  };

  UI.prototype.toggleAlertsPopover = function () {
    this.alertsOpen = !this.alertsOpen;
    if (!this.alertsOpen) { this.elAlerts.classList.add('hidden'); return; }
    var alerts = this.sim.computeAlerts(), self = this;
    this.elAlerts.innerHTML = '<div class="pop-head"><b>' + esc(t('advisorTitle')) + '</b><button class="icon-btn xs" id="al-x" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">' + ICONS.close + '</button></div>' +
      (alerts.length ? alerts.map(function (a) { var p = Object.assign({}, a.params); if (p.cause) p.cause = t(p.cause); return '<div class="al-item ' + a.kind + '" data-go="' + a.tab + '">' + esc(t(a.key, p)) + '</div>'; }).join('') : '<div class="muted small">' + esc(t('noAlerts')) + '</div>');
    this.elAlerts.classList.remove('hidden');
    document.getElementById('al-x').onclick = function () { self.alertsOpen = false; self.elAlerts.classList.add('hidden'); };
    this.elAlerts.querySelectorAll('[data-go]').forEach(function (el) { el.onclick = function () { self.activeTab = el.getAttribute('data-go'); self.drawerOpen = true; self.alertsOpen = false; self.elAlerts.classList.add('hidden'); self.renderRail(); self.renderDrawer(); }; });
  };

  UI.prototype.renderRail = function () {
    var items = [{ id: 'routes', icon: ICONS.routes, label: t('navRoutes') }, { id: 'fleet', icon: ICONS.fleet, label: t('navFleet') }, { id: 'ops', icon: ICONS.ops, label: t('navOps') }, { id: 'gantt', icon: ICONS.gantt, label: t('navGantt') }, { id: 'market', icon: ICONS.market, label: t('navMarket') }, { id: 'finance', icon: ICONS.finance, label: t('navFinance') }, { id: 'brand', icon: ICONS.brand, label: t('navBrand') }];
    this.elRail.innerHTML = items.map(function (it) { return '<button class="rail-btn' + (this.drawerOpen && this.activeTab === it.id ? ' active' : '') + '" data-tab="' + it.id + '"><span class="rail-ic">' + it.icon + '</span><span class="rail-lbl">' + esc(it.label) + '</span></button>'; }, this).join('');
    var self = this;
    this.elRail.querySelectorAll('[data-tab]').forEach(function (btn) { btn.onclick = function () { var tab = btn.getAttribute('data-tab'); if (self.activeTab === tab && self.drawerOpen) self.drawerOpen = false; else { self.activeTab = tab; self.drawerOpen = true; } self.map.rangePreview = null; self.map.routePreviewPair = null; self.renderRail(); self.renderDrawer(); }; });
  };

  UI.prototype.renderDrawer = function () {
    this.elDrawer.classList.toggle('collapsed', !this.drawerOpen);
    this.elDrawer.classList.toggle('wide', this.activeTab === 'gantt');
    if (!this.drawerOpen) return;
    var titles = { routes: t('activeRoutes'), fleet: t('myFleet'), ops: t('opsTitle'), gantt: t('ganttTitle'), market: t('marketTitle'), finance: t('financeTitle'), brand: t('brandTitle') };
    this.elDrawerTitle.textContent = titles[this.activeTab] || '';
    this.elDrawerClose.innerHTML = ICONS.close;
    this.elDrawerClose.title = t('close');
    this.elDrawerClose.setAttribute('aria-label', t('close'));
    var self = this;
    this.elDrawerClose.onclick = function () { self.drawerOpen = false; self.renderRail(); self.renderDrawer(); };
    if (this.activeTab === 'routes') this.renderRoutesTab();
    else if (this.activeTab === 'fleet') this.renderFleetTab();
    else if (this.activeTab === 'ops') this.renderOpsTab();
    else if (this.activeTab === 'gantt') this.renderGanttTab();
    else if (this.activeTab === 'market') this.renderMarketTab();
    else if (this.activeTab === 'finance') this.renderFinanceTab();
    else if (this.activeTab === 'brand') this.renderBrandTab();
  };

  // ===================== ROUTES TAB + DRAW + OPPORTUNITY SCANNER + WATERFALL CHART =====================
  UI.prototype.renderRoutesTab = function () {
    var s = this.sim.state, self = this;
    var html =
      '<div class="rb-btn-pair">' +
        '<button class="btn ' + (this.map.drawMode ? 'ok' : 'primary') + '" id="btn-draw-mode">' + ICONS.pen + ' ' + esc(t('drawRouteBtn')) + '</button>' +
        '<button class="btn ghost" id="btn-toggle-rb">' + (this.routeBuilder.open ? '− ' + esc(t('close')) : '+ ' + esc(t('openNewRoute'))) + '</button>' +
      '</div>' +
      '<div class="bulk-bar">' +
        '<button class="btn xs primary" id="btn-opp-scanner">' + ICONS.target + ' ' + esc(t('oppScannerBtn')) + '</button>' +
        (s.routes.length ? '<button class="btn xs ghost" id="btn-bulk-opt-fares">' + ICONS.chart + ' ' + esc(t('bulkOptFaresBtn')) + '</button>' : '') +
      '</div>' +
      '<label class="toggle-row small muted"><input type="checkbox" id="chk-auto-plan"' + (this.autoOpenPlannerOnDraw ? ' checked' : '') + '/><span>' + esc(t('autoOpenPlanner')) + '</span></label>';

    if (this.routeBuilder.open) html += this.buildRoutePlannerHTML();
    else this.map.routePreviewPair = null;

    if (!s.routes.length) {
      html += '<div class="empty-state">' + esc(t('noRoutes')) + '</div>';
    } else {
      s.routes.forEach(function (r) {
        var st = r.lastDayStats || {}, cap = self.sim.getRouteCapacity(r.id);
        var fromAp = AIRPORT_MAP[r.from], toAp = AIRPORT_MAP[r.to], lf = st.loadFactor || 0;
        var lfCls = lf >= 75 ? 'good' : (lf >= 50 ? 'mid' : 'low'), diag = self.sim.diagnoseRoute(r);
        var hasWar = self.sim.getRivalsOnPair(r.from, r.to).some(function (x) { return !!x.priceWar; });
        var isCargoOnly = !!(st.isCargoOnly || cap.isCargoOnly);

        html += '<div class="card route-card' + (self.map.selectedRouteId === r.id ? ' selected' : '') + '" data-rid="' + r.id + '">' +
          '<div class="card-head"><div><div class="route-title"><span class="mono">' + r.from + '</span> <span class="arrow">↔</span> <span class="mono">' + r.to + '</span>' + (isCargoOnly ? ' <span class="tag cargo">' + esc(t('cargoOnlyRoute')) + '</span>' : '') + (hasWar ? ' <span class="tag low">' + esc(t('priceWarBadge')) + '</span>' : '') + '</div>' +
          '<div class="sub">' + esc(fromAp.city) + ' – ' + esc(toAp.city) + ' · ' + fmtDist(r.distKm) + ' · BE ' + (st.breakEvenLF || 0) + '%</div></div>' +
          '<div class="right-col"><div class="profit-badge mono ' + ((st.profit || 0) >= 0 ? 'pos' : 'neg') + '">' + fmtCompactMoney(st.profit || 0) + '<small>' + esc(t('perDayShort')) + '</small></div>' +
          '<div class="sub">' + cap.freq + ' ' + esc(t('freqPerDay')) + '</div></div></div>';
        if (cap.freq === 0) html += '<div class="warn-strip">' + ICONS.warn + ' ' + esc(t('unassignedWarn')) + '</div>';
        else if (isCargoOnly) html += '<div class="lf-row"><span>' + esc(t('cargoPayloadLbl')) + ': <b class="mono">' + (st.cargoTonCarried || 0) + ' / ' + (st.cargoTonCap || cap.cargoTonCap || 0) + 't (' + lf + '%)</b></span><span class="tag cargo">' + esc(t('freighterBadge')) + '</span></div><div class="bar-track"><div class="bar-fill ' + lfCls + '" style="width:' + Math.min(100, lf) + '%"></div></div>';
        else html += '<div class="lf-row"><span>' + esc(t('loadFactor')) + ': <b class="mono">' + lf + '%</b></span><span class="pax-pills"><span class="tag blue">' + esc(t('segBiz')) + ' ' + (st.bizSegPax || 0) + '</span><span class="tag amber">' + esc(t('segTour')) + ' ' + (st.tourSegPax || 0) + '</span>' + (st.connectPax > 0 ? '<span class="tag green">' + esc(t('segTrans')) + ' ' + st.connectPax + '</span>' : '') + ((st.cargoTonCarried || 0) > 10 ? '<span class="tag cargo">' + esc(t('mixedCargoBadge')) + ' ' + st.cargoTonCarried + 't</span>' : '') + '</span></div><div class="bar-track"><div class="bar-fill ' + lfCls + '" style="width:' + Math.min(100, lf) + '%"></div></div>';
        if (diag.length) html += '<div class="diag-row">' + diag.map(function (k) { return '<span class="tag low">' + esc(t(k)) + '</span>'; }).join('') + '</div>';
        html += '<div class="card-foot">' +
          '<button class="btn xs ghost" data-edit-fare="' + r.id + '">' + esc(t('pricing')) + '</button>' +
          '<button class="btn xs ghost" data-analyze="' + r.id + '">' + ICONS.chart + ' ' + esc(t('profitAnalysisBtn')) + '</button>' +
          '<button class="btn xs ok" data-quick-assign="' + r.id + '">' + esc(t('assignFromRoute')) + '</button>' +
          '<button class="btn xs danger-ghost ml-auto" data-close-route="' + r.id + '" title="' + esc(t('closeRoute')) + '" aria-label="' + esc(t('closeRoute')) + '">' + ICONS.close + '</button>' +
        '</div></div>';
      });
    }

    this.elDrawerBody.innerHTML = html;
    document.getElementById('btn-draw-mode').onclick = function () { self.map.drawMode = !self.map.drawMode; self.map.drawOrigin = null; self.renderDrawBanner(); self.renderRoutesTab(); self.renderMapOverlays(); };
    document.getElementById('btn-toggle-rb').onclick = function () { self.routeBuilder.open = !self.routeBuilder.open; self.renderRoutesTab(); };
    document.getElementById('btn-opp-scanner').onclick = function () { self.openOpportunityScannerModal(); };
    var bOpt = document.getElementById('btn-bulk-opt-fares');
    if (bOpt) bOpt.onclick = function () {
      var res = self.sim.autoOptimizeAllFares();
      if (res && res.ok) { self.toast(t('bulkOptFaresDone', { n: res.count }), 'ok'); self.renderAll(); }
    };
    document.getElementById('chk-auto-plan').onchange = function (e) { self.autoOpenPlannerOnDraw = e.target.checked; };
    if (this.routeBuilder.open) { this.bindRoutePlannerEvents(); this.drawPlannerChart(); }

    this.elDrawerBody.querySelectorAll('[data-edit-fare]').forEach(function (b) { b.onclick = function () { self.openFareModal(b.getAttribute('data-edit-fare')); }; });
    this.elDrawerBody.querySelectorAll('[data-analyze]').forEach(function (b) { b.onclick = function () { self.openRouteAnalysisModal(b.getAttribute('data-analyze')); }; });
    this.elDrawerBody.querySelectorAll('[data-quick-assign]').forEach(function (b) {
      b.onclick = function () {
        var rid = b.getAttribute('data-quick-assign'), route = self.sim.getRoute(rid);
        var cand = s.fleet.find(function (ac) { return self.sim.canAssignAircraftToRoute(ac, route).ok; });
        if (!cand) { self.toast(t('noFreeAircraft'), 'warn'); return; }
        self.requestAssignAircraft(cand.id, rid, {});
      };
    });
    this.elDrawerBody.querySelectorAll('[data-close-route]').forEach(function (b) { b.onclick = function () { var rem = self.sim.closeRoute(b.getAttribute('data-close-route')); if (rem) { self.toast(t('routeClosed', { from: rem.from, to: rem.to }), 'info'); self.renderAll(); } }; });
  };

  // ===================== ROUTE OPPORTUNITY SCANNER MODAL =====================
  UI.prototype.openOpportunityScannerModal = function () {
    var self = this;
    function render() {
      var scope = self.oppScope || 'hub';
      var list = self.sim.scanOpportunities({ scope: scope, limit: 15 }) || [];
      var rowsHtml = list.length ? list.map(function (o) {
        var demStr = o.isCargo ? ((o.cargoDemandTon || 0) + 't') : fmtNum(o.demand || 0);
        return '<tr class="opp-row">' +
          '<td><b class="mono">' + o.from + ' ↔ ' + o.to + '</b><div class="sub">' + esc(o.fromCity || '') + ' – ' + esc(o.toCity || '') + '</div></td>' +
          '<td class="mono">' + fmtDist(o.distKm) + '</td>' +
          '<td class="mono">' + demStr + (o.isCargo ? ' <span class="tag cargo">' + esc(t('catCargo')) + '</span>' : '') + '</td>' +
          '<td class="mono">' + (o.rivalsCount || 0) + '</td>' +
          '<td class="mono">' + fmtCompactMoney(o.launchCost || 0) + '</td>' +
          '<td>' + esc((o.bestTypeName || '').replace('Airbus ', '').replace('Boeing ', '')) + '</td>' +
          '<td class="mono ' + ((o.expected || 0) >= 0 ? 'pos' : 'neg') + '"><b>' + ((o.expected || 0) >= 0 ? '+' : '') + fmtCompactMoney(o.expected || 0) + '</b></td>' +
          '<td><button class="btn xs ok" data-opp-open="' + o.from + '|' + o.to + '">' + esc(t('oppOpenBtn')) + '</button></td>' +
        '</tr>';
      }).join('') : '<tr><td colspan="8" class="muted" style="text-align:center;padding:18px">' + esc(t('oppNoMatches')) + '</td></tr>';

      self.elModal.innerHTML =
        '<div class="modal-card opp-modal">' +
          '<div class="modal-head"><h3>' + ICONS.target + ' ' + esc(t('oppScannerTitle')) + '</h3><button class="icon-btn" id="mod-x" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">' + ICONS.close + '</button></div>' +
          '<p class="muted small">' + esc(t('oppScannerDesc')) + '</p>' +
          '<div class="chip-row">' +
            '<button type="button" class="chip-btn' + (scope === 'hub' ? ' active' : '') + '" data-opp-sc="hub">' + esc(t('oppFilterHub')) + '</button>' +
            '<button type="button" class="chip-btn' + (scope === 'all' ? ' active' : '') + '" data-opp-sc="all">' + esc(t('oppFilterAll')) + '</button>' +
            '<button type="button" class="chip-btn' + (scope === 'cargo' ? ' active' : '') + '" data-opp-sc="cargo">' + esc(t('oppFilterCargo')) + '</button>' +
          '</div>' +
          '<div class="wk-table-wrap" style="max-height:360px"><table class="opp-table"><thead><tr>' +
            '<th>' + esc(t('fidsColRoute')) + '</th><th>' + esc(t('distance')) + '</th><th>' + esc(scope === 'cargo' ? t('cargoDemandLbl') : t('estDemand')) + '</th><th>' + esc(t('rivalsOnRoute')) + '</th><th>' + esc(t('routeLaunchFee')) + '</th><th>' + esc(t('oppBestPlane')) + '</th><th>' + esc(t('expected')) + '</th><th></th>' +
          '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
          '<div class="modal-foot"><button class="btn primary" id="opp-close">' + esc(t('close')) + '</button></div>' +
        '</div>';
      self.modalClosable = true;
      self.elModal.classList.remove('hidden');

      document.getElementById('mod-x').onclick = function () { self.elModal.classList.add('hidden'); };
      document.getElementById('opp-close').onclick = function () { self.elModal.classList.add('hidden'); };
      self.elModal.querySelectorAll('[data-opp-sc]').forEach(function (b) {
        b.onclick = function () { self.oppScope = b.getAttribute('data-opp-sc'); render(); };
      });
      self.elModal.querySelectorAll('[data-opp-open]').forEach(function (b) {
        b.onclick = function () {
          var p = b.getAttribute('data-opp-open').split('|');
          var res = self.sim.openRoute(p[0], p[1]);
          if (res.ok) {
            if (window.FL.Audio) window.FL.Audio.playChime();
            self.toast(t('routeCreated', { from: p[0], to: p[1] }) + ' (-' + fmtCompactMoney(res.launchCost || 0) + ')', 'ok');
            self.map.selectedRouteId = res.route.id;
            self.renderAll();
            render();
          } else {
            self.toast(t(res.error || 'routeExists'), 'warn');
          }
        };
      });
    }
    render();
  };

  function buildGroupedAircraftOptions(selectedId, showRange) {
    var cats = [
      { id: 'regional', key: 'catRegional' },
      { id: 'narrow', key: 'catNarrow' },
      { id: 'wide', key: 'catWide' },
      { id: 'cargo', key: 'catCargo' }
    ];
    return cats.map(function (c) {
      var list = AIRCRAFT_TYPES.filter(function (tp) { return tp.category === c.id; });
      if (!list.length) return '';
      var opts = list.map(function (tp) {
        var extra = showRange ? (' (' + fmtNum(tp.rangeKm) + ' km)') : '';
        return '<option value="' + tp.id + '"' + (tp.id === selectedId ? ' selected' : '') + '>' + esc(tp.name) + extra + '</option>';
      }).join('');
      return '<optgroup label="' + esc(t(c.key)) + '">' + opts + '</optgroup>';
    }).join('');
  }

  UI.prototype.buildRoutePlannerHTML = function () {
    var rb = this.routeBuilder;
    this.map.routePreviewPair = { from: rb.from, to: rb.to };
    var est = this.sim.estimateRouteProfitRange(rb.from, rb.to, rb.testTypeId, rb.testFreq);
    var acOpts = buildGroupedAircraftOptions(rb.testTypeId, true);
    var fromVal = rb.from + ' — ' + (AIRPORT_MAP[rb.from] ? AIRPORT_MAP[rb.from].city : '');
    var toVal = rb.to + ' — ' + (AIRPORT_MAP[rb.to] ? AIRPORT_MAP[rb.to].city : '');

    var estHtml = '';
    if (est) {
      var fromAp = AIRPORT_MAP[rb.from], toAp = AIRPORT_MAP[rb.to];
      var rivalTags = est.rivals.length ? est.rivals.map(function (rv) { return '<span class="tag" style="border-color:' + rv.color + ';color:' + rv.color + '">' + rv.iata + ' ' + Math.round(rv.priceIndex * 100) + '%</span>'; }).join(' ') : '<span class="tag green">' + esc(t('noRivals')) + '</span>';
      var lc = est.launchCost || { total: 0, newStations: [] };
      var curfewTags = ((fromAp && fromAp.curfew) ? ' <span class="tag amber">' + rb.from + ' · ' + esc(t('curfewBadge')) + '</span>' : '') + ((toAp && toAp.curfew) ? ' <span class="tag amber">' + rb.to + ' · ' + esc(t('curfewBadge')) + '</span>' : '');
      var gateTags = (est.gateA === 'remote' || est.gateB === 'remote') ? ' <span class="tag mid">' + esc(t('gateRemote')) + '</span>' : '';
      estHtml =
        '<div class="rb-stats"><div><span class="lbl">' + esc(t('distance')) + '</span><b class="mono">' + fmtDist(est.distKm) + '</b></div><div><span class="lbl">' + esc(t('estDemand')) + '</span><b class="mono">' + fmtNum(est.baseDemand.total) + esc(t('perDayShort')) + '</b></div><div><span class="lbl">' + esc(t('breakEvenLF')) + '</span><b class="mono">' + est.breakdown.breakEvenLF + '%</b></div></div>' +
        '<div class="rb-launch-bar"><span>' + esc(t('routeLaunchFee')) + (lc.newStations.length ? ' <span class="tag blue">' + esc(t('stationNewBadge')) + ': ' + lc.newStations.join(', ') + '</span>' : '') + '</span><b class="mono">' + fmtCompactMoney(lc.total) + '</b></div>' +
        '<div class="rb-sub">' + esc(t('rivalsOnRoute')) + ': ' + rivalTags + curfewTags + gateTags + '</div>' +
        '<div class="range-gauge"><div class="rg-head">' + esc(t('profitRangeTitle')) + '</div><div class="rg-cols mono">' +
          '<div class="' + (est.pessimistic >= 0 ? 'pos' : 'neg') + '"><small>' + esc(t('pessimistic')) + '</small><b>' + fmtCompactMoney(est.pessimistic) + '</b></div>' +
          '<div class="' + (est.expected >= 0 ? 'pos' : 'neg') + ' mid"><small>' + esc(t('expected')) + '</small><b>' + fmtCompactMoney(est.expected) + '</b></div>' +
          '<div class="' + (est.optimistic >= 0 ? 'pos' : 'neg') + '"><small>' + esc(t('optimistic')) + '</small><b>' + fmtCompactMoney(est.optimistic) + '</b></div>' +
        '</div>' + (!est.fitsRange ? '<div class="warn-strip mt-6">' + ICONS.warn + ' ' + esc(t('rangeInsufficient')) + '</div>' : '') + (!est.fitsRunway ? '<div class="warn-strip mt-6">' + ICONS.warn + ' ' + esc(t('runwayTooShort')) + '</div>' : '') + '</div>' +
        '<div class="wf-wrap"><canvas id="rb-profit-chart" width="330" height="210" class="wf-canvas"></canvas></div>' +
        '<div class="muted small">' + esc(t('profitHint')) + '</div>';
    }
    return '<div class="card builder-card"><div class="card-title">' + esc(t('routeBuilder')) + '</div>' +
      '<div class="ap-picker"><input id="rb-from-in" type="text" value="' + esc(fromVal) + '" autocomplete="off"/><div id="rb-from-list" class="ap-dropdown hidden"></div></div>' +
      '<div class="ap-picker"><input id="rb-to-in" type="text" value="' + esc(toVal) + '" autocomplete="off"/><div id="rb-to-list" class="ap-dropdown hidden"></div></div>' +
      '<div class="rb-row-2"><select id="rb-test-ac">' + acOpts + '</select><select id="rb-test-freq"><option value="0.5"' + (rb.testFreq === 0.5 ? ' selected' : '') + '>' + esc(t('halfDailyOpt')) + '</option><option value="1"' + (rb.testFreq === 1 ? ' selected' : '') + '>1x/' + esc(t('dayLabel')) + '</option><option value="2"' + (rb.testFreq === 2 ? ' selected' : '') + '>2x/' + esc(t('dayLabel')) + '</option><option value="3"' + (rb.testFreq === 3 ? ' selected' : '') + '>3x/' + esc(t('dayLabel')) + '</option></select></div>' +
      estHtml + '<button class="btn ok full mt-6" id="rb-create">' + esc(t('createRoute')) + '</button></div>';
  };

  UI.prototype.drawPlannerChart = function () {
    var cv = document.getElementById('rb-profit-chart');
    if (!cv) return;
    var est = this.sim.estimateRouteProfitRange(this.routeBuilder.from, this.routeBuilder.to, this.routeBuilder.testTypeId, this.routeBuilder.testFreq);
    if (est) drawRouteProfitChart(cv, est.breakdown);
  };

  UI.prototype.bindRoutePlannerEvents = function () {
    var self = this, rb = this.routeBuilder;
    attachAirportPicker(document.getElementById('rb-from-in'), document.getElementById('rb-from-list'), function (c) { rb.from = c; self.map.focusAirport(c, null); self.renderRoutesTab(); });
    attachAirportPicker(document.getElementById('rb-to-in'), document.getElementById('rb-to-list'), function (c) { rb.to = c; self.map.focusAirport(c, null); self.renderRoutesTab(); });
    document.getElementById('rb-test-ac').onchange = function (e) { rb.testTypeId = e.target.value; self.renderRoutesTab(); };
    document.getElementById('rb-test-freq').onchange = function (e) { rb.testFreq = +e.target.value; self.renderRoutesTab(); };
    document.getElementById('rb-create').onclick = function () {
      var res = self.sim.openRoute(rb.from, rb.to);
      if (res.ok) { if (window.FL.Audio) window.FL.Audio.playChime(); self.toast(t('routeCreated', { from: rb.from, to: rb.to }) + ' (-' + fmtCompactMoney(res.launchCost || 0) + ')', 'ok'); self.map.selectedRouteId = res.route.id; rb.open = false; self.map.routePreviewPair = null; self.renderAll(); }
      else self.toast(t(res.error || 'routeExists'), 'warn');
    };
  };

  UI.prototype.openRouteAnalysisModal = function (routeId) {
    var r = this.sim.getRoute(routeId); if (!r) return;
    var st = r.lastDayStats || {}, self = this;
    var hasActive = (st.capacity || 0) > 0 || (st.cargoTonCap || 0) > 0;
    var data = hasActive ? st : this.sim.estimateRouteProfitRange(r.from, r.to, 'a320neo', 1).breakdown;
    var be = data.breakEvenLF || 0, lf = hasActive ? (st.loadFactor || 0) : (data.lf || 0);
    var bP = st.bizSegPax || 0, tP = st.tourSegPax || 0, cP = st.connectPax || 0, segTot = Math.max(1, bP + tP + cP);
    var segHtml = (bP + tP + cP > 0)
      ? '<div class="seg-mix"><div class="seg-mix-head"><span>' + esc(t('segMixTitle')) + '</span><span class="mono small">' + esc(t('segBiz')) + ' ' + Math.round((bP / segTot) * 100) + '% · ' + esc(t('segTour')) + ' ' + Math.round((tP / segTot) * 100) + '%' + (cP > 0 ? ' · ' + esc(t('segTrans')) + ' ' + Math.round((cP / segTot) * 100) + '%' : '') + '</span></div>' +
        '<div class="seg-bar"><i class="sb-biz" style="width:' + ((bP / segTot) * 100).toFixed(1) + '%"></i><i class="sb-tour" style="width:' + ((tP / segTot) * 100).toFixed(1) + '%"></i><i class="sb-trans" style="width:' + ((cP / segTot) * 100).toFixed(1) + '%"></i></div></div>'
      : '';

    this.elModal.innerHTML =
      '<div class="modal-card wide-modal">' +
        '<div class="modal-head"><h3>' + esc(t('chartAnalysisTitle')) + ': <span class="mono">' + r.from + ' ↔ ' + r.to + '</span></h3><button class="icon-btn" id="mod-x" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">' + ICONS.close + '</button></div>' +
        '<div class="rb-stats"><div><span class="lbl">' + esc(t('distance')) + '</span><b class="mono">' + fmtDist(r.distKm) + '</b></div><div><span class="lbl">' + esc(t('actualLF')) + '</span><b class="mono">' + lf + '%</b></div><div><span class="lbl">' + esc(t('breakEvenLF')) + '</span><b class="mono">' + be + '%</b></div></div>' +
        segHtml +
        '<div class="wf-wrap"><canvas id="modal-wf-chart" width="480" height="240" class="wf-canvas"></canvas></div>' +
        '<div class="info-strip small">' + esc(t('formulaNote')) + '</div>' +
        '<div class="modal-foot"><button class="btn primary" id="mod-ok">' + esc(t('close')) + '</button></div>' +
      '</div>';
    this.modalClosable = true;
    this.elModal.classList.remove('hidden');
    drawRouteProfitChart(document.getElementById('modal-wf-chart'), data);
    document.getElementById('mod-x').onclick = function () { self.elModal.classList.add('hidden'); };
    document.getElementById('mod-ok').onclick = function () { self.elModal.classList.add('hidden'); };
  };

  // ===================== FARE MODAL =====================
  UI.prototype.openFareModal = function (routeId) {
    var route = this.sim.getRoute(routeId); if (!route) return;
    var self = this, ref = H.getReferenceFares(route.distKm);
    var draft = { eco: route.fares.eco, biz: route.fares.biz, first: route.fares.first };
    this.elModal.innerHTML =
      '<div class="modal-card"><div class="modal-head"><h3>' + esc(t('editFares')) + ': <span class="mono">' + route.from + ' ↔ ' + route.to + '</span></h3><button class="icon-btn" id="mod-x" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">' + ICONS.close + '</button></div>' +
      '<p class="muted small mono">' + fmtDist(route.distKm) + ' · ' + esc(t('refFare')) + ': E $' + ref.eco + ' / B $' + ref.biz + ' / F $' + ref.first + '</p>' +
      '<div class="slider-group">' +
        '<label><span>' + esc(t('ecoFare')) + '</span><b class="mono" id="fm-e-val">$' + draft.eco + '</b><input id="fm-e" type="range" min="' + Math.round(ref.eco * 0.4) + '" max="' + Math.round(ref.eco * 2.0) + '" value="' + draft.eco + '"/></label>' +
        '<label><span>' + esc(t('bizFare')) + '</span><b class="mono" id="fm-b-val">$' + draft.biz + '</b><input id="fm-b" type="range" min="' + Math.round(ref.biz * 0.45) + '" max="' + Math.round(ref.biz * 2.0) + '" value="' + draft.biz + '"/></label>' +
        '<label><span>' + esc(t('firstFare')) + '</span><b class="mono" id="fm-f-val">$' + draft.first + '</b><input id="fm-f" type="range" min="' + Math.round(ref.first * 0.45) + '" max="' + Math.round(ref.first * 2.0) + '" value="' + draft.first + '"/></label>' +
      '</div>' +
      '<div class="preview-box mono"><div><span>' + esc(t('estDemand')) + '</span><b id="fm-pax-val"></b></div><div><span>' + esc(t('dailyRev')) + '</span><b id="fm-rev-val"></b></div></div>' +
      '<div class="modal-foot"><button class="btn ghost" id="fm-auto">' + esc(t('autoPrice')) + '</button><button class="btn primary" id="fm-save">' + esc(t('applyFares')) + '</button></div></div>';
    this.modalClosable = true;
    this.elModal.classList.remove('hidden');

    var elE = document.getElementById('fm-e'), elB = document.getElementById('fm-b'), elF = document.getElementById('fm-f');
    var vE = document.getElementById('fm-e-val'), vB = document.getElementById('fm-b-val'), vF = document.getElementById('fm-f-val');
    var vPax = document.getElementById('fm-pax-val'), vRev = document.getElementById('fm-rev-val');

    function updatePreview() {
      var prev = self.sim.previewRoute(route.from, route.to, draft);
      vE.textContent = '$' + draft.eco;
      vB.textContent = '$' + draft.biz;
      vF.textContent = '$' + draft.first;
      vPax.textContent = prev.estPax.total + ' pax';
      vRev.textContent = fmtMoney(prev.estRev);
    }
    updatePreview();

    document.getElementById('mod-x').onclick = function () { self.elModal.classList.add('hidden'); };
    elE.oninput = function (e) { draft.eco = +e.target.value; updatePreview(); };
    elB.oninput = function (e) { draft.biz = +e.target.value; updatePreview(); };
    elF.oninput = function (e) { draft.first = +e.target.value; updatePreview(); };
    document.getElementById('fm-auto').onclick = function () {
      draft = { eco: ref.eco, biz: ref.biz, first: ref.first };
      elE.value = draft.eco; elB.value = draft.biz; elF.value = draft.first;
      updatePreview();
    };
    document.getElementById('fm-save').onclick = function () { self.sim.updateFares(routeId, draft); self.elModal.classList.add('hidden'); self.toast(t('fareUpdated'), 'ok'); self.renderRoutesTab(); };
  };

  // ===================== ROUTE-ASSIGNMENT CONFIG TRIGGER RULES =====================
  UI.prototype.requestAssignAircraft = function (acId, routeId, opts) {
    opts = opts || {};
    var ac = this.sim.getAircraft(acId), route = this.sim.getRoute(routeId);
    if (!ac || !route) return;
    var chk = opts.replaceRouteId
      ? this.sim.canMoveAircraftRoute(ac, opts.replaceRouteId, route)
      : this.sim.canAssignAircraftToRoute(ac, route);
    if (!chk.ok) {
      this.toast(chk.reason === 'disconnectedRotation' ? t('disconnectedRotation', { stations: (chk.stations || []).join(', ') }) : t(chk.reason || 'maxUtilReached'), 'warn');
      return;
    }
    // Spare-time chaining on an already flying aircraft: assign immediately with NO popup!
    if (!opts.replaceRouteId && ac.assignments.length > 0) {
      var res = this.sim.assignAircraft(acId, routeId);
      if (res.ok) {
        if (window.FL.Audio) window.FL.Audio.playSnap();
        this.toast(t('assignedToast', { reg: ac.reg, from: route.from, to: route.to }), 'ok');
        this.sim.simulateDay(false);
        this.renderAll();
      }
      return;
    }
    // Newly acquired / never-configured aircraft -> auto-select distance template!
    if (!opts.replaceRouteId && !ac.configured) {
      this.openCabinModal(acId, { route: route, mode: 'auto_distance' });
      return;
    }
    // Previously configured aircraft moved to a new route -> preserve old configuration!
    this.openCabinModal(acId, { route: route, mode: 'preserve_old', replaceRouteId: opts.replaceRouteId || null });
  };

  UI.prototype.openMoveRouteModal = function (acId, oldRouteId) {
    var self = this, s = this.sim.state, ac = this.sim.getAircraft(acId), oldR = this.sim.getRoute(oldRouteId);
    if (!ac || !oldR) return;
    var list = s.routes.filter(function (r) { return r.id !== oldRouteId; });
    var rows = list.map(function (r) {
      var chk = self.sim.canMoveAircraftRoute(ac, oldRouteId, r);
      return '<button class="btn full choice-btn" data-mv="' + r.id + '"' + (chk.ok ? '' : ' disabled') + '><span class="mono"><b>' + r.from + ' ↔ ' + r.to + '</b></span> <span class="muted small ml-auto">' + fmtDist(r.distKm) + (chk.ok ? '' : ' · ' + esc(t(chk.reason))) + '</span></button>';
    }).join('');
    this.elModal.innerHTML =
      '<div class="modal-card"><div class="modal-head"><h3>' + esc(t('moveRouteBtn')) + ': ' + esc(ac.reg) + ' (' + oldR.from + '↔' + oldR.to + ')</h3><button class="icon-btn" id="mod-x" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">' + ICONS.close + '</button></div>' +
      '<p class="muted small">' + esc(t('selectMoveTarget')) + '</p>' +
      '<div class="crisis-choices">' + (rows || '<div class="muted small">—</div>') + '</div></div>';
    this.modalClosable = true;
    this.elModal.classList.remove('hidden');
    document.getElementById('mod-x').onclick = function () { self.elModal.classList.add('hidden'); };
    this.elModal.querySelectorAll('[data-mv]').forEach(function (b) {
      b.onclick = function () {
        var newId = b.getAttribute('data-mv');
        self.requestAssignAircraft(acId, newId, { replaceRouteId: oldRouteId });
      };
    });
  };

  // ===================== FLEET TAB =====================
  UI.prototype.renderFleetTab = function () {
    var s = this.sim.state, self = this;
    var WAVES = window.FL.WAVES || [
      { id: 'morning', key: 'waveMorning', curfewSafe: true },
      { id: 'midday', key: 'waveMidday', curfewSafe: true },
      { id: 'evening', key: 'waveEvening', curfewSafe: true },
      { id: 'night', key: 'waveNight', curfewSafe: false }
    ];
    var html =
      '<div class="bulk-bar">' +
        '<span class="small muted"><b>' + esc(t('bulkActionsTitle')) + '</b></span>' +
        '<button class="btn xs primary" id="btn-bulk-maint">' + ICONS.wrench + ' ' + esc(t('bulkMaintBtn')) + '</button>' +
      '</div>';

    s.fleet.forEach(function (ac) {
      var tp = AIRCRAFT_MAP[ac.typeId], usedH = self.sim.getAircraftUsedHours(ac), stations = self.sim.getAircraftStations(ac);
      var eng = self.sim.getEngineSpec ? self.sim.getEngineSpec(ac) : null;
      var ownBadge = ac.ownership === 'wet' ? '<span class="tag amber">' + esc(t('ownershipWet')) + ' · ' + t('wetWeeksLeft', { d: ac.wetDaysLeft }) + '</span>' : (ac.ownership === 'lease' ? '<span class="tag blue">' + esc(t('ownershipLease')) + '</span>' : '<span class="tag green">' + esc(t('ownershipOwned')) + '</span>');
      var cfgBadge = (!tp.isFreighter && !ac.configured) ? ' <span class="tag amber">' + esc(t('notConfiguredTag')) + '</span>' : '';
      var freighterBadge = tp.isFreighter ? ' <span class="tag cargo">' + esc(t('freighterBadge')) + ' · ' + tp.cargoTon + 't</span>' : '';
      var crewKey = ac.lastCrewMode === 'wet' ? 'crewWetIncluded' : (ac.lastCrewMode === 'relief' ? 'crewRelief' : (ac.lastCrewMode === 'layover' ? 'crewLayover' : (ac.lastCrewMode === 'reserve' ? 'crewReserve' : 'crewOk')));
      var asgHtml = ac.assignments.length ? ac.assignments.map(function (asg) {
        var r = self.sim.getRoute(asg.routeId); if (!r) return '';
        var curWave = asg.wave || 'morning';
        var hasCurfew = !!((AIRPORT_MAP[r.from] && AIRPORT_MAP[r.from].curfew) || (AIRPORT_MAP[r.to] && AIRPORT_MAP[r.to].curfew));
        var curfewWarn = curWave === 'night' && hasCurfew;
        var waveBtns = WAVES.map(function (w) {
          var isAct = curWave === w.id;
          var warnCls = (isAct && w.id === 'night' && hasCurfew) ? ' warn' : '';
          return '<button type="button" class="wave-pill' + (isAct ? ' active' : '') + warnCls + '" data-wv="' + ac.id + '|' + r.id + '|' + w.id + '">' + esc(t(w.key || w.labelKey)) + '</button>';
        }).join('');
        return '<div class="asg-row" style="flex-wrap:wrap;gap:4px">' +
          '<span class="mono"><b>' + r.from + ' ↔ ' + r.to + '</b> <small class="muted">(' + asg.freqPerDay + 'x)</small></span>' +
          '<span class="asg-btns">' +
            (s.routes.length > 1 ? '<button class="btn xs ghost" data-mv-open="' + ac.id + '|' + r.id + '" title="' + esc(t('moveRouteBtn')) + '">⇄</button>' : '') +
            '<button class="btn xs ghost" data-ad="' + ac.id + '|' + r.id + '">−</button><button class="btn xs ghost" data-ai="' + ac.id + '|' + r.id + '">+</button>' +
          '</span>' +
          '<div style="width:100%;display:flex;align-items:center;gap:5px;flex-wrap:wrap">' +
            '<div class="wave-bar">' + waveBtns + '</div>' +
            (curfewWarn ? '<span class="tag amber">' + ICONS.warn + ' ' + esc(t('waveCurfewWarn')) + '</span>' : '') +
          '</div>' +
        '</div>';
      }).join('') : '<div class="muted small">' + esc(t('noAssignments')) + '</div>';
      var routeOpts = '<option value="">' + esc(t('selectRoutePlaceholder')) + '</option>' + s.routes.map(function (r) { var chk = self.sim.canAssignAircraftToRoute(ac, r); return '<option value="' + r.id + '">' + (chk.ok ? '[OK] ' : '[X] ') + r.from + ' ↔ ' + r.to + ' (' + Math.round(r.distKm) + ' km)</option>'; }).join('');
      var livObj = { primary: s.airline.livery.primary, secondary: s.airline.livery.secondary, pattern: s.airline.livery.pattern, iata: s.airline.iata };
      var profHtml = window.FL.AircraftArt ? '<div class="ac-profile-thumb">' + window.FL.AircraftArt.renderProfile(ac.typeId, livObj, { height: 50 }) + '</div>' : '';
      var cab = ac.cabin || {};
      var crewPlan = H.computeAircraftCrewPlan(ac, self.sim);
      var crewBadge = crewPlan.setsNeeded > 1 ? '<span class="tag blue">' + esc(t('crewReliefBadge', { n: crewPlan.setsNeeded })) + '</span>' : (crewPlan.setsNeeded === 1 ? '<span class="tag">1 ' + esc(t('crewSetsLbl')) + '</span>' : '');
      var aDue = ac.ownership !== 'wet' && (ac.fhSinceA || 0) >= 420 ? ' <span class="tag amber">A-Check</span>' : '';
      var engBadge = eng ? '<span class="tag mono">' + esc(eng.name) + '</span>' : '';
      var equipTags = '<div class="equip-tags">' +
        engBadge +
        (tp.isFreighter
          ? '<span class="tag cargo">' + esc(t('cargoPayloadLbl')) + ': ' + tp.cargoTon + 't</span>'
          : ('<span class="tag">' + esc(t('pitch_' + (cab.pitch || 'standard'))) + '</span>' +
             '<span class="tag">Wi-Fi: ' + esc(t('wifi_' + (cab.wifi || 'messaging'))) + '</span>' +
             '<span class="tag">IFE: ' + esc(t('ife_' + (cab.ife || 'byod'))) + '</span>')) +
        crewBadge + aDue +
      '</div>';
      var seatStrip = tp.isFreighter
        ? '<div class="seat-strip mono"><span>' + esc(t('cargoPayloadLbl')) + ': <b>' + tp.cargoTon + 't</b></span><span class="ml-auto muted">' + fmtHours(usedH) + ' / 24h</span></div>'
        : '<div class="seat-strip mono"><span>E: <b>' + (cab.eco || 0) + '</b></span><span>B: <b>' + (cab.biz || 0) + '</b></span><span>F: <b>' + (cab.first || 0) + '</b></span><span class="ml-auto muted">' + fmtHours(usedH) + ' / 24h</span></div>';
      html += '<div class="card fleet-card"><div class="card-head"><div><div class="route-title">' + esc(tp.name) + ' <span class="tag blue mono">' + esc(ac.reg) + '</span>' + freighterBadge + cfgBadge + '</div><div class="sub">' + ownBadge + ' · ' + esc(t('condition')) + ': <b class="mono">' + Math.round(ac.condition) + '%</b> · ' + esc(t('crewStatus')) + ': <b>' + esc(t(crewKey)) + '</b></div></div></div>' +
        profHtml + equipTags +
        '<div class="sub">' + esc(t('connectedStations')) + ': <b class="mono">' + (stations.length ? stations.join(', ') : esc(t('anyStation'))) + '</b></div>' +
        seatStrip +
        '<div class="asg-list">' + asgHtml + '</div>' + (s.routes.length ? '<div class="add-asg-row"><select data-pr="' + ac.id + '">' + routeOpts + '</select><button class="btn xs ok" data-add="' + ac.id + '">+ ' + esc(t('addAssignment')) + '</button></div>' : '') +
        '<div class="card-foot">' +
          '<button class="btn xs ghost" data-cab="' + ac.id + '">' + esc(tp.isFreighter ? t('cargoDeckTitle') : t('cabinConfig')) + '</button>' +
          '<button class="btn xs ghost" data-mnt="' + ac.id + '">' + esc(t('maintenanceCheck')) + '</button>' +
          (ac.ownership === 'owned' ? '<button class="btn xs ghost" data-slb="' + ac.id + '">' + esc(t('saleLeasebackBtn')) + '</button>' : '') +
          '<button class="btn xs danger-ghost ml-auto" data-ret="' + ac.id + '">' + (ac.ownership === 'owned' ? esc(t('sellAircraft')) : esc(t('returnLease'))) + '</button>' +
        '</div></div>';
    });
    this.elDrawerBody.innerHTML = html;

    var bm = document.getElementById('btn-bulk-maint');
    if (bm) bm.onclick = function () {
      var res = self.sim.maintainAllFleet(85);
      if (res && res.ok && res.count > 0) {
        self.toast(t('bulkMaintDone', { n: res.count, cost: fmtCompactMoney(res.totalCost) }), 'ok');
        self.renderAll();
      } else if (res && res.reason === 'notEnoughCash') {
        self.toast(t('notEnoughCash'), 'warn');
      } else {
        self.toast('100% OK', 'info');
      }
    };
    this.elDrawerBody.querySelectorAll('[data-wv]').forEach(function (b) {
      b.onclick = function () {
        var p = b.getAttribute('data-wv').split('|');
        var r = self.sim.setAssignmentWave(p[0], p[1], p[2]);
        if (r && r.ok) {
          if (r.curfewRisk) self.toast(t('waveCurfewWarn'), 'warn');
          self.renderFleetTab();
        }
      };
    });
    this.elDrawerBody.querySelectorAll('[data-slb]').forEach(function (b) {
      b.onclick = function () {
        var ac = self.sim.getAircraft(b.getAttribute('data-slb'));
        if (!ac) return;
        var est = self.sim.getSaleLeasebackEstimate(ac.id);
        if (!est) return;
        if (!confirm(t('saleLeasebackConfirm', { reg: ac.reg, cash: fmtCompactMoney(est.cashGain), lease: fmtCompactMoney(est.leaseMonthly) }))) return;
        var res = self.sim.saleLeaseback(ac.id);
        if (res && res.ok) {
          if (window.FL.Audio) window.FL.Audio.playChime();
          self.toast(t('saleLeasebackToast', { reg: ac.reg, cash: fmtCompactMoney(res.cashGain) }), 'ok');
          self.renderAll();
        }
      };
    });
    this.elDrawerBody.querySelectorAll('[data-add]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-add'), sel = self.elDrawerBody.querySelector('[data-pr="' + id + '"]'); if (!sel || !sel.value) return; self.requestAssignAircraft(id, sel.value, {}); }; });
    this.elDrawerBody.querySelectorAll('[data-mv-open]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-mv-open').split('|'); self.openMoveRouteModal(p[0], p[1]); }; });
    this.elDrawerBody.querySelectorAll('[data-ai]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-ai').split('|'), res = self.sim.assignAircraft(p[0], p[1]); if (res.ok) self.renderAll(); else self.toast(res.reason === 'disconnectedRotation' ? t('disconnectedRotation', { stations: (res.stations || []).join(', ') }) : t(res.reason), 'warn'); }; });
    this.elDrawerBody.querySelectorAll('[data-ad]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-ad').split('|'); self.sim.assignAircraft(p[0], p[1], -1); self.renderAll(); }; });
    this.elDrawerBody.querySelectorAll('[data-cab]').forEach(function (b) { b.onclick = function () { self.openCabinModal(b.getAttribute('data-cab')); }; });
    this.elDrawerBody.querySelectorAll('[data-mnt]').forEach(function (b) { b.onclick = function () { var ac = self.sim.getAircraft(b.getAttribute('data-mnt')), res = self.sim.runMaintenance(ac.id); if (res.ok) { self.toast(t('maintSuccess', { reg: ac.reg, gain: res.gain }), 'ok'); self.renderAll(); } else self.toast(res.reason === 'notEnoughCash' ? t('notEnoughCash') : '100% OK', 'info'); }; });
    this.elDrawerBody.querySelectorAll('[data-ret]').forEach(function (b) { b.onclick = function () { var ac = self.sim.getAircraft(b.getAttribute('data-ret')); if (!confirm(t('sellConfirm', { reg: ac.reg }))) return; if (self.sim.removeAircraft(ac.id)) { self.toast(t('returnedToast', { reg: ac.reg }), 'info'); self.renderAll(); } }; });
  };

  // ===================== 2-COLUMN EXPANDED ASSIGNMENT + CABIN & EQUIPMENT CONFIGURATOR =====================
  UI.prototype.openCabinModal = function (acId, opts) {
    opts = opts || {};
    var ac = this.sim.getAircraft(acId); if (!ac) return;
    var tp = AIRCRAFT_MAP[ac.typeId], self = this;
    var route = opts.route || null;
    var mode = opts.mode || 'inspect';
    var isFreighter = !!tp.isFreighter;
    var autoTier = route ? H.getDistanceTier(route.distKm) : 'medium';
    var draft = mode === 'auto_distance'
      ? H.distanceTemplate(tp, autoTier)
      : H.normalizeCabin(ac.cabin, tp);
    var initMax = route ? self.sim.getMaxAddFreq(ac, route, opts.replaceRouteId, draft) : 1;
    var selFreq = (route && ((initMax > 0 && initMax < 1) || (initMax === 0 && self.sim.getRouteRoundTripHours(ac, route, draft) > 23.6))) ? 0.5 : 1;

    function optRow(labelKey, field, values) {
      return '<div class="cfg-row"><span class="cfg-lbl">' + esc(t(labelKey)) + '</span><div class="seg-switch compact full">' +
        values.map(function (v) {
          return '<button type="button" class="' + (draft[field] === v ? 'active' : '') + '" data-cfg="' + field + '|' + v + '">' + esc(t(field + '_' + v)) + '</button>';
        }).join('') +
      '</div></div>';
    }

    var banner = '';
    if (!isFreighter) {
      if (mode === 'auto_distance' && route) {
        banner = '<div class="info-strip small">' + esc(t('autoTplBanner', { from: route.from, to: route.to, dist: Math.round(route.distKm), tier: t(autoTier === 'short' ? 'tplShort' : (autoTier === 'long' ? 'tplLong' : 'tplMedium')) })) + '</div>';
      } else if (mode === 'preserve_old') {
        banner = '<div class="warn-strip small">' + ICONS.warn + ' ' + esc(t('preserveConfigBanner')) + '</div>';
      }
    }

    var saveBtnLabel = route
      ? (mode === 'preserve_old' && !isFreighter ? t('keepAndAssign') : t('confirmAndAssign'))
      : (isFreighter ? t('close') : t('saveCabin'));

    var lavInit = draft.lavatories != null ? draft.lavatories : (tp.defaultLavs || 2);
    var lavMax = Math.min(14, Math.max(4, (tp.defaultLavs || 2) + 4));

    var bodyHtml = '';
    if (isFreighter) {
      bodyHtml =
        '<div id="cb-seatmap-host"></div><div id="cb-prob-host"></div>' +
        '<div id="cb-metrics-host"></div>';
    } else {
      bodyHtml =
        '<div class="cabin-grid">' +
          '<div class="cabin-left">' +
            '<div id="cb-seatmap-host"></div><div id="cb-prob-host"></div>' +
            '<div id="cb-metrics-host"></div>' +
            '<div id="cb-bulk-host"></div>' +
          '</div>' +
          '<div class="cabin-right">' +
            '<div class="tpl-section">' +
              '<div class="card-title">' + esc(t('tplShortS')) + ' / ' + esc(t('tplMediumS')) + ' / ' + esc(t('tplLongS')) + '</div>' +
              '<div class="diff-row">' +
                '<button type="button" class="diff-btn' + (draft.templateName === 'short' ? ' active' : '') + '" data-pre="short">' + esc(t('tplShortS')) + ' &lt;1.5K</button>' +
                '<button type="button" class="diff-btn' + (draft.templateName === 'medium' ? ' active' : '') + '" data-pre="medium">' + esc(t('tplMediumS')) + ' 1.5–4.5K</button>' +
                '<button type="button" class="diff-btn' + (draft.templateName === 'long' ? ' active' : '') + '" data-pre="long">' + esc(t('tplLongS')) + ' &gt;4.5K</button>' +
              '</div>' +
            '</div>' +
            '<div class="tpl-section">' +
              '<div class="card-title">' + esc(t('savedTemplates')) + '</div>' +
              '<div class="tpl-bar" id="cb-utpl-host"></div>' +
              '<div class="tpl-save-row"><input id="tpl-name-in" type="text" maxlength="24" placeholder="' + esc(t('templateNamePh')) + '"/><button type="button" class="btn xs ghost" id="tpl-save-btn">' + esc(t('saveTemplate')) + '</button></div>' +
            '</div>' +
            '<div class="slider-group">' +
              '<label><span>' + esc(t('seatsEco')) + '</span><b class="mono" id="cb-e-val">' + draft.eco + '</b><input id="cb-e" type="range" min="0" max="1" value="' + draft.eco + '"/></label>' +
              '<label><span>' + esc(t('seatsBiz')) + '</span><b class="mono" id="cb-b-val">' + draft.biz + '</b><input id="cb-b" type="range" min="0" max="1" value="' + draft.biz + '"/></label>' +
              '<label><span>' + esc(t('seatsFirst')) + '</span><b class="mono" id="cb-f-val">' + draft.first + '</b><input id="cb-f" type="range" min="0" max="1" value="' + draft.first + '"/></label>' +
            '</div>' +
            '<div class="lav-row">' +
              '<span>' + esc(t('lavatoriesLbl')) + ': <b class="mono" id="cb-lav-val">' + lavInit + '</b></span>' +
              '<input id="cb-lav" type="range" min="1" max="' + lavMax + '" value="' + lavInit + '" style="flex:1;min-width:80px"/>' +
              '<span class="mono">' + esc(t('paxPerLavLbl')) + ': <b id="cb-paxlav-val">0</b></span>' +
              '<span id="cb-lav-warn"></span>' +
            '</div>' +
            '<div class="lf-row"><span>' + esc(t('cabinUsed')) + '</span><b class="mono" id="cb-used-val"></b></div><div class="bar-track"><div class="bar-fill good" id="cb-used-bar" style="width:0%"></div></div>' +
            '<div class="cfg-grid">' +
              optRow('cfgPitch', 'pitch', H.CABIN_OPTS.pitch) +
              optRow('cfgWifi', 'wifi', H.CABIN_OPTS.wifi) +
              optRow('cfgIfe', 'ife', H.CABIN_OPTS.ife) +
              optRow('cfgPower', 'power', H.CABIN_OPTS.power) +
              optRow('cfgCatering', 'catering', H.CABIN_OPTS.catering) +
              optRow('cfgBaggage', 'baggage', H.CABIN_OPTS.baggage) +
            '</div>' +
          '</div>' +
        '</div>';
    }

    self.elModal.innerHTML =
      '<div class="modal-card ' + (isFreighter ? 'wide-modal' : 'cabin-modal') + '">' +
        '<div class="modal-head"><h3>' + esc(isFreighter ? t('cargoDeckTitle') : t('cabinConfig')) + ': ' + esc(tp.name) + ' <span class="tag blue mono">' + esc(ac.reg) + '</span>' + (isFreighter ? ' <span class="tag cargo">' + esc(t('freighterBadge')) + '</span>' : '') + (route ? ' <span class="tag green mono">' + route.from + ' ↔ ' + route.to + ' (' + Math.round(route.distKm) + ' km)</span>' : '') + '</h3><button class="icon-btn" id="mod-x" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">' + ICONS.close + '</button></div>' +
        banner + (route ? '<div id="cb-assign-host"></div>' : '') + bodyHtml +
        '<div class="modal-foot">' + (route || !isFreighter ? '<button class="btn ghost" id="cb-cancel">' + esc(t('close')) + '</button>' : '') + '<button class="btn primary" id="cb-save">' + esc(saveBtnLabel) + '</button></div>' +
      '</div>';
    self.modalClosable = true;
    self.elModal.classList.remove('hidden');

    var elAssignHost = document.getElementById('cb-assign-host');
    var elSeatHost = document.getElementById('cb-seatmap-host');
    var elProbHost = document.getElementById('cb-prob-host');
    var elMetricsHost = document.getElementById('cb-metrics-host');
    var elBulkHost = document.getElementById('cb-bulk-host');
    var elUtplHost = document.getElementById('cb-utpl-host');
    var elE = document.getElementById('cb-e'), elB = document.getElementById('cb-b'), elF = document.getElementById('cb-f'), elLav = document.getElementById('cb-lav');
    var vE = document.getElementById('cb-e-val'), vB = document.getElementById('cb-b-val'), vF = document.getElementById('cb-f-val');
    var vLav = document.getElementById('cb-lav-val'), vPaxLav = document.getElementById('cb-paxlav-val'), elLavWarn = document.getElementById('cb-lav-warn');
    var vUsed = document.getElementById('cb-used-val'), elUsedBar = document.getElementById('cb-used-bar');

    function updateUI(sourceSliderId) {
      var s = self.sim.state;
      var capU = isFreighter ? 1 : H.effectiveCabinUnits(tp, draft.pitch);
      var used = isFreighter ? 0 : H.cabinUsedUnits(draft, tp);
      var pct = isFreighter ? 100 : Math.min(100, Math.round((used / Math.max(1, capU)) * 100));
      var lavDelta = isFreighter ? 0 : (H.lavatoryUnitsDelta ? H.lavatoryUnitsDelta(draft, tp) : 0);
      var availU = Math.max(1, capU - lavDelta);
      var distKm = route ? route.distKm : 1800;
      var ev = H.evaluateCabinSpec(tp, draft, distKm);
      var ghTier = route ? self.sim.getRouteGroundTier(route) : 'standard';
      var rGateMode = route ? self.sim.getRouteGateMode(route) : 'contact';
      var taBreak = H.computeTurnaroundBreakdown(tp, draft, distKm, ghTier, rGateMode);

      var maxFreq = route ? self.sim.getMaxAddFreq(ac, route, opts.replaceRouteId, draft) : 1;
      var oneRouteH = route ? self.sim.getRouteRoundTripHours(ac, route, draft) : 0;
      if (route) {
        if (maxFreq === 0.5) selFreq = 0.5;
        else if (maxFreq >= 1) {
          if (selFreq < 1) selFreq = 1;
          if (selFreq > Math.floor(maxFreq)) selFreq = Math.floor(maxFreq);
        } else {
          selFreq = oneRouteH > 23.6 ? 0.5 : 1;
        }
      }
      var estProfit = route ? self.sim.estimateRouteProfitRange(route.from, route.to, tp.id, selFreq, draft, ac.engineId) : null;
      var refitCost = (isFreighter || !ac.configured) ? 0 : H.computeRefitCost(tp, ac.cabin, draft);

      var tempAc = Object.assign({}, ac, { cabin: draft });
      var cPlan = H.computeAircraftCrewPlan(tempAc, self.sim, route, route ? selFreq : 0, opts.replaceRouteId);
      var totalH = cPlan.totalFlightH + cPlan.totalTurnMin / 60;
      var newRouteH = route ? oneRouteH * selFreq : totalH;
      var usedOtherH = route ? Math.max(0, totalH - newRouteH) : 0;
      var idleRemainH = Math.max(0, Math.round((24 - usedOtherH - newRouteH) * 10) / 10);

      if (elAssignHost && route) {
        var fBtns = '';
        if (maxFreq === 0.5) {
          fBtns = '<button type="button" class="chip-btn active" data-sf="0.5">0.5x</button>';
        } else if (maxFreq >= 1) {
          for (var fi = 1; fi <= Math.min(6, Math.floor(maxFreq)); fi++) {
            fBtns += '<button type="button" class="chip-btn' + (selFreq === fi ? ' active' : '') + '" data-sf="' + fi + '">' + fi + 'x</button>';
          }
        } else {
          fBtns = '<span class="tag low">' + esc(t('maxUtilReached')) + '</span>';
        }
        elAssignHost.innerHTML =
          '<div class="assign-freq-box">' +
            '<div class="af-head"><span>' + esc(t('assignFreqLbl')) + '</span><span class="row-gap">' + fBtns + '</span></div>' +
            '<div class="util-bar">' +
              '<i class="ub-old" style="width:' + Math.min(100, (usedOtherH / 24) * 100).toFixed(1) + '%"></i>' +
              '<i class="ub-new" style="width:' + Math.min(100, (newRouteH / 24) * 100).toFixed(1) + '%"></i>' +
            '</div>' +
            '<div class="lf-row small mono"><span>' + esc(t('utilAfterAssign')) + ': <b>' + (usedOtherH + newRouteH).toFixed(1) + 'h / 24h</b></span><span class="' + (usedOtherH + newRouteH > (selFreq < 1 ? 23.8 : 23.6) ? 'neg' : 'pos') + '">' + esc(t('idleRemainLbl')) + ': <b>' + idleRemainH.toFixed(1) + 'h</b></span></div>' +
            '<div class="ta-chips mono">' +
              '<span class="tag">' + esc(t('turnaroundTitle')) + ': <b>' + taBreak.totalMin + 'm</b></span>' +
              '<span class="tag">' + esc(t('taClean')) + ' ' + taBreak.deboardCleanMin + 'm</span>' +
              '<span class="tag">' + esc(t('taCater')) + ' ' + taBreak.cateringMin + 'm</span>' +
              '<span class="tag">' + esc(t('taRefuel')) + ' ' + taBreak.refuelTechMin + 'm</span>' +
              '<span class="tag">' + esc(t('taBoard')) + ' ' + taBreak.boardingBagMin + 'm</span>' +
              (taBreak.busMin > 0 ? '<span class="tag mid">' + esc(t('gateBusTurnNote', { m: taBreak.busMin })) + '</span>' : '') +
              '<span class="tag">' + esc(t('taBrief')) + ' ' + taBreak.crewPrepMin + 'm</span>' +
            '</div>' +
            '<div class="crew-plan-strip mono">' +
              '<span><b>' + esc(t('crewSetsLbl')) + ': ' + cPlan.setsNeeded + '</b> · ' + esc(t('crewDutyLbl')) + ' ' + cPlan.dutyPerSetH + 'h / ' + esc(t('crewRestLbl')) + ' ' + cPlan.restRequiredH + 'h</span>' +
              (cPlan.reliefNeeded ? '<span class="tag blue">' + esc(t('crewReliefInfo', { n: cPlan.setsNeeded, r: cPlan.restRequiredH })) + '</span>' : '') +
            '</div>' +
          '</div>';
        elAssignHost.querySelectorAll('[data-sf]').forEach(function (b) {
          b.onclick = function () { selFreq = +b.getAttribute('data-sf'); updateUI(null); };
        });
      }

      if (elSeatHost) {
        elSeatHost.innerHTML = window.FL.AircraftArt ? window.FL.AircraftArt.renderSeatMap(ac.typeId, draft) : '';
      }

      if (elProbHost) {
        elProbHost.innerHTML = estProfit
          ? '<div class="range-gauge"><div class="rg-head">' + esc(t('profitProbTitle')) + ' · ' + selFreq + 'x/' + esc(t('dayLabel')) + ' · BE ' + estProfit.breakdown.breakEvenLF + '% · ' + esc(t('wfCargoRev')) + ' +' + fmtCompactMoney(estProfit.breakdown.cargoRev || 0) + '</div>' +
            '<div class="rg-cols mono">' +
              '<div class="' + (estProfit.pessimistic >= 0 ? 'pos' : 'neg') + '"><small>' + esc(t('pessimistic')) + '</small><b>' + fmtCompactMoney(estProfit.pessimistic) + '</b></div>' +
              '<div class="' + (estProfit.expected >= 0 ? 'pos' : 'neg') + ' mid"><small>' + esc(t('expected')) + '</small><b>' + fmtCompactMoney(estProfit.expected) + '</b></div>' +
              '<div class="' + (estProfit.optimistic >= 0 ? 'pos' : 'neg') + '"><small>' + esc(t('optimistic')) + '</small><b>' + fmtCompactMoney(estProfit.optimistic) + '</b></div>' +
            '</div></div>'
          : '';
      }

      if (isFreighter) {
        var eng = self.sim.getEngineSpec ? self.sim.getEngineSpec(ac) : null;
        if (elMetricsHost) {
          elMetricsHost.innerHTML =
            '<div class="cfg-metrics mono">' +
              '<div><span>' + esc(t('cargoPayloadLbl')) + '</span><b>' + tp.cargoTon + ' ton</b></div>' +
              '<div><span>' + esc(t('range')) + '</span><b>' + fmtNum(tp.rangeKm) + ' km</b></div>' +
              '<div><span>' + esc(t('engineLabel')) + '</span><b>' + esc(eng ? eng.name : '—') + '</b></div>' +
              '<div><span>' + esc(t('crewSetsLbl')) + '</span><b>' + cPlan.setsNeeded + '</b></div>' +
            '</div>';
        }
        return;
      }

      if (elMetricsHost) {
        elMetricsHost.innerHTML =
          '<div class="cfg-metrics mono">' +
            '<div><span>' + esc(t('cfgComfort')) + '</span><b class="' + (ev.comfortScore >= 70 ? 'pos' : (ev.comfortScore < 48 ? 'neg' : '')) + '">' + ev.comfortScore + '/100</b></div>' +
            '<div><span>' + esc(t('cfgWeightFuel')) + '</span><b>+' + ((ev.fuelWeightMult - 1) * 100).toFixed(1) + '%</b></div>' +
            '<div><span>' + esc(t('cfgDailyCost')) + '</span><b>$' + fmtNum(ev.dailyAmenityCost) + '</b></div>' +
            '<div><span>' + esc(t('refitCostLbl')) + '</span><b class="' + (refitCost > 0 ? 'amber-txt' : 'pos') + '">' + (refitCost > 0 ? fmtCompactMoney(refitCost) : esc(t('refitFree'))) + '</b></div>' +
          '</div>';
      }

      if (elBulkHost) {
        var sameModelCount = s.fleet.filter(function (x) { return x.typeId === tp.id; }).length;
        var bulkInfo = sameModelCount >= 2 && self.sim.getApplyTemplateCost ? self.sim.getApplyTemplateCost(tp.id, draft) : null;
        elBulkHost.innerHTML = (sameModelCount >= 2 && bulkInfo)
          ? '<button type="button" class="btn xs ghost full mt-6" id="btn-bulk-apply-tpl">' + esc(t('bulkApplyTplBtn', { model: tp.name })) + ' (' + (bulkInfo.totalCost > 0 ? fmtCompactMoney(bulkInfo.totalCost) : esc(t('refitFree'))) + ')</button>'
          : '';
        var bBulkTpl = document.getElementById('btn-bulk-apply-tpl');
        if (bBulkTpl) bBulkTpl.onclick = function () {
          var info = self.sim.getApplyTemplateCost(tp.id, draft);
          if (!confirm(t('bulkApplyTplConfirm', { n: info.count, model: tp.name, cost: fmtCompactMoney(info.totalCost) }))) return;
          var res = self.sim.applyTemplateToModel(tp.id, draft);
          if (res && res.ok) {
            if (window.FL.Audio) window.FL.Audio.playChime();
            self.toast(t('bulkApplyTplDone', { n: res.count, model: tp.name, cost: fmtCompactMoney(res.totalCost) }), 'ok');
            self.renderAll();
            updateUI(null);
          } else {
            self.toast(t((res && res.reason) || 'notEnoughCash'), 'warn');
          }
        };
      }

      if (elUtplHost) {
        var userTpls = self.sim.getTemplatesForType(tp.id);
        elUtplHost.innerHTML = userTpls.length
          ? userTpls.map(function (u) {
              return '<span class="tpl-chip"><button type="button" class="chip-btn" data-utpl="' + u.id + '">' + esc(u.name) + '</button><button type="button" class="tpl-del" data-utpl-del="' + u.id + '">×</button></span>';
            }).join('')
          : '<span class="muted small">' + esc(t('noSavedTemplates')) + '</span>';
        elUtplHost.querySelectorAll('[data-utpl]').forEach(function (b) {
          b.onclick = function () {
            var u = self.sim.getTemplatesForType(tp.id).find(function (x) { return x.id === b.getAttribute('data-utpl'); });
            if (u) { draft = H.normalizeCabin(u.cabin, tp); updateUI(null); }
          };
        });
        elUtplHost.querySelectorAll('[data-utpl-del]').forEach(function (b) {
          b.onclick = function () { self.sim.deleteCabinTemplate(b.getAttribute('data-utpl-del')); updateUI(null); };
        });
      }

      var lavVal = draft.lavatories != null ? draft.lavatories : (tp.defaultLavs || 2);
      if (elE) {
        elE.max = Math.max(draft.eco, Math.floor(availU - draft.biz * 2.2 - draft.first * 4.0));
        if (sourceSliderId !== 'cb-e' || +elE.value !== draft.eco) elE.value = draft.eco;
      }
      if (elB) {
        elB.max = Math.max(draft.biz, Math.floor((availU - draft.eco - draft.first * 4.0) / 2.2));
        if (sourceSliderId !== 'cb-b' || +elB.value !== draft.biz) elB.value = draft.biz;
      }
      if (elF) {
        elF.max = Math.max(draft.first, Math.floor((availU - draft.eco - draft.biz * 2.2) / 4.0));
        if (sourceSliderId !== 'cb-f' || +elF.value !== draft.first) elF.value = draft.first;
      }
      if (elLav && sourceSliderId !== 'cb-lav') elLav.value = lavVal;
      if (vE) vE.textContent = draft.eco;
      if (vB) vB.textContent = draft.biz;
      if (vF) vF.textContent = draft.first;
      if (vLav) vLav.textContent = lavVal;
      if (vPaxLav) vPaxLav.textContent = ev.paxPerLav || 0;
      if (elLavWarn) elLavWarn.innerHTML = ev.lavCrowded ? '<span class="tag low">' + esc(t('lavCrowdedWarn')) + '</span>' : '';
      if (vUsed) vUsed.textContent = used.toFixed(1) + ' / ' + capU + ' (' + pct + '%)';
      if (elUsedBar) elUsedBar.style.width = pct + '%';

      self.elModal.querySelectorAll('[data-pre]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-pre') === draft.templateName);
      });
      self.elModal.querySelectorAll('[data-cfg]').forEach(function (b) {
        var p = b.getAttribute('data-cfg').split('|');
        b.classList.toggle('active', draft[p[0]] === p[1]);
      });
    }

    document.getElementById('mod-x').onclick = function () { self.elModal.classList.add('hidden'); };
    var bCan = document.getElementById('cb-cancel'); if (bCan) bCan.onclick = function () { self.elModal.classList.add('hidden'); };
    self.elModal.querySelectorAll('[data-pre]').forEach(function (b) { b.onclick = function () { draft = H.distanceTemplate(tp, b.getAttribute('data-pre')); updateUI(null); }; });
    self.elModal.querySelectorAll('[data-cfg]').forEach(function (b) {
      b.onclick = function () {
        var p = b.getAttribute('data-cfg').split('|');
        draft[p[0]] = p[1];
        draft = H.normalizeCabin(draft, tp);
        updateUI(null);
      };
    });
    var bTplSave = document.getElementById('tpl-save-btn');
    if (bTplSave) bTplSave.onclick = function () {
      var nmEl = document.getElementById('tpl-name-in');
      var saved = self.sim.saveCabinTemplate(nmEl ? nmEl.value : '', tp.id, draft);
      if (saved) { draft.templateName = saved.name; if (nmEl) nmEl.value = ''; self.toast(t('templateSaved', { name: saved.name }), 'ok'); updateUI(null); }
    };

    function bindSeatSlider(el, key) {
      if (!el) return;
      el.oninput = function (e) {
        draft[key] = +e.target.value;
        if (draft.eco + draft.biz + draft.first < 1) {
          draft[key] = 1;
          e.target.value = 1;
          self.toast(t('minOneSeatWarn'), 'warn');
        }
        updateUI(e.target.id);
      };
    }
    bindSeatSlider(elE, 'eco');
    bindSeatSlider(elB, 'biz');
    bindSeatSlider(elF, 'first');
    if (elLav) elLav.oninput = function (e) { draft.lavatories = +e.target.value; draft = H.normalizeCabin(draft, tp); updateUI('cb-lav'); };

    document.getElementById('cb-save').onclick = function () {
      if (isFreighter && !route) { self.elModal.classList.add('hidden'); return; }
      if (!isFreighter && (draft.eco + draft.biz + draft.first) < 1) {
        self.toast(t('minOneSeatWarn'), 'warn');
        return;
      }
      if (route) {
        var preChk = opts.replaceRouteId
          ? self.sim.canMoveAircraftRoute(ac, opts.replaceRouteId, route, selFreq, draft)
          : self.sim.canAssignAircraftToRoute(ac, route, selFreq, draft);
        if (!preChk.ok) {
          self.toast(preChk.reason === 'disconnectedRotation' ? t('disconnectedRotation', { stations: (preChk.stations || []).join(', ') }) : t(preChk.reason || 'maxUtilReached'), 'warn');
          return;
        }
      }
      if (!isFreighter) {
        if (!self.sim.updateCabin(acId, draft, true)) {
          self.toast(t(self.sim._lastCabinError || 'minOneSeatWarn'), 'warn');
          return;
        }
      }
      self.elModal.classList.add('hidden');
      if (route) {
        var res = opts.replaceRouteId
          ? self.sim.moveAircraftRoute(acId, opts.replaceRouteId, route.id, selFreq)
          : self.sim.assignAircraft(acId, route.id, selFreq);
        if (res.ok) {
          if (window.FL.Audio) window.FL.Audio.playChime();
          self.toast(opts.replaceRouteId ? t('routeMoved', { reg: ac.reg, to: route.from + '↔' + route.to }) : t('assignedToast', { reg: ac.reg, from: route.from, to: route.to }), 'ok');
          self.sim.simulateDay(false);
        } else self.toast(t(res.reason || 'maxUtilReached'), 'warn');
      } else {
        if (window.FL.Audio) window.FL.Audio.playSnap();
        self.toast(t('cabinUpdated', { reg: ac.reg }), 'ok');
      }
      self.renderAll();
    };

    updateUI(null);
  };

  // ===================== OPERATIONS CENTER TAB (Crew HR / EASA FTL / A-C Checks / Ground / Partners) =====================
  UI.prototype.renderOpsTab = function () {
    var s = this.sim.state, self = this;
    s.crew = s.crew || { pilots: { regional: 0, narrow: 4, wide: 0 }, cabin: 8, salaryTier: 'market', morale: 82, autoHire: true };
    s.groundHandling = s.groundHandling || {};
    s.partnerships = s.partnerships || {};
    var req = this.sim.getCrewRequirements();

    function crewRow(labelKey, role, hired, needed) {
      var short = hired < needed;
      return '<div class="ops-row"><span>' + esc(t(labelKey)) + '</span>' +
        '<span class="mono ' + (short ? 'neg' : 'pos') + '"><b>' + hired + '</b> / ' + needed + '</span>' +
        '<span class="asg-btns"><button class="btn xs ghost" data-hf="' + role + '|1">+1</button><button class="btn xs ghost" data-hf="' + role + '|5">+5</button></span></div>';
    }

    var crewRoster = s.fleet.map(function (ac) {
      var cp = H.computeAircraftCrewPlan(ac, self.sim);
      if (cp.setsNeeded === 0) return '';
      return '<div class="ops-subrow mono"><span><b>' + esc(ac.reg) + '</b></span><span>' + cp.setsNeeded + '× ' + esc(t('crewSetsLbl')) + '</span><span>' + cp.dutyPerSetH + 'h / ' + cp.restRequiredH + 'h ' + esc(t('restLbl')) + '</span>' + (cp.reliefNeeded ? '<span class="tag blue">E1→E' + cp.setsNeeded + '</span>' : '') + '</div>';
    }).join('');

    var maintHtml = s.fleet.filter(function (ac) { return ac.ownership !== 'wet'; }).map(function (ac) {
      var aPct = Math.min(100, Math.round(((ac.fhSinceA || 0) / 500) * 100));
      var cPct = Math.min(100, Math.round(((ac.fhSinceC || 0) / 3500) * 100));
      var aLeft = Math.max(0, Math.round(500 - (ac.fhSinceA || 0)));
      var cLeft = Math.max(0, Math.round(3500 - (ac.fhSinceC || 0)));
      return '<div class="ops-maint-item">' +
        '<div class="lf-row"><b class="mono">' + esc(ac.reg) + '</b><span class="asg-btns"><button class="btn xs ' + (aPct >= 80 ? 'primary' : 'ghost') + '" data-chk="' + ac.id + '|A">' + esc(t('aCheckBtn')) + '</button><button class="btn xs ' + (cPct >= 80 ? 'primary' : 'ghost') + '" data-chk="' + ac.id + '|C">' + esc(t('cCheckBtn')) + '</button></span></div>' +
        '<div class="lf-row small muted"><span>A-Check (' + aLeft + ' FH ' + esc(t('fhRemaining')) + ')</span><span class="mono">' + aPct + '%</span></div><div class="bar-track"><div class="bar-fill ' + (aPct >= 95 ? 'low' : 'good') + '" style="width:' + aPct + '%"></div></div>' +
        '<div class="lf-row small muted"><span>C-Check (' + cLeft + ' FH ' + esc(t('fhRemaining')) + ')</span><span class="mono">' + cPct + '%</span></div><div class="bar-track"><div class="bar-fill ' + (cPct >= 90 ? 'low' : 'mid') + '" style="width:' + cPct + '%"></div></div>' +
      '</div>';
    }).join('');

    var stations = {}; stations[s.airline.hubCode] = true;
    s.routes.forEach(function (r) { stations[r.from] = true; stations[r.to] = true; });
    var hubCode = s.airline.hubCode;
    var ghHtml = Object.keys(stations).sort(function (a, b) {
      if (a === hubCode) return -1;
      if (b === hubCode) return 1;
      return self.sim.getAirportRouteCount(b) - self.sim.getAirportRouteCount(a);
    }).map(function (code) {
      var cur = s.groundHandling[code] || 'standard';
      var gMode = self.sim.getStationGateMode(code);
      var tr = self.sim.getAirportTraffic(code);
      var gc = self.sim.getGateLeaseCost(code);
      var noGates = tr.contactGatesTotal === 0;
      return '<div class="ops-st-block">' +
        '<div class="ops-st-head"><b class="mono">' + code + '</b>' +
          '<span class="muted small mono">' + (noGates ? esc(t('gateNoJetbridge')) : (t('gatesLbl') + ' ' + tr.contactGatesUsed + '/' + tr.contactGatesTotal + ' (' + tr.gateOccupancyPct + '%)')) + '</span>' +
        '</div>' +
        '<div class="ops-row"><span class="muted small">' + esc(t('groundLbl')) + '</span><div class="seg-switch compact">' +
          '<button class="' + (cur === 'economy' ? 'active' : '') + '" data-gh="' + code + '|economy">' + esc(t('ghEconomy')) + '</button>' +
          '<button class="' + (cur === 'standard' ? 'active' : '') + '" data-gh="' + code + '|standard">' + esc(t('ghStandard')) + '</button>' +
          '<button class="' + (cur === 'self' ? 'active' : '') + '" data-gh="' + code + '|self">' + esc(t('ghSelf')) + '</button>' +
        '</div></div>' +
        '<div class="ops-row"><span class="muted small">' + esc(t('gatesLbl')) + '</span><div class="seg-switch compact">' +
          '<button class="' + (gMode === 'contact' ? 'active' : '') + '" data-gt="' + code + '|contact"' + (noGates ? ' disabled' : '') + ' title="' + (gc.cost > 0 ? fmtCompactMoney(gc.cost) : '') + '">' + esc(t('gateContact')) + (gc.cost > 0 && gMode !== 'contact' ? ' (' + fmtCompactMoney(gc.cost) + ')' : '') + '</button>' +
          '<button class="' + (gMode === 'remote' ? 'active' : '') + '" data-gt="' + code + '|remote">' + esc(t('gateRemote')) + '</button>' +
        '</div></div>' +
      '</div>';
    }).join('');

    var partners = self.sim.getPartnerCandidates();
    var pHtml = partners.length ? partners.slice(0, 8).map(function (rv) {
      var tier = s.partnerships[rv.id];
      return '<div class="ops-row"><span><i class="dot" style="background:' + rv.color + ';display:inline-block;width:7px;height:7px;border-radius:2px;margin-right:4px"></i>' + esc(rv.name) + '</span>' +
        (tier === 'codeshare'
          ? '<span class="tag green">Codeshare</span>'
          : '<span class="asg-btns">' +
              (tier !== 'interline' ? '<button class="btn xs ghost" data-pt="' + rv.id + '|interline">Interline</button>' : '<span class="tag blue">Interline</span>') +
              '<button class="btn xs primary" data-pt="' + rv.id + '|codeshare">Codeshare</button>' +
            '</span>') +
      '</div>';
    }).join('') : '<div class="muted small">' + esc(t('noPartnerCand')) + '</div>';

    var dirs = window.FL.DIRECTORS || [];
    s.directors = s.directors || {};
    var dirHtml = dirs.length ? '<div class="dir-grid">' + dirs.map(function (d) {
      var hired = !!s.directors[d.id];
      return '<div class="dir-card' + (hired ? ' hired' : '') + '">' +
        '<div><b>' + esc(t(d.key)) + '</b><div class="sub">' + esc(t(d.key + 'Desc')) + '</div></div>' +
        '<div class="lf-row small"><span class="mono muted">' + fmtCompactMoney(d.monthlySalary) + esc(t('perMonth')) + '</span>' +
        '<button class="btn xs ' + (hired ? 'danger-ghost' : 'primary') + '" data-dir="' + d.id + '">' + esc(hired ? t('fireDirBtn') : t('hireDirBtn')) + '</button></div>' +
      '</div>';
    }).join('') + '</div>' : '';

    this.elDrawerBody.innerHTML =
      (dirHtml ? '<div class="card"><div class="card-title">' + esc(t('directorsTitle')) + '</div>' + dirHtml + '</div>' : '') +
      '<div class="card">' +
        '<div class="card-head"><div class="card-title">' + esc(t('opsCrewTitle')) + '</div>' + (req.shortage > 0 ? '<button class="btn xs ok" id="ops-fill">' + esc(t('crewFillBtn')) + '</button>' : '<span class="tag green">' + esc(t('crewMorale')) + ': ' + (s.crew.morale || 82) + '%</span>') + '</div>' +
        (req.shortage > 0 ? '<div class="warn-strip small">' + ICONS.warn + ' ' + esc(t('crewShortageWarn', { n: req.shortage })) + '</div>' : '') +
        crewRow('pilotsRegional', 'regional', s.crew.pilots.regional || 0, req.regional) +
        crewRow('pilotsNarrow', 'narrow', s.crew.pilots.narrow || 0, req.narrow) +
        crewRow('pilotsWide', 'wide', s.crew.pilots.wide || 0, req.wide) +
        crewRow('cabinCrewLbl', 'cabin', s.crew.cabin || 0, req.cabin) +
        '<div class="cfg-row"><span class="cfg-lbl">' + esc(t('crewSalary')) + '</span><div class="seg-switch compact full">' +
          ['low', 'market', 'high'].map(function (st) { return '<button class="' + (s.crew.salaryTier === st ? 'active' : '') + '" data-sal="' + st + '">' + esc(t(st === 'low' ? 'salLow' : (st === 'high' ? 'salHigh' : 'salMarket'))) + '</button>'; }).join('') +
        '</div></div>' +
        '<label class="toggle-row small"><input type="checkbox" id="ops-autohire"' + ((s.crew.autoHire && s.airline.automation && s.airline.automation.autoCrew) ? ' checked' : '') + '/><span>' + esc(t('crewAutoHire')) + '</span></label>' +
        (crewRoster ? '<div class="ops-roster">' + crewRoster + '</div>' : '') +
      '</div>' +
      '<div class="card"><div class="card-title">' + esc(t('opsMaintTitle')) + '</div>' + (maintHtml || '<div class="muted small">—</div>') + '</div>' +
      '<div class="card"><div class="card-title">' + esc(t('opsGroundTitle')) + ' <span class="muted small">(' + esc(t('ghSetupCost')) + ')</span></div>' + ghHtml + '</div>' +
      '<div class="card"><div class="card-title">' + esc(t('opsPartnerTitle')) + '</div>' + pHtml + '</div>';

    this.elDrawerBody.querySelectorAll('[data-dir]').forEach(function (b) {
      b.onclick = function () {
        var r = self.sim.toggleDirector(b.getAttribute('data-dir'));
        if (r && r.ok) {
          if (r.hired && r.director) self.toast(t('dirHiredToast', { name: t(r.director.key) }), 'ok');
          self.renderAll();
        }
      };
    });

    var bf = document.getElementById('ops-fill');
    if (bf) bf.onclick = function () {
      var r = self.sim.autoFillCrew();
      if (!r.ok) self.toast(t(r.reason || 'notEnoughCash'), 'warn');
      else if (r.cost > 0) self.toast(t('crewFilledToast', { cost: fmtCompactMoney(r.cost) }), 'ok');
      self.renderOpsTab(); self.renderTopHud();
    };
    document.getElementById('ops-autohire').onchange = function (e) { self.sim.setAutoCrew(e.target.checked); };
    this.elDrawerBody.querySelectorAll('[data-hf]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-hf').split('|'); var r = self.sim.hireCrew(p[0], +p[1]); if (!r.ok) self.toast(t('notEnoughCash'), 'warn'); self.renderOpsTab(); self.renderTopHud(); }; });
    this.elDrawerBody.querySelectorAll('[data-sal]').forEach(function (b) { b.onclick = function () { self.sim.setCrewSalaryTier(b.getAttribute('data-sal')); self.renderAll(); }; });
    this.elDrawerBody.querySelectorAll('[data-chk]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-chk').split('|'); var r = self.sim.runCheck(p[0], p[1]); if (r.ok) { self.toast(p[1] + '-Check OK (-' + fmtCompactMoney(r.cost) + ')', 'ok'); self.renderAll(); } else self.toast(t('notEnoughCash'), 'warn'); }; });
    this.elDrawerBody.querySelectorAll('[data-gh]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-gh').split('|'); var r = self.sim.setGroundHandling(p[0], p[1]); if (!r.ok) self.toast(t('notEnoughCash'), 'warn'); self.renderOpsTab(); self.renderTopHud(); }; });
    this.elDrawerBody.querySelectorAll('[data-gt]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-gt').split('|'); var r = self.sim.setStationGateMode(p[0], p[1]); if (!r.ok) self.toast(t(r.reason || 'notEnoughCash'), 'warn'); else if (r.cost > 0) self.toast(p[0] + ' ' + t('gateContact') + ' (-' + fmtCompactMoney(r.cost) + ')', 'ok'); self.renderOpsTab(); self.renderTopHud(); }; });
    this.elDrawerBody.querySelectorAll('[data-pt]').forEach(function (b) {
      b.onclick = function () {
        var p = b.getAttribute('data-pt').split('|');
        var r = self.sim.signPartnership(p[0], p[1]);
        if (r.ok) { if (window.FL.Audio) window.FL.Audio.playChime(); self.toast(p[1] + ' OK (-' + fmtCompactMoney(r.cost) + ')', 'ok'); self.renderOpsTab(); self.renderTopHud(); }
        else self.toast(r.reason === 'ratingTooLow' ? ('Min ★ ' + r.minRating) : t('notEnoughCash'), 'warn');
      };
    });
  };

  // ===================== GANTT =====================
  UI.prototype.renderGanttTab = function () {
    var s = this.sim.state, self = this, isWeek = this.ganttMode === 'weekly';
    var days = window.FL.I18N[window.FL.getLang()].weekdays, hours = ['00', '04', '08', '12', '16', '20', '24'];
    var palette = window.FL.getTheme() === 'dark' ? ['#5b9bd5', '#3d9970', '#7c8da0', '#38998f', '#8d7cb8'] : ['#1d4f91', '#1c7c54', '#4b5563', '#0f766e', '#6d28d9'];
    var waveHours = { morning: 7, midday: 13, evening: 18, night: 23 };
    var html = '<div class="gantt-toolbar"><div class="seg-switch"><button class="' + (!isWeek ? 'active' : '') + '" data-gm="daily">' + esc(t('ganttDaily')) + '</button><button class="' + (isWeek ? 'active' : '') + '" data-gm="weekly">' + esc(t('ganttWeekly')) + '</button></div><div class="gantt-legend"><span><i class="sw" style="background:' + palette[0] + '"></i>' + esc(t('ganttFlight')) + '</span><span><i class="sw" style="background:var(--amber)"></i>' + esc(t('ganttMaint')) + '</span><span><i class="sw" style="background:var(--red)"></i>' + esc(t('ganttDelay')) + '</span></div></div>';
    if (!s.fleet.length) {
      html += '<div class="empty-state">' + esc(t('ganttNoFleet')) + '</div>';
      this.elDrawerBody.innerHTML = html;
      this.elDrawerBody.querySelectorAll('[data-gm]').forEach(function (b) { b.onclick = function () { self.ganttMode = b.getAttribute('data-gm'); self.renderGanttTab(); }; });
      return;
    }
    html += '<div class="gantt-table"><div class="gantt-axis"><div class="g-label">' + esc(t('colAircraft')) + '</div><div class="g-track axis">' + (isWeek ? days.map(function (d) { return '<span>' + esc(d) + '</span>'; }).join('') : hours.map(function (h) { return '<span class="mono">' + h + ':00</span>'; }).join('')) + '</div><div class="g-util">' + esc(t('colUtil')) + '</div></div>';
    s.fleet.forEach(function (ac) {
      var tp = AIRCRAFT_MAP[ac.typeId], usedH = self.sim.getAircraftUsedHours(ac), idleW = Math.max(0, Math.round((24 - usedH) * 7)), blocks = '';
      function addWrappedBlock(startPct, widthPct, cls, bg, label, title) {
        if (widthPct <= 0.1) return;
        var sP = ((startPct % 100) + 100) % 100;
        var rem = Math.min(100, widthPct);
        var titleAttr = title ? (' title="' + esc(title) + '"') : '';
        var p1 = Math.min(100 - sP, rem);
        if (p1 > 0.2) blocks += '<div class="g-block ' + cls + '" style="left:' + sP.toFixed(1) + '%;width:' + p1.toFixed(1) + '%;background:' + bg + '"' + titleAttr + '>' + (p1 > 8 ? label : '') + '</div>';
        var p2 = rem - p1;
        if (p2 > 0.2) blocks += '<div class="g-block ' + cls + '" style="left:0.0%;width:' + p2.toFixed(1) + '%;background:' + bg + '"' + titleAttr + '>' + (p1 <= 8 && p2 > 8 ? label : '') + '</div>';
      }
      if (!isWeek) {
        var firstAsg = ac.assignments && ac.assignments[0];
        var startH = firstAsg && waveHours[firstAsg.wave] !== undefined ? waveHours[firstAsg.wave] : 7;
        var cur = (startH / 24) * 100;
        var startCur = cur;
        var cp = H.computeAircraftCrewPlan(ac, self.sim);
        ac.assignments.forEach(function (asg, idx) {
          var r = self.sim.getRoute(asg.routeId); if (!r) return;
          var legH = ((r.distKm / tp.speedKmh) + 0.42) * 2;
          var taH = (H.computeTurnaroundBreakdown(tp, ac.cabin, r.distKm, self.sim.getRouteGroundTier(r), self.sim.getRouteGateMode(r)).totalMin / 60) * 2;
          if (asg.freqPerDay < 1) {
            var hfw = ((legH * 0.5) / 24) * 100;
            var htw = ((taH * 0.5) / 24) * 100;
            addWrappedBlock(cur, hfw, 'mono', palette[idx % palette.length], r.from + '-' + r.to, r.from + '↔' + r.to + ' (0.5x)');
            cur += hfw;
            if (htw > 0.4) addWrappedBlock(cur, htw, 'maint', 'var(--amber)', '', t('turnaroundTitle'));
            cur += htw;
          } else {
            var intF = Math.max(1, Math.round(asg.freqPerDay));
            for (var fk = 0; fk < intF; fk++) {
              var fw = (legH / 24) * 100;
              var tw = (taH / 24) * 100;
              addWrappedBlock(cur, fw, 'mono', palette[idx % palette.length], r.from + '-' + r.to, r.from + '↔' + r.to);
              cur += fw;
              if (tw > 0.4) addWrappedBlock(cur, tw, 'maint', 'var(--amber)', '', t('turnaroundTitle'));
              cur += tw;
            }
          }
        });
        if ((ac.lastDelayMin || 0) > 0) {
          var dwPct = Math.max(1.2, (ac.lastDelayMin / 1440) * 100);
          addWrappedBlock(cur, dwPct, 'delay', 'var(--red)', '', t('ganttDelay') + ': ' + ac.lastDelayMin + 'm');
        }
        if (cp.reliefNeeded && usedH > 9.5) {
          var swapLeft = Math.max(0, Math.min(90, ((startCur + (cur - startCur) * 0.52) % 100)));
          var swapLbl = cp.setsNeeded >= 3 ? 'E1→E2→E3' : 'E1→E2';
          blocks += '<div class="g-crew-swap mono" style="left:' + swapLeft.toFixed(1) + '%" title="' + esc(t('crewSwapLbl')) + '">' + swapLbl + '</div>';
        }
      } else {
        for (var d = 0; d < 7; d++) {
          var bl = (d / 7) * 100, dw = 100 / 7, isM = (d === ac.weeklyMaintDay && ac.ownership !== 'wet');
          if (isM) blocks += '<div class="g-block maint" style="left:' + (bl + 0.5).toFixed(1) + '%;width:' + (dw * 0.28).toFixed(1) + '%;background:var(--amber)">' + ICONS.wrench + '</div>';
          var fp = Math.min(0.95, usedH / 24);
          if (fp > 0) { var lo = isM ? dw * 0.36 : 0.4, av = Math.max(0.5, dw - lo - 0.5), bw = Math.max(av * 0.38, av * fp); blocks += '<div class="g-block mono" style="left:' + (bl + lo).toFixed(1) + '%;width:' + bw.toFixed(1) + '%;background:' + palette[0] + '">' + (bw > 4.6 ? Math.round(fp * 100) + '%' : '') + '</div>'; }
        }
      }
      html += '<div class="gantt-row"><div class="g-label"><b class="mono">' + esc(ac.reg) + '</b><small class="muted">' + esc(tp.name.replace('Airbus ', '').replace('Boeing ', '')) + '</small></div><div class="g-track">' + blocks + '</div><div class="g-util mono"><b>' + Math.round((usedH / 24) * 100) + '%</b><small class="muted">' + idleW + esc(t('ganttHoursFree')) + '</small></div></div>';
    });
    html += '</div>';
    this.elDrawerBody.innerHTML = html;
    this.elDrawerBody.querySelectorAll('[data-gm]').forEach(function (b) { b.onclick = function () { self.ganttMode = b.getAttribute('data-gm'); self.renderGanttTab(); }; });
  };

  // ===================== MARKET TAB =====================
  UI.prototype.renderMarketTab = function () {
    var s = this.sim.state, self = this;
    var orders = s.aircraftOrders || [];
    var html = '<div class="seg-switch full">' + ['lease', 'wet', 'used', 'new'].map(function (k) { return '<button class="' + (this.marketTab === k ? 'active' : '') + '" data-mt="' + k + '">' + esc(t(k === 'lease' ? 'tabLease' : (k === 'wet' ? 'tabWet' : (k === 'used' ? 'tabUsed' : 'tabNew')))) + '</button>'; }, this).join('') + '</div>';

    if (orders.length > 0 || this.marketTab === 'new') {
      var ordRows = orders.length ? orders.map(function (o) {
        return '<div class="order-row">' +
          '<div><b class="mono">' + o.qty + '× ' + esc(o.typeName) + '</b> <span class="tag mono">' + esc(o.engineName || '') + '</span></div>' +
          '<div class="right-col"><span class="tag blue mono">' + esc(t('deliveryEtaDays', { d: o.daysLeft })) + '</span></div>' +
        '</div>';
      }).join('') : '<div class="muted small">' + esc(t('orderPendingEmpty')) + '</div>';
      html += '<div class="orderbook-card"><div class="card-title">' + esc(t('orderBookTitle')) + (orders.length ? ' (' + orders.length + ')' : '') + '</div>' + ordRows + '</div>';
    }

    if (this.marketTab === 'wet') html += '<div class="info-strip">' + esc(t('wetHint')) + '</div>';
    if (this.marketTab !== 'used') {
      html += '<div class="chip-row">' + ['all', 'regional', 'narrow', 'wide', 'cargo'].map(function (c) {
        var lblKey = c === 'all' ? 'catAll' : (c === 'regional' ? 'catRegional' : (c === 'narrow' ? 'catNarrow' : (c === 'wide' ? 'catWide' : 'catCargo')));
        return '<button class="chip-btn' + (this.marketCat === c ? ' active' : '') + '" data-mc="' + c + '">' + esc(t(lblKey)) + '</button>';
      }, this).join('') + '</div>';
    }

    html += '<div class="chip-row mt-6">' +
      [
        { id: 'all', label: t('mfrAll') },
        { id: 'Airbus', label: 'Airbus' },
        { id: 'Boeing', label: 'Boeing' },
        { id: 'other', label: t('mfrOther') }
      ].map(function (m) {
        return '<button class="chip-btn' + (this.marketMfr === m.id ? ' active' : '') + '" data-mmfr="' + m.id + '">' + esc(m.label) + '</button>';
      }, this).join('') +
      '</div>' +
      '<div class="ap-picker mt-6" style="display:flex;align-items:center;gap:8px">' +
        '<input id="mkt-search" type="text" value="' + esc(this.marketSearch || '') + '" placeholder="' + esc(t('marketSearchPh')) + '" autocomplete="off" style="flex:1"/>' +
        '<span id="mkt-count" class="muted small mono" style="white-space:nowrap"></span>' +
      '</div>' +
      '<div id="mkt-cards-host"></div>';

    this.elDrawerBody.innerHTML = html;

    var hostEl = document.getElementById('mkt-cards-host');
    var countEl = document.getElementById('mkt-count');

    function matchesFilters(tp) {
      if (!tp) return false;
      if (self.marketTab !== 'used' && self.marketCat !== 'all' && tp.category !== self.marketCat) return false;
      if (self.marketMfr === 'Airbus' && tp.manufacturer !== 'Airbus') return false;
      if (self.marketMfr === 'Boeing' && tp.manufacturer !== 'Boeing') return false;
      if (self.marketMfr === 'other' && (tp.manufacturer === 'Airbus' || tp.manufacturer === 'Boeing')) return false;
      var q = (self.marketSearch || '').trim().toLowerCase();
      if (q) {
        var hay = (tp.name + ' ' + tp.manufacturer + ' ' + tp.id).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }

    function renderMarketCards() {
      if (!hostEl) return;
      var cardsHtml = '';
      var matchedCount = 0;

      if (self.marketTab === 'used') {
        var filteredUsed = (s.usedMarket || []).filter(function (u) { return matchesFilters(AIRCRAFT_MAP[u.typeId]); });
        matchedCount = filteredUsed.length;
        filteredUsed.forEach(function (u) {
          var tp = AIRCRAFT_MAP[u.typeId];
          var eng = self.sim.getEngineSpec ? self.sim.getEngineSpec(tp.id, u.engineId) : null;
          var ph = window.FL.AircraftArt ? '<div class="ac-profile-thumb">' + window.FL.AircraftArt.renderProfile(tp.id, null, { height: 48 }) + '</div>' : '';
          cardsHtml += '<div class="card market-card"><div class="card-head"><div><div class="route-title">' + esc(tp.name) + (tp.isFreighter ? ' <span class="tag cargo">' + esc(t('freighterBadge')) + '</span>' : '') + '</div><div class="sub">' + esc(t('age')) + ': ' + u.ageYears.toFixed(1) + 'y · ' + u.condition + '%' + (eng ? ' · ' + esc(eng.name) : '') + (u.fromBankrupt ? ' · <span class="tag low">' + esc(u.fromBankrupt) + '</span>' : '') + '</div></div><div class="right-col"><div class="profit-badge mono">' + fmtCompactMoney(u.price) + '</div></div></div>' + ph + '<div class="card-foot"><button class="btn xs ghost" data-pr="' + tp.id + '">' + esc(t('previewRange')) + '</button><button class="btn xs ok ml-auto" data-bu="' + u.id + '">' + esc(t('buyNow')) + '</button></div></div>';
        });
      } else {
        var filteredTypes = AIRCRAFT_TYPES.filter(matchesFilters);
        matchedCount = filteredTypes.length;
        filteredTypes.forEach(function (tp) {
          var isDry = self.marketTab === 'lease', isWet = self.marketTab === 'wet', isNew = self.marketTab === 'new';
          var engList = window.FL.getEngineOptionsForType ? window.FL.getEngineOptionsForType(tp) : [];
          var selEngId = self.marketEngines[tp.id] || (engList[0] ? engList[0].id : null);
          var engObj = engList.find(function (e) { return e.id === selEngId; }) || engList[0] || { id: null, name: 'Standard', fuelMult: 1, maintMult: 1, priceDelta: 0 };
          var selQty = self.marketOrderQty[tp.id] || 1;
          var quote = (isNew && self.sim.getOrderQuote) ? self.sim.getOrderQuote(tp.id, selQty, engObj.id) : null;
          var wetWeekly = Math.max(20000, Math.round(tp.wetLeaseWeekly + Math.round((engObj.priceDelta || 0) * 0.0011)));

          var price = isWet
            ? fmtCompactMoney(wetWeekly) + t('perWeek')
            : (isDry
                ? fmtCompactMoney(Math.max(50000, Math.round(tp.monthlyLease + Math.round((engObj.priceDelta || 0) * 0.0045)))) + t('perMonth')
                : fmtCompactMoney(quote ? quote.totalPrice : Math.round(tp.listPrice + (engObj.priceDelta || 0))));

          var engHtml = '';
          if (engList.length) {
            var fDelta = Math.round((engObj.fuelMult - 1) * 100);
            var mDelta = Math.round((engObj.maintMult - 1) * 100);
            engHtml =
              '<div class="engine-select-row">' +
                '<span class="muted">' + esc(t('engineLabel')) + '</span>' +
                '<select data-eng="' + tp.id + '" style="flex:1">' + engList.map(function (e) { return '<option value="' + e.id + '"' + (e.id === engObj.id ? ' selected' : '') + '>' + esc(e.name) + '</option>'; }).join('') + '</select>' +
              '</div>' +
              '<div class="engine-meta mono">' +
                '<span>' + esc(t('engineFuel')) + ': <b class="' + (fDelta < 0 ? 'pos' : (fDelta > 0 ? 'neg' : '')) + '">' + (fDelta > 0 ? '+' : '') + fDelta + '%</b></span>' +
                '<span>' + esc(t('engineMaint')) + ': <b class="' + (mDelta < 0 ? 'pos' : (mDelta > 0 ? 'neg' : '')) + '">' + (mDelta > 0 ? '+' : '') + mDelta + '%</b></span>' +
              '</div>';
          }

          var orderHtml = '';
          if (isNew && quote) {
            orderHtml =
              '<div class="engine-select-row" style="justify-content:space-between">' +
                '<span class="muted">' + esc(t('orderQtyLbl')) + '</span>' +
                '<div class="row-gap">' + [1, 3, 5, 10].map(function (q) { return '<button type="button" class="chip-btn' + (selQty === q ? ' active' : '') + '" data-oqty="' + tp.id + '|' + q + '">' + q + '×</button>'; }).join('') + '</div>' +
              '</div>' +
              '<div class="engine-meta mono">' +
                (quote.discount > 0 ? '<span class="tag green">' + esc(t('orderBulkDisc', { pct: Math.round(quote.discount * 100) })) + '</span>' : '') +
                '<span>' + esc(t('orderDepositLbl')) + ': <b>' + fmtCompactMoney(quote.deposit) + '</b></span>' +
                '<span>' + esc(t('orderDeliveryDays', { d: quote.leadDays })) + '</span>' +
              '</div>';
          }

          var ws = esc(t('weekShort'));
          var btns = isWet
            ? '<button class="btn xs ok" data-wl="' + tp.id + '|4">4' + ws + '</button><button class="btn xs ok" data-wl="' + tp.id + '|8">8' + ws + '</button><button class="btn xs ok" data-wl="' + tp.id + '|12">12' + ws + '</button>'
            : (isDry
                ? '<button class="btn xs ok ml-auto" data-dl="' + tp.id + '">' + esc(t('leaseNow')) + '</button>'
                : '<button class="btn xs ok ml-auto" data-ord="' + tp.id + '">' + esc(t('orderAircraftBtn')) + ' (' + selQty + '×)</button>');
          var ph = window.FL.AircraftArt ? '<div class="ac-profile-thumb">' + window.FL.AircraftArt.renderProfile(tp.id, null, { height: 48 }) + '</div>' : '';
          var specHtml = tp.isFreighter
            ? '<div class="spec-grid mono"><span>' + esc(t('cargoPayloadLbl')) + ': <b>' + tp.cargoTon + 't</b></span><span>' + esc(t('range')) + ': <b>' + fmtNum(tp.rangeKm) + ' km</b></span><span>' + tp.fuelBurnPerKm + ' L/km</span></div>'
            : '<div class="spec-grid mono"><span>' + esc(t('seats')) + ': <b>' + tp.maxSeats + '</b></span><span>' + esc(t('range')) + ': <b>' + fmtNum(tp.rangeKm) + ' km</b></span><span>' + tp.fuelBurnPerKm + ' L/km</span></div>';

          cardsHtml += '<div class="card market-card"><div class="card-head"><div><div class="route-title">' + esc(tp.name) + (tp.isFreighter ? ' <span class="tag cargo">' + esc(t('freighterBadge')) + '</span>' : ' <span class="tag mono">' + esc((tp.cabinLayout && tp.cabinLayout.layoutLabel) || '') + '</span>') + '</div><div class="sub">' + tp.manufacturer + ' · ' + esc(t('minRunway')) + ': ' + tp.minRunwayM + 'm</div></div><div class="right-col"><div class="profit-badge mono">' + price + '</div></div></div>' + ph + specHtml + engHtml + orderHtml + '<div class="card-foot"><button class="btn xs ghost" data-pr="' + tp.id + '">' + esc(t('previewRange')) + '</button><div class="ml-auto row-gap">' + btns + '</div></div></div>';
        });
      }

      if (countEl) countEl.textContent = t('marketModelsCount', { n: matchedCount });
      hostEl.innerHTML = cardsHtml || '<div class="empty-state">' + esc(t('noMarketMatches')) + '</div>';

      hostEl.querySelectorAll('[data-eng]').forEach(function (sel) { sel.onchange = function () { self.marketEngines[sel.getAttribute('data-eng')] = sel.value; renderMarketCards(); }; });
      hostEl.querySelectorAll('[data-oqty]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-oqty').split('|'); self.marketOrderQty[p[0]] = +p[1]; renderMarketCards(); }; });
      hostEl.querySelectorAll('[data-pr]').forEach(function (b) { b.onclick = function () { var tp = AIRCRAFT_MAP[b.getAttribute('data-pr')], code = self.inspectedAirport || s.airline.hubCode; self.map.layers.range = true; self.map.rangePreview = { code: code, rangeKm: tp.rangeKm, label: tp.name }; self.map.focusAirport(code, tp.rangeKm > 9000 ? 1.5 : 2.5); self.renderTopHud(); }; });
      hostEl.querySelectorAll('[data-dl]').forEach(function (b) { b.onclick = function () { var id = b.getAttribute('data-dl'), r = self.sim.leaseAircraft(id, self.marketEngines[id]); if (r.ok) { if (window.FL.Audio) window.FL.Audio.playChime(); self.toast(t('acquiredToast', { name: r.type.name, reg: r.aircraft.reg }), 'ok'); self.renderAll(); } else self.toast(t((r && r.reason) || 'notEnoughCash'), 'warn'); }; });
      hostEl.querySelectorAll('[data-wl]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-wl').split('|'); var r = self.sim.wetLeaseAircraft(p[0], +p[1], self.marketEngines[p[0]]); if (r.ok) { if (window.FL.Audio) window.FL.Audio.playChime(); self.toast(t('acquiredToast', { name: r.type.name, reg: r.aircraft.reg }), 'ok'); self.renderAll(); } else self.toast(t((r && r.reason) || 'notEnoughCash'), 'warn'); }; });
      hostEl.querySelectorAll('[data-ord]').forEach(function (b) {
        b.onclick = function () {
          var id = b.getAttribute('data-ord'), qty = self.marketOrderQty[id] || 1, engId = self.marketEngines[id];
          var r = self.sim.orderNewAircraft(id, qty, engId);
          if (r && r.ok) {
            if (window.FL.Audio) window.FL.Audio.playChime();
            self.toast(t('orderPlacedToast', { qty: qty, name: r.type.name, deposit: fmtCompactMoney(r.deposit) }), 'ok');
            self.renderAll();
          } else {
            self.toast(t((r && r.reason) || 'notEnoughCash'), 'warn');
          }
        };
      });
      hostEl.querySelectorAll('[data-bu]').forEach(function (b) { b.onclick = function () { var r = self.sim.buyUsedAircraft(b.getAttribute('data-bu')); if (r.ok) { if (window.FL.Audio) window.FL.Audio.playChime(); self.toast(t('acquiredToast', { name: r.type.name, reg: r.aircraft.reg }), 'ok'); self.renderAll(); } else self.toast(t('notEnoughCash'), 'warn'); }; });
    }

    this.elDrawerBody.querySelectorAll('[data-mt]').forEach(function (b) { b.onclick = function () { self.marketTab = b.getAttribute('data-mt'); self.renderMarketTab(); }; });
    this.elDrawerBody.querySelectorAll('[data-mc]').forEach(function (b) { b.onclick = function () { self.marketCat = b.getAttribute('data-mc'); self.renderMarketTab(); }; });
    this.elDrawerBody.querySelectorAll('[data-mmfr]').forEach(function (b) { b.onclick = function () { self.marketMfr = b.getAttribute('data-mmfr'); self.renderMarketTab(); }; });
    var searchIn = document.getElementById('mkt-search');
    if (searchIn) searchIn.oninput = function (e) { self.marketSearch = e.target.value; renderMarketCards(); };

    renderMarketCards();
  };

  // ===================== FINANCE TAB (with Macro Index & 3-Mode Chart) =====================
  UI.prototype.renderFinanceTab = function () {
    var s = this.sim.state, self = this, pl = s.lastPL || { ticketRev: 0, cargoRev: 0, ancillaryRev: 0, ffpRev: 0, hedgeDelta: 0, fxDelta: 0, fuelCost: 0, airportCost: 0, atcCost: 0, deicingCost: 0, crewMaintCost: 0, amenityCost: 0, delayCompCost: 0, leaseCost: 0, loanCost: 0, ffpCost: 0, directorCost: 0, netProfit: 0, totalPax: 0, avgLF: 0, totalASK: 0, totalRPK: 0 };
    var totRev = pl.totalRev != null ? pl.totalRev : (pl.ticketRev + (pl.cargoRev || 0) + pl.ancillaryRev + (pl.ffpRev || 0));
    var totCost = pl.totalCost != null ? pl.totalCost : (pl.fuelCost + pl.airportCost + (pl.atcCost || 0) + (pl.deicingCost || 0) + pl.crewMaintCost + (pl.amenityCost || 0) + pl.delayCompCost + pl.leaseCost + pl.loanCost + (pl.ffpCost || 0) + (pl.directorCost || 0));
    var auto = s.airline.automation;
    var mac = s.macro || { demandIndex: 1.0, phase: 'steady' };
    var macLbl = t(mac.phase === 'boom' ? 'macroBoom' : (mac.phase === 'soft' ? 'macroSoft' : 'macroSteady'));
    var fm = this.finChartMode || 'fin';
    this.elDrawerBody.innerHTML =
      '<div class="kpi-grid"><div class="kpi"><span class="lbl">' + esc(t('totalPax')) + '</span><b class="mono">' + fmtNum(pl.totalPax) + '</b></div><div class="kpi"><span class="lbl">' + esc(t('avgLF')) + '</span><b class="mono">' + pl.avgLF + '%</b></div><div class="kpi"><span class="lbl">' + esc(t('macroIndex')) + '</span><b class="mono ' + (mac.demandIndex >= 1.02 ? 'pos' : (mac.demandIndex <= 0.96 ? 'neg' : '')) + '">' + Math.round(mac.demandIndex * 100) + ' (' + esc(macLbl) + ')</b></div><div class="kpi"><span class="lbl">' + esc(t('kpiRask')) + '</span><b class="mono">' + (pl.totalASK > 0 ? ((totRev / pl.totalASK) * 100).toFixed(1) : '0.0') + '¢</b></div><div class="kpi"><span class="lbl">' + esc(t('kpiCask')) + '</span><b class="mono">' + (pl.totalASK > 0 ? ((totCost / pl.totalASK) * 100).toFixed(1) : '0.0') + '¢</b></div><div class="kpi"><span class="lbl">' + esc(t('kpiYield')) + '</span><b class="mono">$' + (pl.totalRPK > 0 ? (pl.ticketRev / pl.totalRPK).toFixed(2) : '0.00') + '</b></div></div>' +
      '<div class="card"><div class="card-title">' + esc(t('plToday')) + '</div>' +
        '<div class="pl-row pos"><span>' + esc(t('revTicket')) + '</span><b class="mono">+' + fmtMoney(pl.ticketRev) + '</b></div>' +
        '<div class="pl-row pos"><span>' + esc(t('revCargo')) + '</span><b class="mono">+' + fmtMoney(pl.cargoRev || 0) + '</b></div>' +
        '<div class="pl-row pos"><span>' + esc(t('revAncillary')) + '</span><b class="mono">+' + fmtMoney(pl.ancillaryRev) + '</b></div>' +
        '<div class="pl-row ' + (((pl.ffpRev || 0) - (pl.ffpCost || 0)) >= 0 ? 'pos' : 'neg') + '"><span>' + esc(t('revFfp')) + '</span><b class="mono">' + (((pl.ffpRev || 0) - (pl.ffpCost || 0)) >= 0 ? '+' : '') + fmtMoney((pl.ffpRev || 0) - (pl.ffpCost || 0)) + '</b></div>' +
        '<div class="pl-row ' + (pl.hedgeDelta >= 0 ? 'pos' : 'neg') + '"><span>' + esc(t('revHedge')) + '</span><b class="mono">' + (pl.hedgeDelta >= 0 ? '+' : '') + fmtMoney(pl.hedgeDelta) + '</b></div>' +
        '<div class="pl-row ' + (pl.fxDelta >= 0 ? 'pos' : 'neg') + '"><span>' + esc(t('revFx')) + '</span><b class="mono">' + (pl.fxDelta >= 0 ? '+' : '') + fmtMoney(pl.fxDelta) + '</b></div>' +
        '<div class="pl-row neg"><span>' + esc(t('costFuel')) + '</span><b class="mono">-' + fmtMoney(pl.fuelCost) + '</b></div>' +
        '<div class="pl-row neg"><span>' + esc(t('costAirport')) + '</span><b class="mono">-' + fmtMoney(pl.airportCost) + '</b></div>' +
        '<div class="pl-row neg"><span>' + esc(t('costAtc')) + '</span><b class="mono">-' + fmtMoney(pl.atcCost || 0) + '</b></div>' +
        '<div class="pl-row neg"><span>' + esc(t('costDeicing')) + '</span><b class="mono">-' + fmtMoney(pl.deicingCost || 0) + '</b></div>' +
        '<div class="pl-row neg"><span>' + esc(t('costCrewMaint')) + '</span><b class="mono">-' + fmtMoney(pl.crewMaintCost) + '</b></div>' +
        '<div class="pl-row neg"><span>' + esc(t('wfAmenity')) + '</span><b class="mono">-' + fmtMoney(pl.amenityCost || 0) + '</b></div>' +
        '<div class="pl-row neg"><span>' + esc(t('costDelayComp')) + '</span><b class="mono">-' + fmtMoney(pl.delayCompCost) + '</b></div>' +
        '<div class="pl-row neg"><span>' + esc(t('costLease')) + '</span><b class="mono">-' + fmtMoney(pl.leaseCost) + '</b></div>' +
        ((pl.loanCost || 0) > 0 ? '<div class="pl-row neg"><span>' + esc(t('costInterest')) + '</span><b class="mono">-' + fmtMoney(pl.loanCost) + '</b></div>' : '') +
        '<div class="pl-row neg"><span>' + esc(t('costDirectors')) + '</span><b class="mono">-' + fmtMoney(pl.directorCost || 0) + '</b></div>' +
        '<div class="pl-row total ' + (pl.netProfit >= 0 ? 'pos' : 'neg') + '"><span>' + esc(t('netProfit')) + '</span><b class="mono">' + (pl.netProfit >= 0 ? '+' : '') + fmtMoney(pl.netProfit) + '</b></div></div>' +
      '<div class="card"><div class="fin-chart-head"><div class="card-title">' + esc(t('chartTitle')) + '</div><div class="seg-switch compact">' +
        '<button class="' + (fm === 'fin' ? 'active' : '') + '" data-fm="fin">' + esc(t('chartModeFin')) + '</button>' +
        '<button class="' + (fm === 'ops' ? 'active' : '') + '" data-fm="ops">' + esc(t('chartModeOps')) + '</button>' +
        '<button class="' + (fm === 'seg' ? 'active' : '') + '" data-fm="seg">' + esc(t('chartModeSeg')) + '</button>' +
      '</div></div><canvas id="finance-chart" width="360" height="154" class="fin-canvas"></canvas></div>' +
      '<div class="card"><div class="card-head"><div class="card-title">' + esc(t('loansTitle')) + ' (' + (s.loans ? s.loans.length : 0) + '/3)</div><span class="tag blue mono">' + esc(t('creditRatingLbl')) + ': ' + esc(s.airline.creditRating || 'A') + ' · ' + esc(t('creditLimitLbl')) + ': ' + fmtCompactMoney(self.sim.getCreditLimit()) + '</span></div>' +
        '<div class="loan-btns">' +
          '<button class="btn xs primary" data-ln="2000000|90">$2M / 90' + esc(t('dayShort')) + '</button>' +
          '<button class="btn xs primary" data-ln="5000000|180">$5M / 180' + esc(t('dayShort')) + '</button>' +
          '<button class="btn xs primary" data-ln="15000000|360">$15M / 360' + esc(t('dayShort')) + '</button>' +
        '</div>' +
        '<div class="mt-6">' + ((s.loans && s.loans.length) ? s.loans.map(function (ln) {
          return '<div class="asg-row mono"><span>' + esc(t('loanRemaining')) + ': <b>' + fmtCompactMoney(ln.remaining) + '</b> · ' + esc(t('loanDailyPay')) + ' ' + fmtCompactMoney(ln.dailyPayment) + ' · ' + esc(t('loanDaysLeft', { d: ln.daysLeft })) + '</span><button class="btn xs ghost" data-po="' + ln.id + '">' + esc(t('payOff')) + '</button></div>';
        }).join('') : '<div class="muted small">' + esc(t('noLoans')) + '</div>') + '</div></div>' +
      '<div class="card"><div class="card-title">' + esc(t('hedgeTitle')) + '</div><div class="loan-btns"><button class="btn xs primary" data-hg="25|8">25% / 8' + esc(t('weekShort')) + '</button><button class="btn xs primary" data-hg="50|12">50% / 12' + esc(t('weekShort')) + '</button><button class="btn xs primary" data-hg="30|24">30% / 24' + esc(t('weekShort')) + '</button></div><div class="mt-6">' + (s.fuelHedges.length ? s.fuelHedges.map(function (h) { return '<div class="asg-row mono"><span><b>' + h.pct + '%</b> @ $' + h.lockedPrice.toFixed(2) + '/L</span><span class="muted">' + h.daysLeft + esc(t('dayShort')) + '</span></div>'; }).join('') : '<div class="muted small">' + esc(t('hedgeNone')) + '</div>') + '</div></div>' +
      '<div class="card"><div class="card-title">' + esc(t('fxTitle')) + '</div><div class="fx-grid">' + CURRENCIES.slice(0, 6).map(function (c) { var r = s.fxRates[c.code] || c.base, p = s.fxPrev[c.code] || r; return '<div class="fx-pill mono"><b>' + c.code + '</b><span class="' + (r > p ? 'pos' : (r < p ? 'neg' : '')) + '">' + r.toFixed(r > 20 ? 1 : 2) + '</span></div>'; }).join('') + '</div></div>' +
      '<div class="card"><div class="card-title">' + esc(t('autoTitle')) + '</div><label class="toggle-row"><input type="checkbox" id="au-mnt"' + (auto.autoMaint ? ' checked' : '') + '/><span>' + esc(t('autoMaint')) + '</span></label><label class="toggle-row"><input type="checkbox" id="au-prc"' + (auto.autoPricing ? ' checked' : '') + '/><span>' + esc(t('autoPricing')) + '</span></label><label class="toggle-row"><input type="checkbox" id="au-hdg"' + (auto.autoHedge ? ' checked' : '') + '/><span>' + esc(t('autoHedge')) + '</span></label><label class="toggle-row"><input type="checkbox" id="au-crw"' + ((s.crew && s.crew.autoHire && auto.autoCrew) ? ' checked' : '') + '/><span>' + esc(t('autoCrew')) + '</span></label></div>';

    this.drawFinanceChart();
    this.elDrawerBody.querySelectorAll('[data-fm]').forEach(function (b) { b.onclick = function () { self.finChartMode = b.getAttribute('data-fm'); self.renderFinanceTab(); }; });
    this.elDrawerBody.querySelectorAll('[data-ln]').forEach(function (b) {
      b.onclick = function () {
        var p = b.getAttribute('data-ln').split('|');
        var res = self.sim.takeLoan(+p[0], +p[1]);
        if (res && res.ok) {
          if (window.FL.Audio) window.FL.Audio.playChime();
          self.toast(t('loanTaken', { amount: fmtCompactMoney(+p[0]) }), 'ok');
          self.renderAll();
        } else {
          self.toast(t((res && res.reason) || 'loanLimitReached'), 'warn');
        }
      };
    });
    this.elDrawerBody.querySelectorAll('[data-po]').forEach(function (b) {
      b.onclick = function () {
        var res = self.sim.payOffLoan(b.getAttribute('data-po'));
        if (res && res.ok) { self.toast(t('loanPaidOff'), 'ok'); self.renderAll(); }
        else self.toast(t((res && res.reason) || 'notEnoughCash'), 'warn');
      };
    });
    this.elDrawerBody.querySelectorAll('[data-hg]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-hg').split('|'), res = self.sim.addFuelHedge(+p[0], +p[1]); if (res.ok) { self.toast(t('hedgeAdded', { pct: res.hedge.pct, w: p[1], price: res.hedge.lockedPrice.toFixed(2) }), 'ok'); self.renderFinanceTab(); } }; });
    document.getElementById('au-mnt').onchange = function (e) { auto.autoMaint = e.target.checked; self.sim.save(); };
    document.getElementById('au-prc').onchange = function (e) { auto.autoPricing = e.target.checked; self.sim.save(); };
    document.getElementById('au-hdg').onchange = function (e) { auto.autoHedge = e.target.checked; self.sim.save(); };
    document.getElementById('au-crw').onchange = function (e) { self.sim.setAutoCrew(e.target.checked); };
  };

  UI.prototype.drawFinanceChart = function () {
    var cv = document.getElementById('finance-chart'); if (!cv) return;
    var isLight = window.FL.getTheme() === 'light', ctx = cv.getContext('2d'), hist = this.sim.state.history || [];
    var dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth || 340, h = 154;
    cv.width = w * dpr; cv.height = h * dpr; ctx.scale(dpr, dpr);
    ctx.fillStyle = isLight ? '#f8fafc' : '#121821'; ctx.fillRect(0, 0, w, h);
    if (!hist.length) { ctx.fillStyle = isLight ? '#64748b' : '#8b98a8'; ctx.font = '11.5px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(t('noHistoryYet'), w / 2, h / 2); return; }
    var mode = this.finChartMode || 'fin';
    var step = (w - 20) / hist.length, bw = Math.max(2, step * 0.62);
    if (mode === 'ops') {
      // LF% line (emerald) + Cash line (navy)
      var minC = Infinity, maxC = -Infinity;
      hist.forEach(function (d) { minC = Math.min(minC, d.cash || 0); maxC = Math.max(maxC, d.cash || 0); });
      var cSpan = Math.max(100000, maxC - minC);
      ctx.strokeStyle = isLight ? '#1c7c54' : '#3d9970'; ctx.lineWidth = 1.8; ctx.beginPath();
      hist.forEach(function (d, i) { var x = 10 + i * step + step * 0.5, y = h - 18 - ((d.avgLF || 0) / 100) * (h - 36); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }); ctx.stroke();
      ctx.strokeStyle = isLight ? '#1d4f91' : '#5b9bd5'; ctx.lineWidth = 1.8; ctx.beginPath();
      hist.forEach(function (d, i) { var x = 10 + i * step + step * 0.5, y = h - 18 - (((d.cash || 0) - minC) / cSpan) * (h - 36); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }); ctx.stroke();
      ctx.font = '600 9.5px Consolas, monospace'; ctx.textAlign = 'left';
      ctx.fillStyle = isLight ? '#1c7c54' : '#3d9970'; ctx.fillText('LF% ' + (hist[hist.length - 1].avgLF || 0) + '%', 10, 12);
      ctx.fillStyle = isLight ? '#1d4f91' : '#5b9bd5'; ctx.fillText('CASH ' + fmtCompactMoney(hist[hist.length - 1].cash || 0), 90, 12);
      return;
    }
    if (mode === 'seg') {
      // Stacked Biz / Tour / Transfer pax bars
      var maxP = 10;
      hist.forEach(function (d) { maxP = Math.max(maxP, (d.bizPax || 0) + (d.tourPax || 0) + (d.transferPax || 0)); });
      hist.forEach(function (d, i) {
        var x = 10 + i * step + (step - bw) / 2, bH = ((d.bizPax || 0) / maxP) * (h - 30), tH = ((d.tourPax || 0) / maxP) * (h - 30), cH = ((d.transferPax || 0) / maxP) * (h - 30);
        var y = h - 10;
        ctx.fillStyle = isLight ? '#1d4f91' : '#5b9bd5'; ctx.fillRect(x, y - bH, bw, bH); y -= bH;
        ctx.fillStyle = isLight ? '#d97706' : '#e59a24'; ctx.fillRect(x, y - tH, bw, tH); y -= tH;
        ctx.fillStyle = isLight ? '#1c7c54' : '#3d9970'; ctx.fillRect(x, y - cH, bw, cH);
      });
      ctx.font = '600 9.5px Consolas, monospace'; ctx.textAlign = 'left';
      ctx.fillStyle = isLight ? '#1d4f91' : '#5b9bd5'; ctx.fillText(t('segBiz'), 10, 12);
      ctx.fillStyle = isLight ? '#d97706' : '#e59a24'; ctx.fillText(t('segTour'), 56, 12);
      ctx.fillStyle = isLight ? '#1c7c54' : '#3d9970'; ctx.fillText(t('segTrans'), 112, 12);
      return;
    }
    var maxAbs = 10000; hist.forEach(function (d) { maxAbs = Math.max(maxAbs, Math.abs(d.rev), Math.abs(d.profit)); });
    var zY = 22 + (h - 36) * 0.68, scY = ((h - 36) * 0.65) / maxAbs;
    ctx.strokeStyle = isLight ? '#94a3b8' : '#4b5a6e'; ctx.beginPath(); ctx.moveTo(8, zY); ctx.lineTo(w - 8, zY); ctx.stroke();
    hist.forEach(function (d, i) {
      var x = 10 + i * step + (step - bw) / 2;
      ctx.fillStyle = isLight ? 'rgba(29,79,145,0.24)' : 'rgba(91,155,213,0.26)'; ctx.fillRect(x, zY - d.rev * scY, bw, d.rev * scY);
      ctx.fillStyle = d.profit >= 0 ? (isLight ? '#1c7c54' : '#3d9970') : (isLight ? '#b83232' : '#c95454');
      var bh = d.profit * scY; if (bh >= 0) ctx.fillRect(x, zY - bh, bw, bh); else ctx.fillRect(x, zY, bw, Math.min(h - 14 - zY, -bh));
    });
  };

  // ===================== BRAND, LIVERY & GLOBAL AI LEADERBOARD =====================
  UI.prototype.renderBrandTab = function () {
    var s = this.sim.state, self = this, liv = s.airline.livery, hubs = this.sim.getHubStats();
    var palette = ['#1d4f91', '#1c7c54', '#b83232', '#b4690e', '#4b5563', '#0f766e', '#6d28d9', '#9f1239'];
    var board = [{ id: '__you__', name: s.airline.name + ' (' + t('playerYou') + ')', hub: s.airline.hubCode, strategy: 'hub_connector', fleetCount: s.fleet.length, routesLen: s.routes.length, wkProfit: this.sim.getCurrentWeeklyProfit(), color: s.airline.livery.primary, isYou: true }];
    (s.rivals || []).forEach(function (rv) { board.push({ id: rv.id, name: rv.name, hub: rv.hub, strategy: rv.strategy, fleetCount: rv.fleetCount || 10, routesLen: rv.routes.length, wkProfit: rv.weeklyProfit || 0, color: rv.color, wars: Object.keys(rv.priceWars || {}).length, bankrupt: !!rv.bankrupt }); });
    board.sort(function (a, b) { return (a.bankrupt ? 1 : 0) - (b.bankrupt ? 1 : 0) || b.wkProfit - a.wkProfit || b.routesLen - a.routesLen; });

    var ffp = s.ffp || { name: s.airline.name + ' Miles', tier: 'none', members: 0 };
    var ffpTiers = window.FL.FFP_TIERS || [
      { id: 'none', setupCost: 0, dailyOpCost: 0, bizBoost: 0, milesRevPerMember: 0 },
      { id: 'basic', setupCost: 450000, dailyOpCost: 1500, bizBoost: 0.04, milesRevPerMember: 0.14 },
      { id: 'silver', setupCost: 1200000, dailyOpCost: 4000, bizBoost: 0.09, milesRevPerMember: 0.28 },
      { id: 'elite', setupCost: 2800000, dailyOpCost: 9000, bizBoost: 0.16, milesRevPerMember: 0.45 }
    ];
    var ffpTierObj = ffpTiers.find(function (x) { return x.id === ffp.tier; }) || ffpTiers[0];
    var ffpDailyRev = Math.round((ffp.members || 0) * (ffpTierObj.milesRevPerMember || 0));
    var ffpCardHtml =
      '<div class="ffp-card">' +
        '<div class="card-title">' + esc(t('ffpTitle')) + '</div>' +
        '<label class="field"><span>' + esc(t('ffpNameLbl')) + '</span><input id="ffp-name-in" type="text" maxlength="28" value="' + esc(ffp.name || (s.airline.name + ' Miles')) + '"/></label>' +
        '<div class="field"><span>' + esc(t('ffpTierLbl')) + '</span><div class="seg-switch compact full">' +
          ffpTiers.map(function (tr) {
            return '<button type="button" class="' + (ffp.tier === tr.id ? 'active' : '') + '" data-ffp="' + tr.id + '" title="' + (tr.setupCost > 0 ? fmtCompactMoney(tr.setupCost) : '') + '">' + esc(t('ffpTier_' + tr.id)) + '</button>';
          }).join('') +
        '</div></div>' +
        '<div class="ffp-stats mono">' +
          '<div><span>' + esc(t('ffpMembersLbl')) + '</span><b>' + fmtNum(ffp.members || 0) + '</b></div>' +
          '<div><span>' + esc(t('ffpDailyRevLbl')) + '</span><b class="' + (ffpDailyRev > 0 ? 'pos' : '') + '">+' + fmtMoney(ffpDailyRev) + '</b></div>' +
        '</div>' +
      '</div>';

    var modelOpts = buildGroupedAircraftOptions(self.previewModel, false);
    var livSvg = window.FL.AircraftArt
      ? window.FL.AircraftArt.renderProfile(this.previewModel, { primary: liv.primary, secondary: liv.secondary, pattern: liv.pattern, iata: s.airline.iata }, { height: 94, blueprint: true, className: 'livery-svg' })
      : renderLiverySVG(liv, s.airline.iata);
    var msDefs = window.FL.MILESTONES || [];
    var msMap = s.milestones || {};
    var msHtml = msDefs.map(function (m) {
      var done = !!msMap[m.id];
      return '<div class="ms-card' + (done ? ' done' : '') + '">' +
        '<div class="ms-top"><span class="ms-ico">' + ICONS.award + '</span><b class="ms-name">' + esc(t(m.key)) + '</b><span class="tag ' + (done ? 'green' : '') + ' mono">+' + fmtCompactMoney(m.reward) + '</span></div>' +
        '<div class="ms-desc">' + esc(t(m.key + 'Desc')) + '</div>' +
      '</div>';
    }).join('');

    this.elDrawerBody.innerHTML =
      '<div class="card"><div class="card-title">' + esc(t('liveryTitle')) + ' — <span class="amber-txt mono">★ ' + s.airline.rating.toFixed(1) + ' / 5.0</span></div>' +
        '<label class="field"><span>' + esc(t('previewModel')) + '</span><select id="lv-model">' + modelOpts + '</select></label>' +
        livSvg +
        '<div class="field"><span>' + esc(t('primaryColor')) + '</span><div class="color-row">' + palette.map(function (c) { return '<button class="color-dot' + (liv.primary === c ? ' active' : '') + '" data-lp="' + c + '" title="' + esc(t('colorSwatchLbl', { c: c })) + '" aria-label="' + esc(t('colorSwatchLbl', { c: c })) + '" style="background:' + c + '"></button>'; }).join('') + '</div></div>' +
        '<div class="chip-row">' + LIVERY_PATTERNS.map(function (pt) { return '<button class="chip-btn' + (liv.pattern === pt.id ? ' active' : '') + '" data-lpat="' + pt.id + '">' + esc(window.FL.getLang() === 'en' ? pt.en : pt.tr) + '</button>'; }).join('') + '</div>' +
        '<div class="diff-row"><button class="diff-btn' + (s.airline.ifeTier === 0 ? ' active' : '') + '" data-ife="0">' + esc(t('ife0')) + '</button><button class="diff-btn' + (s.airline.ifeTier === 1 ? ' active' : '') + '" data-ife="1">' + esc(t('ife1')) + '</button><button class="diff-btn' + (s.airline.ifeTier === 2 ? ' active' : '') + '" data-ife="2">' + esc(t('ife2')) + '</button></div></div>' +
      ffpCardHtml +
      '<div class="section-hdr">' + esc(t('milestonesTitle')) + ' (' + Object.keys(msMap).length + '/' + msDefs.length + ')</div>' +
      '<div class="milestones-grid">' + msHtml + '</div>' +
      '<div class="section-hdr">' + esc(t('hubsTitle')) + '</div>' +
      hubs.map(function (hb) {
        var cong = self.sim.getAirportCongestion(hb.code), lg = s.airline.lounges[hb.code] || { loungeTier: 0, fastTrack: false };
        return '<div class="card"><div class="card-head"><div><div class="route-title"><span class="mono">' + hb.code + '</span> — ' + esc(hb.city) + '</div><div class="sub">' + esc(t('routeCount')) + ': ' + hb.routeCount + ' · ' + esc(t('congestion')) + ': ' + cong + '%</div></div></div><div class="card-foot">' + (lg.loungeTier < 2 ? '<button class="btn xs ok" data-lg="' + hb.code + '|lounge">' + esc(lg.loungeTier === 0 ? t('buyLounge') + ' ($1.2M)' : t('upgradeLounge') + ' ($2.1M)') + '</button>' : '<span class="tag green">VIP Lounge</span>') + (!lg.fastTrack ? '<button class="btn xs ghost" data-lg="' + hb.code + '|fastTrack">Fast-Track ($450K)</button>' : '<span class="tag blue">Fast-Track</span>') + '</div></div>';
      }).join('') +
      '<div class="section-hdr">' + esc(t('rivalsTitle')) + ' (' + (s.rivals ? s.rivals.length : 0) + ')</div>' +
      '<div class="card leaderboard-card">' +
        ((s.rivals && s.rivals.length) ? '<div class="lb-row header"><span># ' + esc(t('colAirline')) + '</span><span>' + esc(t('fleet')) + '/' + esc(t('routes')) + '</span><span>' + esc(t('colWkProfit')) + '</span><span></span></div>' +
          board.map(function (b, i) {
            var isHi = self.map.highlightedRivalId === b.id;
            return '<div class="lb-row' + (b.isYou ? ' you' : '') + '">' +
              '<span><b class="mono muted">' + (i + 1) + '.</b> <i class="dot" style="background:' + b.color + '"></i>' + esc(b.name) + ' <span class="tag">' + esc(t('strat_' + b.strategy)) + '</span>' + (b.bankrupt ? ' <span class="tag low">' + esc(t('rivalBankruptBadge')) + '</span>' : '') + (b.wars ? ' <span class="tag low">WAR</span>' : '') + '</span>' +
              '<span class="mono">' + b.fleetCount + '/' + b.routesLen + '</span>' +
              '<span class="mono ' + (b.wkProfit >= 0 ? 'pos' : 'neg') + '">' + fmtCompactMoney(b.wkProfit) + '</span>' +
              '<span>' + (!b.isYou && !b.bankrupt ? '<button class="btn xs ' + (isHi ? 'primary' : 'ghost') + '" data-hi="' + b.id + '">' + esc(t('showOnMap')) + '</button>' : '') + '</span></div>';
          }).join('')
          : '<div class="muted small">' + esc(t('noRivalsActive')) + '</div>') +
      '</div>';

    var lvSel = document.getElementById('lv-model');
    if (lvSel) lvSel.onchange = function (e) { self.previewModel = e.target.value; self.renderBrandTab(); };
    var ffpIn = document.getElementById('ffp-name-in');
    if (ffpIn) ffpIn.onchange = function () {
      if (s.ffp) { s.ffp.name = ffpIn.value.trim() || (s.airline.name + ' Miles'); self.sim.save(); }
    };
    this.elDrawerBody.querySelectorAll('[data-ffp]').forEach(function (b) {
      b.onclick = function () {
        var tierId = b.getAttribute('data-ffp');
        var nm = ffpIn ? ffpIn.value.trim() : (ffp.name || (s.airline.name + ' Miles'));
        var r = self.sim.upgradeFFP(nm, tierId);
        if (r && r.ok) {
          if (window.FL.Audio) window.FL.Audio.playChime();
          self.toast(t('ffpUpgradedToast', { tier: t('ffpTier_' + tierId) }), 'ok');
          self.renderAll();
        } else {
          self.toast(t((r && r.reason) || 'notEnoughCash'), 'warn');
        }
      };
    });
    this.elDrawerBody.querySelectorAll('[data-lp]').forEach(function (b) { b.onclick = function () { liv.primary = b.getAttribute('data-lp'); s.airline.color = liv.primary; self.sim.save(); self.renderAll(); }; });
    this.elDrawerBody.querySelectorAll('[data-lpat]').forEach(function (b) { b.onclick = function () { liv.pattern = b.getAttribute('data-lpat'); self.sim.computeAirlineRating(); self.sim.save(); self.renderAll(); }; });
    this.elDrawerBody.querySelectorAll('[data-ife]').forEach(function (b) { b.onclick = function () { s.airline.ifeTier = +b.getAttribute('data-ife'); self.sim.computeAirlineRating(); self.sim.save(); self.renderAll(); }; });
    this.elDrawerBody.querySelectorAll('[data-lg]').forEach(function (b) { b.onclick = function () { var p = b.getAttribute('data-lg').split('|'), r = self.sim.upgradeLounge(p[0], p[1]); if (r.ok) { self.toast(t('loungeBought', { code: p[0] }), 'ok'); self.renderAll(); } else self.toast(t((r && r.reason) || 'notEnoughCash'), 'warn'); }; });
    this.elDrawerBody.querySelectorAll('[data-hi]').forEach(function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-hi');
        self.map.highlightedRivalId = self.map.highlightedRivalId === id ? null : id;
        var rv = (s.rivals || []).find(function (x) { return x.id === id; });
        if (rv && self.map.highlightedRivalId) self.map.focusAirport(rv.hub, 2.5);
        self.renderBrandTab();
      };
    });
  };

  // ===================== DEEP ASYNC WEEKLY SKIP + EXECUTIVE REPORT =====================
  UI.prototype.openWeeklySkipModal = function () {
    var self = this, s = this.sim.state;
    var weeksToSkip = 4, pauseOnCrisis = true, running = false, cancelReq = false;
    var rows = [], digestEvents = [];
    var startCash = s.airline.cash, startRank = this.sim.getGlobalRank();

    function drawSkipCharts() {
      var isLight = window.FL.getTheme() === 'light';
      var cvF = document.getElementById('skip-chart-fin');
      var cvO = document.getElementById('skip-chart-ops');
      if (cvF && rows.length) {
        var ctx = cvF.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
        var w = cvF.clientWidth || 350, h = 132;
        cvF.width = w * dpr; cvF.height = h * dpr; ctx.scale(dpr, dpr);
        ctx.fillStyle = isLight ? '#f8fafc' : '#121821'; ctx.fillRect(0, 0, w, h);
        var maxV = 10000;
        rows.forEach(function (r) { maxV = Math.max(maxV, Math.abs(r.rev), Math.abs(r.cost || 0), Math.abs(r.profit)); });
        var zY = 20 + (h - 32) * 0.72, scY = ((h - 32) * 0.68) / maxV;
        var st = (w - 16) / rows.length, bw = Math.max(3, st * 0.34);
        ctx.strokeStyle = isLight ? '#94a3b8' : '#4b5a6e'; ctx.beginPath(); ctx.moveTo(8, zY); ctx.lineTo(w - 8, zY); ctx.stroke();
        rows.forEach(function (r, i) {
          var x = 8 + i * st + st * 0.14;
          ctx.fillStyle = isLight ? 'rgba(29,79,145,0.32)' : 'rgba(91,155,213,0.35)'; ctx.fillRect(x, zY - r.rev * scY, bw, r.rev * scY);
          ctx.fillStyle = r.profit >= 0 ? (isLight ? '#1c7c54' : '#3d9970') : (isLight ? '#b83232' : '#c95454');
          var ph = r.profit * scY;
          if (ph >= 0) ctx.fillRect(x + bw + 2, zY - ph, bw, ph);
          else ctx.fillRect(x + bw + 2, zY, bw, Math.min(h - 10 - zY, -ph));
        });
      }
      if (cvO && rows.length) {
        var ctx2 = cvO.getContext('2d'), dpr2 = Math.min(2, window.devicePixelRatio || 1);
        var w2 = cvO.clientWidth || 350, h2 = 132;
        cvO.width = w2 * dpr2; cvO.height = h2 * dpr2; ctx2.scale(dpr2, dpr2);
        ctx2.fillStyle = isLight ? '#f8fafc' : '#121821'; ctx2.fillRect(0, 0, w2, h2);
        var st2 = rows.length > 1 ? (w2 - 20) / (rows.length - 1) : 0;
        ctx2.strokeStyle = isLight ? '#1c7c54' : '#3d9970'; ctx2.lineWidth = 2; ctx2.beginPath();
        rows.forEach(function (r, i) { var x = rows.length > 1 ? 10 + i * st2 : w2 / 2, y = h2 - 14 - (r.avgLF / 100) * (h2 - 30); if (i === 0) ctx2.moveTo(x, y); else ctx2.lineTo(x, y); }); ctx2.stroke();
        ctx2.strokeStyle = isLight ? '#1d4f91' : '#5b9bd5'; ctx2.lineWidth = 1.8; ctx2.beginPath();
        rows.forEach(function (r, i) { var x = rows.length > 1 ? 10 + i * st2 : w2 / 2, y = h2 - 14 - (r.otp / 100) * (h2 - 30); if (i === 0) ctx2.moveTo(x, y); else ctx2.lineTo(x, y); }); ctx2.stroke();
        ctx2.strokeStyle = isLight ? '#d97706' : '#e59a24'; ctx2.lineWidth = 1.6; ctx2.setLineDash([4, 3]); ctx2.beginPath();
        rows.forEach(function (r, i) { var x = rows.length > 1 ? 10 + i * st2 : w2 / 2, mNorm = Math.max(0, Math.min(1, ((r.macroIndex || 1.0) - 0.8) / 0.4)); var y = h2 - 14 - mNorm * (h2 - 30); if (i === 0) ctx2.moveTo(x, y); else ctx2.lineTo(x, y); }); ctx2.stroke(); ctx2.setLineDash([]);
        ctx2.font = '600 9.5px Consolas, monospace'; ctx2.textAlign = 'left';
        ctx2.fillStyle = isLight ? '#1c7c54' : '#3d9970'; ctx2.fillText('LF%', 10, 12);
        ctx2.fillStyle = isLight ? '#1d4f91' : '#5b9bd5'; ctx2.fillText('OTP%', 44, 12);
        ctx2.fillStyle = isLight ? '#d97706' : '#e59a24'; ctx2.fillText('MACRO', 86, 12);
      }
    }

    function render(curWk, curDay, totalDays, doneMsg) {
      var totRev = 0, totProf = 0, totPax = 0, lfS = 0, otpS = 0;
      rows.forEach(function (w) { totRev += w.rev; totProf += w.profit; totPax += w.pax || 0; lfS += w.avgLF; otpS += w.otp; });
      var endRank = self.sim.getGlobalRank(), cashD = self.sim.state.airline.cash - startCash;
      var pct = totalDays > 0 ? Math.min(100, Math.round((curDay / totalDays) * 100)) : 0;
      var rowsHtml = rows.map(function (w) {
        return '<tr><td class="mono">W' + w.week + '</td><td class="mono">' + fmtCompactMoney(w.rev) + '</td><td class="mono">' + fmtCompactMoney(w.cost || 0) + '</td><td class="mono ' + (w.profit >= 0 ? 'pos' : 'neg') + '">' + fmtCompactMoney(w.profit) + '</td><td class="mono">' + w.avgLF + '%</td><td class="mono">' + w.otp + '%</td><td class="mono">' + Math.round((w.macroIndex || 1.0) * 100) + '</td><td class="mono">' + fmtCompactMoney(w.cash) + '</td></tr>';
      }).join('');
      var en = window.FL.getLang() === 'en';
      var digestHtml = digestEvents.slice(0, 5).map(function (ev) { return '<div class="sd-item"><b class="mono">' + esc(t('dayShortPrefix')) + ev.day + '</b> ' + esc(en ? ev.en : ev.tr) + '</div>'; }).join('');

      self.elModal.innerHTML =
        '<div class="modal-card skip-modal">' +
          '<div class="modal-head"><h3>' + esc(t('skipTitle')) + '</h3><button class="icon-btn" id="wk-x" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '"' + (running ? ' disabled' : '') + '>' + ICONS.close + '</button></div>' +
          '<p class="muted small">' + esc(t('skipDesc')) + '</p>' +
          '<div class="skip-controls"><label class="slider-one"><span>' + esc(t('skipWeeksLabel')) + ': <b class="mono" id="wk-sl-val">' + weeksToSkip + '</b></span><input id="wk-sl" type="range" min="1" max="24" value="' + weeksToSkip + '"' + (running ? ' disabled' : '') + '/></label>' +
          '<div class="chip-row">' + [1, 4, 8, 12, 24].map(function (n) { return '<button class="chip-btn' + (weeksToSkip === n ? ' active' : '') + '" data-wk="' + n + '"' + (running ? ' disabled' : '') + '>' + n + esc(t('weekShort')) + '</button>'; }).join('') + '</div>' +
          '<label class="toggle-row"><input type="checkbox" id="wk-cr"' + (pauseOnCrisis ? ' checked' : '') + (running ? ' disabled' : '') + '/><span>' + esc(t('skipPauseCrisis')) + '</span></label></div>' +
          (curDay > 0 || running ? '<div class="bar-track"><div class="bar-fill good" style="width:' + pct + '%"></div></div><div class="sub mono">' + esc(doneMsg || t('skipPhaseDay', { cur: curWk, tot: weeksToSkip, d: curDay, td: totalDays })) + '</div>' : '') +
          (rows.length ? '<div class="skip-kpi-grid mono">' +
            '<div class="kpi"><span class="lbl">' + esc(t('skipTotalRev')) + '</span><b>' + fmtCompactMoney(totRev) + '</b></div>' +
            '<div class="kpi"><span class="lbl">' + esc(t('skipTotalProfit')) + '</span><b class="' + (totProf >= 0 ? 'pos' : 'neg') + '">' + fmtCompactMoney(totProf) + '</b></div>' +
            '<div class="kpi"><span class="lbl">' + esc(t('skipTotalPax')) + '</span><b>' + fmtNum(totPax) + '</b></div>' +
            '<div class="kpi"><span class="lbl">' + esc(t('skipAvgLfOtp')) + '</span><b>' + Math.round(lfS / rows.length) + '% / ' + Math.round(otpS / rows.length) + '%</b></div>' +
            '<div class="kpi"><span class="lbl">' + esc(t('skipCashDelta')) + '</span><b class="' + (cashD >= 0 ? 'pos' : 'neg') + '">' + (cashD >= 0 ? '+' : '') + fmtCompactMoney(cashD) + '</b></div>' +
            '<div class="kpi"><span class="lbl">' + esc(t('skipRankDelta')) + '</span><b>#' + startRank + ' → #' + endRank + '</b></div>' +
          '</div>' +
          '<div class="skip-charts-grid">' +
            '<div class="sc-box"><div class="card-title">' + esc(t('skipChartFin')) + '</div><canvas id="skip-chart-fin" width="350" height="132" class="fin-canvas"></canvas></div>' +
            '<div class="sc-box"><div class="card-title">' + esc(t('skipChartOps')) + '</div><canvas id="skip-chart-ops" width="350" height="132" class="fin-canvas"></canvas></div>' +
          '</div>' : '') +
          (digestHtml ? '<div class="skip-digest"><div class="card-title">' + esc(t('skipDigestTitle')) + '</div>' + digestHtml + '</div>' : '') +
          (rows.length ? '<div class="wk-table-wrap"><table class="wk-table"><thead><tr><th>' + esc(t('colWeek')) + '</th><th>' + esc(t('colRev')) + '</th><th>' + esc(t('colCost')) + '</th><th>' + esc(t('colProfit')) + '</th><th>' + esc(t('colLf')) + '</th><th>' + esc(t('colOtp')) + '</th><th>' + esc(t('colMacro')) + '</th><th>' + esc(t('colCash')) + '</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' : '') +
          '<div class="modal-foot">' + (running ? '<button class="btn danger-ghost" id="wk-stop">' + esc(t('skipCancel')) + '</button>' : '<button class="btn ghost" id="wk-close">' + esc(t('skipClose')) + '</button><button class="btn primary" id="wk-go">' + esc(t('skipStart')) + '</button>') + '</div>' +
        '</div>';
      self.modalClosable = !running;
      self.elModal.classList.remove('hidden');
      if (rows.length) drawSkipCharts();

      var bx = document.getElementById('wk-x'); if (bx) bx.onclick = function () { self.modalClosable = true; self.elModal.classList.add('hidden'); self.renderAll(); };
      var bc = document.getElementById('wk-close'); if (bc) bc.onclick = function () { self.modalClosable = true; self.elModal.classList.add('hidden'); self.renderAll(); };
      var bs = document.getElementById('wk-stop'); if (bs) bs.onclick = function () { cancelReq = true; };
      var sl = document.getElementById('wk-sl'); if (sl) sl.oninput = function () {
        weeksToSkip = +sl.value;
        var slVal = document.getElementById('wk-sl-val');
        if (slVal) slVal.textContent = weeksToSkip;
        self.elModal.querySelectorAll('[data-wk]').forEach(function (b) {
          b.classList.toggle('active', +b.getAttribute('data-wk') === weeksToSkip);
        });
      };
      self.elModal.querySelectorAll('[data-wk]').forEach(function (b) { b.onclick = function () { weeksToSkip = +b.getAttribute('data-wk'); render(0, 0, weeksToSkip * 7); }; });
      var cr = document.getElementById('wk-cr'); if (cr) cr.onchange = function () { pauseOnCrisis = cr.checked; };
      var go = document.getElementById('wk-go');
      if (go) go.onclick = function () {
        running = true; cancelReq = false; rows = []; digestEvents = [];
        startCash = self.sim.state.airline.cash; startRank = self.sim.getGlobalRank();
        var totalDays = weeksToSkip * 7, dayDone = 0, wkIdx = 0;
        var wkRev = 0, wkCost = 0, wkProf = 0, wkPax = 0, wkLf = 0, wkOtp = 0, wkDays = 0, wkNum = self.sim.state.clock.week;

        function finishWeek(crisisHit) {
          var sum = {
            week: wkNum, rev: Math.round(wkRev), cost: Math.round(wkCost), profit: Math.round(wkProf), pax: Math.round(wkPax),
            avgLF: Math.round(wkLf / Math.max(1, wkDays)), otp: Math.round(wkOtp / Math.max(1, wkDays)),
            cash: Math.round(self.sim.state.airline.cash),
            macroIndex: self.sim.state.macro ? Math.round(self.sim.state.macro.demandIndex * 100) / 100 : 1.0,
            crisisHit: !!crisisHit
          };
          rows.push(sum);
          self.sim.state.weeklyHistory.unshift(sum);
          if (self.sim.state.weeklyHistory.length > 40) self.sim.state.weeklyHistory.pop();
          wkRev = 0; wkCost = 0; wkProf = 0; wkPax = 0; wkLf = 0; wkOtp = 0; wkDays = 0; wkIdx += 1;
          wkNum = self.sim.state.clock.week;
        }

        function stepDay() {
          if (cancelReq) {
            if (wkDays > 0) finishWeek(false);
            running = false; self.sim.state.clock.paused = true; self.sim.save();
            render(Math.max(1, wkIdx), dayDone, totalDays, t('skipCancelled'));
            self.renderTopHud(); self.renderTicker(); self.renderDrawer(); return;
          }
          var dr = self.sim.simulateDeepDay(pauseOnCrisis);
          dayDone += 1; wkDays += 1;
          if (dr && dr.pl) {
            wkRev += dr.pl.totalRev != null ? dr.pl.totalRev : (dr.pl.ticketRev + (dr.pl.cargoRev || 0) + dr.pl.ancillaryRev + (dr.pl.ffpRev || 0));
            wkCost += dr.pl.totalCost || 0;
            wkProf += dr.pl.netProfit;
            wkPax += dr.pl.totalPax || 0;
            wkLf += dr.pl.avgLF || 0;
            wkOtp += dr.pl.otpPct || 95;
          }
          if (dr && dr.eventsAdded && dr.eventsAdded.length) {
            digestEvents = dr.eventsAdded.concat(digestEvents).slice(0, 12);
          }
          if (dr && dr.crisisHit) {
            finishWeek(true);
            running = false; self.sim.state.clock.paused = true; self.sim.save();
            self.elModal.classList.add('hidden'); self.renderAll(); return;
          }
          if (wkDays >= 7) finishWeek(false);
          if (dayDone >= totalDays) {
            running = false; self.sim.state.clock.paused = true; self.sim.save();
            render(weeksToSkip, dayDone, totalDays, t('skipDone'));
            self.renderTopHud(); self.renderTicker(); self.renderDrawer();
            return;
          }
          render(Math.min(weeksToSkip, wkIdx + 1), dayDone, totalDays, null);
          setTimeout(stepDay, 18);
        }
        setTimeout(stepDay, 24);
      };
    }
    render(0, 0, weeksToSkip * 7);
  };

  UI.prototype.showCrisisModal = function () {
    var cr = this.sim.state.activeCrisis; if (!cr) return;
    if (this.lastCrisisAlertId !== cr.id + '_' + this.sim.state.clock.day) {
      this.lastCrisisAlertId = cr.id + '_' + this.sim.state.clock.day;
      if (window.FL.Audio) window.FL.Audio.playAlert();
    }
    var self = this, en = window.FL.getLang() === 'en';
    this.elModal.innerHTML = '<div class="modal-card crisis-card"><div class="crisis-head"><div class="crisis-ico">' + ICONS.warn + '</div><div><div class="crisis-tag">' + esc(t('crisisTitle')) + '</div><h3>' + esc(en ? cr.enTitle : cr.trTitle) + '</h3></div></div><p class="crisis-desc">' + esc(en ? cr.enDesc : cr.trDesc) + '</p><div class="crisis-choices">' + cr.choices.map(function (c) { return '<button class="btn full choice-btn" data-ch="' + c.id + '">' + esc(en ? c.en : c.tr) + '</button>'; }).join('') + '</div></div>';
    this.modalClosable = false;
    this.elModal.classList.remove('hidden');
    this.elModal.querySelectorAll('[data-ch]').forEach(function (b) { b.onclick = function () { self.modalClosable = true; self.sim.resolveCrisis(b.getAttribute('data-ch')); self.elModal.classList.add('hidden'); self.renderAll(); }; });
  };

  UI.prototype.openNewsModal = function () {
    var self = this, en = window.FL.getLang() === 'en', logs = this.sim.state.newsLog || [];
    this.elModal.innerHTML = '<div class="modal-card"><div class="modal-head"><h3>' + esc(t('newsArchiveTitle')) + '</h3><button class="icon-btn" id="nw-x" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">' + ICONS.close + '</button></div><div class="news-list">' + logs.map(function (n) { return '<div class="news-item"><b class="mono">' + esc(t('dayLabel')) + ' ' + n.day + '</b> ' + esc(en ? n.en : n.tr) + '</div>'; }).join('') + '</div></div>';
    this.modalClosable = true;
    this.elModal.classList.remove('hidden'); document.getElementById('nw-x').onclick = function () { self.elModal.classList.add('hidden'); };
  };

  UI.prototype.showFlightCard = function (fl) {
    if (!fl || !this.elFlightCard) return;
    if (window.innerWidth <= 768 && this.drawerOpen) { this.drawerOpen = false; this.renderRail(); this.renderDrawer(); }
    this.inspectedAirport = null;
    this.elAirportCard.classList.add('hidden');
    this.trackedFlightId = fl.id;
    var self = this, s = this.sim.state;
    var liv = { primary: s.airline.livery.primary, secondary: s.airline.livery.secondary, pattern: s.airline.livery.pattern, iata: s.airline.iata };
    var prof = window.FL.AircraftArt ? '<div class="ac-profile-thumb">' + window.FL.AircraftArt.renderProfile(fl.typeId, liv, { height: 52 }) + '</div>' : '';
    var etaH = Math.floor((fl.etaMin || 0) / 60), etaM = (fl.etaMin || 0) % 60;
    var etaTxt = etaH > 0 ? etaH + 'sa ' + etaM + 'dk' : etaM + 'dk';
    if (window.FL.getLang() === 'en') etaTxt = etaH > 0 ? etaH + 'h ' + etaM + 'm' : etaM + 'm';
    var stCls = fl.statusKey === 'stClimbing' ? 'blue' : (fl.statusKey === 'stDescending' ? 'amber' : 'green');
    this.elFlightCard.innerHTML =
      '<div class="ac-head"><div><div class="ac-code"><span class="mono">' + esc(fl.callsign) + '</span> <span class="tag ' + stCls + '">' + esc(t(fl.statusKey)) + '</span></div>' +
      '<div class="sub mono">' + esc(fl.reg) + ' · ' + esc(fl.typeName) + '</div></div>' +
      '<button class="icon-btn xs" id="fc-close" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">' + ICONS.close + '</button></div>' +
      prof +
      '<div class="fc-route mono"><b>' + fl.from + '</b><span class="fc-dash"></span><span class="muted small">' + fmtDist(fl.distKm) + '</span><span class="fc-dash"></span><b>' + fl.to + '</b></div>' +
      '<div class="bar-track"><div class="bar-fill mid" style="width:' + Math.min(100, fl.progress) + '%"></div></div>' +
      '<div class="fc-grid mono">' +
        '<div><span>' + esc(t('flAlt')) + '</span><b>FL' + String(Math.round((fl.altitudeFt || 35000) / 100)).padStart(3, '0') + '</b></div>' +
        '<div><span>' + esc(t('flSpd')) + '</span><b>' + fl.speedKt + ' kt</b></div>' +
        '<div><span>' + esc(fl.isFreighter ? t('cargoPayloadLbl') : t('flPax')) + '</span><b>' + (fl.isFreighter ? ((fl.cargoOnboardTon || 0) + '/' + (fl.cargoTon || 0) + 't') : (fl.paxOnboard + '/' + fl.seatsTotal)) + '</b></div>' +
        '<div><span>' + esc(t('flEta')) + '</span><b>' + etaTxt + '</b></div>' +
      '</div>' +
      '<div class="ac-foot"><span class="tag">' + esc(t('fidsColGate')) + ' ' + esc(fl.gate) + '</span><span class="tag">' + esc(t('loadFactor')) + ' ' + fl.lf + '%</span><button class="btn xs primary ml-auto" id="fc-route">' + esc(t('flTrackBtn')) + '</button></div>';
    this.elFlightCard.classList.remove('hidden');
    this.renderMapOverlays();
    document.getElementById('fc-close').onclick = function () { self.trackedFlightId = null; self.elFlightCard.classList.add('hidden'); self.renderMapOverlays(); };
    document.getElementById('fc-route').onclick = function () { self.activeTab = 'routes'; self.drawerOpen = true; self.map.selectedRouteId = fl.routeId; self.renderRail(); self.renderDrawer(); };
  };

  UI.prototype.refreshTrackedFlight = function () {
    if (!this.trackedFlightId || !this.sim.state) return;
    var fl = this.sim.getActiveFlights().find(function (x) { return x.id === this.trackedFlightId; }, this);
    if (fl) this.showFlightCard(fl);
    else { this.trackedFlightId = null; if (this.elFlightCard) this.elFlightCard.classList.add('hidden'); this.renderMapOverlays(); }
  };

  UI.prototype.openFidsModal = function () {
    var self = this, rows = this.sim.getDepartureBoard();
    var body = rows.length ? rows.map(function (r, idx) {
      var stCls = r.statusKey === 'stCruising' ? 'green' : (r.statusKey === 'stClimbing' ? 'blue' : (r.statusKey === 'stDescending' ? 'amber' : ''));
      return '<tr class="fids-row' + (r.flight ? ' live' : '') + '" data-fi="' + idx + '">' +
        '<td class="mono"><b>' + esc(r.callsign) + '</b></td>' +
        '<td class="mono">' + r.from + ' → ' + r.to + '</td>' +
        '<td>' + esc(r.typeName.replace('Airbus ', '').replace('Boeing ', '')) + ' <small class="muted mono">(' + esc(r.reg) + ')</small></td>' +
        '<td class="mono">' + esc(r.gate) + '</td>' +
        '<td class="mono">' + (r.isFreighter ? ((r.cargoOnboardTon || 0) + '/' + (r.cargoTon || 0) + 't (' + r.lf + '%)') : (r.paxOnboard + '/' + r.seatsTotal + ' (' + r.lf + '%)')) + '</td>' +
        '<td><span class="tag ' + stCls + '">' + esc(t(r.statusKey)) + '</span></td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="6" class="muted" style="text-align:center;padding:18px">' + esc(t('fidsEmpty')) + '</td></tr>';
    this.elModal.innerHTML =
      '<div class="modal-card fids-modal">' +
        '<div class="modal-head"><h3>' + ICONS.board + ' ' + esc(t('fidsTitle')) + '</h3><button class="icon-btn" id="fd-x" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">' + ICONS.close + '</button></div>' +
        '<div class="wk-table-wrap fids-wrap"><table class="wk-table fids-table"><thead><tr>' +
          '<th>' + esc(t('fidsColFlight')) + '</th><th>' + esc(t('fidsColRoute')) + '</th><th>' + esc(t('fidsColAircraft')) + '</th><th>' + esc(t('fidsColGate')) + '</th><th>' + esc(t('fidsColLoad')) + '</th><th>' + esc(t('fidsColStatus')) + '</th>' +
        '</tr></thead><tbody>' + body + '</tbody></table></div>' +
        '<div class="modal-foot"><button class="btn primary" id="fd-close">' + esc(t('close')) + '</button></div>' +
      '</div>';
    this.modalClosable = true;
    this.elModal.classList.remove('hidden');
    document.getElementById('fd-x').onclick = function () { self.elModal.classList.add('hidden'); };
    document.getElementById('fd-close').onclick = function () { self.elModal.classList.add('hidden'); };
    this.elModal.querySelectorAll('.fids-row.live').forEach(function (tr) {
      tr.onclick = function () {
        var r = rows[+tr.getAttribute('data-fi')];
        if (r && r.flight) {
          self.elModal.classList.add('hidden');
          self.map.focusFlight(r.flight);
          self.showFlightCard(r.flight);
          if (window.FL.Audio) window.FL.Audio.playSnap();
        }
      };
    });
  };

  UI.prototype.showAirportCard = function (code) {
    if (window.innerWidth <= 768 && this.drawerOpen) { this.drawerOpen = false; this.renderRail(); this.renderDrawer(); }
    this.inspectedAirport = code;
    this.trackedFlightId = null;
    if (this.elFlightCard) this.elFlightCard.classList.add('hidden');
    this.renderAirportCard(code);
    this.renderMapOverlays();
  };
  UI.prototype.renderAirportCard = function (code) {
    var ap = AIRPORT_MAP[code]; if (!ap || !this.sim.state) { this.elAirportCard.classList.add('hidden'); return; }
    var self = this, top = this.sim.getTopMarketsFrom(code, 5), hub = this.sim.state.airline.hubCode;
    var tr = this.sim.getAirportTraffic(code), lg = this.sim.state.airline.lounges[code] || { loungeTier: 0 };
    var served = code === hub || this.sim.getAirportRouteCount(code) > 0;
    var tierCls = ap.trafficTier === 3 ? 'high' : (ap.trafficTier === 2 ? 'mid' : 'low-traf');
    var tierLbl = t(ap.trafficTier === 3 ? 'trafficHigh' : (ap.trafficTier === 2 ? 'trafficMid' : 'trafficLow'));
    var gMode = this.sim.getStationGateMode(code);
    var gc = this.sim.getGateLeaseCost(code);
    var noGates = tr.contactGatesTotal === 0;
    var gateCtrl = served
      ? '<div class="ap-gate-box">' +
          '<div class="lf-row small"><span>' + esc(t('gatesLbl')) + '</span><span class="mono">' + (noGates ? esc(t('gateNoJetbridge')) : (tr.contactGatesUsed + '/' + tr.contactGatesTotal + ' (' + tr.gateOccupancyPct + '%)')) + '</span></div>' +
          '<div class="seg-switch compact full">' +
            '<button class="' + (gMode === 'contact' ? 'active' : '') + '" id="ac-gt-c"' + (noGates ? ' disabled' : '') + '>' + esc(t('gateContact')) + (gc.cost > 0 && gMode !== 'contact' ? ' (' + fmtCompactMoney(gc.cost) + ')' : '') + '</button>' +
            '<button class="' + (gMode === 'remote' ? 'active' : '') + '" id="ac-gt-r">' + esc(t('gateRemote')) + '</button>' +
          '</div>' +
        '</div>'
      : '';
    var loungeFoot = '';
    if (served) {
      if (lg.loungeTier === 0) loungeFoot = '<button class="btn xs ghost ml-auto" id="ac-lg">Lounge ($1.2M)</button>';
      else if (lg.loungeTier === 1) loungeFoot = '<button class="btn xs ghost ml-auto" id="ac-lg">VIP Lounge ($2.1M)</button>';
      else loungeFoot = '<span class="tag green ml-auto">VIP Lounge</span>';
    }
    this.elAirportCard.innerHTML =
      '<div class="ac-head"><div>' +
        '<div class="ac-code"><span class="mono">' + ap.code + '</span> <span>' + esc(ap.city) + ' (' + ap.country + ')</span></div>' +
        '<div class="row-gap" style="flex-wrap:wrap;margin-top:2px">' +
          '<span class="tag ' + tierCls + '">' + esc(tierLbl) + '</span>' +
          '<span class="tag mono">' + (ap.annualPaxM || 0.3) + 'M/y</span>' +
          (ap.curfew ? '<span class="tag amber">' + esc(t('curfewBadge')) + '</span>' : '') +
        '</div>' +
        '<div class="sub">' + esc(t('runway')) + ': ' + ap.runwayM + 'm · ' + esc(t('congestion')) + ': ' + tr.slotCongestionPct + '%</div>' +
      '</div><button class="icon-btn xs" id="ac-close" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">' + ICONS.close + '</button></div>' +
      '<div class="ap-infra-grid mono">' +
        '<div><span>' + esc(t('carriersLbl')) + '</span><b>' + tr.carriersServing + '</b></div>' +
        '<div><span>' + esc(t('dailyFlightsLbl')) + '</span><b>' + tr.totalDailyDeps + '</b></div>' +
        '<div><span>' + esc(t('gatesLbl')) + '</span><b>' + (noGates ? '0' : (tr.contactGatesUsed + '/' + tr.contactGatesTotal)) + '</b></div>' +
        '<div><span>' + esc(t('remoteStandsLbl')) + '</span><b>' + tr.remoteStandsTotal + '</b></div>' +
      '</div>' +
      gateCtrl +
      '<div class="ac-markets">' + top.map(function (m) { return '<div class="ac-mkt" data-op="' + code + '|' + m.code + '"><span><b class="mono">' + m.code + '</b> ' + esc(m.city) + '</span><span class="mono"><b>' + fmtNum(m.demand) + '</b>' + esc(t('perDayShort')) + ' <span class="tag ' + (m.served ? 'green' : 'amber') + '">' + esc(m.served ? t('served') : t('unserved')) + '</span></span></div>'; }).join('') + '</div>' +
      '<div class="ac-foot"><button class="btn xs primary" id="ac-from">' + esc(t('openFromHere')) + '</button>' + (code !== hub ? '<button class="btn xs ok" id="ac-to">' + hub + ' ↔ ' + code + '</button>' : '') + loungeFoot + '</div>';
    this.elAirportCard.classList.remove('hidden');
    document.getElementById('ac-close').onclick = function () { self.inspectedAirport = null; self.map.selectedAirport = null; self.elAirportCard.classList.add('hidden'); self.renderMapOverlays(); };
    document.getElementById('ac-from').onclick = function () { self.activeTab = 'routes'; self.drawerOpen = true; self.routeBuilder.open = true; self.routeBuilder.from = code; self.routeBuilder.to = top[0] ? top[0].code : 'LHR'; self.renderRail(); self.renderDrawer(); };
    var bt = document.getElementById('ac-to'); if (bt) bt.onclick = function () { self.activeTab = 'routes'; self.drawerOpen = true; self.routeBuilder.open = true; self.routeBuilder.from = hub; self.routeBuilder.to = code; self.renderRail(); self.renderDrawer(); };
    var bl = document.getElementById('ac-lg'); if (bl) bl.onclick = function () { var r = self.sim.upgradeLounge(code, 'lounge'); if (r.ok) { self.toast(t('loungeBought', { code: code }), 'ok'); self.renderAll(); } else self.toast(t((r && r.reason) || 'notEnoughCash'), 'warn'); };
    var bgc = document.getElementById('ac-gt-c'); if (bgc) bgc.onclick = function () { var r = self.sim.setStationGateMode(code, 'contact'); if (!r.ok) self.toast(t(r.reason || 'notEnoughCash'), 'warn'); else if (r.cost > 0) self.toast(code + ' ' + t('gateContact') + ' (-' + fmtCompactMoney(r.cost) + ')', 'ok'); self.renderAirportCard(code); self.renderTopHud(); if (self.activeTab === 'ops') self.renderOpsTab(); };
    var bgr = document.getElementById('ac-gt-r'); if (bgr) bgr.onclick = function () { self.sim.setStationGateMode(code, 'remote'); self.renderAirportCard(code); if (self.activeTab === 'ops') self.renderOpsTab(); };
    this.elAirportCard.querySelectorAll('[data-op]').forEach(function (row) { row.onclick = function () { var p = row.getAttribute('data-op').split('|'); self.activeTab = 'routes'; self.drawerOpen = true; self.routeBuilder.open = true; self.routeBuilder.from = p[0]; self.routeBuilder.to = p[1]; self.renderRail(); self.renderDrawer(); }; });
  };

  UI.prototype.renderQuickStart = function () {
    var s = this.sim.state; if (!s || s.quickStartDismissed) { this.elQuickStart.classList.add('hidden'); return; }
    var s1 = s.routes.length > 0, s2 = s.fleet.some(function (ac) { return ac.assignments.length > 0; }), s3 = !s.clock.paused || s.clock.day > 1;
    if (s1 && s2 && s3) { this.elQuickStart.classList.add('hidden'); return; }
    var self = this;
    this.elQuickStart.innerHTML = '<div class="qs-head"><b>' + esc(t('quickStartTitle')) + '</b><button class="icon-btn xs" id="qs-x" title="' + esc(t('close')) + '" aria-label="' + esc(t('close')) + '">' + ICONS.close + '</button></div><div class="qs-step' + (s1 ? ' done' : '') + '">' + esc(t('qs1')) + '</div><div class="qs-step' + (s2 ? ' done' : '') + '">' + esc(t('qs2')) + '</div><div class="qs-step' + (s3 ? ' done' : '') + '">' + esc(t('qs3')) + '</div>';
    this.elQuickStart.classList.remove('hidden');
    document.getElementById('qs-x').onclick = function () { s.quickStartDismissed = true; self.sim.save(); self.elQuickStart.classList.add('hidden'); };
  };

  UI.prototype.renderTicker = function () {
    var s = this.sim.state; if (!s || !s.newsLog || !s.newsLog.length) { this.elTicker.innerHTML = ''; return; }
    var en = window.FL.getLang() === 'en', latest = s.newsLog[0];
    this.elTicker.innerHTML = '<span class="ticker-badge">' + esc(t('eventTickerPrefix')) + '</span><span class="ticker-text"><b class="mono">' + esc(t('dayLabel')) + ' ' + latest.day + '</b> · ' + esc(en ? latest.en : latest.tr) + '</span><span class="ticker-events">' + s.activeEvents.slice(0, 3).map(function (ev) { return '<span class="tag amber mono">' + (ev.region || 'GLB') + ' ' + ev.daysLeft + 'd</span>'; }).join(' ') + '</span>';
    var self = this; this.elTicker.onclick = function () { self.openNewsModal(); };
  };

  window.FL.UI = UI;
})();
