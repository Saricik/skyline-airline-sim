(function () {
  function boot() {
    var canvas = document.getElementById('world-map');
    var sim = new window.FL.Sim();
    var ui = null;

    var map = new window.FL.MapRenderer(canvas, sim, {
      onAirportClick: function (code) {
        if (window.FL.Audio) window.FL.Audio.playSnap();
        if (ui) ui.showAirportCard(code);
      },
      onFlightClick: function (flight) {
        if (window.FL.Audio) window.FL.Audio.playSnap();
        if (ui) ui.showFlightCard(flight);
      },
      onRouteClick: function () {
        if (!ui) return;
        ui.activeTab = 'routes';
        ui.drawerOpen = true;
        ui.renderRail();
        ui.renderDrawer();
      },
      onMapEmptyClick: function () {
        if (ui) {
          ui.inspectedAirport = null;
          ui.trackedFlightId = null;
          ui.elAirportCard.classList.add('hidden');
          if (ui.elFlightCard) ui.elFlightCard.classList.add('hidden');
          ui.renderMapOverlays();
        }
      },
      onCursorMove: function (lat, lon) {
        if (ui) ui.updateCoords(lat, lon);
      },
      onDrawRouteComplete: function (fromCode, toCode) {
        if (ui) ui.handleDrawnRoute(fromCode, toCode);
      },
      onDrawStateChange: function () {
        if (ui) {
          ui.renderDrawBanner();
          ui.renderMapOverlays();
          if (ui.drawerOpen && ui.activeTab === 'routes') ui.renderRoutesTab();
        }
      }
    });

    ui = new window.FL.UI(sim, map);
    sim.onMilestone = function (list) {
      if (window.FL.Audio) window.FL.Audio.playMilestone();
      list.forEach(function (m) {
        ui.toast(window.FL.t('milestoneUnlocked', { name: window.FL.t(m.key), reward: window.FL.fmtCompactMoney(m.reward) }), 'ok');
      });
    };
    window.FL.app = { sim: sim, map: map, ui: ui };

    ui.showWizard();

    var lastTs = performance.now();
    var hudTimer = 0;

    function frame(ts) {
      var dtSec = Math.min(0.1, (ts - lastTs) / 1000);
      lastTs = ts;

      if (sim.state && !sim.state.clock.paused) {
        var dayChanged = sim.tick(dtSec);
        hudTimer += dtSec;
        if (dayChanged) {
          ui.renderTopHud();
          ui.renderTicker();
          ui.renderQuickStart();
          if (sim.state.activeCrisis) ui.showCrisisModal();
          else if (ui.drawerOpen && (ui.activeTab === 'routes' || ui.activeTab === 'finance' || ui.activeTab === 'brand' || ui.activeTab === 'fleet' || ui.activeTab === 'gantt' || ui.activeTab === 'ops' || ui.activeTab === 'market')) {
            var activeEl = document.activeElement;
            var editingInDrawer = activeEl && ui.elDrawer && ui.elDrawer.contains(activeEl) && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'SELECT');
            if (!editingInDrawer) ui.renderDrawer();
          }
        } else if (hudTimer >= 0.15) {
          ui.updateClockTextOnly();
          if (ui.trackedFlightId) ui.refreshTrackedFlight();
          hudTimer = 0;
        }
      }

      map.render(dtSec);
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
