window.FL = window.FL || {};

(function () {
  var Geo = window.FL.Geo;
  var COUNTRIES = window.FL.WORLD_COUNTRIES || [];
  var AIRPORTS = window.FL.AIRPORTS;
  var AIRPORT_MAP = window.FL.AIRPORT_MAP;
  var AIRCRAFT_MAP = window.FL.AIRCRAFT_MAP;
  var t = window.FL.t;

  var MAP_THEMES = {
    light: {
      oceanTop: '#cde0ee', oceanBot: '#bad1e3',
      graticule: 'rgba(55, 82, 108, 0.14)', graticuleText: 'rgba(48, 72, 96, 0.62)',
      countries: ['#f2f2ee', '#ebede8', '#e6eae3', '#f5f4f0', '#e9ede7'],
      border: '#a9b8c7', terminator: 'rgba(20, 36, 56, 0.10)',
      rangeStroke: 'rgba(29, 79, 145, 0.65)', rangeFill: 'rgba(29, 79, 145, 0.05)',
      rangeLabel: '#1d4f91', previewStroke: '#1d4f91',
      routeIdle: 'rgba(100, 116, 139, 0.58)',
      routeGood: '#1c7c54', routeMid: '#1d4f91', routeWeak: '#b4690e', routeLoss: '#b83232',
      demServed: 'rgba(28, 124, 84, ', demGap: 'rgba(180, 105, 14, ',
      apHigh: '#c23b2b', apMid: '#d97706', apLow: '#2b7a9b',
      apServed: '#1c7c54', apSelected: '#1d4f91',
      apStroke: 'rgba(20, 32, 48, 0.28)', hubRing: 'rgba(29, 79, 145, 0.72)', hubRingFill: 'rgba(29, 79, 145, 0.12)',
      labelText: '#1e293b', labelHome: '#0f172a', labelSel: '#1d4f91', labelHalo: 'rgba(255,255,255,0.92)',
      planeFill: '#0f172a', planeStroke: '#ffffff', contrail: 'rgba(30, 50, 74, 0.35)',
      cargoPlaneFill: '#b4690e', cargoContrail: 'rgba(180, 105, 14, 0.35)',
      tooltipBg: 'rgba(255, 255, 255, 0.97)', tooltipBorder: '#a9b8c7',
      tooltipTitle: '#142030', tooltipText: '#475569', tooltipBadge: '#1d4f91',
      storm: 'rgba(184, 50, 50, 0.16)', snow: 'rgba(100, 116, 139, 0.15)', rain: 'rgba(29, 79, 145, 0.12)',
      weatherLabel: '#334155', weatherBg: 'rgba(255,255,255,0.88)',
      rivalLine: 'rgba(71, 85, 105, 0.22)'
    },
    dark: {
      oceanTop: '#131c26', oceanBot: '#0f161e',
      graticule: 'rgba(130, 155, 182, 0.10)', graticuleText: 'rgba(148, 168, 190, 0.45)',
      countries: ['#222c38', '#25303e', '#202935', '#283442', '#232e3b'],
      border: '#3a495b', terminator: 'rgba(5, 9, 15, 0.26)',
      rangeStroke: 'rgba(91, 155, 213, 0.65)', rangeFill: 'rgba(91, 155, 213, 0.05)',
      rangeLabel: '#8bbce6', previewStroke: '#5b9bd5',
      routeIdle: 'rgba(130, 146, 166, 0.55)',
      routeGood: '#3d9970', routeMid: '#5b9bd5', routeWeak: '#c98a32', routeLoss: '#c95454',
      demServed: 'rgba(61, 153, 112, ', demGap: 'rgba(201, 138, 50, ',
      apHigh: '#e05a47', apMid: '#e59a24', apLow: '#4aa3c7',
      apServed: '#3d9970', apSelected: '#5b9bd5',
      apStroke: 'rgba(10, 14, 20, 0.72)', hubRing: 'rgba(91, 155, 213, 0.72)', hubRingFill: 'rgba(91, 155, 213, 0.14)',
      labelText: '#d0dae5', labelHome: '#f8fafc', labelSel: '#8bbce6', labelHalo: 'rgba(18, 24, 33, 0.90)',
      planeFill: '#f1f5f9', planeStroke: '#141d28', contrail: 'rgba(200, 216, 232, 0.30)',
      cargoPlaneFill: '#d99b38', cargoContrail: 'rgba(217, 155, 56, 0.32)',
      tooltipBg: 'rgba(22, 27, 34, 0.97)', tooltipBorder: '#3b4757',
      tooltipTitle: '#e6edf3', tooltipText: '#9aa7b4', tooltipBadge: '#5b9bd5',
      storm: 'rgba(201, 84, 84, 0.20)', snow: 'rgba(180, 196, 214, 0.16)', rain: 'rgba(91, 155, 213, 0.14)',
      weatherLabel: '#cbd5e1', weatherBg: 'rgba(22,27,34,0.88)',
      rivalLine: 'rgba(148, 163, 184, 0.18)'
    }
  };

  function hashIdx(str) {
    var h = 0; for (var i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    return Math.abs(h) % 5;
  }

  function MapRenderer(canvas, sim, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sim = sim;
    this.cb = callbacks || {};

    this.width = 1280; this.height = 720;
    this.dpr = window.devicePixelRatio || 1;

    // Centered on Europe / Turkey / Middle East in exact EPSG:3857
    var initP = Geo.project(42, 24);
    this.camX = initP.x; this.camY = initP.y;
    this.zoom = 2.8;
    this.targetCamX = this.camX; this.targetCamY = this.camY; this.targetZoom = this.zoom;

    this.isDragging = false; this.dragMoved = false;
    this.dragStartX = 0; this.dragStartY = 0; this.camStartX = 0; this.camStartY = 0;
    this.shiftDragging = false;

    this.mouseX = -999; this.mouseY = -999;
    this.hoveredAirport = null; this.hoveredRoute = null; this.hoveredFlight = null;
    this.selectedAirport = null; this.selectedRouteId = null;

    // Interactive direct Mouse-Draw Route state
    this.drawMode = false;
    this.drawOrigin = null;

    // Default to clean cartographic Gray Canvas ('atlas') for ultra-crisp airline network readability
    this.mapStyle = 'atlas'; // 'voyager' (Topo) | 'atlas' (Light/Dark Gray) | 'vector' (50m offline)
    this.showAllAirports = false;
    this.highlightedRivalId = null;

    this.layers = { network: true, rivals: false, demand: false, heatmap: false, range: false, weather: true };
    this.rangePreview = null;
    this.routePreviewPair = null;

    // Slippy Tile LRU Cache (max 200 @2x CARTO tiles)
    this.tileCache = {};
    this.tileOrder = [];
    this.tileMax = 200;

    // Pre-project Natural Earth 1:50m countries (instant offline base & fallback)
    this.projectedCountries = COUNTRIES.map(function (ct) {
      return {
        c: ct.c, shadeIdx: hashIdx(ct.c || ct.n || 'X'),
        rings: ct.r.map(function (ring) { return ring.map(function (pt) { return Geo.project(pt[1], pt[0]); }); })
      };
    });

    this.projectedAirports = {};
    this.apFlat = new Array(AIRPORTS.length);
    for (var i = 0; i < AIRPORTS.length; i++) {
      var ap = AIRPORTS[i], p = Geo.project(ap.lat, ap.lon);
      this.projectedAirports[ap.code] = p;
      this.apFlat[i] = { ap: ap, x: p.x, y: p.y };
    }

    this.routeCurveCache = {};
    this.flightsCache = [];

    this.bindEvents();
    this.resize();
  }

  MapRenderer.prototype.theme = function () { return MAP_THEMES[window.FL.getTheme()] || MAP_THEMES.light; };

  MapRenderer.prototype.tileUrl = function (z, x, y) {
    var isDark = window.FL.getTheme() === 'dark';
    // Zero-API-key Esri World Basemaps (note: ArcGIS REST uses {z}/{y}/{x} order!)
    if (isDark) {
      if (this.mapStyle === 'voyager') {
        return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/' + z + '/' + y + '/' + x;
      }
      return 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/' + z + '/' + y + '/' + x;
    }
    if (this.mapStyle === 'atlas') {
      return 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/' + z + '/' + y + '/' + x;
    }
    return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/' + z + '/' + y + '/' + x;
  };

  MapRenderer.prototype.getTile = function (z, x, y) {
    var key = (window.FL.getTheme()) + '_' + this.mapStyle + '_' + z + '_' + x + '_' + y;
    var entry = this.tileCache[key];
    if (entry) return entry;
    var img = new Image();
    img.crossOrigin = 'anonymous';
    entry = { img: img, ok: false, failed: false };
    img.onload = function () { entry.ok = true; };
    img.onerror = function () { entry.failed = true; };
    img.src = this.tileUrl(z, x, y);
    this.tileCache[key] = entry;
    this.tileOrder.push(key);
    while (this.tileOrder.length > this.tileMax) {
      var old = this.tileOrder.shift();
      delete this.tileCache[old];
    }
    return entry;
  };

  MapRenderer.prototype.resize = function () {
    var rect = this.canvas.parentElement.getBoundingClientRect();
    this.width = Math.max(300, Math.floor(rect.width));
    this.height = Math.max(200, Math.floor(rect.height));
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = this.width * this.dpr;
    this.canvas.height = this.height * this.dpr;
    this.canvas.style.width = this.width + 'px';
    this.canvas.style.height = this.height + 'px';
  };

  MapRenderer.prototype.worldScale = function () {
    return Math.max(this.width, this.height * 1.15) * this.zoom;
  };
  MapRenderer.prototype.worldToScreen = function (wx, wy) {
    var s = this.worldScale();
    return { x: (wx - this.camX) * s + this.width * 0.5, y: (wy - this.camY) * s + this.height * 0.5 };
  };
  MapRenderer.prototype.screenToWorld = function (sx, sy) {
    var s = this.worldScale();
    return { x: (sx - this.width * 0.5) / s + this.camX, y: (sy - this.height * 0.5) / s + this.camY };
  };
  MapRenderer.prototype.clampCamera = function () {
    this.targetZoom = Math.max(1.0, Math.min(18.0, this.targetZoom));
    this.zoom = Math.max(1.0, Math.min(18.0, this.zoom));
    this.targetCamY = Math.max(0.08, Math.min(0.92, this.targetCamY));
    this.camY = Math.max(0.08, Math.min(0.92, this.camY));
    while (this.camX < 0) { this.camX += 1; this.targetCamX += 1; }
    while (this.camX >= 1) { this.camX -= 1; this.targetCamX -= 1; }
  };
  MapRenderer.prototype.focusAirport = function (code, targetZoom) {
    var p = this.projectedAirports[code]; if (!p) return;
    this.targetCamX = p.x; this.targetCamY = p.y;
    if (targetZoom) this.targetZoom = targetZoom;
    this.clampCamera();
  };
  MapRenderer.prototype.focusFlight = function (fl) {
    if (!fl) return;
    var p = Geo.project(fl.lat, fl.lon);
    this.targetCamX = p.x; this.targetCamY = p.y;
    if (this.targetZoom < 3.6) this.targetZoom = 3.8;
    this.selectedRouteId = fl.routeId;
    this.clampCamera();
  };
  MapRenderer.prototype.zoomIn = function () { this.targetZoom = Math.min(18.0, this.targetZoom * 1.42); this.clampCamera(); };
  MapRenderer.prototype.zoomOut = function () { this.targetZoom = Math.max(1.0, this.targetZoom / 1.42); this.clampCamera(); };
  MapRenderer.prototype.resetView = function () { this.focusAirport(this.sim.state ? this.sim.state.airline.hubCode : 'IST', 2.8); };

  MapRenderer.prototype.getRouteCurve = function (aCode, bCode) {
    var key = aCode < bCode ? aCode + '_' + bCode : bCode + '_' + aCode;
    if (this.routeCurveCache[key]) return this.routeCurveCache[key];
    var a = AIRPORT_MAP[aCode], b = AIRPORT_MAP[bCode];
    if (!a || !b) return [];
    var segs = Geo.greatCirclePoints(a.lat, a.lon, b.lat, b.lon, 36);
    var pSegs = segs.map(function (seg) { return seg.map(function (pt) { return Geo.project(pt.lat, pt.lon); }); });
    this.routeCurveCache[key] = pSegs;
    return pSegs;
  };

  MapRenderer.prototype.bindEvents = function () {
    var self = this;
    window.addEventListener('resize', function () { self.resize(); });

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (self.drawOrigin) { self.drawOrigin = null; if (self.cb.onDrawStateChange) self.cb.onDrawStateChange(); }
        else if (self.drawMode) { self.drawMode = false; self.canvas.style.cursor = 'grab'; if (self.cb.onDrawStateChange) self.cb.onDrawStateChange(); }
      }
    });

    this.canvas.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      self.updateHover();
      // Shift + Drag from any airport starts instant elastic route drawing!
      if (e.shiftKey && self.hoveredAirport) {
        self.shiftDragging = true;
        self.drawOrigin = self.hoveredAirport.code;
        if (self.cb.onDrawStateChange) self.cb.onDrawStateChange();
        return;
      }
      self.isDragging = true;
      self.dragMoved = false;
      self.dragStartX = e.clientX;
      self.dragStartY = e.clientY;
      self.camStartX = self.camX;
      self.camStartY = self.camY;
      self.canvas.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', function (e) {
      var rect = self.canvas.getBoundingClientRect();
      self.mouseX = e.clientX - rect.left;
      self.mouseY = e.clientY - rect.top;

      if (self.cb.onCursorMove && self.mouseX >= 0 && self.mouseY >= 0 && self.mouseX <= self.width && self.mouseY <= self.height) {
        var w = self.screenToWorld(self.mouseX, self.mouseY);
        var ll = Geo.unproject(((w.x % 1) + 1) % 1, w.y);
        self.cb.onCursorMove(ll.lat, ll.lon);
      }

      if (self.isDragging && !self.shiftDragging) {
        var dx = e.clientX - self.dragStartX, dy = e.clientY - self.dragStartY;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) self.dragMoved = true;
        var s = self.worldScale();
        self.camX = self.camStartX - dx / s;
        self.camY = self.camStartY - dy / s;
        self.targetCamX = self.camX; self.targetCamY = self.camY;
        self.clampCamera();
      } else {
        self.updateHover();
      }
    });

    window.addEventListener('mouseup', function () {
      if (self.shiftDragging) {
        self.shiftDragging = false;
        if (self.drawOrigin && self.hoveredAirport && self.hoveredAirport.code !== self.drawOrigin) {
          var from = self.drawOrigin, to = self.hoveredAirport.code;
          self.drawOrigin = null;
          if (self.cb.onDrawRouteComplete) self.cb.onDrawRouteComplete(from, to);
        } else {
          self.drawOrigin = null;
        }
        if (self.cb.onDrawStateChange) self.cb.onDrawStateChange();
        return;
      }
      if (!self.isDragging) return;
      self.isDragging = false;
      self.canvas.style.cursor = (self.drawMode || self.hoveredAirport || self.hoveredRoute || self.hoveredFlight) ? (self.drawMode ? 'crosshair' : 'pointer') : 'grab';
      if (!self.dragMoved) self.handleClick();
    });

    this.canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var rect = self.canvas.getBoundingClientRect();
      var mx = e.clientX - rect.left, my = e.clientY - rect.top;
      var dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 32;
      else if (e.deltaMode === 2) dy *= 400;
      var before = self.screenToWorld(mx, my);
      var newZoom = Math.max(1.0, Math.min(18.0, self.targetZoom * Math.exp(-dy * 0.0014)));
      self.targetZoom = newZoom; self.zoom = newZoom;
      var s = self.worldScale();
      self.camX = before.x - (mx - self.width * 0.5) / s;
      self.camY = before.y - (my - self.height * 0.5) / s;
      self.targetCamX = self.camX; self.targetCamY = self.camY;
      self.clampCamera();
    }, { passive: false });
  };

  MapRenderer.prototype.pickWrappedScreen = function (wx, wy) {
    var best = null, bestD = Infinity;
    for (var sh = -1; sh <= 1; sh++) {
      var sp = this.worldToScreen(wx + sh, wy);
      var d = Math.abs(sp.x - this.width * 0.5);
      if (d < bestD) { bestD = d; best = sp; }
    }
    return best;
  };

  MapRenderer.prototype.isAirportVisible = function (ap, s) {
    if (this.showAllAirports) return true;
    if (s && (ap.code === s.airline.hubCode || this.sim.getAirportRouteCount(ap.code) > 0)) return true;
    if (ap.code === this.selectedAirport || ap.code === this.drawOrigin) return true;
    if (this.zoom < 3.2) return ap.trafficTier === 3;
    if (this.zoom < 5.2) return ap.trafficTier >= 2;
    return true;
  };

  MapRenderer.prototype.updateHover = function () {
    var mx = this.mouseX, my = this.mouseY;
    this.hoveredAirport = null; this.hoveredRoute = null; this.hoveredFlight = null;
    if (mx < 0 || my < 0 || mx > this.width || my > this.height) {
      this.canvas.style.cursor = this.drawMode ? 'crosshair' : 'grab'; return;
    }

    var s = this.sim.state;
    // Always prioritize airports in drawMode or shiftDragging for snappy snapping
    if (!this.drawMode && !this.shiftDragging) {
      for (var fi = 0; fi < this.flightsCache.length; fi++) {
        var fl = this.flightsCache[fi], fp = Geo.project(fl.lat, fl.lon), fsp = this.pickWrappedScreen(fp.x, fp.y);
        if (Math.hypot(fsp.x - mx, fsp.y - my) < 11) { this.hoveredFlight = fl; this.canvas.style.cursor = 'pointer'; return; }
      }
    }

    var snapR = (this.drawMode || this.shiftDragging) ? 18 : 12;
    var bestAp = null, bestD = snapR;
    for (var i = 0; i < this.apFlat.length; i++) {
      var item = this.apFlat[i], ap = item.ap;
      if (!this.isAirportVisible(ap, s)) continue;
      var sp = this.pickWrappedScreen(item.x, item.y);
      if (sp.x < -16 || sp.x > this.width + 16 || sp.y < -16 || sp.y > this.height + 16) continue;
      var d = Math.hypot(sp.x - mx, sp.y - my);
      if (d < bestD) { bestD = d; bestAp = ap; }
    }
    if (bestAp) {
      this.hoveredAirport = bestAp;
      this.canvas.style.cursor = this.drawMode ? 'crosshair' : 'pointer';
      return;
    }

    if (!this.drawMode && s && (this.layers.network || this.layers.heatmap)) {
      for (var ri = 0; ri < s.routes.length; ri++) {
        var r = s.routes[ri], segs = this.getRouteCurve(r.from, r.to);
        for (var si = 0; si < segs.length; si++) {
          var pts = segs[si];
          for (var sh = -1; sh <= 1; sh++) {
            for (var pi = 0; pi < pts.length - 1; pi++) {
              var p1 = this.worldToScreen(pts[pi].x + sh, pts[pi].y);
              var p2 = this.worldToScreen(pts[pi + 1].x + sh, pts[pi + 1].y);
              if (ptSegDist(mx, my, p1.x, p1.y, p2.x, p2.y) < 6) { this.hoveredRoute = r; this.canvas.style.cursor = 'pointer'; return; }
            }
          }
        }
      }
    }
    this.canvas.style.cursor = this.drawMode ? 'crosshair' : 'grab';
  };

  function ptSegDist(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  MapRenderer.prototype.handleClick = function () {
    // Interactive Mouse-Draw Route Mode!
    if (this.drawMode) {
      if (this.hoveredAirport) {
        if (!this.drawOrigin) {
          this.drawOrigin = this.hoveredAirport.code;
          if (this.cb.onDrawStateChange) this.cb.onDrawStateChange();
        } else if (this.hoveredAirport.code !== this.drawOrigin) {
          var from = this.drawOrigin, to = this.hoveredAirport.code;
          this.drawOrigin = null;
          if (this.cb.onDrawRouteComplete) this.cb.onDrawRouteComplete(from, to);
          if (this.cb.onDrawStateChange) this.cb.onDrawStateChange();
        } else {
          this.drawOrigin = null;
          if (this.cb.onDrawStateChange) this.cb.onDrawStateChange();
        }
      } else {
        this.drawOrigin = null;
        if (this.cb.onDrawStateChange) this.cb.onDrawStateChange();
      }
      return;
    }

    if (this.hoveredAirport && this.cb.onAirportClick) {
      this.selectedAirport = this.hoveredAirport.code;
      this.selectedRouteId = null;
      this.cb.onAirportClick(this.hoveredAirport.code);
      return;
    }
    if (this.hoveredFlight) {
      this.selectedRouteId = this.hoveredFlight.routeId;
      if (this.cb.onFlightClick) this.cb.onFlightClick(this.hoveredFlight);
      else if (this.cb.onRouteClick) this.cb.onRouteClick(this.hoveredFlight.routeId);
      return;
    }
    if (this.hoveredRoute && this.cb.onRouteClick) {
      this.selectedRouteId = this.hoveredRoute.id;
      this.cb.onRouteClick(this.hoveredRoute.id);
      return;
    }
    if (this.cb.onMapEmptyClick) {
      this.selectedAirport = null;
      this.cb.onMapEmptyClick();
    }
  };

  MapRenderer.prototype.drawTiles = function (ctx) {
    if (this.mapStyle === 'vector') return;
    var s = this.worldScale();
    var z = Math.max(1, Math.min(7, Math.round(Math.log(s / 256) / Math.LN2)));
    var n = 1 << z;
    var tl = this.screenToWorld(0, 0);
    var br = this.screenToWorld(this.width, this.height);
    var y0 = Math.max(0, Math.floor(tl.y * n));
    var y1 = Math.min(n - 1, Math.floor(br.y * n));
    var x0 = Math.floor(tl.x * n);
    var x1 = Math.floor(br.x * n);

    var darkTopo = window.FL.getTheme() === 'dark' && this.mapStyle === 'voyager';
    if (darkTopo) {
      ctx.save();
      ctx.filter = 'invert(0.92) hue-rotate(180deg) brightness(0.84) contrast(0.92)';
    }
    for (var ty = y0; ty <= y1; ty++) {
      for (var tx = x0; tx <= x1; tx++) {
        var wrappedX = ((tx % n) + n) % n;
        var entry = this.getTile(z, wrappedX, ty);
        if (entry && entry.ok && !entry.failed) {
          var wx0 = tx / n, wy0 = ty / n;
          var p0 = this.worldToScreen(wx0, wy0);
          var p1 = this.worldToScreen((tx + 1) / n, (ty + 1) / n);
          ctx.drawImage(entry.img, p0.x - 0.3, p0.y - 0.3, (p1.x - p0.x) + 0.6, (p1.y - p0.y) + 0.6);
        }
      }
    }
    if (darkTopo) ctx.restore();
  };

  MapRenderer.prototype.render = function (dtSec) {
    var lerp = Math.min(1, dtSec * 9);
    this.camX += (this.targetCamX - this.camX) * lerp;
    this.camY += (this.targetCamY - this.camY) * lerp;
    this.zoom += (this.targetZoom - this.zoom) * lerp;

    var th = this.theme(), ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Base ocean gradient
    var bg = ctx.createLinearGradient(0, 0, 0, this.height);
    bg.addColorStop(0, th.oceanTop); bg.addColorStop(1, th.oceanBot);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, this.width, this.height);

    // 2. Natural Earth 1:50m countries base (always instant, zero-latency fallback)
    var borderW = Math.max(0.55, Math.min(1.1, this.zoom * 0.24));
    ctx.strokeStyle = th.border; ctx.lineWidth = borderW; ctx.lineJoin = 'round';
    for (var sh = -1; sh <= 1; sh++) {
      for (var ci = 0; ci < this.projectedCountries.length; ci++) {
        var ct = this.projectedCountries[ci];
        ctx.fillStyle = th.countries[ct.shadeIdx];
        for (var ri = 0; ri < ct.rings.length; ri++) {
          var ring = ct.rings[ri];
          ctx.beginPath();
          for (var vi = 0; vi < ring.length; vi++) {
            var sp = this.worldToScreen(ring[vi].x + sh, ring[vi].y);
            if (vi === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
      }
    }

    // 3. High-resolution CARTO @2x raster cartography tiles (Voyager / Atlas)
    this.drawTiles(ctx);

    // 4. Subtle lat/lon graticule (only in vector mode so raster maps stay crisp)
    if (this.mapStyle === 'vector') this.drawGraticule(ctx, th);

    // 5. Weather & subtle Terminator
    if (this.sim.state && this.layers.weather) { this.drawTerminator(ctx, th); this.drawWeatherZones(ctx, th); }

    // 6. Range ring
    if (this.layers.range || this.rangePreview) this.drawRangeRing(ctx, th);

    // 7. AI Rival Networks
    if (this.sim.state && (this.layers.rivals || this.highlightedRivalId)) this.drawRivalNetworks(ctx, th);

    // 8. Demand arcs
    if (this.layers.demand) this.drawDemandOverlay(ctx, th);

    // 9. Player routes
    if (this.sim.state && (this.layers.network || this.layers.heatmap)) this.drawRoutes(ctx, th);

    // 10. Planner preview arc
    if (this.routePreviewPair && this.routePreviewPair.from && this.routePreviewPair.to && this.routePreviewPair.from !== this.routePreviewPair.to) {
      this.drawPreviewArc(ctx, th, this.routePreviewPair.from, this.routePreviewPair.to);
    }

    // 11. Elastic Mouse-Draw rubber-band arc!
    if (this.drawOrigin && (this.drawMode || this.shiftDragging)) {
      this.drawElasticArc(ctx, th);
    }

    // 12. Clean LOD Airports
    this.drawAirports(ctx, th);

    // 13. Animated Aircraft
    if (this.sim.state && (this.layers.network || this.layers.heatmap)) {
      this.flightsCache = this.sim.getActiveFlights();
      this.drawFlights(ctx, th, this.flightsCache);
    } else this.flightsCache = [];

    // 14. Tooltips (elastic draw preview takes priority)
    if (this.drawOrigin && (this.drawMode || this.shiftDragging)) this.drawElasticTooltip(ctx, th);
    else this.drawTooltip(ctx, th);

    ctx.restore();
  };

  MapRenderer.prototype.drawGraticule = function (ctx, th) {
    ctx.save(); ctx.strokeStyle = th.graticule; ctx.lineWidth = 0.7;
    ctx.font = '500 9.5px Consolas, monospace'; ctx.fillStyle = th.graticuleText;
    ctx.beginPath();
    for (var lon = -150; lon <= 180; lon += 30) {
      var p = Geo.project(0, lon);
      for (var sh = -1; sh <= 1; sh++) { var sp = this.worldToScreen(p.x + sh, 0); if (sp.x >= 0 && sp.x <= this.width) { ctx.moveTo(sp.x, 0); ctx.lineTo(sp.x, this.height); } }
    }
    for (var lat = -45; lat <= 75; lat += 15) {
      var pl = Geo.project(lat, 0), spl = this.worldToScreen(0, pl.y);
      if (spl.y >= 0 && spl.y <= this.height) { ctx.moveTo(0, spl.y); ctx.lineTo(this.width, spl.y); }
    }
    ctx.stroke(); ctx.restore();
  };

  MapRenderer.prototype.drawTerminator = function (ctx, th) {
    var c = this.sim.state.clock, doy = ((c.month - 1) * 30.4 + c.dayOfMonth) % 365;
    var pts = Geo.solarTerminatorPolygon(doy, c.minuteOfDay);
    ctx.save(); ctx.fillStyle = th.terminator;
    for (var sh = -1; sh <= 1; sh++) {
      ctx.beginPath();
      for (var i = 0; i < pts.length; i++) { var p = Geo.project(pts[i].lat, pts[i].lon), sp = this.worldToScreen(p.x + sh, p.y); if (i === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y); }
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };

  MapRenderer.prototype.drawWeatherZones = function (ctx, th) {
    var rw = this.sim.state.regionWeather || {};
    var centers = { EU: [50, 12], AS: [32, 95], NA: [42, -95], SA: [-18, -58], AF: [5, 22], OC: [-28, 138] };
    ctx.save();
    Object.keys(centers).forEach(function (reg) {
      var code = rw[reg]; if (!code || code === 'clear' || code === 'wind') return;
      var ll = centers[reg], sp = this.pickWrappedScreen(Geo.project(ll[0], ll[1]).x, Geo.project(ll[0], ll[1]).y);
      var rad = 52 * Math.min(2.0, this.zoom * 0.5);
      ctx.fillStyle = code === 'storm' ? th.storm : (code === 'snow' ? th.snow : th.rain);
      ctx.beginPath(); ctx.arc(sp.x, sp.y, rad, 0, Math.PI * 2); ctx.fill();
      var tag = t('w_' + code).toUpperCase();
      ctx.font = '700 9px "Segoe UI", sans-serif';
      var tw = ctx.measureText(tag).width + 8;
      ctx.fillStyle = th.weatherBg; ctx.fillRect(sp.x - tw / 2, sp.y - 7, tw, 14);
      ctx.fillStyle = th.weatherLabel; ctx.textAlign = 'center'; ctx.fillText(tag, sp.x, sp.y + 3); ctx.textAlign = 'left';
    }, this);
    ctx.restore();
  };

  MapRenderer.prototype.drawRivalNetworks = function (ctx, th) {
    var rivals = this.sim.state.rivals || [];
    var totalR = 0;
    for (var ti = 0; ti < rivals.length; ti++) totalR += rivals[ti].routes.length;
    var ultraDense = totalR > 450;
    var dense = rivals.length > 35 || ultraDense;
    var bgCol = window.FL.getTheme() === 'dark' ? 'rgba(148, 163, 184, 0.10)' : 'rgba(71, 85, 105, 0.11)';
    ctx.save();
    rivals.forEach(function (rv) {
      var isHi = this.highlightedRivalId === rv.id;
      if (!isHi && !this.layers.rivals) return;
      ctx.strokeStyle = isHi ? rv.color : (dense ? bgCol : th.rivalLine);
      ctx.lineWidth = isHi ? 1.85 : 0.75;
      ctx.setLineDash(isHi ? [] : [3, 3]);
      var shStart = (isHi || !dense) ? -1 : 0;
      var shEnd = (isHi || !dense) ? 1 : 0;
      var rLimit = (isHi || !ultraDense) ? rv.routes.length : Math.min(10, rv.routes.length);
      for (var ri = 0; ri < rLimit; ri++) {
        var rt = rv.routes[ri];
        var segs = this.getRouteCurve(rt.from, rt.to);
        for (var sh = shStart; sh <= shEnd; sh++) {
          segs.forEach(function (seg) {
            ctx.beginPath();
            seg.forEach(function (pt, idx) { var sp = this.worldToScreen(pt.x + sh, pt.y); if (idx === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y); }, this);
            ctx.stroke();
          }, this);
        }
      }
    }, this);
    ctx.setLineDash([]); ctx.restore();
  };

  MapRenderer.prototype.drawRangeRing = function (ctx, th) {
    if (!this.sim.state) return;
    var code = (this.rangePreview && this.rangePreview.code) || this.selectedAirport || this.sim.state.airline.hubCode;
    var rangeKm = this.rangePreview && this.rangePreview.rangeKm, label = this.rangePreview && this.rangePreview.label;
    if (!rangeKm && this.sim.state.fleet.length) {
      var maxR = 0, nm = ''; this.sim.state.fleet.forEach(function (ac) { var tp = AIRCRAFT_MAP[ac.typeId]; if (tp.rangeKm > maxR) { maxR = tp.rangeKm; nm = tp.name; } });
      rangeKm = maxR; label = nm + ' (' + Math.round(maxR) + ' km)';
    }
    var ap = AIRPORT_MAP[code]; if (!ap || !rangeKm) return;
    var geom = Geo.rangeCircleGeometry(ap.lat, ap.lon, rangeKm, 96);
    var pts = geom.pts || [];
    if (!pts.length) return;
    ctx.save(); ctx.strokeStyle = th.rangeStroke; ctx.fillStyle = th.rangeFill; ctx.lineWidth = 1.4; ctx.setLineDash([6, 4]);
    if (geom.mode === 'circle') {
      for (var sh = -1; sh <= 1; sh++) {
        ctx.beginPath();
        for (var i = 0; i < pts.length; i++) {
          var sp = this.worldToScreen(pts[i].x + sh, pts[i].y);
          if (i === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (geom.mode === 'polar') {
      var poleY = geom.pole === 'north' ? 0 : 1;
      for (var shP = -1; shP <= 1; shP++) {
        ctx.beginPath();
        for (var j = 0; j < pts.length; j++) {
          var spP = this.worldToScreen(pts[j].x + shP, pts[j].y);
          if (j === 0) ctx.moveTo(spP.x, spP.y); else ctx.lineTo(spP.x, spP.y);
        }
        var endPole = this.worldToScreen(1 + shP, poleY);
        var startPole = this.worldToScreen(0 + shP, poleY);
        ctx.lineTo(endPole.x, endPole.y);
        ctx.lineTo(startPole.x, startPole.y);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        for (var k = 0; k < pts.length; k++) {
          var spS = this.worldToScreen(pts[k].x + shP, pts[k].y);
          if (k === 0) ctx.moveTo(spS.x, spS.y); else ctx.lineTo(spS.x, spS.y);
        }
        ctx.stroke();
      }
    } else if (geom.mode === 'antipode') {
      var topY = Math.max(0, this.worldToScreen(0, 0).y);
      var botY = Math.min(this.h, this.worldToScreen(0, 1).y);
      ctx.beginPath();
      ctx.rect(0, topY, this.w, Math.max(0, botY - topY));
      for (var shA = -1; shA <= 1; shA++) {
        for (var m = 0; m < pts.length; m++) {
          var spA = this.worldToScreen(pts[m].x + shA, pts[m].y);
          if (m === 0) ctx.moveTo(spA.x, spA.y); else ctx.lineTo(spA.x, spA.y);
        }
        ctx.closePath();
      }
      ctx.fill('evenodd');
      for (var shAS = -1; shAS <= 1; shAS++) {
        ctx.beginPath();
        for (var n = 0; n < pts.length; n++) {
          var spAS = this.worldToScreen(pts[n].x + shAS, pts[n].y);
          if (n === 0) ctx.moveTo(spAS.x, spAS.y); else ctx.lineTo(spAS.x, spAS.y);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    if (label && this.projectedAirports[code]) { var cp = this.pickWrappedScreen(this.projectedAirports[code].x, this.projectedAirports[code].y); ctx.font = '600 10.5px Consolas, monospace'; ctx.fillStyle = th.rangeLabel; ctx.fillText(code + ' · ' + label, cp.x + 12, cp.y - 12); }
    ctx.restore();
  };

  MapRenderer.prototype.drawDemandOverlay = function (ctx, th) {
    if (!this.sim.state) return;
    var focus = this.selectedAirport || this.sim.state.airline.hubCode, top = this.sim.getTopMarketsFrom(focus, 14), maxD = top.length ? top[0].demand : 1;
    ctx.save();
    top.forEach(function (m) {
      var segs = this.getRouteCurve(focus, m.code), inten = Math.max(0.28, m.demand / maxD);
      ctx.strokeStyle = (m.served ? th.demServed : th.demGap) + (0.28 + inten * 0.55) + ')'; ctx.lineWidth = 1.1 + inten * 2.5;
      for (var sh = -1; sh <= 1; sh++) { segs.forEach(function (seg) { ctx.beginPath(); seg.forEach(function (pt, idx) { var sp = this.worldToScreen(pt.x + sh, pt.y); if (idx === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y); }, this); ctx.stroke(); }, this); }
    }, this);
    ctx.restore();
  };

  MapRenderer.prototype.drawPreviewArc = function (ctx, th, aCode, bCode) {
    var segs = this.getRouteCurve(aCode, bCode);
    ctx.save(); ctx.strokeStyle = th.previewStroke; ctx.lineWidth = 2.2; ctx.setLineDash([6, 4]);
    for (var sh = -1; sh <= 1; sh++) { segs.forEach(function (seg) { ctx.beginPath(); seg.forEach(function (pt, idx) { var sp = this.worldToScreen(pt.x + sh, pt.y); if (idx === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y); }, this); ctx.stroke(); }, this); }
    ctx.setLineDash([]); ctx.restore();
  };

  MapRenderer.prototype.drawElasticArc = function (ctx, th) {
    var fromAp = AIRPORT_MAP[this.drawOrigin];
    if (!fromAp) return;
    var toLL;
    if (this.hoveredAirport && this.hoveredAirport.code !== this.drawOrigin) {
      toLL = { lat: this.hoveredAirport.lat, lon: this.hoveredAirport.lon };
    } else {
      var w = this.screenToWorld(this.mouseX, this.mouseY);
      toLL = Geo.unproject(((w.x % 1) + 1) % 1, w.y);
    }
    var segs = Geo.greatCirclePoints(fromAp.lat, fromAp.lon, toLL.lat, toLL.lon, 32);
    var pSegs = segs.map(function (seg) { return seg.map(function (pt) { return Geo.project(pt.lat, pt.lon); }); });
    ctx.save();
    ctx.strokeStyle = (this.hoveredAirport && this.hoveredAirport.code !== this.drawOrigin) ? th.routeGood : th.previewStroke;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    for (var sh = -1; sh <= 1; sh++) {
      pSegs.forEach(function (seg) {
        ctx.beginPath();
        seg.forEach(function (p, idx) {
          var sp = this.worldToScreen(p.x + sh, p.y);
          if (idx === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);
        }, this);
        ctx.stroke();
      }, this);
    }
    ctx.setLineDash([]);
    ctx.restore();
  };

  MapRenderer.prototype.drawElasticTooltip = function (ctx, th) {
    var fromCode = this.drawOrigin, destAp = this.hoveredAirport;
    var lines = [], title = '';
    if (destAp && destAp.code !== fromCode) {
      var est = this.sim.estimateRouteProfitRange(fromCode, destAp.code, 'a320neo', 1);
      title = fromCode + ' → ' + destAp.code + '  (' + Math.round(est.distKm) + ' km)';
      lines.push(t('estDemand') + ': ' + est.baseDemand.total + t('perDay') + ' · ' + t('rivalsOnRoute') + ': ' + est.rivals.length);
      lines.push(t('expected') + ': ' + window.FL.fmtCompactMoney(est.expected) + t('perDay') + ' · ' + t('routeLaunchFee') + ': ' + window.FL.fmtCompactMoney(est.launchCost ? est.launchCost.total : 0));
    } else {
      title = fromCode + ' → ?';
      lines.push(t('drawModePickDest'));
    }
    ctx.save();
    ctx.font = '700 11.5px "Segoe UI", sans-serif';
    var w = ctx.measureText(title).width;
    ctx.font = '500 11px "Segoe UI", sans-serif';
    lines.forEach(function (ln) { w = Math.max(w, ctx.measureText(ln).width); });
    w += 22; var h = 22 + lines.length * 16 + 8;
    var x = this.mouseX + 16, y = this.mouseY + 14;
    if (x + w > this.width - 10) x = this.mouseX - w - 12;
    if (y + h > this.height - 10) y = this.mouseY - h - 12;
    ctx.fillStyle = th.tooltipBg; ctx.strokeStyle = th.routeGood; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill(); ctx.stroke();
    ctx.font = '700 11.5px "Segoe UI", sans-serif'; ctx.fillStyle = th.tooltipTitle; ctx.fillText(title, x + 11, y + 18);
    ctx.font = '500 10.8px "Segoe UI", sans-serif'; ctx.fillStyle = th.tooltipText;
    lines.forEach(function (ln, idx) { ctx.fillText(ln, x + 11, y + 34 + idx * 16); });
    ctx.restore();
  };

  MapRenderer.prototype.drawRoutes = function (ctx, th) {
    var routes = this.sim.state.routes, isHeat = this.layers.heatmap;
    for (var i = 0; i < routes.length; i++) {
      var r = routes[i], isHover = this.hoveredRoute && this.hoveredRoute.id === r.id, isSel = this.selectedRouteId === r.id;
      var st = r.lastDayStats || {}, cap = (st.capacity || 0) + (st.cargoTonCap || 0), profit = st.profit || 0, lf = st.loadFactor || 0;
      var color, lw = 2.0;
      if (cap === 0) color = th.routeIdle;
      else if (isHeat) {
        color = profit < 0 ? th.routeLoss : (profit < 15000 ? th.routeWeak : (profit < 65000 ? th.routeMid : th.routeGood));
        lw = Math.min(5.0, 2.0 + Math.abs(profit) / 36000);
      } else color = profit < 0 ? th.routeLoss : (lf >= 75 ? th.routeGood : (lf >= 50 ? th.routeMid : th.routeWeak));
      var segs = this.getRouteCurve(r.from, r.to);
      ctx.save(); ctx.lineWidth = (isSel || isHover) ? lw + 1.4 : lw;
      if (cap === 0) ctx.setLineDash([4, 4]);
      ctx.strokeStyle = color; ctx.lineCap = 'round';
      for (var sh = -1; sh <= 1; sh++) { segs.forEach(function (seg) { ctx.beginPath(); seg.forEach(function (pt, idx) { var sp = this.worldToScreen(pt.x + sh, pt.y); if (idx === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y); }, this); ctx.stroke(); }, this); }
      ctx.restore();
    }
  };

  MapRenderer.prototype.drawAirports = function (ctx, th) {
    var s = this.sim.state, home = s ? s.airline.hubCode : null, placed = [], labelCap = 72;
    for (var i = 0; i < this.apFlat.length; i++) {
      var item = this.apFlat[i], ap = item.ap;
      if (!this.isAirportVisible(ap, s)) continue;
      var rCount = s ? this.sim.getAirportRouteCount(ap.code) : 0;
      var isHome = ap.code === home, isHover = this.hoveredAirport && this.hoveredAirport.code === ap.code;
      var isSel = this.selectedAirport === ap.code || ap.code === this.drawOrigin;
      var sp = this.pickWrappedScreen(item.x, item.y);
      if (sp.x < -16 || sp.x > this.width + 16 || sp.y < -16 || sp.y > this.height + 16) continue;

      // 3-Tier Real-World Traffic Density Airport Colors (Zero white dots!)
      var isHigh = ap.trafficTier === 3;
      var isMid = ap.trafficTier === 2;
      var trafCol = isHigh ? th.apHigh : (isMid ? th.apMid : th.apLow);

      if (isHome || rCount >= 3 || isSel) {
        ctx.beginPath(); ctx.arc(sp.x, sp.y, isHome ? 10.2 : 8.0, 0, Math.PI * 2);
        ctx.fillStyle = th.hubRingFill; ctx.fill();
        ctx.strokeStyle = isHome ? th.hubRing : th.apServed; ctx.lineWidth = isHome ? 1.8 : 1.4; ctx.stroke();
      } else if (rCount > 0) {
        ctx.beginPath(); ctx.arc(sp.x, sp.y, 6.2, 0, Math.PI * 2);
        ctx.strokeStyle = th.apServed; ctx.lineWidth = 1.45; ctx.stroke();
      }
      var rad = isHome ? 5.0 : (rCount > 0 ? 4.0 : (isHigh ? 4.0 : (isMid ? 3.0 : 2.2)));
      if (isHover || isSel) rad += 1.6;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, rad, 0, Math.PI * 2);
      ctx.fillStyle = trafCol;
      ctx.fill(); ctx.lineWidth = 1.0; ctx.strokeStyle = th.apStroke; ctx.stroke();

      var wantLabel = isHome || isHover || isSel || rCount > 0 || (isHigh && this.zoom >= 2.0) || (isMid && this.zoom >= 3.6) || (this.zoom >= 6.0);
      if (wantLabel && (placed.length < labelCap || isHome || isHover || isSel || rCount > 0)) {
        var lx = sp.x + rad + 4, ly = sp.y + 3.5, coll = false;
        if (!(isHome || isHover || isSel || rCount > 0)) {
          for (var li = 0; li < placed.length; li++) { if (Math.abs(lx - placed[li].x) < 32 && Math.abs(ly - placed[li].y) < 12) { coll = true; break; } }
        }
        if (!coll) {
          placed.push({ x: lx, y: ly });
          ctx.font = (isHome || isHover || isSel ? '700 ' : '600 ') + '10px Consolas, "JetBrains Mono", monospace';
          ctx.lineWidth = 3; ctx.strokeStyle = th.labelHalo; ctx.strokeText(ap.code, lx, ly);
          ctx.fillStyle = isHome ? th.labelHome : (isHover || isSel ? th.labelSel : th.labelText); ctx.fillText(ap.code, lx, ly);
        }
      }
    }
  };

  MapRenderer.prototype.drawFlights = function (ctx, th, flights) {
    for (var i = 0; i < flights.length; i++) {
      var fl = flights[i], p = Geo.project(fl.lat, fl.lon), sp = this.pickWrappedScreen(p.x, p.y);
      if (sp.x < -20 || sp.x > this.width + 20 || sp.y < -20 || sp.y > this.height + 20) continue;
      ctx.save(); ctx.translate(sp.x, sp.y); ctx.rotate(fl.bearingRad);
      ctx.strokeStyle = fl.isFreighter ? th.cargoContrail : th.contrail; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-4, 0); ctx.stroke();
      ctx.scale(this.hoveredFlight && this.hoveredFlight.id === fl.id ? 1.25 : 0.96, this.hoveredFlight && this.hoveredFlight.id === fl.id ? 1.25 : 0.96);
      ctx.fillStyle = fl.isFreighter ? th.cargoPlaneFill : th.planeFill; ctx.strokeStyle = th.planeStroke; ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.moveTo(7.5, 0); ctx.lineTo(1.5, -1.6); ctx.lineTo(-2.5, -7.2); ctx.lineTo(-4.0, -6.5); ctx.lineTo(-1.2, -1.4); ctx.lineTo(-5.8, -1.2); ctx.lineTo(-7.2, -3.5); ctx.lineTo(-8.2, -3.1); ctx.lineTo(-6.8, 0); ctx.lineTo(-8.2, 3.1); ctx.lineTo(-7.2, 3.5); ctx.lineTo(-5.8, 1.2); ctx.lineTo(-1.2, 1.4); ctx.lineTo(-4.0, 6.5); ctx.lineTo(-2.5, 7.2); ctx.lineTo(1.5, 1.6); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.restore();
    }
  };

  MapRenderer.prototype.drawTooltip = function (ctx, th) {
    var lines = null, title = '', badge = null;
    if (this.hoveredFlight) {
      var fl = this.hoveredFlight; title = fl.callsign + '  ' + fl.from + ' → ' + fl.to;
      if (fl.isFreighter) {
        badge = 'CARGO';
        var onbT = fl.cargoOnboardTon != null ? fl.cargoOnboardTon : (fl.cargoTon || 0);
        var capT = fl.cargoTon || 0;
        lines = [fl.typeName + ' (' + fl.reg + ')', t('flightTooltipEta') + ': ' + fl.progress + '% | ' + t('cargoPayloadLbl') + ': ' + onbT + '/' + capT + ' ton'];
      } else {
        lines = [fl.typeName + ' (' + fl.reg + ')', t('flightTooltipEta') + ': ' + fl.progress + '% | ' + t('loadFactor') + ': ' + fl.lf + '%'];
      }
    } else if (this.hoveredAirport) {
      var ap = this.hoveredAirport; title = ap.code + ' — ' + ap.city + ' (' + ap.country + ')';
      var tr = this.sim.state ? this.sim.getAirportTraffic(ap.code) : { carriersServing: 1, contactGatesUsed: 0, contactGatesTotal: ap.contactGates || 0, slotCongestionPct: 25 };
      var tierLbl = t(ap.trafficTier === 3 ? 'trafficHigh' : (ap.trafficTier === 2 ? 'trafficMid' : 'trafficLow'));
      var gateStr = tr.contactGatesTotal > 0 ? (tr.contactGatesUsed + '/' + tr.contactGatesTotal + ' ' + t('gatesLbl')) : t('gateRemote');
      lines = [
        (ap.annualPaxM || 0.3) + 'M/yr · ' + tierLbl + (ap.curfew ? ' · ' + t('curfewBadge') : ''),
        tr.carriersServing + ' ' + t('carriersLbl') + ' · ' + gateStr + ' · ' + t('runway') + ': ' + ap.runwayM + 'm'
      ];
      if (this.sim.state && this.sim.getAirportRouteCount(ap.code) >= 3) badge = t('hubBadge');
    } else if (this.hoveredRoute) {
      var r = this.hoveredRoute, st = r.lastDayStats || {}; title = r.from + ' ↔ ' + r.to + ' (' + Math.round(r.distKm) + ' km)';
      lines = [t('loadFactor') + ': ' + (st.loadFactor || 0) + '% · BE: ' + (st.breakEvenLF || 0) + '% · ' + window.FL.fmtMoney(st.profit || 0) + t('perDay')];
    }
    if (!lines) return;
    ctx.save(); ctx.font = '700 11.5px "Segoe UI", sans-serif'; var w = ctx.measureText(title).width + (badge ? 44 : 0);
    ctx.font = '500 11px "Segoe UI", sans-serif'; lines.forEach(function (ln) { w = Math.max(w, ctx.measureText(ln).width); });
    w += 22; var h = 22 + lines.length * 16 + 8; var x = this.mouseX + 14, y = this.mouseY + 12;
    if (x + w > this.width - 10) x = this.mouseX - w - 12; if (y + h > this.height - 10) y = this.mouseY - h - 12;
    ctx.fillStyle = th.tooltipBg; ctx.strokeStyle = th.tooltipBorder; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill(); ctx.stroke();
    ctx.font = '700 11.5px "Segoe UI", sans-serif'; ctx.fillStyle = th.tooltipTitle; ctx.fillText(title, x + 11, y + 18);
    if (badge) { ctx.fillStyle = th.tooltipBadge; ctx.font = '700 9.5px Consolas, monospace'; ctx.fillText(badge, x + w - 34, y + 18); }
    ctx.font = '500 10.8px "Segoe UI", sans-serif'; ctx.fillStyle = th.tooltipText;
    lines.forEach(function (ln, idx) { ctx.fillText(ln, x + 11, y + 34 + idx * 16); }); ctx.restore();
  };

  window.FL.MapRenderer = MapRenderer;
})();
