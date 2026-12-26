window.FL = window.FL || {};

(function () {
  var Geo = window.FL.Geo;
  var AIRPORTS = window.FL.AIRPORTS;
  var AIRPORT_MAP = window.FL.AIRPORT_MAP;
  var TOP_HUBS = window.FL.TOP_HUBS;
  var AIRCRAFT_TYPES = window.FL.AIRCRAFT_TYPES;
  var AIRCRAFT_MAP = window.FL.AIRCRAFT_MAP;
  var ENGINE_OPTIONS = window.FL.ENGINE_OPTIONS || {};
  var ENGINE_MAP = window.FL.ENGINE_MAP || {};
  var WAVES = window.FL.WAVES || [
    { id: 'morning', depHour: 7, key: 'waveMorning', curfewSafe: true },
    { id: 'midday', depHour: 13, key: 'waveMidday', curfewSafe: true },
    { id: 'evening', depHour: 18, key: 'waveEvening', curfewSafe: true },
    { id: 'night', depHour: 23, key: 'waveNight', curfewSafe: false }
  ];
  var VALID_WAVES = ['morning', 'midday', 'evening', 'night'];
  var DIRECTORS = window.FL.DIRECTORS || [];
  var FFP_TIERS = window.FL.FFP_TIERS || [];
  var CURRENCIES = window.FL.CURRENCIES;
  var RIVALS_TMPL = window.FL.RIVALS;
  var CRISES = window.FL.CRISES;
  var LOCAL_EVENTS = window.FL.LOCAL_EVENTS;

  var SAVE_KEY = 'skyline_airline_sim_v3';
  var DEMAND_CACHE = {};

  function sizeCategory(tp) {
    if (!tp) return 'narrow';
    if (tp.isFreighter || tp.category === 'cargo') {
      return (tp.id === 'b738f' || (tp.cargoTon || 0) < 40) ? 'narrow' : 'wide';
    }
    return tp.category === 'wide' ? 'wide' : (tp.category === 'regional' ? 'regional' : 'narrow');
  }

  function getPilotCategory(tp) {
    return sizeCategory(tp);
  }

  var MAX_DAILY_H = 23.6;
  var MAX_DAILY_H_ULH = 23.8;

  function getEnginesForType(tp) {
    if (window.FL.getEngineOptionsForType) return window.FL.getEngineOptionsForType(tp);
    var cat = (tp && tp.category) || 'narrow';
    return ENGINE_OPTIONS[cat] || ENGINE_OPTIONS.narrow_airbus || ENGINE_OPTIONS.narrow || [];
  }

  function defaultEngineIdForType(tp) {
    var list = getEnginesForType(tp);
    return list.length ? list[0].id : 'std';
  }

  var FALLBACK_ENGINE = { id: 'std', name: 'Standard', fuelMult: 1, maintMult: 1, noisePenalty: 0, priceDelta: 0 };

  function getEngineSpec(acOrTypeId, engineId) {
    var tp = null, engId = engineId || null;
    if (acOrTypeId && typeof acOrTypeId === 'object') {
      if (acOrTypeId.typeId) {
        tp = AIRCRAFT_MAP[acOrTypeId.typeId] || null;
        if (!engId) engId = acOrTypeId.engineId || null;
      } else if (acOrTypeId.category) {
        tp = acOrTypeId;
      }
    } else if (typeof acOrTypeId === 'string') {
      if (AIRCRAFT_MAP[acOrTypeId]) tp = AIRCRAFT_MAP[acOrTypeId];
      else if (!engId && ENGINE_MAP[acOrTypeId]) return ENGINE_MAP[acOrTypeId];
    }
    if (tp) {
      var list = getEnginesForType(tp);
      if (engId) {
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === engId) return list[i];
        }
      }
      if (list.length) return list[0];
    }
    if (engId && ENGINE_MAP[engId]) return ENGINE_MAP[engId];
    return FALLBACK_ENGINE;
  }

  function getFfpTierObj(tierId) {
    for (var i = 0; i < FFP_TIERS.length; i++) {
      if (FFP_TIERS[i].id === tierId) return FFP_TIERS[i];
    }
    return { id: 'none', setupCost: 0, dailyOpCost: 0, bizBoost: 0, milesRevPerMember: 0 };
  }

  function areWavesSynced(wavesA, wavesB) {
    var keysA = Object.keys(wavesA || {}), keysB = Object.keys(wavesB || {});
    if (!keysA.length || !keysB.length) return true;
    for (var i = 0; i < keysA.length; i++) {
      for (var j = 0; j < keysB.length; j++) {
        var a = keysA[i], b = keysB[j];
        if (a === b) return true;
        if ((a === 'morning' && b === 'midday') || (a === 'midday' && b === 'morning')) return true;
        if ((a === 'midday' && b === 'evening') || (a === 'evening' && b === 'midday')) return true;
      }
    }
    return false;
  }

  function pairKey(a, b) { return a < b ? a + '_' + b : b + '_' + a; }

  function getSeasonMult(climate, month) {
    var m = month - 1;
    var med = [0.78, 0.80, 0.90, 1.04, 1.18, 1.32, 1.42, 1.44, 1.24, 1.04, 0.86, 0.92];
    var temp = [0.85, 0.86, 0.94, 1.04, 1.12, 1.20, 1.26, 1.24, 1.12, 1.02, 0.92, 1.08];
    var nord = [0.80, 0.84, 0.92, 0.98, 1.14, 1.32, 1.36, 1.26, 1.06, 0.92, 0.82, 0.98];
    var trop = [1.18, 1.16, 1.08, 0.96, 0.88, 0.84, 0.92, 0.94, 0.86, 0.96, 1.10, 1.26];
    var des = [1.16, 1.18, 1.14, 1.04, 0.90, 0.80, 0.78, 0.80, 0.92, 1.08, 1.18, 1.24];
    var south = [1.30, 1.26, 1.12, 0.98, 0.86, 0.80, 0.84, 0.86, 0.96, 1.08, 1.18, 1.32];
    var arr = climate === 'med' ? med : (climate === 'nordic' ? nord : (climate === 'trop' ? trop : (climate === 'desert' ? des : (climate === 'south' ? south : temp))));
    return arr[m % 12];
  }

  function getHolidayMult(month, day) {
    if ((month === 12 && day >= 18) || (month === 1 && day <= 5)) return 1.28;
    if ((month === 7 && day >= 10) || (month === 8 && day <= 25)) return 1.18;
    if (month === 4 && day <= 12) return 1.10;
    return 1.0;
  }

  function getBaseDemand(codeA, codeB) {
    if (codeA === codeB) return { bizSeg: 0, tourSeg: 0, eco: 0, biz: 0, first: 0, total: 0, distKm: 0 };
    var k = pairKey(codeA, codeB);
    if (DEMAND_CACHE[k]) return DEMAND_CACHE[k];
    var a = AIRPORT_MAP[codeA], b = AIRPORT_MAP[codeB];
    if (!a || !b) return { bizSeg: 0, tourSeg: 0, eco: 0, biz: 0, first: 0, total: 0, distKm: 0 };

    var distKm = Geo.haversineKm(a.lat, a.lon, b.lat, b.lon);
    var popTerm = Math.pow(Math.max(0.12, a.pop) * Math.max(0.12, b.pop), 0.56);
    var wealth = Math.pow(a.gdp * b.gdp, 0.62);
    var leisure = Math.pow(a.tourism * b.tourism, 0.50);
    var sameCountry = a.country === b.country ? 1.55 : 1.0;
    var sameRegion = a.region === b.region ? 1.26 : 1.0;
    var distFactor = distKm < 260 ? 0.50 : (distKm < 1200 ? 0.85 + (distKm - 260) / 3000 : (distKm < 4500 ? 1.16 - (distKm - 1200) / 14000 : Math.max(0.42, 0.92 - (distKm - 4500) / 22000)));
    var raw = Math.max(24, Math.min(2200, popTerm * (0.62 * wealth + 0.58 * leisure) * distFactor * sameCountry * sameRegion * 14.8));
    var bizShare = Math.min(0.48, Math.max(0.14, 0.16 + wealth * 0.18 + (distKm > 2500 ? 0.05 : 0) - leisure * 0.05));
    var clsBiz = Math.min(0.24, Math.max(0.06, 0.04 + wealth * 0.09 + (distKm > 2800 ? 0.04 : 0)));
    var clsFirst = Math.min(0.07, Math.max(0.01, (wealth > 1.0 && distKm > 2000) ? 0.015 + wealth * 0.024 : 0.01));

    var res = {
      total: Math.round(raw),
      bizSeg: Math.round(raw * bizShare),
      tourSeg: Math.round(raw * (1 - bizShare)),
      eco: Math.round(raw * (1 - clsBiz - clsFirst)),
      biz: Math.round(raw * clsBiz),
      first: Math.round(raw * clsFirst),
      distKm: Math.round(distKm)
    };
    DEMAND_CACHE[k] = res;
    return res;
  }

  function getBaseCargoDemandTon(codeA, codeB) {
    if (!codeA || !codeB || codeA === codeB) return 0;
    var a = AIRPORT_MAP[codeA], b = AIRPORT_MAP[codeB];
    if (!a || !b) return 0;
    var distKm = Geo.haversineKm(a.lat, a.lon, b.lat, b.lon);
    var paxTerm = Math.pow(Math.max(0.2, a.annualPaxM || 0.3) * Math.max(0.2, b.annualPaxM || 0.3), 0.34);
    var trade = Math.pow(Math.max(0.35, a.gdp || 0.8) * Math.max(0.35, b.gdp || 0.8), 0.62);
    var distScale = distKm < 500 ? 0.50 : (distKm < 2500 ? 0.72 + (distKm - 500) / 7000 : (distKm < 9000 ? 1.0 + (distKm - 2500) / 22000 : 1.25));
    return Math.round(Math.max(10, Math.min(460, paxTerm * trade * distScale * 14)) * 10) / 10;
  }

  function getReferenceFares(distKm) {
    var eco = Math.round(48 + distKm * 0.115 + Math.pow(distKm / 1000, 0.85) * 14);
    return { eco: eco, biz: Math.round(eco * 2.55), first: Math.round(eco * 4.4) };
  }

  function computeTurnaroundBreakdown(type, rawCab, distKm, groundTier, gateMode) {
    var tp = type || AIRCRAFT_MAP.a320neo || AIRCRAFT_TYPES[0];
    var d = distKm || 1500;
    var ghAdj = groundTier === 'self' ? -8 : (groundTier === 'economy' ? 10 : 0);
    if (tp.isFreighter) {
      var sc = sizeCategory(tp);
      var fCatM = sc === 'wide' ? 1.45 : 1.0;
      var ton = tp.cargoTon || 24;
      var uldOffMin = Math.round(8 + ton * 0.16);
      var uldOnMin = Math.round(10 + ton * 0.20);
      var fRefuelMin = Math.round((7 + d / 1400 * 3.0) * fCatM);
      var fCrewMin = d > 4500 ? 14 : 10;
      var fTotal = Math.max(36, uldOffMin + fRefuelMin + uldOnMin + fCrewMin + ghAdj);
      return {
        totalMin: fTotal,
        deboardCleanMin: uldOffMin,
        cateringMin: 0,
        refuelTechMin: fRefuelMin,
        boardingBagMin: uldOnMin,
        crewPrepMin: fCrewMin,
        busMin: 0,
        ghAdj: ghAdj
      };
    }
    var seats = rawCab ? ((rawCab.eco || 0) + (rawCab.biz || 0) + (rawCab.first || 0)) : tp.maxSeats;
    var catM = tp.category === 'wide' ? 1.55 : (tp.category === 'narrow' ? 1.0 : 0.72);
    var longF = d > 4500 ? 1.35 : (d > 1800 ? 1.1 : 0.92);
    var lavs = (rawCab && rawCab.lavatories !== undefined) ? Math.max(1, rawCab.lavatories) : (tp.defaultLavs || 2);
    var lavCleanExtra = (seats / lavs > 58 && d > 2000) ? 4 : 0;
    var deboardCleanMin = Math.round((9 + seats * 0.045) * longF) + lavCleanExtra;
    var cateringMin = rawCab && rawCab.catering === 'hotmeal' ? Math.round(14 * catM) : (rawCab && rawCab.catering === 'snack' ? Math.round(9 * catM) : Math.round(6 * catM));
    var refuelTechMin = Math.round((8 + d / 1100 * 3.5) * catM);
    var busMin = gateMode === 'remote' ? 9 : (gateMode === 'contact' ? -3 : 0);
    var boardingBagMin = Math.max(8, Math.round(10 + seats * 0.055 + (rawCab && rawCab.baggage === 'flex' ? 4 : (rawCab && rawCab.baggage === 'basic' ? -3 : 0))) + busMin);
    var crewPrepMin = d > 4500 ? 18 : 10;
    var rawTotal = deboardCleanMin + cateringMin + refuelTechMin + boardingBagMin + crewPrepMin + ghAdj;
    var totalMin = Math.max(tp.category === 'regional' ? 24 : 30, rawTotal);
    return {
      totalMin: totalMin,
      deboardCleanMin: deboardCleanMin,
      cateringMin: cateringMin,
      refuelTechMin: refuelTechMin,
      boardingBagMin: boardingBagMin,
      crewPrepMin: crewPrepMin,
      busMin: busMin,
      ghAdj: ghAdj
    };
  }

  function roundTripHours(distKm, type, cabin, groundTier, gateMode) {
    var taMin = (cabin || groundTier || gateMode) ? computeTurnaroundBreakdown(type, cabin, distKm, groundTier, gateMode).totalMin : (type.turnaroundMin || 40);
    return 2 * ((distKm / type.speedKmh) + 0.42 + (taMin / 60));
  }

  function isColdSeason(ap, month) {
    if (!ap) return false;
    var cl = ap.climate || 'temp';
    if (cl === 'nordic') return month >= 10 || month <= 4;
    if (cl === 'temp') return month >= 11 || month <= 3;
    if (cl === 'south') return month >= 6 && month <= 8;
    return false;
  }

  function computeSectorOpsCharges(a, b, distKm, tp, freq, sim, gateA, gateB) {
    var s = sim.state, f = freq || 1;
    var sc = sizeCategory(tp);
    var mtowFactor = sc === 'wide' ? 2.4 : (sc === 'narrow' ? 1.15 : 0.62);
    var unitRate = (a.region === 'EU' || b.region === 'EU') ? 78 : ((a.region === 'NA' || b.region === 'NA') ? 62 : ((a.region === 'AS' || b.region === 'AS' || a.region === 'OC' || b.region === 'OC') ? 54 : 46));
    var atcCost = Math.round((distKm / 100) * Math.sqrt(mtowFactor) * unitRate * 2 * f);

    var trA = sim.getAirportTraffic(a.code), trB = sim.getAirportTraffic(b.code);
    var feeModA = gateA === 'remote' ? 0.62 : (trA.gateOccupancyPct >= 90 ? 1.12 : 1.0);
    var feeModB = gateB === 'remote' ? 0.62 : (trB.gateOccupancyPct >= 90 ? 1.12 : 1.0);

    var wA = (s && s.regionWeather && s.regionWeather[a.region]) || 'clear';
    var wB = (s && s.regionWeather && s.regionWeather[b.region]) || 'clear';
    var month = s ? s.clock.month : 4;
    var deicePerDep = sc === 'wide' ? 2400 : (sc === 'narrow' ? 1150 : 650);
    var deicingCost = 0;
    if (isColdSeason(a, month) || wA === 'snow') deicingCost += Math.round(deicePerDep * (wA === 'snow' ? 1.4 : 0.65) * f);
    if (isColdSeason(b, month) || wB === 'snow') deicingCost += Math.round(deicePerDep * (wB === 'snow' ? 1.4 : 0.65) * f);

    var badWA = (wA === 'rain' || wA === 'snow' || wA === 'storm');
    var badWB = (wB === 'rain' || wB === 'snow' || wB === 'storm');
    var remoteComfortDelta = 0;
    if (!tp.isFreighter) {
      if (gateA === 'remote') remoteComfortDelta += badWA ? -0.09 : -0.03;
      else remoteComfortDelta += 0.02;
      if (gateB === 'remote') remoteComfortDelta += badWB ? -0.09 : -0.03;
      else remoteComfortDelta += 0.02;
    }

    return {
      atcCost: atcCost,
      feeModA: feeModA,
      feeModB: feeModB,
      deicingCost: deicingCost,
      isDeicing: deicingCost > 0,
      remoteComfortDelta: Math.round(remoteComfortDelta * 100) / 100,
      badWeatherRemote: !tp.isFreighter && ((gateA === 'remote' && badWA) || (gateB === 'remote' && badWB))
    };
  }

  function computeRefitCost(type, oldCab, newCab) {
    if (!type || type.isFreighter || !oldCab || !newCab) return 0;
    var seatDelta = Math.abs((newCab.eco || 0) - (oldCab.eco || 0)) * 950 +
      Math.abs((newCab.biz || 0) - (oldCab.biz || 0)) * 4200 +
      Math.abs((newCab.first || 0) - (oldCab.first || 0)) * 9500;
    var eq = 0;
    var defLavs = type.defaultLavs || 2;
    var oldLav = oldCab.lavatories !== undefined ? oldCab.lavatories : defLavs;
    var newLav = newCab.lavatories !== undefined ? newCab.lavatories : defLavs;
    if (newLav !== oldLav) eq += Math.abs(newLav - oldLav) * 35000;
    if (newCab.pitch !== oldCab.pitch) eq += type.category === 'wide' ? 95000 : 42000;
    if (newCab.wifi !== oldCab.wifi && newCab.wifi !== 'none') eq += newCab.wifi === 'highspeed' ? (type.category === 'wide' ? 160000 : 85000) : 28000;
    if (newCab.ife !== oldCab.ife && newCab.ife !== 'none') eq += newCab.ife === 'hd' ? (type.category === 'wide' ? 180000 : 92000) : 24000;
    if (newCab.power !== oldCab.power && newCab.power !== 'none') eq += newCab.power === 'ac_usb' ? (type.category === 'wide' ? 70000 : 38000) : 18000;
    return Math.round(seatDelta + eq);
  }

  function computeAircraftCrewPlan(ac, sim, extraRoute, extraFreq, replaceRouteId) {
    var tp = AIRCRAFT_MAP[ac.typeId];
    var totalFlightH = 0, totalTurnH = 0, sectors = 0, maxLegH = 0;
    var legs = [];
    var s = sim.state;
    var getGh = function (code) { return (s && s.groundHandling && s.groundHandling[code]) || 'standard'; };

    (ac.assignments || []).forEach(function (asg) {
      if (replaceRouteId && asg.routeId === replaceRouteId) return;
      var r = sim.getRoute(asg.routeId);
      if (!r || asg.freqPerDay <= 0) return;
      var gh = getGh(r.from) === 'self' || getGh(r.to) === 'self' ? 'self' : (getGh(r.from) === 'economy' || getGh(r.to) === 'economy' ? 'economy' : 'standard');
      var gm = sim.getRouteGateMode(r);
      var ta = computeTurnaroundBreakdown(tp, ac.cabin, r.distKm, gh, gm).totalMin;
      var legH = (r.distKm / tp.speedKmh) + 0.42;
      if (legH > maxLegH) maxLegH = legH;
      totalFlightH += legH * 2 * asg.freqPerDay;
      totalTurnH += (ta / 60) * 2 * asg.freqPerDay;
      sectors += 2 * asg.freqPerDay;
      legs.push({ label: r.from + '↔' + r.to, freq: asg.freqPerDay, legH: legH, taMin: ta });
    });

    if (extraRoute && (extraFreq || 0) > 0) {
      var ghE = getGh(extraRoute.from) === 'self' || getGh(extraRoute.to) === 'self' ? 'self' : (getGh(extraRoute.from) === 'economy' || getGh(extraRoute.to) === 'economy' ? 'economy' : 'standard');
      var gmE = sim.getRouteGateMode(extraRoute);
      var taE = computeTurnaroundBreakdown(tp, ac.cabin, extraRoute.distKm, ghE, gmE).totalMin;
      var legHE = (extraRoute.distKm / tp.speedKmh) + 0.42;
      if (legHE > maxLegH) maxLegH = legHE;
      totalFlightH += legHE * 2 * extraFreq;
      totalTurnH += (taE / 60) * 2 * extraFreq;
      sectors += 2 * extraFreq;
      legs.push({ label: extraRoute.from + '↔' + extraRoute.to, freq: extraFreq, legH: legHE, taMin: taE });
    }

    var totalBlockDutyH = totalFlightH + totalTurnH + (sectors > 0 ? 1.25 : 0); // +45m brief + 30m debrief
    // EASA FTL: base 13h FDP minus 0.5h per extra sector beyond 2, floor 10h
    var maxFdpH = Math.max(10.0, 13.0 - Math.max(0, sectors - 2) * 0.5);
    var setsNeeded = 0;
    if (sectors > 0) {
      setsNeeded = Math.max(1, Math.ceil(totalBlockDutyH / maxFdpH));
      if (maxLegH > 7.5 && setsNeeded < 2) setsNeeded = 2; // Long-haul relief / recovery crew
      if (maxLegH > 11.5 && setsNeeded < 3) setsNeeded = 3;
      setsNeeded = Math.min(3, setsNeeded);
    }
    var dutyPerSetH = setsNeeded > 0 ? Math.round((totalBlockDutyH / setsNeeded) * 10) / 10 : 0;
    var restRequiredH = setsNeeded > 0 ? Math.max(12.0, Math.round((dutyPerSetH * 1.25 + (maxLegH > 7.5 ? 4.0 : 0)) * 10) / 10) : 0;
    var pPer = (tp.pilotsPerSet || 2) + (maxLegH > 8.5 && (tp.pilotsPerSet || 2) < 3 ? 1 : 0);
    var cPer = (tp.isFreighter || tp.cabinPerSet === 0) ? 0 : (tp.cabinPerSet || Math.max(2, (tp.crewCount || 4) - 2));
    var sets = [];
    for (var si = 0; si < setsNeeded; si++) {
      sets.push({ id: si + 1, dutyH: dutyPerSetH, restH: restRequiredH });
    }
    return {
      setsNeeded: setsNeeded,
      reliefNeeded: setsNeeded > 1,
      dutyPerSetH: dutyPerSetH,
      restRequiredH: restRequiredH,
      maxFdpH: Math.round(maxFdpH * 10) / 10,
      totalFlightH: Math.round(totalFlightH * 10) / 10,
      totalTurnMin: Math.round(totalTurnH * 60),
      totalDutyH: Math.round(totalBlockDutyH * 10) / 10,
      avgTurnMin: sectors > 0 ? Math.round((totalTurnH * 60) / sectors) : (tp.turnaroundMin || 40),
      sectors: sectors,
      pilotsNeeded: ac.ownership === 'wet' ? 0 : pPer * setsNeeded,
      cabinNeeded: ac.ownership === 'wet' ? 0 : cPer * setsNeeded,
      sets: sets,
      legs: legs
    };
  }

  var CABIN_OPTS = {
    pitch: ['tight', 'standard', 'spacious'],
    wifi: ['none', 'messaging', 'highspeed'],
    ife: ['none', 'byod', 'hd'],
    power: ['none', 'usb', 'ac_usb'],
    catering: ['bob', 'snack', 'hotmeal'],
    baggage: ['basic', 'standard', 'flex']
  };

  function effectiveCabinUnits(type, pitch) {
    if (type && type.isFreighter) return 0;
    var base = type ? type.cabinUnits : 180;
    if (pitch === 'tight') return Math.round(base * 1.06 * 10) / 10;
    if (pitch === 'spacious') return Math.round(base * 0.93 * 10) / 10;
    return base;
  }

  function lavatoryUnitsDelta(c, type) {
    if (!type || type.isFreighter) return 0;
    var defLavs = type.defaultLavs || 2;
    var lav = (c && c.lavatories !== undefined && c.lavatories !== null && !isNaN(c.lavatories)) ? Math.floor(c.lavatories) : defLavs;
    return Math.round((lav - defLavs) * 1.8 * 10) / 10;
  }

  function cabinUsedUnits(c, type) {
    if (type && type.isFreighter) return 0;
    var base = (c.eco || 0) + (c.biz || 0) * 2.2 + (c.first || 0) * 4.0;
    var lavD = type ? lavatoryUnitsDelta(c, type) : 0;
    return Math.max(0, Math.round((base + lavD) * 10) / 10);
  }

  function normalizeCabin(cab, type) {
    if (type && type.isFreighter) {
      return {
        eco: 0, biz: 0, first: 0, lavatories: 0, comfort: 'std',
        pitch: 'standard', wifi: 'none', ife: 'none', power: 'none', catering: 'bob', baggage: 'basic',
        templateName: 'cargo'
      };
    }
    var c = cab || {};
    var pitch = CABIN_OPTS.pitch.indexOf(c.pitch) !== -1 ? c.pitch : 'standard';
    var wifi = CABIN_OPTS.wifi.indexOf(c.wifi) !== -1 ? c.wifi : 'messaging';
    var ife = CABIN_OPTS.ife.indexOf(c.ife) !== -1 ? c.ife : 'byod';
    var power = CABIN_OPTS.power.indexOf(c.power) !== -1 ? c.power : 'usb';
    var catering = CABIN_OPTS.catering.indexOf(c.catering) !== -1 ? c.catering : 'snack';
    var baggage = CABIN_OPTS.baggage.indexOf(c.baggage) !== -1 ? c.baggage : 'standard';
    var defLavs = (type && type.defaultLavs) || 2;
    var lavatories = (c.lavatories !== undefined && c.lavatories !== null && !isNaN(c.lavatories))
      ? Math.max(1, Math.min(14, Math.floor(c.lavatories)))
      : defLavs;
    var eco = Math.max(0, Math.floor(c.eco || 0));
    var biz = Math.max(0, Math.floor(c.biz || 0));
    var first = Math.max(0, Math.floor(c.first || 0));
    if (type) {
      var cap = effectiveCabinUnits(type, pitch);
      var lavD = lavatoryUnitsDelta({ lavatories: lavatories }, type);
      while (eco + biz * 2.2 + first * 4.0 + lavD > cap + 0.05 && eco > 0) eco -= 1;
      while (eco + biz * 2.2 + first * 4.0 + lavD > cap + 0.05 && biz > 0) biz -= 1;
      while (eco + biz * 2.2 + first * 4.0 + lavD > cap + 0.05 && first > 0) first -= 1;
    }
    if ((!type || !type.isFreighter) && eco + biz + first === 0) eco = 1;
    var comfort = (pitch === 'spacious' || catering === 'hotmeal' || (first > 0)) ? 'premium' : ((pitch === 'tight' && catering === 'bob') ? 'lcc' : (c.comfort || 'std'));
    return {
      eco: eco, biz: biz, first: first, lavatories: lavatories, comfort: comfort,
      pitch: pitch, wifi: wifi, ife: ife, power: power, catering: catering, baggage: baggage,
      templateName: c.templateName || ''
    };
  }

  function pickStarterTypeForRunway(diff, runwayM) {
    var baseId = diff === 'hard' ? 'e195e2' : 'a320neo';
    var baseTp = AIRCRAFT_MAP[baseId];
    var rw = typeof runwayM === 'number' ? runwayM : 3000;
    if (baseTp && baseTp.minRunwayM <= rw) return baseId;
    var order = ['e195e2', 'crj900', 'atr72'];
    for (var i = 0; i < order.length; i++) {
      var tp = AIRCRAFT_MAP[order[i]];
      if (tp && tp.minRunwayM <= rw) return order[i];
    }
    return 'atr72';
  }

  function getDistanceTier(distKm) {
    if ((distKm || 0) < 1500) return 'short';
    if ((distKm || 0) <= 4500) return 'medium';
    return 'long';
  }

  function distanceTemplate(type, tier) {
    if (type && type.isFreighter) return normalizeCabin({}, type);
    var defLavs = (type && type.defaultLavs) || 2;
    if (tier === 'short') {
      var uS = effectiveCabinUnits(type, 'tight');
      var bS = type.category === 'regional' ? 0 : (type.category === 'narrow' ? Math.max(4, Math.round((uS * 0.05) / 2.2)) : Math.max(10, Math.round((uS * 0.08) / 2.2)));
      return normalizeCabin({
        eco: Math.max(0, Math.floor(uS - bS * 2.2)), biz: bS, first: 0, lavatories: defLavs,
        pitch: 'tight', wifi: 'messaging', ife: 'none', power: 'usb', catering: 'bob', baggage: 'basic',
        comfort: 'lcc', templateName: 'short'
      }, type);
    }
    if (tier === 'long') {
      var uL = effectiveCabinUnits(type, 'spacious');
      var fL = type.category === 'wide' ? Math.max(6, Math.round((uL * 0.10) / 4.0)) : 0;
      var bL = type.category === 'wide' ? Math.max(24, Math.round((uL * 0.30) / 2.2)) : Math.max(10, Math.round((uL * 0.24) / 2.2));
      return normalizeCabin({
        eco: Math.max(0, Math.floor(uL - fL * 4.0 - bL * 2.2)), biz: bL, first: fL, lavatories: defLavs,
        pitch: 'spacious', wifi: 'highspeed', ife: 'hd', power: 'ac_usb', catering: 'hotmeal', baggage: 'flex',
        comfort: 'premium', templateName: 'long'
      }, type);
    }
    // medium (default balanced hybrid)
    var uM = effectiveCabinUnits(type, 'standard');
    var fM = type.category === 'wide' ? Math.max(4, Math.round((uM * 0.06) / 4.0)) : 0;
    var bM = type.category === 'regional' ? Math.max(2, Math.round((uM * 0.08) / 2.2)) : (type.category === 'narrow' ? Math.max(8, Math.round((uM * 0.14) / 2.2)) : Math.max(18, Math.round((uM * 0.22) / 2.2)));
    return normalizeCabin({
      eco: Math.max(0, Math.floor(uM - fM * 4.0 - bM * 2.2)), biz: bM, first: fM, lavatories: defLavs,
      pitch: 'standard', wifi: 'highspeed', ife: type.category === 'wide' ? 'hd' : 'byod', power: 'ac_usb', catering: 'snack', baggage: 'standard',
      comfort: 'std', templateName: 'medium'
    }, type);
  }

  function cabinPreset(type, presetId) {
    if (type && type.isFreighter) return normalizeCabin({}, type);
    if (presetId === 'short' || presetId === 'eco') return distanceTemplate(type, 'short');
    if (presetId === 'long' || presetId === 'biz') return distanceTemplate(type, 'long');
    return distanceTemplate(type, 'medium');
  }

  function evaluateCabinSpec(type, rawCab, distKm) {
    var c = normalizeCabin(rawCab, type);
    if (type && type.isFreighter) {
      return {
        cabin: c,
        comfortScore: 60,
        comfortMult: 1.0,
        bizBonus: 0,
        tourBonus: 0,
        fuelWeightMult: 1.0,
        turnaroundDeltaMin: 0,
        dailyAmenityCost: 0,
        caterCostPerPax: 0,
        ancillaryPerPax: 0,
        paxPerLav: 0,
        lavCrowded: false
      };
    }
    var d = distKm || 1500;
    var longF = Math.min(1.3, Math.max(0.4, d / 3500));
    var sizeM = type.category === 'wide' ? 1.6 : (type.category === 'narrow' ? 1.0 : 0.72);
    var score = 50;
    // Pitch
    if (c.pitch === 'tight') score -= 11 * longF;
    else if (c.pitch === 'spacious') score += 12 * longF;
    // Wi-Fi
    var wifiW = 0, wifiCost = 0, wifiAnc = 0;
    if (c.wifi === 'messaging') { score += 4; wifiW = 0.004; wifiCost = 180 * sizeM; wifiAnc = 1.5; }
    else if (c.wifi === 'highspeed') { score += 10 * (0.7 + longF * 0.4); wifiW = 0.011; wifiCost = 520 * sizeM; wifiAnc = 4.8; }
    // IFE
    var ifeW = 0, ifeCost = 0, ifeAnc = 0;
    if (c.ife === 'byod') { score += 4; ifeW = 0.003; ifeCost = 120 * sizeM; ifeAnc = 0.8; }
    else if (c.ife === 'hd') { score += 11 * (0.65 + longF * 0.5); ifeW = 0.019; ifeCost = 480 * sizeM; ifeAnc = 1.4; }
    // Power
    var pwrW = 0, pwrCost = 0;
    if (c.power === 'usb') { score += 4; pwrW = 0.003; pwrCost = 90 * sizeM; }
    else if (c.power === 'ac_usb') { score += 8 * (0.7 + longF * 0.35); pwrW = 0.008; pwrCost = 220 * sizeM; }
    // Catering
    var catCost = 0.5, catAnc = 0;
    if (c.catering === 'bob') { score -= 3 * longF; catCost = 0.8; catAnc = 6.5; }
    else if (c.catering === 'snack') { score += 5; catCost = 5.5; catAnc = 1.2; }
    else if (c.catering === 'hotmeal') { score += 12 * (0.6 + longF * 0.55); catCost = 15.0; catAnc = 0; }
    // Baggage & boarding
    var turnDelta = 0, bagAnc = 0, bagCost = 0;
    if (c.baggage === 'basic') { score -= 4; turnDelta = -4; bagAnc = 10.5; bagCost = 60 * sizeM; }
    else if (c.baggage === 'standard') { score += 3; turnDelta = 1; bagAnc = 3.5; bagCost = 140 * sizeM; }
    else if (c.baggage === 'flex') { score += 8; turnDelta = 6; bagAnc = 0; bagCost = 280 * sizeM; }
    if (c.pitch === 'tight') turnDelta += 2;
    else if (c.pitch === 'spacious') turnDelta -= 1;

    // Cabin Lavatory Balance
    var totalSeats = (c.eco || 0) + (c.biz || 0) + (c.first || 0);
    var lavs = Math.max(1, c.lavatories || (type && type.defaultLavs) || 2);
    var paxPerLav = Math.round((totalSeats / lavs) * 10) / 10;
    var lavCrowded = (paxPerLav > 58 && d > 2000);
    if (lavCrowded) {
      var lavPen = Math.min(14, Math.max(6, Math.round(6 + (paxPerLav - 58) * 0.25)));
      score -= lavPen;
      turnDelta += 4;
    }

    score = Math.max(28, Math.min(100, Math.round(score)));
    var comfortMult = Math.round((0.76 + (score / 100) * 0.48) * 100) / 100;
    var fuelWeightMult = Math.round((1.0 + wifiW + ifeW + pwrW + (c.pitch === 'spacious' ? 0.012 : 0)) * 1000) / 1000;
    var bizBonus = Math.round((((c.wifi === 'highspeed' ? 0.22 : (c.wifi === 'messaging' ? 0.06 : -0.10)) + (c.power === 'ac_usb' ? 0.16 : (c.power === 'usb' ? 0.06 : -0.06)) + (c.pitch === 'spacious' ? 0.20 : (c.pitch === 'tight' ? -0.18 : 0)) + (c.catering === 'hotmeal' ? 0.18 : (c.catering === 'bob' ? -0.12 : 0)) + (c.ife === 'hd' ? 0.16 : 0) + (c.baggage === 'flex' ? 0.12 : 0) + (lavCrowded ? -0.08 : 0))) * 100) / 100;
    var tourBonus = Math.round((((c.baggage === 'basic' ? 0.04 : (c.baggage === 'standard' ? 0.08 : 0.14)) + (c.ife === 'hd' ? 0.12 : (c.ife === 'byod' ? 0.05 : -0.03)) + (c.wifi !== 'none' ? 0.06 : 0) + (c.catering === 'snack' ? 0.05 : (c.catering === 'hotmeal' ? 0.09 : -0.04)) + (lavCrowded ? -0.05 : 0))) * 100) / 100;

    return {
      cabin: c,
      comfortScore: score,
      comfortMult: comfortMult,
      bizBonus: bizBonus,
      tourBonus: tourBonus,
      fuelWeightMult: fuelWeightMult,
      turnaroundDeltaMin: turnDelta,
      dailyAmenityCost: Math.round(wifiCost + ifeCost + pwrCost + bagCost),
      caterCostPerPax: catCost,
      ancillaryPerPax: Math.round((wifiAnc + ifeAnc + catAnc + bagAnc) * 10) / 10,
      paxPerLav: paxPerLav,
      lavCrowded: lavCrowded
    };
  }

  function randomReg(iata) {
    var letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ', suf = '';
    for (var i = 0; i < 3; i++) suf += letters[Math.floor(Math.random() * letters.length)];
    return ((iata === 'TK' || iata === 'TR' || iata === 'SL' || iata === 'AA') ? 'TC-' : (iata + '-')) + suf;
  }

  function Sim() {
    this.state = null;
    this.lastId = 100;
    this.rivalPairIndex = {};
    this.airportTrafficMap = {};
  }
  Sim.prototype.nextId = function (p) { this.lastId += 1; return (p || 'id') + '_' + this.lastId; };

  Sim.prototype.rebuildRivalIndex = function () {
    var idx = {}, traf = {};
    if (this.state && this.state.rivals) {
      this.state.rivals.forEach(function (rv) {
        if (rv.bankrupt) return;
        (rv.routes || []).forEach(function (rt) {
          var pk = pairKey(rt.from, rt.to);
          if (!idx[pk]) idx[pk] = [];
          idx[pk].push({ rv: rv, rt: rt });
          var f = rt.freq || 1;
          [rt.from, rt.to].forEach(function (c) {
            if (!traf[c]) traf[c] = { rivalDeps: 0, carriers: {}, rivalCarriers: 0 };
            traf[c].rivalDeps += f;
            if (!traf[c].carriers[rv.id]) {
              traf[c].carriers[rv.id] = true;
              traf[c].rivalCarriers += 1;
            }
          });
        });
      });
    }
    this.rivalPairIndex = idx;
    this.airportTrafficMap = traf;
  };

  Sim.prototype.createNewGame = function (opts) {
    var diff = opts.difficulty || 'normal';
    var hub = AIRPORT_MAP[opts.hubCode] ? opts.hubCode : 'IST';
    var hubAp = AIRPORT_MAP[hub];
    if (!hubAp || hubAp.runwayM < 1200) {
      hub = 'IST';
      hubAp = AIRPORT_MAP[hub];
    }
    var startCash = diff === 'easy' ? 28000000 : (diff === 'hard' ? 8000000 : 15000000);
    var starterTypeId = pickStarterTypeForRunway(diff, hubAp.runwayM);
    var starterType = AIRCRAFT_MAP[starterTypeId];
    var iata = (opts.iata || 'AA').toUpperCase().slice(0, 2).replace(/[^A-Z0-9]/g, 'X');
    if (iata.length < 2) iata = 'AA';
    var aiCount = opts.aiCount === undefined ? 30 : Math.max(0, Math.min(RIVALS_TMPL.length, parseInt(opts.aiCount, 10) || 0));

    var fx = {};
    CURRENCIES.forEach(function (c) { fx[c.code] = c.base; });

    // Realistic mix of global mega-carriers AND nearby regional airlines so even smaller aiCounts feel authentic
    var orderedRivals = RIVALS_TMPL.slice().sort(function (a, b) {
      var apA = AIRPORT_MAP[a.hub], apB = AIRPORT_MAP[b.hub];
      var dA = apA ? Geo.haversineKm(hubAp.lat, hubAp.lon, apA.lat, apA.lon) : 99999;
      var dB = apB ? Geo.haversineKm(hubAp.lat, hubAp.lon, apB.lat, apB.lon) : 99999;
      var sA = dA * 0.48 - (a.targetRoutes || a.startFleet || 10) * 145;
      var sB = dB * 0.48 - (b.targetRoutes || b.startFleet || 10) * 145;
      return sA - sB;
    });

    var rivals = orderedRivals.slice(0, aiCount).map(function (rv) {
      var isMega = (rv.targetRoutes || rv.routes.length) >= 50;
      return {
        id: rv.id, name: rv.name, iata: rv.iata, color: rv.color, hub: rv.hub,
        strategy: rv.strategy || 'flag', priceIndex: rv.priceIndex, quality: rv.quality,
        cash: rv.startCash || 22000000, fleetCount: rv.startFleet || 10, targetRoutes: rv.targetRoutes || rv.routes.length,
        weeklyProfit: 0, totalPaxWeek: 0, lossStreaks: {},
        bankrupt: false, bankruptStreak: 0,
        routes: rv.routes.map(function (p, ri) { return { from: p[0], to: p[1], freq: (isMega && ri < 8) ? 2 : 1, weeklyProfit: 0 }; }),
        priceWars: {}
      };
    });

    var initGates = {};
    initGates[hub] = hubAp.contactGates > 0 ? 'contact' : 'remote';
    var ffpPrefix = ((opts.name || 'SkyLine').trim().split(/\s+/)[0] || 'SkyLine');

    this.state = {
      version: 3,
      difficulty: diff,
      aiCount: aiCount,
      airline: {
        name: (opts.name || 'Anadolu Air').trim(),
        iata: iata,
        color: opts.color || '#1d4f91',
        hubCode: hub,
        cash: startCash,
        reputation: 0.72,
        repModifier: 0,
        rating: 3.4,
        otpPct: 92,
        creditRating: 'A',
        livery: { primary: opts.color || '#1d4f91', secondary: '#94a3b8', pattern: 'wave' },
        ifeTier: 1,
        lounges: {},
        ancillary: { baggageFee: 20, seatFee: 10, wifiFee: 8, cateringMode: 'light' },
        maintBudgetPct: 100,
        crewPolicy: 'auto',
        automation: { autoMaint: false, autoPricing: false, autoHedge: false, autoCrew: true }
      },
      clock: { day: 1, week: 1, minuteOfDay: 360, year: 2026, month: 4, dayOfMonth: 1, speed: 1, paused: true },
      fuelPrice: 0.82, baseFuelPrice: 0.82,
      fuelHedges: [],
      fxRates: fx, fxPrev: JSON.parse(JSON.stringify(fx)),
      regionWeather: { EU: 'clear', AS: 'clear', NA: 'clear', SA: 'clear', AF: 'clear', OC: 'clear' },
      fleet: [{
        id: this.nextId('ac'), reg: randomReg(iata), typeId: starterTypeId,
        engineId: defaultEngineIdForType(starterType),
        ownership: 'lease', leaseMonthly: starterType.monthlyLease, wetWeekly: 0, wetDaysLeft: 0,
        baseCode: hub, ageYears: 1.5, condition: 98, flightHours: 1420,
        fhSinceA: 120, fhSinceC: 1100, groundedDays: 0,
        cabin: distanceTemplate(starterType, 'medium'), configured: false, assignments: [],
        lastDutyHours: 0, lastCrewMode: 'ok', lastDelayMin: 0, weeklyMaintDay: 2
      }],
      aircraftOrders: [],
      ffp: { name: ffpPrefix + 'Miles', tier: 'none', members: 0 },
      directors: {},
      crew: {
        pilots: { regional: starterType.category === 'regional' ? 4 : 0, narrow: starterType.category === 'narrow' ? 4 : 0, wide: starterType.category === 'wide' ? 4 : 0 },
        cabin: (starterType.cabinPerSet || 4) * 2,
        salaryTier: 'market',
        morale: 84,
        autoHire: true
      },
      groundHandling: {},
      stationGates: initGates,
      leasedGates: hubAp.contactGates > 0 ? (function () { var o = {}; o[hub] = true; return o; })() : {},
      partnerships: {},
      cabinTemplates: [],
      macro: { demandIndex: 1.0, oilMomentum: 0, phase: 'steady' },
      routes: [], rivals: rivals, loans: [], usedMarket: [], lastUsedRefreshDay: 0,
      history: [], weeklyHistory: [], lastPL: null,
      activeEvents: [], activeCrisis: null, crisisCooldown: 12,
      milestones: {},
      newsLog: [{
        day: 1,
        tr: aiCount > 0
          ? ('Havayolunuz ' + hub + ' merkezinde kuruldu. Küresel pazarda ' + aiCount + ' rakip havayolu faaliyet gösteriyor. Haritada Çiz ile doğrudan rota açabilirsiniz.')
          : ('Havayolunuz ' + hub + ' merkezinde kuruldu. Haritada Çiz ile doğrudan rota açabilirsiniz.'),
        en: aiCount > 0
          ? ('Airline launched at ' + hub + ' with ' + aiCount + ' competing airlines worldwide. Use Draw Route on the map to connect airports.')
          : ('Airline launched at ' + hub + '. Use Draw Route on the map to connect airports.')
      }],
      quickStartDismissed: false, totalPaxAllTime: 0
    };

    this.rebuildRivalIndex();
    this.refreshUsedMarket();
    this.computeAirlineRating();
    this.save();
    return this.state;
  };

  Sim.prototype.refreshUsedMarket = function () {
    var s = this.state;
    if (!s) return;
    var pool = [];
    for (var i = 0; i < 16; i++) {
      var type = AIRCRAFT_TYPES[Math.floor(Math.random() * AIRCRAFT_TYPES.length)];
      var age = Math.round((2 + Math.random() * 14) * 10) / 10;
      var engList = getEnginesForType(type);
      var engId = engList.length ? engList[Math.floor(Math.random() * engList.length)].id : 'std';
      pool.push({
        id: this.nextId('used'), typeId: type.id, engineId: engId, ageYears: age,
        condition: Math.round(Math.max(58, 96 - age * 2.1 + (Math.random() * 8 - 4))),
        flightHours: Math.round(age * (2600 + Math.random() * 900)),
        price: Math.round((type.listPrice * Math.max(0.28, 0.86 - age * 0.04)) / 50000) * 50000,
        cabin: type.isFreighter ? distanceTemplate(type, 'medium') : cabinPreset(type, Math.random() > 0.68 ? 'eco' : 'hybrid')
      });
    }
    pool.sort(function (a, b) { return a.price - b.price; });
    s.usedMarket = pool;
    s.lastUsedRefreshDay = s.clock.day;
  };

  Sim.prototype.getRoute = function (id) { return this.state.routes.find(function (r) { return r.id === id; }) || null; };
  Sim.prototype.findRouteByPair = function (a, b) {
    var k = pairKey(a, b);
    return this.state.routes.find(function (r) { return pairKey(r.from, r.to) === k; }) || null;
  };
  Sim.prototype.getAircraft = function (id) { return this.state.fleet.find(function (a) { return a.id === id; }) || null; };

  Sim.prototype.getAircraftStations = function (ac) {
    var set = {}, hasAny = false;
    for (var i = 0; i < ac.assignments.length; i++) {
      var r = this.getRoute(ac.assignments[i].routeId);
      if (r && ac.assignments[i].freqPerDay > 0) { set[r.from] = true; set[r.to] = true; hasAny = true; }
    }
    return hasAny ? Object.keys(set) : [];
  };

  Sim.prototype.getRouteGroundTier = function (route) {
    var s = this.state;
    if (!route || !s || !s.groundHandling) return 'standard';
    var ghA = s.groundHandling[route.from] || 'standard';
    var ghB = s.groundHandling[route.to] || 'standard';
    if (ghA === 'self' || ghB === 'self') return 'self';
    if (ghA === 'economy' || ghB === 'economy') return 'economy';
    return 'standard';
  };

  Sim.prototype.getRouteRoundTripHours = function (ac, route, cabinOverride) {
    var tp = AIRCRAFT_MAP[ac.typeId];
    if (!tp || !route) return 0;
    return roundTripHours(route.distKm, tp, cabinOverride || ac.cabin, this.getRouteGroundTier(route), this.getRouteGateMode(route));
  };

  Sim.prototype.getMinFreqForRoute = function (ac, route, cabinOverride) {
    var oneH = this.getRouteRoundTripHours(ac, route, cabinOverride);
    return oneH > MAX_DAILY_H ? 0.5 : 1;
  };

  Sim.prototype.getAircraftUsedHours = function (ac, cabinOverride) {
    var tot = 0;
    for (var i = 0; i < ac.assignments.length; i++) {
      var r = this.getRoute(ac.assignments[i].routeId);
      if (!r) continue;
      tot += this.getRouteRoundTripHours(ac, r, cabinOverride) * ac.assignments[i].freqPerDay;
    }
    return tot;
  };

  Sim.prototype.getMaxAddFreq = function (ac, route, replaceRouteId, cabinOverride) {
    var usedOther = 0;
    (ac.assignments || []).forEach(function (asg) {
      if (replaceRouteId && asg.routeId === replaceRouteId) return;
      var r = this.getRoute(asg.routeId);
      if (!r) return;
      usedOther += this.getRouteRoundTripHours(ac, r, cabinOverride) * asg.freqPerDay;
    }, this);
    var oneH = this.getRouteRoundTripHours(ac, route, cabinOverride);
    if (oneH > MAX_DAILY_H) return (MAX_DAILY_H_ULH - usedOther) >= oneH * 0.5 ? 0.5 : 0;
    return Math.max(0, Math.floor((MAX_DAILY_H - usedOther) / Math.max(0.5, oneH)));
  };

  Sim.prototype.canAssignAircraftToRoute = function (ac, route, addFreq, cabinOverride) {
    var tp = AIRCRAFT_MAP[ac.typeId], a = AIRPORT_MAP[route.from], b = AIRPORT_MAP[route.to];
    if (route.distKm > tp.rangeKm) return { ok: false, reason: 'rangeInsufficient' };
    if (Math.min(a.runwayM, b.runwayM) < tp.minRunwayM) return { ok: false, reason: 'runwayTooShort' };
    var stations = this.getAircraftStations(ac);
    if (stations.length > 0 && stations.indexOf(route.from) === -1 && stations.indexOf(route.to) === -1) {
      return { ok: false, reason: 'disconnectedRotation', stations: stations };
    }
    var oneH = this.getRouteRoundTripHours(ac, route, cabinOverride);
    var effFreq = (addFreq === undefined || addFreq === null) ? (oneH > MAX_DAILY_H ? 0.5 : 1) : addFreq;
    if (effFreq <= 0) return { ok: false, reason: 'maxUtilReached' };
    var newH = this.getAircraftUsedHours(ac, cabinOverride) + oneH * effFreq;
    var limH = (effFreq < 1 || oneH > MAX_DAILY_H) ? MAX_DAILY_H_ULH : MAX_DAILY_H;
    if (newH > limH) return { ok: false, reason: 'maxUtilReached' };
    return { ok: true };
  };

  Sim.prototype.getRivalsOnPair = function (a, b) {
    var k = pairKey(a, b), list = this.rivalPairIndex && this.rivalPairIndex[k];
    if (!list || !list.length) return [];
    var res = new Array(list.length);
    for (var i = 0; i < list.length; i++) {
      var item = list[i], rv = item.rv, match = item.rt;
      var pw = rv.priceWars && rv.priceWars[k];
      res[i] = {
        id: rv.id, name: rv.name, iata: rv.iata, color: rv.color, strategy: rv.strategy,
        freq: match.freq || 1,
        priceIndex: pw ? rv.priceIndex * (1 - pw.discount) : rv.priceIndex,
        priceWar: pw || null, quality: rv.quality
      };
    }
    return res;
  };

  Sim.prototype.computeAirlineRating = function () {
    var s = this.state;
    if (!s) return 3.0;
    var avgCond = s.fleet.length ? s.fleet.reduce(function (acc, ac) { return acc + ac.condition; }, 0) / s.fleet.length : 90;
    var catB = s.airline.ancillary.cateringMode === 'full' ? 0.55 : (s.airline.ancillary.cateringMode === 'light' ? 0.25 : -0.15);
    var ifeB = s.airline.ifeTier === 2 ? 0.60 : (s.airline.ifeTier === 1 ? 0.30 : -0.15);
    var livB = (s.airline.livery.pattern === 'wave' || s.airline.livery.pattern === 'chevron') ? 0.12 : 0.08;
    var ancP = Math.max(0, s.airline.ancillary.baggageFee - 22) * 0.012 + Math.max(0, s.airline.ancillary.seatFee - 12) * 0.016;
    var lgSum = 0;
    Object.keys(s.airline.lounges).forEach(function (c) { var lg = s.airline.lounges[c]; lgSum += (lg.loungeTier || 0) * 0.22 + (lg.fastTrack ? 0.12 : 0); });
    var salB = (s.crew && s.crew.salaryTier === 'high') ? 0.14 : ((s.crew && s.crew.salaryTier === 'low') ? -0.14 : 0);
    var ffpTier = (s.ffp && s.ffp.tier) || 'none';
    var ffpB = ffpTier === 'elite' ? 0.22 : (ffpTier === 'silver' ? 0.14 : (ffpTier === 'basic' ? 0.06 : 0));
    var r = 2.6 + catB + ifeB + livB + salB + ffpB + Math.min(0.65, lgSum) + ((s.airline.otpPct || 90) - 82) * 0.025 + ((avgCond - 75) / 25) * 0.35 - ancP + (s.airline.repModifier || 0);
    r = Math.max(1.0, Math.min(5.0, Math.round(r * 10) / 10));
    s.airline.rating = r;
    s.airline.reputation = Math.max(0.35, Math.min(0.99, 0.32 + r * 0.13));
    return r;
  };

  Sim.prototype.getAirportDepartures = function (code) {
    var deps = 0, self = this;
    this.state.fleet.forEach(function (ac) {
      ac.assignments.forEach(function (asg) {
        var r = self.getRoute(asg.routeId);
        if (r && (r.from === code || r.to === code)) deps += asg.freqPerDay;
      });
    });
    return deps;
  };

  Sim.prototype.getAirportTraffic = function (code) {
    var ap = AIRPORT_MAP[code];
    if (!ap) return { rivalDeps: 0, playerDeps: 0, baselineDeps: 0, totalDailyDeps: 0, carriersServing: 0, contactGatesTotal: 0, remoteStandsTotal: 0, contactGatesUsed: 0, gateOccupancyPct: 100, slotCongestionPct: 0 };
    var rm = (this.airportTrafficMap && this.airportTrafficMap[code]) || { rivalDeps: 0, rivalCarriers: 0 };
    var playerDeps = this.state ? this.getAirportDepartures(code) : 0;
    var playerServes = this.state ? (code === this.state.airline.hubCode || this.getAirportRouteCount(code) > 0) : false;
    var baselineDeps = Math.round(Math.max(1, (ap.annualPaxM || 0.3) * 1.45));
    var totalDailyDeps = rm.rivalDeps + playerDeps + baselineDeps;
    var baselineCarriers = ap.trafficTier === 3 ? Math.max(8, Math.round((ap.annualPaxM || 15) * 0.45)) : (ap.trafficTier === 2 ? Math.max(3, Math.round((ap.annualPaxM || 3) * 0.9)) : Math.max(1, Math.round((ap.annualPaxM || 0.4) * 1.4)));
    var carriersServing = Math.max(baselineCarriers, rm.rivalCarriers + Math.round(baselineCarriers * 0.45)) + (playerServes ? 1 : 0);
    var contactGatesTotal = ap.contactGates || 0;
    var remoteStandsTotal = ap.remoteStands || 6;
    // Assume ~7 turns per contact gate/day across international/domestic peaks
    var contactGatesUsed = contactGatesTotal > 0 ? Math.min(contactGatesTotal, Math.round((totalDailyDeps * 0.85) / Math.max(2.2, (ap.trafficTier === 3 ? 6.0 : 4.2)))) : 0;
    var gateOccupancyPct = contactGatesTotal > 0 ? Math.min(100, Math.round((contactGatesUsed / contactGatesTotal) * 100)) : 100;
    var effCap = Math.max(8, (ap.slotCap || 16) * 2.2);
    var slotCongestionPct = Math.min(100, Math.round((totalDailyDeps / effCap) * 100));
    return {
      rivalDeps: rm.rivalDeps,
      playerDeps: playerDeps,
      baselineDeps: baselineDeps,
      totalDailyDeps: totalDailyDeps,
      carriersServing: carriersServing,
      contactGatesTotal: contactGatesTotal,
      remoteStandsTotal: remoteStandsTotal,
      contactGatesUsed: contactGatesUsed,
      gateOccupancyPct: gateOccupancyPct,
      slotCongestionPct: slotCongestionPct
    };
  };

  Sim.prototype.getAirportCongestion = function (code) {
    return this.getAirportTraffic(code).slotCongestionPct;
  };

  Sim.prototype.getStationGateMode = function (code) {
    var ap = AIRPORT_MAP[code];
    if (!ap || (ap.contactGates || 0) === 0) return 'remote';
    var s = this.state;
    if (s && s.stationGates && s.stationGates[code]) {
      if (s.stationGates[code] === 'contact' && (ap.contactGates || 0) === 0) return 'remote';
      return s.stationGates[code];
    }
    var tr = this.getAirportTraffic(code);
    return tr.gateOccupancyPct >= 96 ? 'remote' : 'contact';
  };

  Sim.prototype.getRouteGateMode = function (route) {
    if (!route) return 'contact';
    return (this.getStationGateMode(route.from) === 'remote' || this.getStationGateMode(route.to) === 'remote') ? 'remote' : 'contact';
  };

  Sim.prototype.getGateLeaseCost = function (code) {
    var ap = AIRPORT_MAP[code];
    if (!ap) return { ok: false, reason: 'notFound', cost: 0 };
    if ((ap.contactGates || 0) === 0) return { ok: false, reason: 'noContactGates', cost: 0 };
    if (this.state && this.state.leasedGates && this.state.leasedGates[code]) return { ok: true, cost: 0, alreadyLeased: true };
    var tr = this.getAirportTraffic(code);
    var base = ap.trafficTier === 3 ? 540000 : (ap.trafficTier === 2 ? 260000 : 120000);
    var mult = tr.gateOccupancyPct >= 85 ? 1.45 : (tr.gateOccupancyPct >= 65 ? 1.15 : 1.0);
    return { ok: true, cost: Math.round(base * mult), congested: tr.gateOccupancyPct >= 85 };
  };

  Sim.prototype.setStationGateMode = function (code, mode) {
    var s = this.state, ap = AIRPORT_MAP[code];
    if (!s || !ap) return { ok: false, reason: 'notFound' };
    s.stationGates = s.stationGates || {};
    s.leasedGates = s.leasedGates || {};
    if (mode === 'contact') {
      if ((ap.contactGates || 0) === 0) return { ok: false, reason: 'noContactGates' };
      var gc = this.getGateLeaseCost(code);
      if (!gc.ok) return gc;
      if (gc.cost > 0) {
        if (s.airline.cash < gc.cost) return { ok: false, reason: 'notEnoughCash' };
        s.airline.cash -= gc.cost;
        s.leasedGates[code] = true;
      }
      s.stationGates[code] = 'contact';
      this.save();
      return { ok: true, cost: gc.cost, mode: 'contact' };
    }
    s.stationGates[code] = 'remote';
    this.save();
    return { ok: true, cost: 0, mode: 'remote' };
  };

  Sim.prototype.getRouteLaunchCost = function (fromCode, toCode) {
    var a = AIRPORT_MAP[fromCode], b = AIRPORT_MAP[toCode], s = this.state;
    if (!a || !b || !s) return { total: 0, fromFee: 0, toFee: 0, baseFee: 0, newStations: [] };
    var self = this, newStations = [];
    function stationFee(ap) {
      var served = ap.code === s.airline.hubCode || self.getAirportRouteCount(ap.code) > 0;
      if (served) return 0;
      newStations.push(ap.code);
      var base = ap.trafficTier === 3 ? 140000 : (ap.trafficTier === 2 ? 65000 : 25000);
      var cong = self.getAirportTraffic(ap.code).slotCongestionPct;
      return base + (cong >= 75 ? 45000 : 0);
    }
    var fromFee = stationFee(a), toFee = stationFee(b);
    var baseFee = a.country === b.country ? 20000 : 35000;
    return { total: baseFee + fromFee + toFee, fromFee: fromFee, toFee: toFee, baseFee: baseFee, newStations: newStations };
  };

  Sim.prototype.getWeatherMult = function (region) {
    var w = (this.state.regionWeather && this.state.regionWeather[region]) || 'clear';
    if (w === 'storm') return { dem: 0.90, delayProb: 0.34, code: 'storm' };
    if (w === 'snow') return { dem: 0.92, delayProb: 0.28, code: 'snow' };
    if (w === 'fog') return { dem: 0.95, delayProb: 0.24, code: 'fog' };
    if (w === 'rain') return { dem: 0.97, delayProb: 0.14, code: 'rain' };
    if (w === 'wind') return { dem: 0.98, delayProb: 0.11, code: 'wind' };
    return { dem: 1.0, delayProb: 0.04, code: 'clear' };
  };

  Sim.prototype.openRoute = function (fromCode, toCode, customFares) {
    if (!fromCode || !toCode || fromCode === toCode) return { ok: false, error: 'sameAirport' };
    if (this.findRouteByPair(fromCode, toCode)) return { ok: false, error: 'routeExists' };
    var a = AIRPORT_MAP[fromCode], b = AIRPORT_MAP[toCode];
    if (!a || !b) return { ok: false, error: 'sameAirport' };
    var lc = this.getRouteLaunchCost(fromCode, toCode);
    if (this.state.airline.cash < lc.total) return { ok: false, error: 'notEnoughCash' };
    this.state.airline.cash -= lc.total;
    this.state.stationGates = this.state.stationGates || {};
    this.state.leasedGates = this.state.leasedGates || {};
    var self = this;
    [fromCode, toCode].forEach(function (c) {
      if (!self.state.stationGates[c]) {
        var ap = AIRPORT_MAP[c], tr = self.getAirportTraffic(c);
        var autoMode = ((ap.contactGates || 0) === 0 || tr.gateOccupancyPct >= 96) ? 'remote' : 'contact';
        self.state.stationGates[c] = autoMode;
        if (autoMode === 'contact') self.state.leasedGates[c] = true;
      }
    });
    var distKm = Math.round(Geo.haversineKm(a.lat, a.lon, b.lat, b.lon));
    var ref = getReferenceFares(distKm);
    var route = {
      id: this.nextId('rt'), from: fromCode, to: toCode, distKm: distKm,
      fares: customFares ? { eco: Math.max(20, Math.round(customFares.eco)), biz: Math.max(60, Math.round(customFares.biz)), first: Math.max(120, Math.round(customFares.first)) } : { eco: ref.eco, biz: ref.biz, first: ref.first },
      lastDayStats: {
        directPax: 0, connectPax: 0, bizSegPax: 0, tourSegPax: 0, ecoPax: 0, bizPax: 0, firstPax: 0,
        capacity: 0, loadFactor: 0, breakEvenLF: 0, ecoRev: 0, premRev: 0, ancillaryRev: 0, ticketRev: 0,
        fuelCost: 0, airportCost: 0, atcCost: 0, deicingCost: 0, curfewCost: 0, crewCost: 0, maintCost: 0, leaseAlloc: 0, delayCompCost: 0,
        profit: 0, marketShare: 0, otpPct: 95, avgDelayMin: 0
      }
    };
    this.state.routes.push(route);
    this.checkMilestones();
    this.save();
    return { ok: true, route: route, launchCost: lc.total };
  };

  Sim.prototype.closeRoute = function (id) {
    var idx = this.state.routes.findIndex(function (r) { return r.id === id; });
    if (idx === -1) return null;
    var rem = this.state.routes.splice(idx, 1)[0];
    this.state.fleet.forEach(function (ac) { ac.assignments = ac.assignments.filter(function (a) { return a.routeId !== id; }); });
    this.save();
    return rem;
  };

  Sim.prototype.updateFares = function (id, fares) {
    var r = this.getRoute(id);
    if (!r) return false;
    r.fares.eco = Math.max(20, Math.round(fares.eco));
    r.fares.biz = Math.max(60, Math.round(fares.biz));
    r.fares.first = Math.max(120, Math.round(fares.first));
    this.save();
    return true;
  };

  Sim.prototype.assignAircraft = function (acId, routeId, deltaFreq, wave) {
    var ac = this.getAircraft(acId), r = this.getRoute(routeId);
    if (!ac || !r) return { ok: false, reason: 'notFound' };
    var step = this.getMinFreqForRoute(ac, r);
    var delta = (deltaFreq === undefined || deltaFreq === null) ? step : deltaFreq;
    var ex = ac.assignments.find(function (a) { return a.routeId === routeId; });
    if (delta > 0) {
      if (ex && ex.freqPerDay < 1 && delta === 1 && step === 1) {
        delta = Math.round((1 - ex.freqPerDay) * 10) / 10;
      }
      var chk = this.canAssignAircraftToRoute(ac, r, delta);
      if (!chk.ok) return chk;
      var wv = VALID_WAVES.indexOf(wave) !== -1 ? wave : 'morning';
      if (ex) ex.freqPerDay = Math.round((ex.freqPerDay + delta) * 10) / 10;
      else ac.assignments.push({ routeId: routeId, freqPerDay: Math.round(delta * 10) / 10, wave: wv });
      ac.configured = true;
      this.save();
      return { ok: true };
    }
    if (!ex) return { ok: false, reason: 'notAssigned' };
    var sub = (delta === -1 && (ex.freqPerDay < 1 || step < 1)) ? -step : delta;
    ex.freqPerDay = Math.round((ex.freqPerDay + sub) * 10) / 10;
    if (ex.freqPerDay <= 0.01) ac.assignments = ac.assignments.filter(function (a) { return a.routeId !== routeId; });
    this.save();
    return { ok: true };
  };

  Sim.prototype.setAssignmentWave = function (acId, routeId, wave) {
    if (VALID_WAVES.indexOf(wave) === -1) return { ok: false, reason: 'invalidWave' };
    var ac = this.getAircraft(acId);
    if (!ac) return { ok: false, reason: 'notFound' };
    var asg = (ac.assignments || []).find(function (a) { return a.routeId === routeId; });
    if (!asg) return { ok: false, reason: 'notFound' };
    asg.wave = wave;
    var r = this.getRoute(routeId);
    var a = r && AIRPORT_MAP[r.from], b = r && AIRPORT_MAP[r.to];
    var curfewRisk = (wave === 'night') && !!((a && a.curfew) || (b && b.curfew));
    this.save();
    return { ok: true, wave: wave, curfewRisk: curfewRisk };
  };

  Sim.prototype.canMoveAircraftRoute = function (ac, oldRouteId, newRoute, freq, cabinOverride) {
    var tp = AIRCRAFT_MAP[ac.typeId], a = AIRPORT_MAP[newRoute.from], b = AIRPORT_MAP[newRoute.to];
    if (newRoute.distKm > tp.rangeKm) return { ok: false, reason: 'rangeInsufficient' };
    if (Math.min(a.runwayM, b.runwayM) < tp.minRunwayM) return { ok: false, reason: 'runwayTooShort' };
    var set = {}, hasAny = false, usedOther = 0;
    ac.assignments.forEach(function (asg) {
      if (asg.routeId === oldRouteId) return;
      var r = this.getRoute(asg.routeId);
      if (r && asg.freqPerDay > 0) {
        set[r.from] = true; set[r.to] = true; hasAny = true;
        usedOther += this.getRouteRoundTripHours(ac, r, cabinOverride) * asg.freqPerDay;
      }
    }, this);
    var stations = hasAny ? Object.keys(set) : [];
    if (stations.length > 0 && stations.indexOf(newRoute.from) === -1 && stations.indexOf(newRoute.to) === -1) {
      return { ok: false, reason: 'disconnectedRotation', stations: stations };
    }
    var oneH = this.getRouteRoundTripHours(ac, newRoute, cabinOverride);
    var effFreq = (freq === undefined || freq === null) ? (oneH > MAX_DAILY_H ? 0.5 : 1) : freq;
    if (effFreq <= 0) return { ok: false, reason: 'maxUtilReached' };
    var newH = usedOther + oneH * effFreq;
    var limH = (effFreq < 1 || oneH > MAX_DAILY_H) ? MAX_DAILY_H_ULH : MAX_DAILY_H;
    if (newH > limH) return { ok: false, reason: 'maxUtilReached' };
    return { ok: true };
  };

  Sim.prototype.moveAircraftRoute = function (acId, oldRouteId, newRouteId, freq) {
    var ac = this.getAircraft(acId), nr = this.getRoute(newRouteId);
    if (!ac || !nr) return { ok: false, reason: 'notFound' };
    var step = this.getMinFreqForRoute(ac, nr);
    var f = (freq === undefined || freq === null) ? step : Math.max(0.5, freq);
    var chk = this.canMoveAircraftRoute(ac, oldRouteId, nr, f);
    if (!chk.ok) return chk;
    var oldAsg = ac.assignments.find(function (a) { return a.routeId === oldRouteId; });
    var prevWave = (oldAsg && VALID_WAVES.indexOf(oldAsg.wave) !== -1) ? oldAsg.wave : 'morning';
    ac.assignments = ac.assignments.filter(function (a) { return a.routeId !== oldRouteId; });
    var ex = ac.assignments.find(function (a) { return a.routeId === newRouteId; });
    if (ex) ex.freqPerDay = Math.round((ex.freqPerDay + f) * 10) / 10;
    else ac.assignments.push({ routeId: newRouteId, freqPerDay: Math.round(f * 10) / 10, wave: prevWave });
    ac.configured = true;
    this.save();
    return { ok: true };
  };

  // ===================== CREW HR POOL, A/C CHECKS, GROUND HANDLING, PARTNERSHIPS =====================
  Sim.prototype.getCrewRequirements = function () {
    var s = this.state, req = { regional: 0, narrow: 0, wide: 0, cabin: 0, shortage: 0 }, self = this;
    if (!s) return req;
    s.fleet.forEach(function (ac) {
      var tp = AIRCRAFT_MAP[ac.typeId];
      var cp = computeAircraftCrewPlan(ac, self);
      var pCat = getPilotCategory(tp);
      req[pCat] += cp.pilotsNeeded;
      req.cabin += cp.cabinNeeded;
    });
    if (s.crew) {
      req.shortage = Math.max(0, req.regional - (s.crew.pilots.regional || 0)) +
        Math.max(0, req.narrow - (s.crew.pilots.narrow || 0)) +
        Math.max(0, req.wide - (s.crew.pilots.wide || 0)) +
        Math.max(0, req.cabin - (s.crew.cabin || 0));
    }
    return req;
  };

  Sim.prototype.hireCrew = function (role, count) {
    var s = this.state, n = Math.max(1, count || 1);
    if (!s || !s.crew) return { ok: false };
    var signOn = role === 'cabin' ? 1800 : (role === 'wide' ? 9500 : (role === 'narrow' ? 6200 : 4200));
    var cost = signOn * n;
    if (s.airline.cash < cost) return { ok: false, reason: 'notEnoughCash' };
    s.airline.cash -= cost;
    if (role === 'cabin') s.crew.cabin += n;
    else s.crew.pilots[role] = (s.crew.pilots[role] || 0) + n;
    this.save();
    return { ok: true, cost: cost };
  };

  Sim.prototype.fireCrew = function (role, count) {
    var s = this.state, n = Math.max(1, count || 1);
    if (!s || !s.crew) return { ok: false };
    if (role === 'cabin') s.crew.cabin = Math.max(0, s.crew.cabin - n);
    else s.crew.pilots[role] = Math.max(0, (s.crew.pilots[role] || 0) - n);
    s.crew.morale = Math.max(40, (s.crew.morale || 80) - 2);
    this.save();
    return { ok: true };
  };

  Sim.prototype.autoFillCrew = function () {
    var s = this.state, req = this.getCrewRequirements(), totCost = 0, hiredAny = false, shortCash = false;
    ['regional', 'narrow', 'wide'].forEach(function (cat) {
      var miss = Math.max(0, req[cat] - (s.crew.pilots[cat] || 0));
      if (miss > 0) {
        var r = this.hireCrew(cat, miss);
        if (r.ok) { totCost += r.cost; hiredAny = true; }
        else if (r.reason === 'notEnoughCash') shortCash = true;
      }
    }, this);
    var mc = Math.max(0, req.cabin - (s.crew.cabin || 0));
    if (mc > 0) {
      var r2 = this.hireCrew('cabin', mc);
      if (r2.ok) { totCost += r2.cost; hiredAny = true; }
      else if (r2.reason === 'notEnoughCash') shortCash = true;
    }
    if (!hiredAny && shortCash) return { ok: false, reason: 'notEnoughCash', cost: 0 };
    return { ok: true, cost: totCost, partial: shortCash };
  };

  Sim.prototype.setAutoCrew = function (enabled) {
    var s = this.state;
    if (!s) return;
    var val = !!enabled;
    if (s.crew) s.crew.autoHire = val;
    if (!s.airline.automation) s.airline.automation = {};
    s.airline.automation.autoCrew = val;
    this.save();
  };

  Sim.prototype.setCrewSalaryTier = function (tier) {
    if (!this.state || !this.state.crew) return;
    this.state.crew.salaryTier = tier;
    this.computeAirlineRating();
    this.save();
  };

  Sim.prototype.runCheck = function (acId, kind) {
    var ac = this.getAircraft(acId);
    if (!ac || ac.ownership === 'wet') return { ok: false, reason: 'alreadyNew' };
    var tp = AIRCRAFT_MAP[ac.typeId];
    var sc = sizeCategory(tp);
    var m = sc === 'wide' ? 2.2 : (sc === 'narrow' ? 1.0 : 0.65);
    var cost = Math.round((kind === 'C' ? 240000 : 28000) * m);
    if (this.state.airline.cash < cost) return { ok: false, reason: 'notEnoughCash' };
    this.state.airline.cash -= cost;
    if (kind === 'C') { ac.fhSinceC = 0; ac.fhSinceA = 0; ac.condition = 100; ac.groundedDays = Math.max(ac.groundedDays || 0, 1); }
    else { ac.fhSinceA = 0; ac.condition = Math.min(100, ac.condition + 14); }
    this.save();
    return { ok: true, cost: cost };
  };

  Sim.prototype.setGroundHandling = function (code, tier) {
    var s = this.state; if (!s) return { ok: false };
    s.groundHandling = s.groundHandling || {};
    var prev = s.groundHandling[code] || 'standard';
    if (prev === tier) return { ok: true };
    if (tier === 'self' && prev !== 'self') {
      var invest = 650000;
      if (s.airline.cash < invest) return { ok: false, reason: 'notEnoughCash' };
      s.airline.cash -= invest;
    }
    s.groundHandling[code] = tier;
    this.save();
    return { ok: true };
  };

  Sim.prototype.getPartnerCandidates = function () {
    var s = this.state; if (!s || !s.rivals) return [];
    var myStations = {};
    s.routes.forEach(function (r) { myStations[r.from] = true; myStations[r.to] = true; });
    myStations[s.airline.hubCode] = true;
    return s.rivals.filter(function (rv) {
      if (rv.bankrupt) return false;
      return myStations[rv.hub] || rv.routes.some(function (p) { return myStations[p.from] || myStations[p.to]; });
    }).slice(0, 16);
  };

  Sim.prototype.signPartnership = function (rivalId, tier) {
    var s = this.state; if (!s) return { ok: false };
    s.partnerships = s.partnerships || {};
    var cur = s.partnerships[rivalId];
    if (cur === tier) return { ok: true };
    var cost = tier === 'codeshare' ? 950000 : 350000;
    var minRating = tier === 'codeshare' ? 3.6 : 3.0;
    if ((s.airline.rating || 3.0) < minRating) return { ok: false, reason: 'ratingTooLow', minRating: minRating };
    if (s.airline.cash < cost) return { ok: false, reason: 'notEnoughCash' };
    s.airline.cash -= cost;
    s.partnerships[rivalId] = tier;
    this.save();
    return { ok: true, cost: cost };
  };

  Sim.prototype.saveCabinTemplate = function (name, typeId, cabin) {
    var s = this.state, tp = AIRCRAFT_MAP[typeId];
    if (!s || !tp) return null;
    s.cabinTemplates = s.cabinTemplates || [];
    var cleanName = String(name || '').trim().slice(0, 26);
    if (!cleanName) return null;
    var norm = normalizeCabin(cabin, tp);
    norm.templateName = cleanName;
    var tpl = { id: this.nextId('tpl'), name: cleanName, typeId: typeId, cabin: norm };
    s.cabinTemplates.unshift(tpl);
    if (s.cabinTemplates.length > 30) s.cabinTemplates.pop();
    this.save();
    return tpl;
  };

  Sim.prototype.deleteCabinTemplate = function (tplId) {
    var s = this.state;
    if (!s || !s.cabinTemplates) return false;
    var before = s.cabinTemplates.length;
    s.cabinTemplates = s.cabinTemplates.filter(function (t) { return t.id !== tplId; });
    if (s.cabinTemplates.length !== before) { this.save(); return true; }
    return false;
  };

  Sim.prototype.getTemplatesForType = function (typeId) {
    var s = this.state;
    if (!s || !s.cabinTemplates) return [];
    return s.cabinTemplates.filter(function (t) { return t.typeId === typeId; });
  };

  Sim.prototype.updateCabin = function (acId, cabin, chargeRefit) {
    this._lastCabinError = null;
    var ac = this.getAircraft(acId);
    if (!ac) return false;
    var tp = AIRCRAFT_MAP[ac.typeId];
    if (tp && tp.isFreighter) {
      ac.cabin = normalizeCabin({}, tp);
      ac.configured = true;
      this.save();
      return true;
    }
    var pitch = CABIN_OPTS.pitch.indexOf(cabin.pitch) !== -1 ? cabin.pitch : 'standard';
    var e = Math.max(0, Math.floor(cabin.eco || 0)), b = Math.max(0, Math.floor(cabin.biz || 0)), f = Math.max(0, Math.floor(cabin.first || 0));
    if (e + b + f < 1) { this._lastCabinError = 'minOneSeatWarn'; return false; }
    var cap = effectiveCabinUnits(tp, pitch);
    var lavD = lavatoryUnitsDelta(cabin, tp);
    if (e + b * 2.2 + f * 4.0 + lavD > cap + 0.05) { this._lastCabinError = 'cabinUsed'; return false; }
    var norm = normalizeCabin(cabin, tp);
    var refitCost = (chargeRefit && ac.configured) ? computeRefitCost(tp, ac.cabin, norm) : 0;
    if (refitCost > 0 && this.state.airline.cash < refitCost) { this._lastCabinError = 'notEnoughCash'; return false; }
    if (refitCost > 0) this.state.airline.cash -= refitCost;
    ac.cabin = norm;
    ac.configured = true;
    this.save();
    return true;
  };

  Sim.prototype.getApplyTemplateCost = function (typeId, cabin) {
    var s = this.state, tp = AIRCRAFT_MAP[typeId];
    if (!s || !tp) return { count: 0, totalCost: 0 };
    var norm = normalizeCabin(cabin, tp);
    var matches = s.fleet.filter(function (ac) { return ac.typeId === typeId; });
    var totalCost = 0;
    matches.forEach(function (ac) {
      if (ac.configured) totalCost += computeRefitCost(tp, ac.cabin, norm);
    });
    return { count: matches.length, totalCost: Math.round(totalCost) };
  };

  Sim.prototype.applyTemplateToModel = function (typeId, cabin) {
    var s = this.state, tp = AIRCRAFT_MAP[typeId];
    if (!s || !tp) return { ok: false, reason: 'notFound', count: 0, totalCost: 0 };
    var norm = normalizeCabin(cabin, tp);
    var matches = s.fleet.filter(function (ac) { return ac.typeId === typeId; });
    if (!matches.length) return { ok: false, reason: 'notFound', count: 0, totalCost: 0 };
    var totalCost = 0;
    matches.forEach(function (ac) {
      if (ac.configured) totalCost += computeRefitCost(tp, ac.cabin, norm);
    });
    totalCost = Math.round(totalCost);
    if (s.airline.cash < totalCost) return { ok: false, reason: 'notEnoughCash', count: matches.length, totalCost: totalCost };
    s.airline.cash -= totalCost;
    matches.forEach(function (ac) {
      ac.cabin = JSON.parse(JSON.stringify(norm));
      ac.configured = true;
    });
    this.save();
    return { ok: true, count: matches.length, totalCost: totalCost };
  };

  Sim.prototype.runMaintenance = function (acId) {
    var ac = this.getAircraft(acId);
    if (!ac || ac.ownership === 'wet') return { ok: false, reason: 'alreadyNew' };
    var tp = AIRCRAFT_MAP[ac.typeId], def = Math.max(0, 100 - ac.condition);
    if (def < 1) return { ok: false, reason: 'alreadyNew' };
    var sc = sizeCategory(tp);
    var cost = Math.round(def * (sc === 'wide' ? 9500 : (sc === 'narrow' ? 4800 : 2800)));
    if (this.state.airline.cash < cost) return { ok: false, reason: 'notEnoughCash' };
    this.state.airline.cash -= cost; ac.condition = 100; this.save();
    return { ok: true, cost: cost, gain: Math.round(def) };
  };

  Sim.prototype.maintainAllFleet = function (thresholdPct) {
    var s = this.state;
    if (!s) return { ok: false, count: 0, totalCost: 0 };
    var thresh = (thresholdPct === undefined || thresholdPct === null) ? 85 : thresholdPct;
    var targets = s.fleet.filter(function (ac) { return ac.ownership !== 'wet' && ac.condition < thresh; });
    if (!targets.length) return { ok: true, count: 0, totalCost: 0 };
    targets.sort(function (a, b) { return a.condition - b.condition; });
    var count = 0, totalCost = 0;
    targets.forEach(function (ac) {
      var tp = AIRCRAFT_MAP[ac.typeId];
      var def = Math.max(0, 100 - ac.condition);
      if (def < 1) return;
      var sc = sizeCategory(tp);
      var cost = Math.round(def * (sc === 'wide' ? 9500 : (sc === 'narrow' ? 4800 : 2800)));
      if (s.airline.cash < cost) return;
      s.airline.cash -= cost;
      ac.condition = 100;
      count += 1;
      totalCost += cost;
    });
    if (count === 0) return { ok: false, reason: 'notEnoughCash', count: 0, totalCost: 0 };
    this.save();
    return { ok: true, count: count, totalCost: totalCost };
  };

  Sim.prototype.autoOptimizeAllFares = function () {
    var s = this.state;
    if (!s) return { ok: false, count: 0 };
    var count = 0, rating = s.airline.rating || 3.4, self = this;
    (s.routes || []).forEach(function (r) {
      var st = r.lastDayStats || {};
      if (st.isCargoOnly) return;
      var ref = getReferenceFares(r.distKm);
      var rivals = self.getRivalsOnPair(r.from, r.to);
      var rivalAvgIdx = rivals.length
        ? rivals.reduce(function (acc, x) { return acc + x.priceIndex; }, 0) / rivals.length
        : 1.08;
      var lf = st.capacity > 0 ? (st.loadFactor || 0) : 78;
      var lfAdj = lf > 92 ? 1.12 : (lf > 84 ? 1.05 : (lf < 55 ? 0.85 : (lf < 70 ? 0.93 : 1.0)));
      var ratingAdj = 1.0 + (rating - 3.4) * 0.04;
      var compCap = rivals.length ? Math.min(1.26, rivalAvgIdx * 1.08) : 1.18;
      var ecoMult = Math.max(0.72, Math.min(compCap, lfAdj * ratingAdj));
      var bizMult = Math.max(0.80, Math.min(1.38, lfAdj * (1.0 + (rating - 3.0) * 0.06)));
      var firstMult = Math.max(0.85, Math.min(1.45, lfAdj * (1.0 + (rating - 3.0) * 0.08)));
      r.fares.eco = Math.max(20, Math.round(ref.eco * ecoMult));
      r.fares.biz = Math.max(60, Math.round(ref.biz * bizMult));
      r.fares.first = Math.max(120, Math.round(ref.first * firstMult));
      count += 1;
    });
    if (count > 0) this.save();
    return { ok: true, count: count };
  };

  Sim.prototype.toggleDirector = function (dirId) {
    var s = this.state;
    if (!s) return { ok: false, reason: 'notFound' };
    var dir = DIRECTORS.find(function (d) { return d.id === dirId; });
    if (!dir) return { ok: false, reason: 'notFound' };
    s.directors = s.directors || {};
    s.airline.automation = s.airline.automation || {};
    if (s.directors[dirId]) {
      delete s.directors[dirId];
      if (dir.autoFlag) s.airline.automation[dir.autoFlag] = false;
      if (dir.autoFlag === 'autoCrew' && s.crew) s.crew.autoHire = false;
      this.save();
      return { ok: true, hired: false, director: dir };
    }
    s.directors[dirId] = true;
    if (dir.autoFlag) s.airline.automation[dir.autoFlag] = true;
    if (dir.autoFlag === 'autoCrew' && s.crew) s.crew.autoHire = true;
    this.save();
    return { ok: true, hired: true, director: dir };
  };

  Sim.prototype.upgradeFFP = function (name, tier) {
    var s = this.state;
    if (!s) return { ok: false, reason: 'notFound' };
    s.ffp = s.ffp || { name: ((s.airline.name || 'SkyLine').split(/\s+/)[0] || 'SkyLine') + 'Miles', tier: 'none', members: 0 };
    var cleanName = (name !== undefined && name !== null && String(name).trim())
      ? String(name).trim().slice(0, 28)
      : s.ffp.name;
    var targetTier = tier || s.ffp.tier || 'none';
    var valid = FFP_TIERS.some(function (f) { return f.id === targetTier; });
    if (!valid) return { ok: false, reason: 'invalidTier' };
    var curObj = getFfpTierObj(s.ffp.tier || 'none');
    var newObj = getFfpTierObj(targetTier);
    var cost = Math.max(0, (newObj.setupCost || 0) - (curObj.setupCost || 0));
    if (cost > 0 && s.airline.cash < cost) return { ok: false, reason: 'notEnoughCash', cost: cost };
    s.airline.cash -= cost;
    s.ffp.name = cleanName;
    s.ffp.tier = newObj.id;
    this.computeAirlineRating();
    this.save();
    return { ok: true, ffp: s.ffp, cost: cost, tier: newObj };
  };

  Sim.prototype.getEngineSpec = function (acOrTypeId, engineId) {
    return getEngineSpec(acOrTypeId, engineId);
  };

  Sim.prototype.leaseAircraft = function (typeId, engineId) {
    var tp = AIRCRAFT_MAP[typeId];
    if (!tp) return { ok: false, reason: 'notFound' };
    var eng = getEngineSpec(tp, engineId);
    var leaseAdj = Math.round((eng.priceDelta || 0) * 0.0045);
    var monthlyLease = Math.max(50000, Math.round(tp.monthlyLease + leaseAdj));
    if (this.state.airline.cash < monthlyLease) return { ok: false, reason: 'notEnoughCash' };
    this.state.airline.cash -= monthlyLease;
    var ac = { id: this.nextId('ac'), reg: randomReg(this.state.airline.iata), typeId: typeId, engineId: eng.id, ownership: 'lease', leaseMonthly: monthlyLease, wetWeekly: 0, wetDaysLeft: 0, baseCode: this.state.airline.hubCode, ageYears: 0.6 + Math.round(Math.random() * 18) / 10, condition: 98, flightHours: Math.round(500 + Math.random() * 1000), fhSinceA: 40, fhSinceC: 400, groundedDays: 0, cabin: distanceTemplate(tp, 'medium'), configured: false, assignments: [], lastDutyHours: 0, lastCrewMode: 'ok', lastDelayMin: 0, weeklyMaintDay: Math.floor(Math.random() * 7) };
    this.state.fleet.push(ac); this.checkMilestones(); this.save();
    return { ok: true, aircraft: ac, type: tp, engine: eng, leaseMonthly: monthlyLease };
  };

  Sim.prototype.wetLeaseAircraft = function (typeId, weeks, engineId) {
    var tp = AIRCRAFT_MAP[typeId];
    if (!tp) return { ok: false, reason: 'notFound' };
    var eng = getEngineSpec(tp, engineId);
    var wetAdj = Math.round((eng.priceDelta || 0) * 0.0011);
    var wetWeekly = Math.max(20000, Math.round(tp.wetLeaseWeekly + wetAdj));
    if (this.state.airline.cash < wetWeekly) return { ok: false, reason: 'notEnoughCash' };
    this.state.airline.cash -= wetWeekly;
    var ac = { id: this.nextId('ac'), reg: 'WL-' + randomReg(this.state.airline.iata).slice(-3), typeId: typeId, engineId: eng.id, ownership: 'wet', leaseMonthly: 0, wetWeekly: wetWeekly, wetDaysLeft: Math.max(4, Math.min(24, weeks || 8)) * 7, baseCode: this.state.airline.hubCode, ageYears: 3.5, condition: 96, flightHours: 8400, fhSinceA: 0, fhSinceC: 0, groundedDays: 0, cabin: distanceTemplate(tp, 'medium'), configured: false, assignments: [], lastDutyHours: 0, lastCrewMode: 'wet', lastDelayMin: 0, weeklyMaintDay: -1 };
    this.state.fleet.push(ac); this.checkMilestones(); this.save();
    return { ok: true, aircraft: ac, type: tp, engine: eng, wetWeekly: wetWeekly };
  };

  Sim.prototype.getOrderQuote = function (typeId, qty, engineId) {
    var tp = AIRCRAFT_MAP[typeId];
    if (!tp) return null;
    var q = Math.max(1, Math.min(10, Math.floor(qty || 1)));
    var eng = getEngineSpec(tp, engineId);
    var disc = q >= 10 ? 0.14 : (q >= 5 ? 0.10 : (q >= 3 ? 0.05 : 0));
    var unitPrice = Math.round((tp.listPrice + (eng.priceDelta || 0)) * (1 - disc));
    var totalPrice = unitPrice * q;
    var deposit = Math.round(totalPrice * 0.15);
    var balanceDue = totalPrice - deposit;
    var leadDays = 14 + (sizeCategory(tp) === 'wide' ? 14 : 7) + Math.min(14, q * 2);
    return {
      typeId: tp.id, qty: q, engine: eng, discount: disc,
      unitPrice: unitPrice, totalPrice: totalPrice,
      deposit: deposit, balanceDue: balanceDue, leadDays: leadDays
    };
  };

  Sim.prototype.orderNewAircraft = function (typeId, qty, engineId) {
    var s = this.state, tp = AIRCRAFT_MAP[typeId];
    if (!s || !tp) return { ok: false, reason: 'notFound' };
    var qObj = this.getOrderQuote(typeId, qty, engineId);
    if (s.airline.cash < qObj.deposit) return { ok: false, reason: 'notEnoughCash', deposit: qObj.deposit };
    s.airline.cash -= qObj.deposit;
    s.aircraftOrders = s.aircraftOrders || [];
    var order = {
      id: this.nextId('ord'),
      typeId: tp.id,
      typeName: tp.name,
      engineId: qObj.engine.id,
      engineName: qObj.engine.name,
      qty: qObj.qty,
      discount: qObj.discount,
      unitPrice: qObj.unitPrice,
      totalPrice: qObj.totalPrice,
      depositPaid: qObj.deposit,
      balanceDue: qObj.balanceDue,
      totalDays: qObj.leadDays,
      daysLeft: qObj.leadDays,
      orderedDay: s.clock.day
    };
    s.aircraftOrders.push(order);
    s.newsLog.unshift({
      day: s.clock.day,
      tr: 'OEM Siparişi: ' + qObj.qty + '× ' + tp.name + ' (' + qObj.engine.name + ') — Teslimat: ' + qObj.leadDays + ' gün.',
      en: 'OEM Order: ' + qObj.qty + '× ' + tp.name + ' (' + qObj.engine.name + ') — Delivery in ' + qObj.leadDays + ' days.'
    });
    if (s.newsLog.length > 40) s.newsLog.length = 40;
    this.save();
    return { ok: true, order: order, deposit: qObj.deposit, balanceDue: qObj.balanceDue, discount: qObj.discount, leadDays: qObj.leadDays, type: tp, engine: qObj.engine };
  };

  Sim.prototype.getSaleLeasebackEstimate = function (acId) {
    var ac = this.getAircraft(acId);
    if (!ac || ac.ownership !== 'owned') return null;
    var tp = AIRCRAFT_MAP[ac.typeId];
    if (!tp) return null;
    var rawGain = Math.round(tp.listPrice * Math.max(0.24, 0.72 - (ac.ageYears || 0) * 0.036) * (ac.condition / 100));
    var cashGain = ac.purchasePrice > 0 ? Math.min(rawGain, Math.round(ac.purchasePrice * 0.85)) : rawGain;
    var leaseMonthly = Math.round(tp.monthlyLease * 1.05);
    return { cashGain: cashGain, leaseMonthly: leaseMonthly };
  };

  Sim.prototype.saleLeaseback = function (acId) {
    var ac = this.getAircraft(acId);
    if (!ac) return { ok: false, reason: 'notFound' };
    if (ac.ownership !== 'owned') return { ok: false, reason: 'notOwned' };
    var est = this.getSaleLeasebackEstimate(acId);
    if (!est) return { ok: false, reason: 'notFound' };
    var cashGain = est.cashGain;
    var leaseMonthly = est.leaseMonthly;
    this.state.airline.cash += cashGain;
    ac.ownership = 'lease';
    ac.leaseMonthly = leaseMonthly;
    this.updateCreditRating();
    this.save();
    return { ok: true, cashGain: cashGain, leaseMonthly: leaseMonthly, aircraft: ac };
  };

  Sim.prototype.buyUsedAircraft = function (usedId) {
    var idx = this.state.usedMarket.findIndex(function (u) { return u.id === usedId; });
    if (idx === -1) return { ok: false, reason: 'notFound' };
    var u = this.state.usedMarket[idx];
    if (this.state.airline.cash < u.price) return { ok: false, reason: 'notEnoughCash' };
    this.state.airline.cash -= u.price; this.state.usedMarket.splice(idx, 1);
    var tp = AIRCRAFT_MAP[u.typeId];
    var engId = (u.engineId && ENGINE_MAP[u.engineId]) ? u.engineId : defaultEngineIdForType(tp);
    var ac = { id: this.nextId('ac'), reg: randomReg(this.state.airline.iata), typeId: u.typeId, engineId: engId, ownership: 'owned', purchasePrice: u.price, leaseMonthly: 0, wetWeekly: 0, wetDaysLeft: 0, baseCode: this.state.airline.hubCode, ageYears: u.ageYears, condition: u.condition, flightHours: u.flightHours, fhSinceA: Math.round(u.flightHours % 500), fhSinceC: Math.round(u.flightHours % 3500), groundedDays: 0, cabin: normalizeCabin(u.cabin, tp), configured: false, assignments: [], lastDutyHours: 0, lastCrewMode: 'ok', lastDelayMin: 0, weeklyMaintDay: Math.floor(Math.random() * 7) };
    this.state.fleet.push(ac); this.checkMilestones(); this.save();
    return { ok: true, aircraft: ac, type: tp };
  };

  Sim.prototype.removeAircraft = function (acId) {
    var idx = this.state.fleet.findIndex(function (a) { return a.id === acId; });
    if (idx === -1) return null;
    var ac = this.state.fleet.splice(idx, 1)[0], tp = AIRCRAFT_MAP[ac.typeId], refund = 0;
    if (ac.ownership === 'owned') {
      var marketVal = Math.round(tp.listPrice * Math.max(0.22, 0.72 - ac.ageYears * 0.036) * (ac.condition / 100));
      refund = ac.purchasePrice > 0 ? Math.min(marketVal, Math.round(ac.purchasePrice * 0.90)) : marketVal;
    } else if (ac.ownership === 'lease') refund = Math.round(ac.leaseMonthly * 0.35);
    this.state.airline.cash += refund; this.save();
    return { aircraft: ac, refund: refund };
  };

  Sim.prototype.addFuelHedge = function (pct, weeks) {
    var s = this.state, cur = s.fuelHedges.reduce(function (a, h) { return a + h.pct; }, 0);
    var ap = Math.min(pct, Math.max(0, 100 - cur));
    if (ap <= 0) return { ok: false };
    var h = { id: this.nextId('hg'), pct: ap, lockedPrice: Math.round((s.fuelPrice + 0.02) * 100) / 100, daysLeft: weeks * 7, totalDays: weeks * 7 };
    s.fuelHedges.push(h); this.save();
    return { ok: true, hedge: h };
  };

  Sim.prototype.upgradeLounge = function (code, kind) {
    var s = this.state;
    var served = code === s.airline.hubCode || this.getAirportRouteCount(code) > 0;
    if (!served) return { ok: false, reason: 'stationNotServed' };
    if (!s.airline.lounges[code]) s.airline.lounges[code] = { loungeTier: 0, fastTrack: false };
    var lg = s.airline.lounges[code], cost = 0;
    if (kind === 'fastTrack') { if (lg.fastTrack) return { ok: false }; cost = 450000; if (s.airline.cash < cost) return { ok: false, reason: 'notEnoughCash' }; lg.fastTrack = true; }
    else { if (lg.loungeTier >= 2) return { ok: false }; cost = lg.loungeTier === 0 ? 1200000 : 2100000; if (s.airline.cash < cost) return { ok: false, reason: 'notEnoughCash' }; lg.loungeTier += 1; }
    s.airline.cash -= cost; this.computeAirlineRating(); this.save();
    return { ok: true, cost: cost };
  };

  Sim.prototype.resolveCrisis = function (choiceId) {
    var s = this.state, cr = s.activeCrisis;
    if (!cr) return null;
    var ch = cr.choices.find(function (c) { return c.id === choiceId; }) || cr.choices[0];
    s.airline.cash += ch.cash || 0;
    s.airline.repModifier = Math.max(-0.8, Math.min(0.8, (s.airline.repModifier || 0) + (ch.rep || 0) * 5.0));
    if (ch.demandDays) s.activeEvents.push({ id: 'cr_' + cr.id, region: cr.region, fuelMult: ch.fuelMult || 1.0, demandMult: ch.demandMult || 1.0, delayBoost: ch.delayBoost || 0, daysLeft: ch.demandDays, tr: cr.trTitle + ': ' + ch.tr, en: cr.enTitle + ': ' + ch.en });
    s.newsLog.unshift({ day: s.clock.day, tr: cr.trTitle + ' — ' + ch.tr, en: cr.enTitle + ' — ' + ch.en });
    if (s.newsLog.length > 40) s.newsLog.pop();
    s.activeCrisis = null; this.computeAirlineRating(); this.save();
    return ch;
  };

  Sim.prototype.getCreditLimit = function () {
    var s = this.state;
    if (!s) return 25000000;
    var fleetEquity = 0;
    (s.fleet || []).forEach(function (ac) {
      if (ac.ownership !== 'owned') return;
      var tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) return;
      fleetEquity += Math.round(tp.listPrice * Math.max(0.22, 0.72 - (ac.ageYears || 0) * 0.036) * (ac.condition / 100));
    });
    var revBase = Math.max(0, (s.lastPL && s.lastPL.totalRev) || 0) * 60;
    return Math.max(25000000, Math.round(20000000 + fleetEquity * 0.60 + revBase));
  };

  Sim.prototype.takeLoan = function (amount, termDays, force) {
    var curDebt = this.state.loans.reduce(function (a, l) { return a + l.remaining; }, 0);
    if (!force && (this.state.loans.length >= 3 || curDebt + amount > this.getCreditLimit())) {
      return { ok: false, reason: 'loanLimitReached' };
    }
    var r = this.state.airline.creditRating;
    var apr = r === 'AAA' ? 0.065 : (r === 'AA' ? 0.075 : (r === 'A' ? 0.088 : (r === 'BBB' ? 0.11 : 0.145)));
    var total = Math.round(amount * (1 + apr * (termDays / 365)));
    var loan = { id: this.nextId('ln'), principal: amount, remaining: total, apr: apr, dailyPayment: Math.round(total / termDays), daysLeft: termDays };
    this.state.loans.push(loan); this.state.airline.cash += amount; this.updateCreditRating(); this.save();
    return Object.assign({ ok: true, loan: loan }, loan);
  };

  Sim.prototype.payOffLoan = function (id) {
    var idx = this.state.loans.findIndex(function (l) { return l.id === id; });
    if (idx === -1) return { ok: false };
    var ln = this.state.loans[idx];
    if (this.state.airline.cash < ln.remaining) return { ok: false, reason: 'notEnoughCash' };
    this.state.airline.cash -= ln.remaining; this.state.loans.splice(idx, 1); this.updateCreditRating(); this.save();
    return { ok: true };
  };

  Sim.prototype.updateCreditRating = function () {
    var debt = this.state.loans.reduce(function (a, l) { return a + l.remaining; }, 0);
    var c = this.state.airline.cash;
    var fleetEquity = 0;
    (this.state.fleet || []).forEach(function (ac) {
      if (ac.ownership !== 'owned') return;
      var tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) return;
      fleetEquity += Math.round(tp.listPrice * Math.max(0.22, 0.72 - (ac.ageYears || 0) * 0.036) * (ac.condition / 100));
    });
    var netWorth = c + fleetEquity - debt;
    var debtRatio = netWorth > 0 ? debt / netWorth : 10;
    this.state.airline.creditRating = (netWorth > 40e6 && c > 15e6 && debtRatio < 0.25) ? 'AAA'
      : ((netWorth > 20e6 && c > 8e6 && debtRatio < 0.55) ? 'AA'
        : ((netWorth > 6e6 && c > 2e6 && debtRatio < 1.15) ? 'A'
          : ((netWorth > 0 && debtRatio < 2.2) ? 'BBB' : 'BB')));
  };

  Sim.prototype.getRouteCapacity = function (routeId) {
    var route = this.getRoute(routeId);
    var distKm = route ? route.distKm : 1500;
    var eco = 0, biz = 0, first = 0, freq = 0, paxFreq = 0, freighterFreq = 0, cargoTonCap = 0, freighterTonCap = 0;
    var avgC = 0, avgScore = 0, avgBizB = 0, avgTourB = 0, avgAnc = 0, avgCater = 0, avgCond = 0, w = 0, wPax = 0;
    this.state.fleet.forEach(function (ac) {
      if ((ac.groundedDays || 0) > 0) return;
      var tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) return;
      ac.assignments.forEach(function (asg) {
        if (asg.routeId === routeId && asg.freqPerDay > 0) {
          var f = asg.freqPerDay; freq += f;
          cargoTonCap += (tp.cargoTon || 3.0) * f * 2;
          avgCond += ac.condition * f; w += f;
          if (tp.isFreighter) {
            freighterFreq += f;
            freighterTonCap += (tp.cargoTon || 0) * f * 2;
          } else {
            paxFreq += f;
            eco += ac.cabin.eco * f * 2; biz += ac.cabin.biz * f * 2; first += ac.cabin.first * f * 2;
            var ev = evaluateCabinSpec(tp, ac.cabin, distKm);
            avgC += ev.comfortMult * f;
            avgScore += ev.comfortScore * f;
            avgBizB += ev.bizBonus * f;
            avgTourB += ev.tourBonus * f;
            avgAnc += ev.ancillaryPerPax * f;
            avgCater += ev.caterCostPerPax * f;
            wPax += f;
          }
        }
      });
    });
    eco = Math.round(eco); biz = Math.round(biz); first = Math.round(first);
    var totalSeats = eco + biz + first;
    return {
      eco: eco, biz: biz, first: first, total: totalSeats, freq: Math.round(freq * 10) / 10,
      paxFreq: Math.round(paxFreq * 10) / 10, freighterFreq: Math.round(freighterFreq * 10) / 10,
      cargoTonCap: Math.round(cargoTonCap * 10) / 10,
      freighterTonCap: Math.round(freighterTonCap * 10) / 10,
      isCargoOnly: freq > 0 && paxFreq === 0 && freighterFreq > 0,
      avgComfort: wPax ? avgC / wPax : 1.0,
      avgComfortScore: wPax ? Math.round(avgScore / wPax) : 65,
      avgBizBonus: wPax ? avgBizB / wPax : 0,
      avgTourBonus: wPax ? avgTourB / wPax : 0,
      avgAncPerPax: wPax ? avgAnc / wPax : 6,
      avgCaterCost: wPax ? avgCater / wPax : 5,
      avgCond: w ? avgCond / w : 92
    };
  };

  function getAncPerPax(anc) { return anc.baggageFee * 0.42 + anc.seatFee * 0.32 + anc.wifiFee * 0.20 + (anc.cateringMode === 'paid' ? 6.5 : 0); }
  function getAncSatDelta(anc) {
    var p = Math.max(0, anc.baggageFee - 24) * 0.004 + Math.max(0, anc.seatFee - 12) * 0.006 + Math.max(0, anc.wifiFee - 10) * 0.005;
    if (anc.cateringMode === 'full') p -= 0.08;
    else if (anc.cateringMode === 'light') p -= 0.03;
    else p += 0.05;
    return -p;
  }

  function segUtility(fare, refFare, segment, timeBonus, comfort, rating, otpPct, loungeBonus, ancDelta, freq, ffpBoost) {
    var pr = fare / Math.max(1, refFare);
    var effF = freq <= 6 ? freq : 6 + Math.sqrt(freq - 6);
    var u = 0;
    if (segment === 'biz') u = -1.75 * (pr - 1.0) + (rating - 3.0) * 0.48 + loungeBonus + (ffpBoost || 0) + ((otpPct - 85) * 0.025) + (comfort - 1.0) * 2.2 + Math.min(0.85, Math.log(1 + effF) * 0.36) + timeBonus * 1.3;
    else if (segment === 'tour') u = -4.25 * (pr - 1.0) + (rating - 3.0) * 0.20 + ancDelta * 2.4 + (comfort - 1.0) * 0.9 + Math.min(0.45, Math.log(1 + effF) * 0.20) + timeBonus * 0.8;
    else u = -3.1 * (pr - 1.0) + (rating - 3.0) * 0.30 + ((otpPct - 85) * 0.02) + Math.min(0.65, Math.log(1 + effF) * 0.30) + timeBonus;
    return Math.max(-6, Math.min(6, u));
  }

  Sim.prototype.getEventDemandMult = function (codeA, codeB) {
    var a = AIRPORT_MAP[codeA], b = AIRPORT_MAP[codeB], s = this.state;
    var macroM = (s.macro && s.macro.demandIndex) || 1.0;
    var m = ((getSeasonMult(a.climate, s.clock.month) + getSeasonMult(b.climate, s.clock.month)) * 0.5) * getHolidayMult(s.clock.month, s.clock.dayOfMonth) * macroM;
    m *= Math.min(this.getWeatherMult(a.region).dem, this.getWeatherMult(b.region).dem);
    s.activeEvents.forEach(function (ev) { if (!ev.region || ev.region === a.region || ev.region === b.region) m *= ev.demandMult; });
    return m;
  };

  Sim.prototype.simulateDay = function (commit, opts) {
    opts = opts || {};
    var s = this.state, routes = s.routes;
    if (!routes.length && !commit) return null;
    s.macro = s.macro || { demandIndex: 1.0, oilMomentum: 0, phase: 'steady' };
    s.aircraftOrders = s.aircraftOrders || [];
    s.ffp = s.ffp || { name: ((s.airline.name || 'SkyLine').split(/\s+/)[0] || 'SkyLine') + 'Miles', tier: 'none', members: 0 };
    s.directors = s.directors || {};
    var dow = (s.clock.day - 1) % 7;
    var bizDow = [1.22, 1.18, 1.04, 1.20, 1.14, 0.64, 0.78][dow];
    var tourDow = [0.86, 0.82, 0.85, 0.96, 1.26, 1.36, 1.28][dow];

    var rating = this.computeAirlineRating();
    var baseAncPerPax = getAncPerPax(s.airline.ancillary), ancDelta = getAncSatDelta(s.airline.ancillary);
    var maintMult = s.airline.maintBudgetPct / 100;
    var ffpObj = getFfpTierObj((s.ffp && s.ffp.tier) || 'none');
    var ffpBizBoost = ffpObj.bizBoost || 0;
    var dirPricingMult = (s.directors && s.directors.vp_pricing) ? 1.03 : 1.0;
    var dirMaintMult = (s.directors && s.directors.vp_maint) ? 0.90 : 1.0;
    var dirOpsDelayMult = (s.directors && s.directors.vp_ops) ? 0.85 : 1.0;
    var dirFuelMult = (s.directors && s.directors.vp_fuel) ? 0.96 : 1.0;

    var legStats = {}, routeById = {}, adj = {};
    routes.forEach(function (r) {
      routeById[r.id] = r;
      var cap = this.getRouteCapacity(r.id);
      legStats[r.id] = {
        route: r, capEco: cap.eco, capBiz: cap.biz, capFirst: cap.first,
        remEco: cap.eco, remBiz: cap.biz, remFirst: cap.first, freq: cap.freq,
        cargoTonCap: 0, freighterTonCap: cap.freighterTonCap || 0, cargoTonCarried: 0, cargoRevMax: 0, isCargoOnly: cap.isCargoOnly,
        waves: {},
        avgComfort: cap.avgComfort, avgComfortScore: cap.avgComfortScore,
        avgBizBonus: cap.avgBizBonus, avgTourBonus: cap.avgTourBonus,
        avgAncPerPax: cap.avgAncPerPax, avgCaterCost: cap.avgCaterCost,
        avgCond: cap.avgCond,
        directPax: 0, connectPax: 0, bizSegPax: 0, tourSegPax: 0, ecoPax: 0, bizPax: 0, firstPax: 0,
        ecoRev: 0, premRev: 0, cargoRev: 0, ticketRev: 0, ancillaryRev: 0,
        fuelCost: 0, airportCost: 0, atcCost: 0, deicingCost: 0, curfewCost: 0, crewCost: 0, maintCost: 0, amenityCost: 0, leaseAlloc: 0, delayCompCost: 0,
        marketDemTotal: 0, avgDelayMin: 0, otpPct: 96, gateComfortDelta: 0, gateWeight: 0
      };
      if (cap.freq > 0 && !cap.isCargoOnly) {
        if (!adj[r.from]) adj[r.from] = []; if (!adj[r.to]) adj[r.to] = [];
        adj[r.from].push({ to: r.to, routeId: r.id }); adj[r.to].push({ to: r.from, routeId: r.id });
      }
    }, this);

    var globalDelayBoost = 0;
    s.activeEvents.forEach(function (ev) { if (ev.delayBoost) globalDelayBoost += ev.delayBoost; });
    var routeDelays = {}, totalFl = 0, onTimeFl = 0, totalLeaseDaily = 0, totalCrewExtra = 0;
    var crewReq = this.getCrewRequirements();
    var salMult = (s.crew && s.crew.salaryTier === 'high') ? 1.18 : ((s.crew && s.crew.salaryTier === 'low') ? 0.86 : 1.0);
    var autoOpsCashAlreadyDeducted = 0;
    if (commit && s.crew && (s.crew.autoHire && s.airline.automation && s.airline.automation.autoCrew) && crewReq.shortage > 0) {
      var fillRes = this.autoFillCrew();
      if (fillRes && fillRes.cost) autoOpsCashAlreadyDeducted += fillRes.cost;
      crewReq = this.getCrewRequirements();
    }
    var shortageDelayAdd = crewReq.shortage > 0 ? Math.min(0.28, crewReq.shortage * 0.03) : 0;
    if (crewReq.shortage > 0) totalCrewExtra += crewReq.shortage * 620; // temp contract crew surcharge
    // Daily fixed partner benefits (skip bankrupt partners)
    var partnerTierCount = { interline: 0, codeshare: 0 };
    Object.keys(s.partnerships || {}).forEach(function (pid) {
      var pRv = (s.rivals || []).find(function (x) { return x.id === pid; });
      if (pRv && pRv.bankrupt) return;
      if (s.partnerships[pid] === 'codeshare') partnerTierCount.codeshare += 1; else partnerTierCount.interline += 1;
    });
    var partnerTransferBoost = 1 + Math.min(0.45, partnerTierCount.interline * 0.12 + partnerTierCount.codeshare * 0.22);

    s.fleet.forEach(function (ac) {
      var tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) return;
      var sc = sizeCategory(tp);
      var eng = getEngineSpec(ac);
      var dailyLease = ac.ownership === 'lease' ? ac.leaseMonthly / 30 : (ac.ownership === 'wet' ? ac.wetWeekly / 7 : (tp.listPrice * 0.00011));
      if (ac.ownership !== 'owned') totalLeaseDaily += dailyLease;
      if ((ac.groundedDays || 0) > 0) { if (commit) ac.groundedDays -= 1; return; }

      var dailyH = 0, maxLegH = 0, carryDelay = 0;
      var totalAssignedH = Math.max(1, this.getAircraftUsedHours(ac));
      var legCount = ac.assignments.reduce(function (acc, a) { return acc + a.freqPerDay; }, 0);
      var slackPerLeg = legCount > 0 ? Math.min(45, Math.max(0, (24 - totalAssignedH) * 60) / legCount) : 60;
      var overdueA = ac.ownership !== 'wet' && (ac.fhSinceA || 0) >= 500;
      var overdueC = ac.ownership !== 'wet' && (ac.fhSinceC || 0) >= 3500;

      ac.assignments.forEach(function (asg) {
        var ls = legStats[asg.routeId];
        if (!ls) return;
        var r = ls.route, f = asg.freqPerDay;
        var a = AIRPORT_MAP[r.from], b = AIRPORT_MAP[r.to];
        var wv = VALID_WAVES.indexOf(asg.wave) !== -1 ? asg.wave : 'morning';
        ls.waves[wv] = true;

        var evCab = evaluateCabinSpec(tp, ac.cabin, r.distKm);
        var ghA = (s.groundHandling && s.groundHandling[r.from]) || 'standard';
        var ghB = (s.groundHandling && s.groundHandling[r.to]) || 'standard';
        var ghTier = (ghA === 'self' || ghB === 'self') ? 'self' : ((ghA === 'economy' || ghB === 'economy') ? 'economy' : 'standard');
        var ghFeeMult = ghTier === 'self' ? 0.68 : (ghTier === 'economy' ? 0.88 : 1.0);
        var ghDelayMult = ghTier === 'self' ? 0.60 : (ghTier === 'economy' ? 1.25 : 1.0);
        var legH = (r.distKm / tp.speedKmh) + 0.42;
        if (legH > maxLegH) maxLegH = legH;
        var roundH = legH * 2 * f;
        dailyH += roundH;

        // Cargo revenue: Dedicated Freighter vs Belly Cargo
        var tonCap = (tp.cargoTon || 3.0) * 2 * f;
        var cargoKg = 0, cargoRev = 0, cargoRevMax = 0;
        if (tp.isFreighter) {
          var fTrade = Math.min(1.85, Math.pow(a.gdp * b.gdp, 0.55));
          var rivalsCnt = this.getRivalsOnPair(r.from, r.to).length;
          var cargoMacro = 0.72 + 0.28 * ((s.macro && s.macro.demandIndex) || 1.0);
          var baseCargoPool = getBaseCargoDemandTon(r.from, r.to) * cargoMacro * (1 / (1 + rivalsCnt * 0.28));
          var maxUtil = Math.min(0.92, Math.max(0.45, 0.42 + fTrade * 0.28 + (rivalsCnt === 0 ? 0.06 : -Math.min(0.10, rivalsCnt * 0.02))));
          var totalFCap = Math.max(tonCap, ls.freighterTonCap || tonCap);
          var fCargoLoad = Math.min(maxUtil, baseCargoPool / Math.max(1, totalFCap));
          cargoKg = tonCap * 1000 * fCargoLoad;
          var freightYield = (0.26 + r.distKm * 0.00034) * (0.62 + fTrade * 0.22) * cargoMacro;
          cargoRev = cargoKg * freightYield;
          cargoRevMax = tonCap * 1000 * freightYield;
        } else {
          var tradeF = Math.min(1.8, Math.pow(a.gdp * b.gdp, 0.55));
          var cargoLoad = Math.min(1.0, 0.42 + tradeF * 0.34);
          cargoKg = tonCap * 1000 * cargoLoad;
          var bellyYield = (0.28 + r.distKm * 0.00048) * ((s.macro && s.macro.demandIndex) || 1.0);
          cargoRev = cargoKg * bellyYield;
          cargoRevMax = tonCap * 1000 * bellyYield;
        }
        ls.cargoTonCap += tonCap;
        ls.cargoTonCarried += cargoKg / 1000;
        ls.cargoRev += cargoRev;
        ls.cargoRevMax += cargoRevMax;

        // Realistic cruise + climb fuel burn + equipment weight + engine fuelMult + VP Fuel discount + mild wind variance!
        var windM = commit ? (0.97 + Math.random() * 0.06) : 1.0;
        var fuelLiters = (r.distKm * 2 * tp.fuelBurnPerKm + 2 * (tp.climbFuelL || 600)) * evCab.fuelWeightMult * (eng.fuelMult || 1.0) * windM * f;
        var fuel = fuelLiters * s.fuelPrice * dirFuelMult;
        var sizeMult = sc === 'wide' ? 1.75 : (sc === 'narrow' ? 1.0 : 0.65);
        var gateA = this.getStationGateMode(r.from), gateB = this.getStationGateMode(r.to);
        var routeGateMode = (gateA === 'remote' || gateB === 'remote') ? 'remote' : 'contact';
        var opsCh = computeSectorOpsCharges(a, b, r.distKm, tp, f, this, gateA, gateB);
        var cA = this.getAirportCongestion(r.from), cB = this.getAirportCongestion(r.to);
        var apFees = ((a.landingFee + a.slotFee) * opsCh.feeModA + (b.landingFee + b.slotFee) * opsCh.feeModB) * sizeMult * ghFeeMult * ((cA > 75 || cB > 75) ? 1.18 : 1.0) * f;
        var crewC = ac.ownership === 'wet' ? 0 : roundH * tp.crewPerFh * salMult;
        var maintC = ac.ownership === 'wet' ? 0 : roundH * tp.maintPerFh * maintMult * dirMaintMult * (eng.maintMult || 1.0) * (overdueC ? 1.35 : (overdueA ? 1.15 : 1.0));
        var hShare = roundTripHours(r.distKm, tp, ac.cabin, ghTier, routeGateMode) * f / Math.max(8, totalAssignedH);
        var leaseShare = dailyLease * Math.min(1, hShare);
        var amenShare = tp.isFreighter ? 0 : (evCab.dailyAmenityCost * Math.min(1, hShare));

        ls.fuelCost += fuel;
        ls.airportCost += apFees;
        ls.atcCost += opsCh.atcCost;
        ls.deicingCost += opsCh.deicingCost;
        if (!tp.isFreighter) {
          ls.gateComfortDelta += opsCh.remoteComfortDelta * f;
          ls.gateWeight += f;
        }
        ls.crewCost += crewC;
        ls.maintCost += maintC;
        ls.amenityCost += amenShare;
        ls.leaseAlloc += leaseShare;

        if (!routeDelays[r.id]) routeDelays[r.id] = [];
        var noiseMult = Math.max(0.8, 1 + (eng.noisePenalty || 0));
        var curfewScale = Math.min(1, f);
        for (var fi = 0; fi < f; fi++) {
          totalFl += 1;
          var pBase = Math.max(this.getWeatherMult(a.region).delayProb, this.getWeatherMult(b.region).delayProb) + (Math.max(cA, cB) > 65 ? (Math.max(cA, cB) - 65) * 0.008 : 0) + (ac.condition < 80 ? (80 - ac.condition) * 0.009 : 0) + globalDelayBoost + Math.max(0, evCab.turnaroundDeltaMin * 0.004) + ((!tp.isFreighter && routeGateMode === 'remote') ? 0.035 : 0) + shortageDelayAdd + (overdueA ? 0.08 : 0) + (overdueC ? 0.14 : 0);
          var p = Math.min(0.78, pBase * ghDelayMult * dirOpsDelayMult);
          var ld = carryDelay + ((commit && Math.random() < p) ? Math.round(14 + Math.random() * 48) : (!commit ? Math.round(p * 30) : 0));
          routeDelays[r.id].push(ld);
          if (ld <= 15) onTimeFl += 1;
          if (wv === 'night' && (a.curfew || b.curfew)) {
            ls.curfewCost += Math.round((sc === 'wide' ? 9500 : (sc === 'narrow' ? 5200 : 3200)) * noiseMult * curfewScale);
          } else if ((a.curfew || b.curfew) && (ld > 28 || totalAssignedH > 19.5)) {
            ls.curfewCost += Math.round((sc === 'wide' ? 7500 : (sc === 'narrow' ? 3800 : 2400)) * noiseMult * curfewScale);
          }
          carryDelay = Math.max(0, ld - Math.max(10, slackPerLeg - evCab.turnaroundDeltaMin));
        }
      }, this);

      var cPlan = computeAircraftCrewPlan(ac, this);
      ac.lastDutyHours = cPlan.totalDutyH;
      if (ac.ownership === 'wet') ac.lastCrewMode = 'wet';
      else if (cPlan.reliefNeeded) {
        ac.lastCrewMode = 'relief';
        totalCrewExtra += (cPlan.setsNeeded - 1) * (tp.crewCount * 165);
      } else if (dailyH > 10.5 || maxLegH > 6.5) {
        var lay = tp.crewCount * 240, resv = tp.crewCount * 195 + (sc === 'wide' ? 950 : 380);
        ac.lastCrewMode = lay <= resv ? 'layover' : 'reserve';
        totalCrewExtra += Math.min(lay, resv);
      } else ac.lastCrewMode = 'ok';

      if (commit && dailyH > 0) {
        ac.flightHours += dailyH; ac.ageYears += 1 / 365;
        ac.fhSinceA = (ac.fhSinceA || 0) + dailyH;
        ac.fhSinceC = (ac.fhSinceC || 0) + dailyH;
        ac.condition = Math.max(35, ac.condition - (dailyH * (0.040 + ac.ageYears * 0.0028) * (overdueA ? 1.25 : 1.0) / Math.max(0.65, maintMult)));
        ac.lastDelayMin = Math.round(carryDelay);
        if (s.airline.automation.autoMaint && ac.ownership !== 'wet') {
          if (ac.fhSinceC >= 3500) {
            var rc = this.runCheck(ac.id, 'C');
            if (rc && rc.ok) autoOpsCashAlreadyDeducted += rc.cost;
          } else if (ac.fhSinceA >= 500) {
            var ra = this.runCheck(ac.id, 'A');
            if (ra && ra.ok) autoOpsCashAlreadyDeducted += ra.cost;
          } else if (ac.condition < 72) {
            var rm = this.runMaintenance(ac.id);
            if (rm && rm.ok) autoOpsCashAlreadyDeducted += rm.cost;
          }
        }
      }
      if (commit && ac.ownership === 'wet') ac.wetDaysLeft -= 1;
    }, this);

    routes.forEach(function (r) {
      var arr = routeDelays[r.id] || [];
      if (arr.length) {
        var sm = 0, ot = 0; arr.forEach(function (d) { sm += d; if (d <= 15) ot += 1; });
        legStats[r.id].avgDelayMin = Math.round(sm / arr.length);
        legStats[r.id].otpPct = Math.round((ot / arr.length) * 100);
      }
    });

    // Direct Demand Allocation (with Day-of-Week Business/Leisure curves, Metro Catchment, FFP & Cabin Equipment Utility!)
    var metroGroups = window.FL.METRO_GROUPS || [];
    function getMetroSiblings(code) {
      for (var mi = 0; mi < metroGroups.length; mi++) {
        if (metroGroups[mi].indexOf(code) !== -1) return metroGroups[mi].filter(function (c) { return c !== code; });
      }
      return [];
    }
    routes.forEach(function (r) {
      var ls = legStats[r.id]; if (ls.freq <= 0 || ls.isCargoOnly) return;
      var base = getBaseDemand(r.from, r.to), evM = this.getEventDemandMult(r.from, r.to), ref = getReferenceFares(r.distKm), rivals = this.getRivalsOnPair(r.from, r.to);
      // Metro catchment spillover when serving one airport of a multi-airport metro (e.g. IST/SAW, LHR/LGW/STN)
      var sibA = getMetroSiblings(r.from).filter(function (c) { return c !== r.to; });
      var sibB = getMetroSiblings(r.to).filter(function (c) { return c !== r.from; });
      var catchBoost = 1.0 + Math.min(0.14, (sibA.length + sibB.length) * 0.035);
      var lgA = s.airline.lounges[r.from] || { loungeTier: 0, fastTrack: false }, lgB = s.airline.lounges[r.to] || { loungeTier: 0, fastTrack: false };
      var lBonus = (lgA.loungeTier + lgB.loungeTier) * 0.14 + ((lgA.fastTrack || lgB.fastTrack) ? 0.10 : 0);
      var ancPerPax = baseAncPerPax * 0.45 + ls.avgAncPerPax;

      ['eco', 'biz', 'first'].forEach(function (cls) {
        var bizF = cls === 'eco' ? 0.28 : 0.85;
        var dowMult = bizF * bizDow + (1 - bizF) * tourDow;
        var dem = Math.round(base[cls] * evM * dowMult * catchBoost * 2); ls.marketDemTotal += dem;
        var capKey = cls === 'eco' ? 'remEco' : (cls === 'biz' ? 'remBiz' : 'remFirst');
        if (ls[capKey] <= 0 || dem <= 0) return;
        var effRef = ref[cls] * (cls === 'eco' ? 1.0 : (cls === 'biz' ? 0.90 + rating * 0.085 : 0.85 + rating * 0.11));
        var effComfort = Math.max(0.68, Math.min(1.28, ls.avgComfort + (ls.gateWeight > 0 ? ls.gateComfortDelta / ls.gateWeight : 0)));
        var expPB = Math.exp(segUtility(r.fares[cls], effRef, 'biz', ls.avgBizBonus, effComfort, rating, ls.otpPct, lBonus, ancDelta, ls.freq, ffpBizBoost));
        var expPT = Math.exp(segUtility(r.fares[cls], effRef, 'tour', ls.avgTourBonus, effComfort, rating, ls.otpPct, 0, ancDelta, ls.freq, 0));
        var expSB = expPB + Math.exp(-0.55), expST = expPT + Math.exp(-0.55);
        rivals.forEach(function (rv) {
          expSB += Math.exp(segUtility(ref[cls] * rv.priceIndex, ref[cls], 'biz', 0, rv.quality + 0.12, 3.0 + rv.quality * 1.4, 89, 0.1, 0, rv.freq || 2, 0));
          expST += Math.exp(segUtility(ref[cls] * rv.priceIndex, ref[cls], 'tour', 0, rv.quality + 0.10, 3.0 + rv.quality * 1.4, 89, 0, 0, rv.freq || 2, 0));
        });
        var wB = Math.round(dem * bizF * (expPB / expSB)), wT = Math.round(dem * (1 - bizF) * (expPT / expST));
        var boarded = Math.min(ls[capKey], wB + wT);
        var bA = (wB + wT) > 0 ? Math.round(boarded * (wB / (wB + wT))) : 0;
        ls[capKey] -= boarded; ls.directPax += boarded; ls.bizSegPax += bA; ls.tourSegPax += (boarded - bA); ls[cls + 'Pax'] += boarded;
        var rev = boarded * r.fares[cls] * dirPricingMult;
        ls.ticketRev += rev;
        if (cls === 'eco') ls.ecoRev += rev; else ls.premRev += rev;
        ls.ancillaryRev += boarded * (cls === 'eco' ? ancPerPax : ancPerPax * 0.65);
        ls.airportCost += boarded * ((AIRPORT_MAP[r.from].taxPerPax + AIRPORT_MAP[r.to].taxPerPax) * 0.35);
      });
    }, this);

    // 1-Stop Hub Transfer Allocation (with Hub Wave / Bank Synchronization!)
    var uniqueTransferPax = 0;
    var hubTransfers = {};
    var hubCodes = Object.keys(adj).filter(function (c) { return adj[c].length >= 2; }), seenPairs = {};
    hubCodes.forEach(function (hc) {
      var spokes = adj[hc];
      for (var i = 0; i < spokes.length; i++) {
        for (var j = i + 1; j < spokes.length; j++) {
          var sA = spokes[i], sB = spokes[j];
          if (sA.to === sB.to) continue;
          var pk = pairKey(sA.to, sB.to);
          if (seenPairs[pk] || this.findRouteByPair(sA.to, sB.to)) continue;
          var dDist = Geo.haversineKm(AIRPORT_MAP[sA.to].lat, AIRPORT_MAP[sA.to].lon, AIRPORT_MAP[sB.to].lat, AIRPORT_MAP[sB.to].lon);
          var r1 = routeById[sA.routeId], r2 = routeById[sB.routeId], tDist = r1.distKm + r2.distKm;
          if (tDist > dDist * 1.48) continue;
          seenPairs[pk] = true;
          var ls1 = legStats[r1.id], ls2 = legStats[r2.id], base = getBaseDemand(sA.to, sB.to), evM = this.getEventDemandMult(sA.to, sB.to), ref = getReferenceFares(dDist), rivals = this.getRivalsOnPair(sA.to, sB.to);
          var waveSyncMult = areWavesSynced(ls1.waves, ls2.waves) ? 1.28 : 0.90;
          ['eco', 'biz', 'first'].forEach(function (cls) {
            var ck = cls === 'eco' ? 'remEco' : (cls === 'biz' ? 'remBiz' : 'remFirst');
            var bot = Math.min(ls1[ck], ls2[ck]); if (bot <= 0) return;
            var through = Math.round((r1.fares[cls] + r2.fares[cls]) * 0.78);
            var expC = Math.exp(segUtility(through, ref[cls], 'transfer', cls === 'biz' ? -0.85 : -0.58, (ls1.avgComfort + ls2.avgComfort) / 2, rating, Math.min(ls1.otpPct, ls2.otpPct), 0, ancDelta, Math.min(ls1.freq, ls2.freq), 0));
            var expS = expC + Math.exp(-0.45);
            rivals.forEach(function (rv) { expS += Math.exp(segUtility(ref[cls] * rv.priceIndex, ref[cls], 'tour', 0, rv.quality + 0.1, 3.0 + rv.quality * 1.4, 89, 0, 0, rv.freq || 2, 0)); });
            var bd = Math.min(bot, Math.round(base[cls] * evM * 2 * partnerTransferBoost * waveSyncMult * (expC / expS))); if (bd <= 0) return;
            ls1[ck] -= bd; ls2[ck] -= bd; ls1.connectPax += bd; ls2.connectPax += bd; ls1[cls + 'Pax'] += bd; ls2[cls + 'Pax'] += bd;
            uniqueTransferPax += bd;
            hubTransfers[hc] = (hubTransfers[hc] || 0) + bd;
            var w1 = r1.distKm / tDist, w2 = 1 - w1, rvT = bd * through * dirPricingMult;
            ls1.ticketRev += rvT * w1; ls2.ticketRev += rvT * w2;
            if (cls === 'eco') { ls1.ecoRev += rvT * w1; ls2.ecoRev += rvT * w2; } else { ls1.premRev += rvT * w1; ls2.premRev += rvT * w2; }
            var ancAvg = baseAncPerPax * 0.4 + (ls1.avgAncPerPax + ls2.avgAncPerPax) * 0.5;
            ls1.ancillaryRev += bd * ancAvg * 0.75 * w1; ls2.ancillaryRev += bd * ancAvg * 0.75 * w2;
            if (ls1.avgDelayMin > 25 || ls2.avgDelayMin > 25) {
              var comp = bd * Math.min(0.45, Math.max(ls1.avgDelayMin, ls2.avgDelayMin) / 110) * 180;
              ls1.delayCompCost += comp * 0.5; ls2.delayCompCost += comp * 0.5;
            }
          });
        }
      }
    }, this);

    var totFuel = routes.reduce(function (a, r) { return a + legStats[r.id].fuelCost; }, 0);
    var hedgeDelta = 0, hedgedPctSum = 0;
    s.fuelHedges.forEach(function (h) { hedgedPctSum += h.pct; hedgeDelta += (totFuel / Math.max(0.2, s.fuelPrice)) * (h.pct / 100) * (s.fuelPrice - h.lockedPrice); });
    hedgeDelta = Math.round(hedgeDelta);

    var fxDelta = 0;
    routes.forEach(function (r) {
      [AIRPORT_MAP[r.from].currency, AIRPORT_MAP[r.to].currency].forEach(function (cur) {
        if (cur && cur !== 'USD' && s.fxRates[cur] && s.fxPrev[cur]) fxDelta += (legStats[r.id].ticketRev + legStats[r.id].cargoRev) * 0.5 * ((s.fxPrev[cur] / s.fxRates[cur]) - 1);
      });
    });
    fxDelta = Math.round(fxDelta);

    // Daily C-Suite Director Salaries
    var directorCost = 0;
    DIRECTORS.forEach(function (d) {
      if (s.directors && s.directors[d.id]) directorCost += (d.monthlySalary || 0) / 30;
    });

    var autoOpsRounded = Math.round(autoOpsCashAlreadyDeducted);
    var pl = {
      day: s.clock.day, ticketRev: 0, cargoRev: 0, ancillaryRev: 0, ffpRev: 0, hedgeDelta: hedgeDelta, fxDelta: fxDelta,
      fuelCost: 0, airportCost: 0, atcCost: 0, deicingCost: 0, curfewCost: 0, crewMaintCost: Math.round(totalCrewExtra) + autoOpsRounded, amenityCost: 0, delayCompCost: 0, leaseCost: Math.round(totalLeaseDaily), loanCost: 0,
      ffpCost: 0, directorCost: Math.round(directorCost),
      netProfit: 0, totalPax: 0, bizPax: 0, tourPax: 0, transferPax: uniqueTransferPax, totalCap: 0, totalASK: 0, totalRPK: 0,
      otpPct: totalFl > 0 ? Math.round((onTimeFl / totalFl) * 100) : 95,
      macroIndex: Math.round((s.macro.demandIndex || 1.0) * 100) / 100
    };

    var totCargoCap = 0, totCargoCarried = 0;
    routes.forEach(function (r) {
      var ls = legStats[r.id], pax = ls.directPax + ls.connectPax, cap = ls.capEco + ls.capBiz + ls.capFirst;
      var cc = ls.isCargoOnly ? 0 : pax * (ls.avgCaterCost || 5);
      var opCost = ls.fuelCost + ls.airportCost + ls.atcCost + ls.deicingCost + ls.curfewCost + ls.crewCost + ls.maintCost + ls.amenityCost + cc + ls.delayCompCost + ls.leaseAlloc;
      var rev = ls.ticketRev + ls.cargoRev + ls.ancillaryRev;
      var effAnc = baseAncPerPax * 0.45 + (ls.avgAncPerPax || 5);
      var cargoLoadPct = ls.cargoTonCap > 0 ? Math.min(100, Math.round((ls.cargoTonCarried / ls.cargoTonCap) * 100)) : 0;
      var fullRevPot = ls.isCargoOnly
        ? ls.cargoRevMax
        : ((ls.capEco * r.fares.eco + ls.capBiz * r.fares.biz + ls.capFirst * r.fares.first) + ls.cargoRev + cap * effAnc);
      var beLF = fullRevPot > 0 ? Math.min(100, Math.round((opCost / fullRevPot) * 100)) : 0;
      var routeLF = cap > 0 ? Math.min(100, Math.round((pax / cap) * 100)) : cargoLoadPct;

      totCargoCap += ls.cargoTonCap;
      totCargoCarried += ls.cargoTonCarried;

      pl.ticketRev += ls.ticketRev; pl.cargoRev += ls.cargoRev; pl.ancillaryRev += ls.ancillaryRev; pl.fuelCost += ls.fuelCost;
      pl.airportCost += ls.airportCost; pl.atcCost += ls.atcCost; pl.deicingCost += ls.deicingCost; pl.curfewCost += ls.curfewCost;
      pl.crewMaintCost += ls.crewCost + ls.maintCost + cc; pl.amenityCost += ls.amenityCost;
      pl.delayCompCost += ls.delayCompCost + ls.curfewCost; pl.totalPax += pax; pl.bizPax += ls.bizSegPax; pl.tourPax += ls.tourSegPax;
      pl.totalCap += cap; pl.totalASK += cap * r.distKm; pl.totalRPK += pax * r.distKm;

      if (commit) {
        r.lastDayStats = {
          directPax: ls.directPax, connectPax: ls.connectPax, bizSegPax: ls.bizSegPax, tourSegPax: ls.tourSegPax,
          ecoPax: ls.ecoPax, bizPax: ls.bizPax, firstPax: ls.firstPax,
          capacity: cap, loadFactor: routeLF, breakEvenLF: beLF,
          isCargoOnly: ls.isCargoOnly, cargoTonCap: Math.round(ls.cargoTonCap * 10) / 10, cargoTonCarried: Math.round(ls.cargoTonCarried * 10) / 10, cargoLoadPct: cargoLoadPct,
          ecoRev: Math.round(ls.ecoRev), premRev: Math.round(ls.premRev), cargoRev: Math.round(ls.cargoRev), ancillaryRev: Math.round(ls.ancillaryRev), ticketRev: Math.round(ls.ticketRev),
          fuelCost: Math.round(ls.fuelCost), airportCost: Math.round(ls.airportCost), atcCost: Math.round(ls.atcCost), deicingCost: Math.round(ls.deicingCost), curfewCost: Math.round(ls.curfewCost),
          crewCost: Math.round(ls.crewCost),
          maintCost: Math.round(ls.maintCost + cc), amenityCost: Math.round(ls.amenityCost), leaseAlloc: Math.round(ls.leaseAlloc), delayCompCost: Math.round(ls.delayCompCost),
          crewMaintCost: Math.round(ls.crewCost + ls.maintCost + cc),
          avgComfortScore: ls.avgComfortScore || 65,
          profit: Math.round(rev - opCost),
          marketShare: ls.marketDemTotal > 0 ? Math.min(100, Math.round((ls.directPax / ls.marketDemTotal) * 100)) : 0,
          otpPct: ls.otpPct, avgDelayMin: ls.avgDelayMin
        };
      }
    });

    // Frequent Flyer Program (FFP) member growth + Co-Brand Miles Bank revenue & opCost
    if (ffpObj.id !== 'none') {
      var ffpRate = ffpObj.id === 'elite' ? 0.22 : (ffpObj.id === 'silver' ? 0.14 : 0.08);
      var newMembers = Math.round(pl.totalPax * ffpRate);
      var effMembers = (s.ffp.members || 0) + (commit ? newMembers : 0);
      if (commit) s.ffp.members = effMembers;
      pl.ffpRev = Math.round(effMembers * (ffpObj.milesRevPerMember || 0));
      pl.ffpCost = Math.round(ffpObj.dailyOpCost || 0);
    }

    if (commit) {
      for (var li = s.loans.length - 1; li >= 0; li--) {
        var ln = s.loans[li], pay = Math.min(ln.remaining, ln.dailyPayment);
        pl.loanCost += pay; ln.remaining -= pay; ln.daysLeft -= 1;
        if (ln.remaining <= 0 || ln.daysLeft <= 0) s.loans.splice(li, 1);
      }
    }

    pl.ticketRev = Math.round(pl.ticketRev); pl.cargoRev = Math.round(pl.cargoRev); pl.ancillaryRev = Math.round(pl.ancillaryRev);
    pl.ffpRev = Math.round(pl.ffpRev); pl.ffpCost = Math.round(pl.ffpCost); pl.directorCost = Math.round(pl.directorCost);
    pl.fuelCost = Math.round(pl.fuelCost); pl.airportCost = Math.round(pl.airportCost);
    pl.atcCost = Math.round(pl.atcCost); pl.deicingCost = Math.round(pl.deicingCost); pl.curfewCost = Math.round(pl.curfewCost);
    pl.crewMaintCost = Math.round(pl.crewMaintCost); pl.amenityCost = Math.round(pl.amenityCost); pl.delayCompCost = Math.round(pl.delayCompCost);
    pl.leaseCost = Math.round(pl.leaseCost); pl.loanCost = Math.round(pl.loanCost);
    pl.totalCost = pl.fuelCost + pl.airportCost + pl.atcCost + pl.deicingCost + pl.crewMaintCost + pl.amenityCost + pl.delayCompCost + pl.leaseCost + pl.loanCost + pl.ffpCost + pl.directorCost;
    // Cash net avoids double-counting leaseAlloc (leaseCost already deducted at airline level) and curfewCost (already in delayCompCost)
    pl.totalRev = pl.ticketRev + pl.cargoRev + pl.ancillaryRev + pl.ffpRev;
    pl.netProfit = pl.totalRev + pl.hedgeDelta + pl.fxDelta - pl.totalCost;
    pl.avgLF = pl.totalCap > 0 ? Math.round((pl.totalPax / pl.totalCap) * 100) : (totCargoCap > 0 ? Math.min(100, Math.round((totCargoCarried / totCargoCap) * 100)) : 0);

    if (commit) {
      s.lastHubTransfers = hubTransfers;
      s.airline.cash += pl.netProfit + autoOpsRounded;
      s.airline.otpPct = pl.otpPct; s.totalPaxAllTime += pl.totalPax; s.lastPL = pl;
      if (s.airline.repModifier) s.airline.repModifier = Math.abs(s.airline.repModifier) < 0.005 ? 0 : s.airline.repModifier * 0.985;
      s.history.push({
        day: s.clock.day, rev: pl.totalRev, cost: pl.totalCost, profit: pl.netProfit,
        cash: s.airline.cash, pax: pl.totalPax, bizPax: pl.bizPax, tourPax: pl.tourPax, transferPax: pl.transferPax,
        avgLF: pl.avgLF, otpPct: pl.otpPct, fuelPrice: s.fuelPrice, macroIndex: pl.macroIndex
      });
      if (s.history.length > 90) s.history.shift();

      // OEM Aircraft Orderbook Delivery Processing
      for (var oi = s.aircraftOrders.length - 1; oi >= 0; oi--) {
        var ord = s.aircraftOrders[oi];
        ord.daysLeft -= 1;
        if (ord.daysLeft <= 0) {
          s.aircraftOrders.splice(oi, 1);
          var ordTp = AIRCRAFT_MAP[ord.typeId];
          if (!ordTp) continue;
          var bal = Math.max(0, Math.round(ord.balanceDue || 0));
          var cashAvail = Math.max(0, s.airline.cash);
          var shortfall = Math.max(0, bal - cashAvail);
          if (shortfall > 0) this.takeLoan(shortfall, 180, true);
          s.airline.cash -= bal;
          var delRegs = [];
          for (var qi = 0; qi < (ord.qty || 1); qi++) {
            var newAc = {
              id: this.nextId('ac'), reg: randomReg(s.airline.iata), typeId: ordTp.id,
              engineId: ord.engineId || defaultEngineIdForType(ordTp),
              ownership: 'owned', purchasePrice: ord.unitPrice || ordTp.listPrice, leaseMonthly: 0, wetWeekly: 0, wetDaysLeft: 0,
              baseCode: s.airline.hubCode, ageYears: 0, condition: 100, flightHours: 0,
              fhSinceA: 0, fhSinceC: 0, groundedDays: 0,
              cabin: distanceTemplate(ordTp, 'medium'), configured: false, assignments: [],
              lastDutyHours: 0, lastCrewMode: 'ok', lastDelayMin: 0, weeklyMaintDay: Math.floor(Math.random() * 7)
            };
            s.fleet.push(newAc);
            delRegs.push(newAc.reg);
          }
          s.newsLog.unshift({
            day: s.clock.day,
            tr: 'Fabrika teslimatı: ' + (ord.qty || 1) + '× ' + ordTp.name + ' (' + delRegs.join(', ') + ') filoya katıldı!' + (shortfall > 0 ? ' (Kalan bakiye banka kredisiyle finanse edildi)' : ''),
            en: 'OEM delivery: ' + (ord.qty || 1) + '× ' + ordTp.name + ' (' + delRegs.join(', ') + ') joined your fleet!' + (shortfall > 0 ? ' (Shortfall financed via bank loan)' : '')
          });
          if (s.newsLog.length > 40) s.newsLog.length = 40;
        }
      }

      this.updateCreditRating(); this.computeAirlineRating();

      // Macroeconomic cycle drift (mean-reverting aviation business cycle)
      s.macro.oilMomentum = (s.macro.oilMomentum || 0) * 0.85 + (Math.random() - 0.5) * 0.012;
      s.macro.demandIndex = Math.max(0.86, Math.min(1.16, (s.macro.demandIndex || 1.0) + (Math.random() - 0.5) * 0.014 + (1.0 - (s.macro.demandIndex || 1.0)) * 0.035));
      s.macro.phase = s.macro.demandIndex >= 1.06 ? 'boom' : (s.macro.demandIndex <= 0.94 ? 'soft' : 'steady');

      for (var wi = s.fleet.length - 1; wi >= 0; wi--) {
        if (s.fleet[wi].ownership === 'wet' && s.fleet[wi].wetDaysLeft <= 0) {
          var exp = s.fleet.splice(wi, 1)[0];
          s.newsLog.unshift({ day: s.clock.day, tr: exp.reg + ' (Wet Lease) sona erdi.', en: exp.reg + ' (Wet Lease) expired.' });
        }
      }
      for (var hi = s.fuelHedges.length - 1; hi >= 0; hi--) { s.fuelHedges[hi].daysLeft -= 1; if (s.fuelHedges[hi].daysLeft <= 0) s.fuelHedges.splice(hi, 1); }

      s.fxPrev = JSON.parse(JSON.stringify(s.fxRates));
      CURRENCIES.forEach(function (c) {
        s.fxRates[c.code] = Math.max(c.base * 0.65, Math.min(c.base * 1.45, Math.round((s.fxRates[c.code] * (1 + (Math.random() - 0.5) * c.vol) + (c.base - s.fxRates[c.code]) * 0.06) * 1000) / 1000));
      });

      for (var ei = s.activeEvents.length - 1; ei >= 0; ei--) { s.activeEvents[ei].daysLeft -= 1; if (s.activeEvents[ei].daysLeft <= 0) s.activeEvents.splice(ei, 1); }
      s.baseFuelPrice = Math.max(0.56, Math.min(1.22, s.baseFuelPrice + (Math.random() - 0.5) * 0.032 + (0.82 - s.baseFuelPrice) * 0.04));
      var fM = 1.0; s.activeEvents.forEach(function (e) { fM *= (e.fuelMult || 1.0); });
      s.fuelPrice = Math.round(s.baseFuelPrice * fM * 100) / 100;

      if (s.airline.automation.autoHedge && s.fuelPrice < 0.72 && hedgedPctSum < 40) this.addFuelHedge(35, 12);
      if (s.airline.automation.autoPricing) {
        routes.forEach(function (r) {
          if (r.lastDayStats && r.lastDayStats.isCargoOnly) return;
          var ref = getReferenceFares(r.distKm);
          if (r.lastDayStats.loadFactor > 94) { r.fares.eco = Math.min(Math.round(ref.eco * 1.35), r.fares.eco + 6); r.fares.biz = Math.min(Math.round(ref.biz * 1.45), r.fares.biz + 14); }
          else if (r.lastDayStats.loadFactor < 52 && r.lastDayStats.capacity > 0) r.fares.eco = Math.max(Math.round(ref.eco * 0.70), r.fares.eco - 6);
        });
      }

      if (s.clock.day % 2 === 0) {
        var wO = ['clear', 'clear', 'clear', 'wind', 'rain', 'fog', 'storm', 'snow'];
        ['EU', 'AS', 'NA', 'SA', 'AF', 'OC'].forEach(function (reg) { if (Math.random() < 0.25) s.regionWeather[reg] = wO[Math.floor(Math.random() * (reg === 'AF' || reg === 'OC' ? 5 : wO.length))]; });
      }
      if (Math.random() < 0.08 && s.activeEvents.length < 3) {
        var ev = LOCAL_EVENTS[Math.floor(Math.random() * LOCAL_EVENTS.length)];
        s.activeEvents.push({ id: this.nextId('ev'), region: ev.region, fuelMult: 1.0, demandMult: ev.mult, delayBoost: 0, daysLeft: ev.days, tr: ev.tr, en: ev.en });
        s.newsLog.unshift({ day: s.clock.day, tr: ev.tr, en: ev.en }); if (s.newsLog.length > 40) s.newsLog.pop();
      }
      if (s.clock.day - s.lastUsedRefreshDay >= 7 && !opts.skipWeeklyRivals) { this.refreshUsedMarket(); this.tickRivalsAI(false); }
      this.checkMilestones();
      s.crisisCooldown = Math.max(0, (s.crisisCooldown || 0) - 1);
      if (!s.activeCrisis && s.routes.length > 0 && s.crisisCooldown === 0 && Math.random() < 0.055) {
        s.activeCrisis = JSON.parse(JSON.stringify(CRISES[Math.floor(Math.random() * CRISES.length)]));
        s.crisisCooldown = 18;
      }
    }
    return { pl: pl, legStats: legStats };
  };

  // Deep Autonomous Multi-Airline Market-Clearing Simulation (up to 100 carriers)
  Sim.prototype.tickRivalsAI = function (isDailyDeep) {
    var s = this.state, self = this;
    if (!s.rivals || !s.rivals.length) return [];
    var newsAdded = 0, eventsOut = [];
    var dow = (s.clock.day - 1) % 7;
    var dowFactor = [1.04, 1.00, 0.96, 1.04, 1.18, 1.12, 1.08][dow];
    var playerPairMap = {};
    (s.routes || []).forEach(function (pr) { playerPairMap[pairKey(pr.from, pr.to)] = true; });

    s.rivals.forEach(function (rv) {
      if (rv.bankrupt || !AIRPORT_MAP[rv.hub]) return;
      if (!isDailyDeep) {
        Object.keys(rv.priceWars || {}).forEach(function (pk) {
          rv.priceWars[pk].daysLeft -= 7;
          if (rv.priceWars[pk].daysLeft <= 0) delete rv.priceWars[pk];
        });
      }

      var costMult = rv.strategy === 'ulcc' ? 0.80 : (rv.strategy === 'hub_connector' ? 0.94 : 1.0);
      var yieldMult = rv.strategy === 'hub_connector' ? 1.14 : (rv.strategy === 'flag' ? 1.08 : 0.94);
      var dRevSum = 0, dCostSum = 0, dPaxSum = 0, lfSum = 0, rtCount = 0;

      for (var i = rv.routes.length - 1; i >= 0; i--) {
        var rt = rv.routes[i], pk = pairKey(rt.from, rt.to);
        var a = AIRPORT_MAP[rt.from], b = AIRPORT_MAP[rt.to];
        if (!a || !b) { rv.routes.splice(i, 1); continue; }
        var base = getBaseDemand(rt.from, rt.to), ref = getReferenceFares(base.distKm);
        var evM = self.getEventDemandMult(rt.from, rt.to) * (isDailyDeep ? dowFactor : 1.0);
        var shared = self.rivalPairIndex && self.rivalPairIndex[pk];
        var playerOn = !!playerPairMap[pk];
        var totalExp = Math.exp(-0.4) + (playerOn ? Math.exp(0.15) : 0);
        var myExp = 1.0;
        if (shared) {
          for (var si = 0; si < shared.length; si++) {
            var svObj = shared[si].rv, sRt = shared[si].rt;
            var pwS = svObj.priceWars && svObj.priceWars[pk];
            var pIdx = pwS ? svObj.priceIndex * (1 - pwS.discount) : svObj.priceIndex;
            var u = Math.max(-3, Math.min(3, -2.4 * (pIdx - 1.0) + (svObj.quality - 0.72) * 2.0 + Math.log(1 + (sRt.freq || 1)) * 0.35));
            var eU = Math.exp(u);
            totalExp += eU;
            if (svObj.id === rv.id) myExp = eU;
          }
        }
        var share = Math.min(0.76, myExp / Math.max(0.5, totalExp));
        var seatCap = 180 * rt.freq * 2;
        var dailyPax = Math.min(seatCap, Math.round(base.total * 2 * evM * share * (rv.strategy === 'ulcc' ? 1.18 : 1.0)));
        var lf = seatCap > 0 ? Math.min(100, Math.round((dailyPax / seatCap) * 100)) : 0;
        var pw = rv.priceWars && rv.priceWars[pk];
        var effPrice = rv.priceIndex * (pw ? (1 - pw.discount) : 1.0);
        var dailyRev = dailyPax * ref.eco * effPrice * yieldMult;
        var legHR = (base.distKm / 835) + 0.42;
        var fuelCR = (base.distKm * 2 * 3.25 + 1700) * s.fuelPrice * rt.freq;
        var opsCR = (legHR * 2 * 1850 + (a.landingFee + a.slotFee + b.landingFee + b.slotFee) * 1.05 + base.distKm * 1.25) * rt.freq + dailyPax * ((a.taxPerPax + b.taxPerPax) * 0.35 + 8);
        var leaseCR = Math.min(1, (legHR * 2 * rt.freq) / 14) * 15500;
        var dailyCost = (fuelCR + opsCR + leaseCR) * costMult;

        dRevSum += dailyRev; dCostSum += dailyCost; dPaxSum += dailyPax; lfSum += lf; rtCount += 1;
        if (!isDailyDeep) {
          var rtWkProfit = Math.round((dailyRev - dailyCost) * 7);
          rt.weeklyProfit = rtWkProfit;
          var totRvFreq = rv.routes.reduce(function (acc, x) { return acc + (x.freq || 1); }, 0);
          if (rtWkProfit > 220000 && rt.freq < 3 && totRvFreq < (rv.fleetCount || 6) * 2.2 && base.distKm < 8000 && Math.random() < 0.14) rt.freq += 1;
          if (rtWkProfit < -25000) {
            rv.lossStreaks[pk] = (rv.lossStreaks[pk] || 0) + 1;
            if (rv.lossStreaks[pk] >= 2 && rv.routes.length > 3) {
              rv.routes.splice(i, 1);
              delete rv.lossStreaks[pk];
              if (newsAdded < 3) {
                var e1 = { day: s.clock.day, tr: rv.name + ', zarar eden ' + rt.from + '↔' + rt.to + ' hattını terk etti.', en: rv.name + ' exited unprofitable ' + rt.from + '↔' + rt.to + '.' };
                s.newsLog.unshift(e1); eventsOut.push(e1); newsAdded += 1;
              }
            }
          } else { rv.lossStreaks[pk] = 0; }
        }
      }

      if (isDailyDeep) {
        rv._dRev = (rv._dRev || 0) + dRevSum;
        rv._dCost = (rv._dCost || 0) + dCostSum;
        rv._dPax = (rv._dPax || 0) + dPaxSum;
        rv._dDays = (rv._dDays || 0) + 1;
        rv.avgLF = rtCount ? Math.round(lfSum / rtCount) : 0;
        return;
      }

      var fixedWeekly = (rv.fleetCount || 6) * 28000;
      if (rv._dDays > 0) {
        var wkScale = 7 / rv._dDays;
        var scRev = rv._dRev * wkScale;
        var scCost = rv._dCost * wkScale + fixedWeekly;
        rv.weeklyRev = Math.round(scRev);
        rv.weeklyCost = Math.round(scCost);
        rv.weeklyProfit = Math.round(scRev - scCost);
        rv.totalPaxWeek = Math.round(rv._dPax * wkScale);
        rv._dRev = 0; rv._dCost = 0; rv._dPax = 0; rv._dDays = 0;
      } else {
        rv.weeklyRev = Math.round(dRevSum * 7);
        rv.weeklyCost = Math.round(dCostSum * 7 + fixedWeekly);
        rv.weeklyProfit = Math.round(dRevSum * 7 - (dCostSum * 7 + fixedWeekly));
        rv.totalPaxWeek = Math.round(dPaxSum * 7);
      }
      rv.avgLF = rtCount ? Math.round(lfSum / rtCount) : 0;
      rv.cash += rv.weeklyProfit;

      // Dynamic Rival Bankruptcy Check
      if (!rv.bankrupt && rv.cash < -12000000) {
        rv.bankruptStreak = (rv.bankruptStreak || 0) + 1;
        if (rv.bankruptStreak >= 3) {
          rv.bankrupt = true;
          if (s.partnerships && s.partnerships[rv.id]) delete s.partnerships[rv.id];
          rv.routes = [];
          rv.priceWars = {};
          rv.weeklyProfit = 0;
          rv.weeklyRev = 0;
          rv.weeklyCost = 0;
          rv.totalPaxWeek = 0;
          rv.avgLF = 0;
          rv.fleetCount = 0;
          var usedPool = AIRCRAFT_TYPES.filter(function (t) { return !t.isFreighter; });
          for (var bi = 0; bi < 2; bi++) {
            var uType = usedPool[Math.floor(Math.random() * usedPool.length)];
            var uAge = Math.round((3 + Math.random() * 10) * 10) / 10;
            var uEngOpts = getEnginesForType(uType);
            var uEngId = uEngOpts.length ? uEngOpts[0].id : 'std';
            s.usedMarket.unshift({
              id: self.nextId('used'),
              typeId: uType.id,
              engineId: uEngId,
              ageYears: uAge,
              condition: Math.round(Math.max(55, 88 - uAge * 1.8)),
              flightHours: Math.round(uAge * 2900),
              price: Math.round((uType.listPrice * Math.max(0.20, (0.72 - uAge * 0.036) * 0.78)) / 50000) * 50000,
              cabin: cabinPreset(uType, 'hybrid'),
              fromBankrupt: rv.name
            });
          }
          if (s.usedMarket.length > 22) s.usedMarket.length = 22;
          var eBk = {
            day: s.clock.day,
            tr: rv.name + ' iflas etti! Hub slotları serbest kaldı ve 2 uçağı indirimle 2. El pazarına düştü.',
            en: rv.name + ' declared bankruptcy! Hub slots freed and 2 discounted aircraft entered the used market.'
          };
          s.newsLog.unshift(eBk);
          eventsOut.push(eBk);
          return;
        }
      } else {
        rv.bankruptStreak = 0;
      }

      // Dynamic fare elasticity
      if (rv.avgLF > 86 && rv.priceIndex < 1.24) rv.priceIndex = Math.round((rv.priceIndex + 0.01) * 100) / 100;
      else if (rv.avgLF < 54 && rv.priceIndex > 0.72) rv.priceIndex = Math.round((rv.priceIndex - 0.01) * 100) / 100;

      if (rv.cash > 16000000 && rv.fleetCount < 90 && Math.random() < 0.35) {
        rv.fleetCount += 1; rv.cash -= 4500000;
      }

      var maxCap = Math.max(24, rv.targetRoutes || 24);
      if (rv.routes.length < Math.min(maxCap + 6, Math.round(rv.fleetCount * 1.4)) && Math.random() < 0.28) {
        var candidates = TOP_HUBS.slice(0, 80).filter(function (ap) {
          if (ap.code === rv.hub) return false;
          var pk = pairKey(rv.hub, ap.code);
          if (rv.routes.some(function (x) { return pairKey(x.from, x.to) === pk; })) return false;
          var d = Geo.haversineKm(AIRPORT_MAP[rv.hub].lat, AIRPORT_MAP[rv.hub].lon, ap.lat, ap.lon);
          if (rv.strategy === 'ulcc' || rv.strategy === 'regional') return d < 3200 && d > 250;
          return d > 400 && d < 10500;
        });
        if (candidates.length) {
          var dest = candidates[Math.floor(Math.random() * Math.min(14, candidates.length))];
          rv.routes.push({ from: rv.hub, to: dest.code, freq: 1, weeklyProfit: 0 });
          if (newsAdded < 3) {
            var e2 = { day: s.clock.day, tr: rv.name + ' yeni ' + rv.hub + '↔' + dest.code + ' hattını açtı!', en: rv.name + ' launched new ' + rv.hub + '↔' + dest.code + ' route.' };
            s.newsLog.unshift(e2); eventsOut.push(e2); newsAdded += 1;
          }
        }
      }

      s.routes.forEach(function (pr) {
        var pk = pairKey(pr.from, pr.to);
        if (rv.routes.some(function (x) { return pairKey(x.from, x.to) === pk; }) && !rv.priceWars[pk] && Math.random() < 0.08) {
          var disc = 0.14 + Math.round(Math.random() * 8) / 100;
          rv.priceWars[pk] = { discount: disc, daysLeft: 21 };
          if (newsAdded < 3) {
            var e3 = { day: s.clock.day, tr: rv.name + ', ' + pr.from + '↔' + pr.to + ' hattında %' + Math.round(disc * 100) + ' fiyat savaşı başlattı!', en: rv.name + ' started a -' + Math.round(disc * 100) + '% price war on ' + pr.from + '↔' + pr.to + '.' };
            s.newsLog.unshift(e3); eventsOut.push(e3); newsAdded += 1;
          }
        }
      });
    });

    if (!isDailyDeep) this.rebuildRivalIndex();
    if (s.newsLog.length > 40) s.newsLog.length = 40;
    return eventsOut;
  };

  // Unified Real-Physics Profitability Range & Cost Breakdown (powers Route Planner Chart, Opportunity Scanner & Cabin Preview!)
  Sim.prototype.estimateRouteProfitRange = function (fromCode, toCode, typeId, freq, customCabin, engineId) {
    var a = AIRPORT_MAP[fromCode], b = AIRPORT_MAP[toCode];
    if (!a || !b || fromCode === toCode) return null;
    var distKm = Math.round(Geo.haversineKm(a.lat, a.lon, b.lat, b.lon));
    var base = getBaseDemand(fromCode, toCode), ref = getReferenceFares(distKm), rivals = this.getRivalsOnPair(fromCode, toCode);
    var tp = AIRCRAFT_MAP[typeId || 'a320neo'] || AIRCRAFT_MAP.a320neo || AIRCRAFT_TYPES[0];
    var eng = getEngineSpec(tp, engineId);
    var sc = sizeCategory(tp);
    var f = freq || 1;
    var cab = customCabin ? normalizeCabin(customCabin, tp) : distanceTemplate(tp, getDistanceTier(distKm));
    var evCab = evaluateCabinSpec(tp, cab, distKm);
    var capEco = cab.eco * f * 2, capBiz = cab.biz * f * 2, capFirst = cab.first * f * 2;
    var capTot = capEco + capBiz + capFirst;
    var s = this.state, rating = s.airline.rating || 3.4;

    var legH = (distKm / tp.speedKmh) + 0.42;
    var fuelCost = (distKm * 2 * tp.fuelBurnPerKm + 2 * (tp.climbFuelL || 600)) * evCab.fuelWeightMult * (eng.fuelMult || 1.0) * s.fuelPrice * f;
    var sizeMult = sc === 'wide' ? 1.75 : (sc === 'narrow' ? 1.0 : 0.65);
    var gateA = this.getStationGateMode(fromCode), gateB = this.getStationGateMode(toCode);
    var routeGateMode = (gateA === 'remote' || gateB === 'remote') ? 'remote' : 'contact';
    var opsCh = computeSectorOpsCharges(a, b, distKm, tp, f, this, gateA, gateB);
    var apBase = ((a.landingFee + a.slotFee) * opsCh.feeModA + (b.landingFee + b.slotFee) * opsCh.feeModB) * sizeMult * f;
    var crewCost = legH * 2 * f * tp.crewPerFh;
    var maintCost = legH * 2 * f * tp.maintPerFh * (eng.maintMult || 1.0);
    var hShare = Math.min(1, (roundTripHours(distKm, tp, cab, 'standard', routeGateMode) * f) / 14);
    var leaseAlloc = (tp.monthlyLease / 30) * hShare;
    var amenityCost = tp.isFreighter ? 0 : (evCab.dailyAmenityCost * hShare);

    var tonCap = (tp.cargoTon || 3.0) * 2 * f;
    var cargoLoad = 0.7, cargoRev = 0, cargoRevMax = 0;
    if (tp.isFreighter) {
      var fTrade = Math.min(1.85, Math.pow(a.gdp * b.gdp, 0.55));
      var cargoMacro = 0.72 + 0.28 * ((s.macro && s.macro.demandIndex) || 1.0);
      var baseCargoPool = getBaseCargoDemandTon(fromCode, toCode) * cargoMacro * (1 / (1 + rivals.length * 0.28));
      var maxUtil = Math.min(0.92, Math.max(0.45, 0.42 + fTrade * 0.28 + (rivals.length === 0 ? 0.06 : -Math.min(0.10, rivals.length * 0.02))));
      cargoLoad = Math.min(maxUtil, baseCargoPool / Math.max(1, tonCap));
      var freightYield = (0.26 + distKm * 0.00034) * (0.62 + fTrade * 0.22) * cargoMacro;
      cargoRev = Math.round(tonCap * 1000 * cargoLoad * freightYield);
      cargoRevMax = Math.round(tonCap * 1000 * freightYield);
    } else {
      var tradeF = Math.min(1.8, Math.pow(a.gdp * b.gdp, 0.55));
      cargoLoad = Math.min(1.0, 0.42 + tradeF * 0.34);
      var bellyYield = (0.28 + distKm * 0.00048) * ((s.macro && s.macro.demandIndex) || 1.0);
      cargoRev = Math.round(tonCap * 1000 * cargoLoad * bellyYield);
      cargoRevMax = Math.round(tonCap * 1000 * bellyYield);
    }

    var ancPer = tp.isFreighter ? 0 : (getAncPerPax(s.airline.ancillary) * 0.45 + evCab.ancillaryPerPax);
    var fullRevPot = tp.isFreighter
      ? cargoRevMax
      : (capEco * ref.eco + capBiz * ref.biz + capFirst * ref.first + cargoRev + capTot * ancPer);
    var effCabComfort = Math.max(0.68, Math.min(1.28, evCab.comfortMult + opsCh.remoteComfortDelta));
    var cabDemBoost = Math.max(0.75, Math.min(1.25, effCabComfort * (1 + evCab.bizBonus * 0.15)));
    var launchCost = this.getRouteLaunchCost(fromCode, toCode);

    function calc(demMult, priceMult) {
      if (tp.isFreighter) {
        var fRev = Math.round(cargoRev * (0.75 + 0.25 * demMult) * priceMult);
        var fApCost = Math.round(apBase);
        var fCost = fuelCost + fApCost + opsCh.atcCost + opsCh.deicingCost + crewCost + maintCost + leaseAlloc;
        var fLf = Math.min(100, Math.round(cargoLoad * (0.78 + 0.22 * demMult) * 100));
        return {
          ecoRev: 0, premRev: 0, cargoRev: fRev, ancRev: 0,
          fuelCost: Math.round(fuelCost), airportCost: fApCost, atcCost: opsCh.atcCost, deicingCost: opsCh.deicingCost, curfewCost: 0,
          crewCost: Math.round(crewCost),
          maintCost: Math.round(maintCost), amenityCost: 0, leaseAlloc: Math.round(leaseAlloc), delayCompCost: 0,
          profit: Math.round(fRev - fCost),
          pax: 0,
          cargoTonCarried: Math.round(tonCap * (fLf / 100) * 10) / 10,
          lf: fLf,
          breakEvenLF: cargoRevMax > 0 ? Math.min(100, Math.round((fCost / cargoRevMax) * 100)) : 0
        };
      }
      var sh = rivals.length === 0 ? 0.65 : (1 / (1 + rivals.length * 0.90));
      var eP = Math.min(capEco, Math.round(base.eco * 2 * demMult * sh * Math.max(0.82, effCabComfort)));
      var bP = Math.min(capBiz, Math.round(base.biz * 2 * demMult * sh * (0.85 + rating * 0.08) * cabDemBoost));
      var fP = Math.min(capFirst, Math.round(base.first * 2 * demMult * sh * (0.80 + rating * 0.1) * cabDemBoost));
      var totP = eP + bP + fP;
      var ecoRev = Math.round(eP * ref.eco * priceMult);
      var premRev = Math.round((bP * ref.biz + fP * ref.first) * priceMult);
      var cRev = Math.round(cargoRev * demMult);
      var ancRev = Math.round(totP * ancPer);
      var tax = totP * ((a.taxPerPax + b.taxPerPax) * 0.35);
      var apCost = Math.round(apBase + tax);
      var cater = Math.round(totP * evCab.caterCostPerPax);
      var cost = fuelCost + apCost + opsCh.atcCost + opsCh.deicingCost + crewCost + maintCost + cater + amenityCost + leaseAlloc;
      return {
        ecoRev: ecoRev, premRev: premRev, cargoRev: cRev, ancRev: ancRev,
        fuelCost: Math.round(fuelCost), airportCost: apCost, atcCost: opsCh.atcCost, deicingCost: opsCh.deicingCost, curfewCost: 0,
        crewCost: Math.round(crewCost),
        maintCost: Math.round(maintCost + cater), amenityCost: Math.round(amenityCost), leaseAlloc: Math.round(leaseAlloc), delayCompCost: 0,
        profit: Math.round(ecoRev + premRev + cRev + ancRev - cost),
        pax: totP,
        lf: capTot > 0 ? Math.min(100, Math.round((totP / capTot) * 100)) : 0,
        breakEvenLF: fullRevPot > 0 ? Math.min(100, Math.round((cost / fullRevPot) * 100)) : 0
      };
    }

    var pess = calc(0.68, 0.88), exp = calc(1.0, 1.0), opt = calc(1.38, 1.12);
    return {
      distKm: distKm, baseDemand: { eco: base.eco * 2, biz: base.biz * 2, first: base.first * 2, total: base.total * 2 },
      refFares: ref, rivals: rivals, cabinEval: evCab, engine: eng,
      isCargo: !!tp.isFreighter, cargoTon: tp.cargoTon || 0, cargoDemandTon: getBaseCargoDemandTon(fromCode, toCode),
      launchCost: launchCost, gateA: gateA, gateB: gateB, opsCharges: opsCh,
      pessimistic: pess.profit, expected: exp.profit, optimistic: opt.profit,
      breakdown: exp,
      fitsRange: distKm <= tp.rangeKm, fitsRunway: Math.min(a.runwayM, b.runwayM) >= tp.minRunwayM
    };
  };

  Sim.prototype.scanOpportunities = function (opts) {
    var s = this.state;
    if (!s) return [];
    opts = opts || {};
    var scope = opts.scope || 'hub';
    var limit = Math.max(1, Math.min(50, opts.limit || 15));
    var isCargoScope = scope === 'cargo';

    // Determine origin stations
    var origins = [s.airline.hubCode];
    if (scope === 'all' || scope === 'cargo') {
      var stSet = {};
      stSet[s.airline.hubCode] = true;
      (s.routes || []).forEach(function (r) {
        if (!stSet[r.from]) { stSet[r.from] = true; origins.push(r.from); }
        if (!stSet[r.to]) { stSet[r.to] = true; origins.push(r.to); }
      });
      if (origins.length > 10) origins = origins.slice(0, 10);
    }

    // Build deduplicated candidate aircraft pool from player's fleet (or baseline A320neo / B738F)
    var pool = [], seenCand = {};
    (s.fleet || []).forEach(function (ac) {
      var tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) return;
      if (isCargoScope && !tp.isFreighter) return;
      if (!isCargoScope && tp.isFreighter) return;
      var engId = ac.engineId || defaultEngineIdForType(tp);
      var k = tp.id + '|' + engId;
      if (!seenCand[k]) { seenCand[k] = true; pool.push({ tp: tp, engineId: engId }); }
    });
    if (!pool.length) {
      var fbId = isCargoScope ? 'b738f' : 'a320neo';
      var fbTp = AIRCRAFT_MAP[fbId] || AIRCRAFT_MAP.a320neo || AIRCRAFT_TYPES[0];
      pool.push({ tp: fbTp, engineId: defaultEngineIdForType(fbTp) });
    }

    var targets = (TOP_HUBS.length ? TOP_HUBS : AIRPORTS).slice(0, 110);
    var seenPairs = {}, results = [], self = this;

    for (var oi = 0; oi < origins.length; oi++) {
      var fromCode = origins[oi], fromAp = AIRPORT_MAP[fromCode];
      if (!fromAp) continue;
      for (var ti = 0; ti < targets.length; ti++) {
        var toAp = targets[ti], toCode = toAp.code;
        if (toCode === fromCode) continue;
        var pk = pairKey(fromCode, toCode);
        if (seenPairs[pk] || self.findRouteByPair(fromCode, toCode)) continue;
        seenPairs[pk] = true;

        var distKm = Math.round(Geo.haversineKm(fromAp.lat, fromAp.lon, toAp.lat, toAp.lon));
        var minRw = Math.min(fromAp.runwayM, toAp.runwayM);

        var bestEst = null, bestTp = null;
        var routePairObj = { from: fromCode, to: toCode, distKm: distKm };
        var rGh = self.getRouteGroundTier(routePairObj);
        var rGm = self.getRouteGateMode(routePairObj);
        for (var pi = 0; pi < pool.length; pi++) {
          var cand = pool[pi], tp = cand.tp;
          if (distKm > tp.rangeKm || minRw < tp.minRunwayM) continue;
          var candCab = distanceTemplate(tp, getDistanceTier(distKm));
          var oneH = roundTripHours(distKm, tp, candCab, rGh, rGm);
          var candFreq = oneH > MAX_DAILY_H ? 0.5 : 1;
          var candLim = candFreq < 1 ? MAX_DAILY_H_ULH : MAX_DAILY_H;
          if (oneH * candFreq > candLim) continue;
          var est = self.estimateRouteProfitRange(fromCode, toCode, tp.id, candFreq, null, cand.engineId);
          if (!est) continue;
          if (!bestEst || est.expected > bestEst.expected) {
            bestEst = est;
            bestTp = tp;
          }
        }
        if (!bestEst || !bestTp) continue;

        var cargoTonDemand = bestTp.isFreighter ? Math.round(getBaseCargoDemandTon(fromCode, toCode) * 10) / 10 : 0;
        results.push({
          from: fromCode,
          to: toCode,
          fromCity: fromAp.city,
          toCity: toAp.city,
          distKm: bestEst.distKm,
          demand: bestTp.isFreighter ? cargoTonDemand : bestEst.baseDemand.total,
          paxDemand: bestEst.baseDemand.total,
          cargoDemandTon: cargoTonDemand,
          rivalsCount: bestEst.rivals.length,
          expected: bestEst.expected,
          pessimistic: bestEst.pessimistic,
          optimistic: bestEst.optimistic,
          breakEvenLF: bestEst.breakdown.breakEvenLF,
          launchCost: bestEst.launchCost ? bestEst.launchCost.total : 0,
          bestTypeId: bestTp.id,
          bestTypeName: bestTp.name,
          isCargo: !!bestTp.isFreighter
        });
      }
    }

    results.sort(function (a, b) { return b.expected - a.expected; });
    return results.slice(0, limit);
  };

  Sim.prototype.previewRoute = function (fromCode, toCode, customFares) {
    var r = this.estimateRouteProfitRange(fromCode, toCode, 'a320neo', 1);
    if (!r) return null;
    var f = customFares || r.refFares;
    var prEco = Math.max(0.2, (f.eco || r.refFares.eco) / Math.max(1, r.refFares.eco));
    var prBiz = Math.max(0.2, (f.biz || r.refFares.biz) / Math.max(1, r.refFares.biz));
    var prFir = Math.max(0.2, (f.first || r.refFares.first) / Math.max(1, r.refFares.first));
    var mEco = Math.max(0.06, Math.min(1.6, 1 / Math.pow(prEco, 2.2)));
    var mBiz = Math.max(0.06, Math.min(1.6, 1 / Math.pow(prBiz, 1.85)));
    var mFir = Math.max(0.06, Math.min(1.6, 1 / Math.pow(prFir, 1.65)));
    var sh = r.rivals.length === 0 ? 0.65 : (1 / (1 + r.rivals.length * 0.90));
    var eco = Math.round(r.baseDemand.eco * sh * mEco);
    var biz = Math.round(r.baseDemand.biz * sh * mBiz);
    var fir = Math.round(r.baseDemand.first * sh * mFir);
    var existing = this.findRouteByPair(fromCode, toCode);
    if (existing) {
      var cap = this.getRouteCapacity(existing.id);
      if (cap && cap.total > 0) {
        eco = Math.min(cap.eco, eco);
        biz = Math.min(cap.biz, biz);
        fir = Math.min(cap.first, fir);
      }
    }
    return { distKm: r.distKm, baseDemand: r.baseDemand, refFares: r.refFares, rivals: r.rivals, estPax: { eco: eco, biz: biz, first: fir, total: eco + biz + fir }, estRev: eco * f.eco + biz * f.biz + fir * f.first };
  };

  Sim.prototype.diagnoseRoute = function (r) {
    var st = r.lastDayStats || {}, tags = [];
    if (!st.capacity && !st.cargoTonCap) return tags;
    var tot = (st.fuelCost || 0) + (st.airportCost || 0) + (st.crewMaintCost || 0) + (st.delayCompCost || 0);
    if (tot > 0 && (st.fuelCost / tot) > 0.44) tags.push('diagFuel');
    if (tot > 0 && (st.airportCost / tot) > 0.25) tags.push('diagAirport');
    if ((st.loadFactor || 0) < 55) tags.push('diagLowLF');
    if ((st.curfewCost || 0) > 0) tags.push('diagCurfew');
    if ((st.delayCompCost || 0) > 1500 || (st.otpPct || 100) < 80) tags.push('diagDelay');
    if (this.getRivalsOnPair(r.from, r.to).some(function (x) { return !!x.priceWar; })) tags.push('diagPriceWar');
    return tags;
  };

  Sim.prototype.computeAlerts = function () {
    var s = this.state, alerts = [], self = this;
    if (!s) return alerts;
    s.fleet.forEach(function (ac) {
      var idle = Math.round((24 - self.getAircraftUsedHours(ac)) * 7);
      if (idle >= 28 && s.routes.length > 0) alerts.push({ kind: 'info', tab: 'fleet', key: 'alertIdleAc', params: { reg: ac.reg, h: idle } });
      if (ac.ownership === 'wet' && ac.wetDaysLeft <= 14) alerts.push({ kind: 'warn', tab: 'fleet', key: 'alertWetExp', params: { reg: ac.reg, d: ac.wetDaysLeft } });
    });
    s.routes.forEach(function (r) {
      self.getRivalsOnPair(r.from, r.to).forEach(function (x) {
        if (x.priceWar) alerts.push({ kind: 'warn', tab: 'routes', key: 'alertPriceWar', params: { rival: x.name, from: r.from, to: r.to, pct: Math.round(x.priceWar.discount * 100) } });
      });
      if (r.lastDayStats && (r.lastDayStats.capacity > 0 || r.lastDayStats.cargoTonCap > 0) && r.lastDayStats.profit < 0) {
        alerts.push({ kind: 'bad', tab: 'routes', key: 'alertLosingRoute', params: { from: r.from, to: r.to, cause: self.diagnoseRoute(r)[0] || 'diagLowLF' } });
      }
    });
    var hedged = s.fuelHedges.reduce(function (a, h) { return a + h.pct; }, 0);
    if (s.fuelPrice <= 0.75 && hedged < 30) alerts.push({ kind: 'ok', tab: 'finance', key: 'alertHedgeChance', params: { price: s.fuelPrice.toFixed(2) } });
    return alerts.slice(0, 8);
  };

  Sim.prototype.advanceCalendarOneDay = function () {
    var c = this.state.clock, dim = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    c.day += 1; c.week = Math.floor((c.day - 1) / 7) + 1; c.dayOfMonth += 1;
    if (c.dayOfMonth > dim[(c.month - 1) % 12]) { c.dayOfMonth = 1; c.month += 1; if (c.month > 12) { c.month = 1; c.year += 1; } }
  };

  Sim.prototype.simulateDeepDay = function (pauseOnCrisis) {
    var s = this.state;
    this.advanceCalendarOneDay();
    var res = this.simulateDay(true, { skipWeeklyRivals: true });
    // Deep daily multi-airline market clearing
    var evs = this.tickRivalsAI(true) || [];
    s._deepDays = (s._deepDays || 0) + 1;
    if (s._deepDays >= 7) {
      s._deepDays = 0;
      this.refreshUsedMarket();
      evs = evs.concat(this.tickRivalsAI(false) || []);
    }
    var crisisHit = !!(pauseOnCrisis && s.activeCrisis);
    if (crisisHit) s.clock.paused = true;
    return {
      day: s.clock.day,
      week: s.clock.week,
      pl: res && res.pl,
      macroIndex: s.macro ? s.macro.demandIndex : 1.0,
      eventsAdded: evs,
      crisisHit: crisisHit
    };
  };

  Sim.prototype.simulateOneWeek = function (pauseOnCrisis) {
    var s = this.state, rev = 0, cost = 0, profit = 0, pax = 0, lfSum = 0, otpSum = 0, days = 0, crisisHit = false, sw = s.clock.week, events = [];
    for (var d = 0; d < 7; d++) {
      var dr = this.simulateDeepDay(pauseOnCrisis);
      days += 1;
      if (dr && dr.pl) {
        rev += dr.pl.ticketRev + (dr.pl.cargoRev || 0) + dr.pl.ancillaryRev + (dr.pl.ffpRev || 0);
        cost += dr.pl.totalCost || 0;
        profit += dr.pl.netProfit;
        pax += dr.pl.totalPax || 0;
        lfSum += dr.pl.avgLF || 0;
        otpSum += dr.pl.otpPct || 95;
      }
      if (dr && dr.eventsAdded && dr.eventsAdded.length) events = events.concat(dr.eventsAdded);
      if (dr && dr.crisisHit) { crisisHit = true; break; }
    }
    var sum = {
      week: sw, rev: Math.round(rev), cost: Math.round(cost), profit: Math.round(profit), pax: Math.round(pax),
      avgLF: Math.round(lfSum / Math.max(1, days)), otp: Math.round(otpSum / Math.max(1, days)),
      cash: Math.round(s.airline.cash), macroIndex: s.macro ? Math.round(s.macro.demandIndex * 100) / 100 : 1.0,
      rank: this.getGlobalRank(), events: events, crisisHit: crisisHit
    };
    s.weeklyHistory.unshift(sum); if (s.weeklyHistory.length > 40) s.weeklyHistory.pop();
    s.clock.paused = true; this.save();
    return sum;
  };

  Sim.prototype.getCurrentWeeklyProfit = function () {
    var s = this.state;
    if (!s) return 0;
    var hist = s.history || [];
    if (hist.length >= 7) {
      var sum7 = 0;
      for (var i = hist.length - 7; i < hist.length; i++) sum7 += (hist[i].profit || 0);
      return Math.round(sum7);
    }
    if (hist.length > 0) {
      var sumN = 0;
      for (var j = 0; j < hist.length; j++) sumN += (hist[j].profit || 0);
      return Math.round((sumN / hist.length) * 7);
    }
    return 0;
  };

  Sim.prototype.tick = function (dtSec) {
    var s = this.state;
    if (!s || s.clock.paused || s.activeCrisis) return false;
    var mm = { 1: 2, 3: 10, 10: 40, 30: 140 };
    s.clock.minuteOfDay += dtSec * (mm[s.clock.speed] || 2);
    var ch = false;
    while (s.clock.minuteOfDay >= 1440) {
      s.clock.minuteOfDay -= 1440; this.advanceCalendarOneDay(); this.simulateDay(true); ch = true;
      if (s.clock.day > 1 && (s.clock.day - 1) % 7 === 0 && s.history && s.history.length >= 7) {
        var wkSlice = s.history.slice(-7);
        var wRev = 0, wCost = 0, wProf = 0, wPax = 0, wLf = 0, wOtp = 0;
        wkSlice.forEach(function (d) {
          wRev += d.rev || 0; wCost += d.cost || 0; wProf += d.profit || 0;
          wPax += d.pax || 0; wLf += d.avgLF || 0; wOtp += d.otpPct || 95;
        });
        s.weeklyHistory.unshift({
          week: s.clock.week, rev: Math.round(wRev), cost: Math.round(wCost), profit: Math.round(wProf),
          pax: Math.round(wPax), avgLF: Math.round(wLf / 7), otp: Math.round(wOtp / 7),
          cash: Math.round(s.airline.cash),
          macroIndex: s.macro ? Math.round(s.macro.demandIndex * 100) / 100 : 1.0,
          rank: this.getGlobalRank()
        });
        if (s.weeklyHistory.length > 40) s.weeklyHistory.pop();
      }
      if (s.activeCrisis) { s.clock.paused = true; break; }
    }
    if (ch) this.save();
    return ch;
  };

  Sim.prototype.getGlobalRank = function () {
    var s = this.state; if (!s) return 1;
    var youWk = this.getCurrentWeeklyProfit();
    var rank = 1;
    (s.rivals || []).forEach(function (rv) {
      if (!rv.bankrupt && (rv.weeklyProfit || 0) > youWk) rank += 1;
    });
    return rank;
  };

  Sim.prototype.checkMilestones = function () {
    var s = this.state, defs = window.FL.MILESTONES || [];
    if (!s) return [];
    s.milestones = s.milestones || {};
    var newly = [];
    var transferPax = s.lastPL ? (s.lastPL.transferPax || 0) : 0;
    var wkProf = this.getCurrentWeeklyProfit();
    var hasLong = s.routes.some(function (r) { return r.distKm >= 5500; });
    var checks = {
      first_route: s.routes.length >= 1,
      fleet_5: s.fleet.length >= 5,
      intercontinental: hasLong,
      hub_architect: transferPax >= 50,
      rating_45: (s.airline.rating || 0) >= 4.5,
      weekly_1m: wkProf >= 1000000,
      top_10: (s.rivals && s.rivals.length >= 10) && s.clock.day >= 14 && wkProf > 0 && this.getGlobalRank() <= 10
    };
    defs.forEach(function (m) {
      if (!s.milestones[m.id] && checks[m.id]) {
        s.milestones[m.id] = { day: s.clock.day };
        s.airline.cash += m.reward;
        var title = window.FL.t(m.key);
        s.newsLog.unshift({
          day: s.clock.day,
          tr: 'Başarım: ' + (window.FL.I18N.tr[m.key] || title) + ' (+' + window.FL.fmtCompactMoney(m.reward) + ')',
          en: 'Milestone: ' + (window.FL.I18N.en[m.key] || title) + ' (+' + window.FL.fmtCompactMoney(m.reward) + ')'
        });
        if (s.newsLog.length > 40) s.newsLog.pop();
        newly.push(m);
      }
    });
    if (newly.length && this.onMilestone) this.onMilestone(newly);
    return newly;
  };

  function makeFlightTelemetry(s, ac, tp, r, fromCode, toCode, suffix, cs, p, legMin) {
    var a = AIRPORT_MAP[fromCode], b = AIRPORT_MAP[toCode];
    var pos = Geo.interpolateGreatCircle(a.lat, a.lon, b.lat, b.lon, p);
    var cruiseAlt = tp.cruiseAltFt || 37000;
    var altFt, spdKmh, statusKey;
    if (p < 0.14) {
      altFt = Math.round(cruiseAlt * (p / 0.14));
      spdKmh = Math.round(tp.speedKmh * (0.48 + 0.52 * (p / 0.14)));
      statusKey = 'stClimbing';
    } else if (p > 0.86) {
      var dp = (1 - p) / 0.14;
      altFt = Math.round(cruiseAlt * dp);
      spdKmh = Math.round(tp.speedKmh * (0.45 + 0.55 * dp));
      statusKey = 'stDescending';
    } else {
      altFt = cruiseAlt;
      spdKmh = Math.round(tp.speedKmh * (0.98 + ((Math.sin(p * 18) + 1) * 0.02)));
      statusKey = 'stCruising';
    }
    var seatsTotal = tp.isFreighter ? 0 : ((ac.cabin.eco || 0) + (ac.cabin.biz || 0) + (ac.cabin.first || 0));
    var lf = (r.lastDayStats && r.lastDayStats.loadFactor) || 0;
    var pax = tp.isFreighter ? 0 : Math.round((seatsTotal * lf) / 100);
    var cargoOnboardTon = tp.isFreighter ? Math.round((tp.cargoTon || 0) * ((lf || 72) / 100) * 10) / 10 : 0;
    var gateNum = ((fromCode.charCodeAt(0) + cs.charCodeAt(cs.length - 1)) % 36) + 1;
    var gateLetter = String.fromCharCode(65 + (fromCode.charCodeAt(1) % 4));
    return {
      id: ac.id + '_' + r.id + suffix,
      callsign: cs,
      reg: ac.reg,
      typeId: ac.typeId,
      typeName: tp.name,
      isFreighter: !!tp.isFreighter,
      cargoTon: tp.cargoTon || 0,
      cargoOnboardTon: cargoOnboardTon,
      from: fromCode,
      to: toCode,
      routeId: r.id,
      lat: pos.lat,
      lon: pos.lon,
      bearingRad: pos.bearingRad,
      progress: Math.round(p * 100),
      altitudeFt: Math.max(1200, altFt),
      speedKmh: spdKmh,
      speedKt: Math.round(spdKmh * 0.539957),
      etaMin: Math.max(1, Math.round(legMin * (1 - p))),
      paxOnboard: pax,
      seatsTotal: seatsTotal,
      lf: lf,
      gate: gateLetter + gateNum,
      statusKey: statusKey,
      distKm: Math.round(r.distKm),
      delayMin: ac.lastDelayMin || 0
    };
  }

  Sim.prototype.getActiveFlights = function () {
    var s = this.state; if (!s) return [];
    var nowMin = s.clock.minuteOfDay, flights = [], acIdx = 0;
    var waveDepMin = { morning: 420, midday: 780, evening: 1080, night: 1380 };
    s.fleet.forEach(function (ac) {
      if ((ac.groundedDays || 0) > 0) { acIdx += 1; return; }
      var tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) { acIdx += 1; return; }
      var activeAsgs = (ac.assignments || []).filter(function (a) { return a.freqPerDay > 0 && !!this.getRoute(a.routeId); }, this);
      if (!activeAsgs.length) { acIdx += 1; return; }
      var hasHalf = activeAsgs.some(function (a) { return a.freqPerDay < 1; });
      var cycleLen = hasHalf ? 2880 : 1440;
      var nowCycle = hasHalf ? (((s.clock.day * 1440 + nowMin) % cycleLen + cycleLen) % cycleLen) : nowMin;
      var cursorMin = null;
      var assignIdx = 0;
      var acInAir = false;
      activeAsgs.forEach(function (asg) {
        if (acInAir) { assignIdx += 1; return; }
        var r = this.getRoute(asg.routeId);
        if (!r || asg.freqPerDay <= 0) return;
        var legMin = ((r.distKm / tp.speedKmh) + 0.42) * 60;
        var taMin = computeTurnaroundBreakdown(tp, ac.cabin, r.distKm, this.getRouteGroundTier(r), this.getRouteGateMode(r)).totalMin;
        var baseOff = waveDepMin[asg.wave] !== undefined ? waveDepMin[asg.wave] : 420;
        if (cursorMin === null) cursorMin = (baseOff + (acIdx * 29) % 90) % cycleLen;
        var blockMin = 2 * (legMin + taMin);
        var trips = hasHalf
          ? (asg.freqPerDay < 1 ? 1 : Math.max(1, Math.round(asg.freqPerDay * 2)))
          : Math.max(1, Math.round(asg.freqPerDay));
        for (var k = 0; k < trips; k++) {
          var oS = ((cursorMin % cycleLen) + cycleLen) % cycleLen;
          var rS = (oS + legMin + taMin) % cycleLen;
          var oe = (nowCycle - oS + cycleLen) % cycleLen;
          var re = (nowCycle - rS + cycleLen) % cycleLen;
          if (oe >= 0 && oe <= legMin) {
            flights.push(makeFlightTelemetry(s, ac, tp, r, r.from, r.to, '_o' + k, s.airline.iata + (100 + ((acIdx * 17 + assignIdx * 5 + k * 2) % 860)), oe / legMin, legMin));
            acInAir = true;
            break;
          } else if (re >= 0 && re <= legMin) {
            flights.push(makeFlightTelemetry(s, ac, tp, r, r.to, r.from, '_r' + k, s.airline.iata + (101 + ((acIdx * 17 + assignIdx * 5 + k * 2) % 860)), re / legMin, legMin));
            acInAir = true;
            break;
          }
          cursorMin += blockMin;
        }
        assignIdx += 1;
      }, this);
      acIdx += 1;
    }, this);
    return flights;
  };

  Sim.prototype.getDepartureBoard = function () {
    var s = this.state; if (!s) return [];
    var active = this.getActiveFlights();
    var seen = {};
    var rows = active.map(function (fl) {
      seen[fl.callsign] = true;
      return {
        callsign: fl.callsign, from: fl.from, to: fl.to, reg: fl.reg, typeId: fl.typeId,
        typeName: fl.typeName, isFreighter: fl.isFreighter, cargoTon: fl.cargoTon, cargoOnboardTon: fl.cargoOnboardTon,
        gate: fl.gate, lf: fl.lf, seatsTotal: fl.seatsTotal,
        paxOnboard: fl.paxOnboard, statusKey: fl.statusKey, progress: fl.progress,
        flight: fl
      };
    });
    var acIdx = 0;
    s.fleet.forEach(function (ac) {
      if ((ac.groundedDays || 0) > 0) { acIdx += 1; return; }
      var tp = AIRCRAFT_MAP[ac.typeId];
      if (!tp) { acIdx += 1; return; }
      var seatsTotal = tp.isFreighter ? 0 : ((ac.cabin.eco || 0) + (ac.cabin.biz || 0) + (ac.cabin.first || 0));
      var assignIdx = 0;
      ac.assignments.forEach(function (asg) {
        var r = this.getRoute(asg.routeId); if (!r || asg.freqPerDay <= 0) return;
        var slotCount = Math.max(1, Math.ceil(asg.freqPerDay));
        for (var k = 0; k < slotCount; k++) {
          var cs = s.airline.iata + (100 + ((acIdx * 17 + assignIdx * 5 + k * 2) % 860));
          if (!seen[cs]) {
            seen[cs] = true;
            var gateNum = ((r.from.charCodeAt(0) + cs.charCodeAt(cs.length - 1)) % 36) + 1;
            var gateLetter = String.fromCharCode(65 + (r.from.charCodeAt(1) % 4));
            var lf = (r.lastDayStats && r.lastDayStats.loadFactor) || 0;
            rows.push({
              callsign: cs, from: r.from, to: r.to, reg: ac.reg, typeId: ac.typeId,
              typeName: tp.name, isFreighter: !!tp.isFreighter, cargoTon: tp.cargoTon || 0,
              cargoOnboardTon: tp.isFreighter ? Math.round((tp.cargoTon || 0) * ((lf || 72) / 100) * 10) / 10 : 0,
              gate: gateLetter + gateNum, lf: lf, seatsTotal: seatsTotal,
              paxOnboard: tp.isFreighter ? 0 : Math.round((seatsTotal * lf) / 100), statusKey: 'stBoarding', progress: 0,
              flight: null
            });
          }
        }
        assignIdx += 1;
      }, this);
      acIdx += 1;
    }, this);
    return rows.slice(0, 40);
  };

  Sim.prototype.getAirportRouteCount = function (code) {
    var c = 0; this.state.routes.forEach(function (r) { if (r.from === code || r.to === code) c += 1; }); return c;
  };

  Sim.prototype.getHubStats = function () {
    var s = this.state, map = {};
    var hubTr = s.lastHubTransfers || {};
    s.routes.forEach(function (r) {
      [r.from, r.to].forEach(function (c) {
        if (!map[c]) map[c] = { code: c, city: AIRPORT_MAP[c].city, routeCount: 0, pax: 0, transferPax: hubTr[c] || 0, profit: 0 };
        map[c].routeCount += 1; map[c].pax += (r.lastDayStats.directPax || 0) + (r.lastDayStats.connectPax || 0);
        map[c].profit += (r.lastDayStats.profit || 0) * 0.5;
      });
    });
    if (!map[s.airline.hubCode]) { var ha = AIRPORT_MAP[s.airline.hubCode]; map[s.airline.hubCode] = { code: s.airline.hubCode, city: ha ? ha.city : s.airline.hubCode, routeCount: 0, pax: 0, transferPax: hubTr[s.airline.hubCode] || 0, profit: 0 }; }
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) { return b.routeCount !== a.routeCount ? b.routeCount - a.routeCount : b.transferPax - a.transferPax; });
  };

  Sim.prototype.getTopMarketsFrom = function (code, limit) {
    var self = this, list = [];
    (TOP_HUBS.length ? TOP_HUBS : AIRPORTS.slice(0, 120)).forEach(function (ap) {
      if (ap.code === code) return;
      var d = getBaseDemand(code, ap.code);
      list.push({ code: ap.code, city: ap.city, distKm: d.distKm, demand: d.total * 2, served: !!self.findRouteByPair(code, ap.code), rivals: self.getRivalsOnPair(code, ap.code).length });
    });
    list.sort(function (a, b) { return b.demand - a.demand; });
    return list.slice(0, limit || 10);
  };

  Sim.prototype.save = function () {
    if (!this.state) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ state: this.state, lastId: this.lastId })); } catch (e) {}
  };
  Sim.prototype.load = function () {
    try {
      var raw = localStorage.getItem(SAVE_KEY); if (!raw) return false;
      var parsed = JSON.parse(raw);
      if (parsed && parsed.state && parsed.state.version === 3 && AIRPORT_MAP[parsed.state.airline.hubCode]) {
        this.state = parsed.state;
        this.state.milestones = this.state.milestones || {};
        this.state.cabinTemplates = this.state.cabinTemplates || [];
        this.state.macro = this.state.macro || { demandIndex: 1.0, oilMomentum: 0, phase: 'steady' };
        this.state.groundHandling = this.state.groundHandling || {};
        this.state.stationGates = this.state.stationGates || {};
        this.state.leasedGates = this.state.leasedGates || {};
        this.state.partnerships = this.state.partnerships || {};
        this.state.lastHubTransfers = this.state.lastHubTransfers || {};
        if (typeof this.state.airline.repModifier !== 'number' || isNaN(this.state.airline.repModifier)) {
          this.state.airline.repModifier = 0;
        }
        this.state.aircraftOrders = Array.isArray(this.state.aircraftOrders) ? this.state.aircraftOrders : [];
        if (!this.state.ffp || typeof this.state.ffp !== 'object') {
          var ffpWord = ((this.state.airline && this.state.airline.name) || 'SkyLine').trim().split(/\s+/)[0] || 'SkyLine';
          this.state.ffp = { name: ffpWord + 'Miles', tier: 'none', members: 0 };
        } else {
          if (!this.state.ffp.name) this.state.ffp.name = 'SkyLineMiles';
          if (!this.state.ffp.tier) this.state.ffp.tier = 'none';
          if (typeof this.state.ffp.members !== 'number' || isNaN(this.state.ffp.members)) this.state.ffp.members = 0;
        }
        this.state.directors = (this.state.directors && typeof this.state.directors === 'object') ? this.state.directors : {};
        this.state.crew = this.state.crew || { pilots: { regional: 4, narrow: 4, wide: 2 }, cabin: 12, salaryTier: 'market', morale: 82, autoHire: true };
        (this.state.fleet || []).forEach(function (ac) {
          var tp = AIRCRAFT_MAP[ac.typeId];
          ac.cabin = normalizeCabin(ac.cabin, tp);
          ac.engineId = tp ? getEngineSpec(tp, ac.engineId).id : defaultEngineIdForType(tp);
          (ac.assignments || []).forEach(function (asg) {
            if (VALID_WAVES.indexOf(asg.wave) === -1) asg.wave = 'morning';
          });
          if (ac.configured === undefined) ac.configured = !!(ac.assignments && ac.assignments.length > 0);
          if (ac.fhSinceA === undefined) ac.fhSinceA = Math.round((ac.flightHours || 0) % 500);
          if (ac.fhSinceC === undefined) ac.fhSinceC = Math.round((ac.flightHours || 0) % 3500);
          if (ac.groundedDays === undefined) ac.groundedDays = 0;
        });
        (this.state.rivals || []).forEach(function (rv) {
          if (rv.bankrupt === undefined) rv.bankrupt = false;
          if (rv.bankruptStreak === undefined) rv.bankruptStreak = 0;
        });
        (this.state.usedMarket || []).forEach(function (u) {
          var utp = AIRCRAFT_MAP[u.typeId];
          if (utp) {
            u.engineId = getEngineSpec(utp, u.engineId).id;
            u.cabin = normalizeCabin(u.cabin, utp);
          }
        });
        this.lastId = parsed.lastId || 100;
        this.rebuildRivalIndex();
        return true;
      }
    } catch (e) {}
    return false;
  };
  Sim.prototype.hasSavedGame = function () { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } };

  window.FL.Sim = Sim;
  window.FL.SimHelpers = {
    pairKey: pairKey, getBaseDemand: getBaseDemand, getBaseCargoDemandTon: getBaseCargoDemandTon, getReferenceFares: getReferenceFares,
    roundTripHours: roundTripHours, cabinPreset: cabinPreset, cabinUsedUnits: cabinUsedUnits,
    lavatoryUnitsDelta: lavatoryUnitsDelta,
    CABIN_OPTS: CABIN_OPTS, effectiveCabinUnits: effectiveCabinUnits, normalizeCabin: normalizeCabin,
    pickStarterTypeForRunway: pickStarterTypeForRunway,
    getDistanceTier: getDistanceTier, distanceTemplate: distanceTemplate, evaluateCabinSpec: evaluateCabinSpec,
    computeTurnaroundBreakdown: computeTurnaroundBreakdown, computeAircraftCrewPlan: computeAircraftCrewPlan, computeRefitCost: computeRefitCost,
    computeSectorOpsCharges: computeSectorOpsCharges, isColdSeason: isColdSeason,
    getEngineSpec: getEngineSpec, defaultEngineIdForType: defaultEngineIdForType,
    areWavesSynced: areWavesSynced, getPilotCategory: getPilotCategory, sizeCategory: sizeCategory, getFfpTierObj: getFfpTierObj
  };
})();
