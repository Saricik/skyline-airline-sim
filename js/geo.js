window.FL = window.FL || {};

(function () {
  var DEG = Math.PI / 180;
  var RAD = 180 / Math.PI;
  var EARTH_R_KM = 6371;
  var LAT_MIN = -85.0511;
  var LAT_MAX = 85.0511;

  // Exact standard Web Mercator EPSG:3857 normalized to [0..1, 0..1]
  // Guarantees 0.00px alignment with CARTO / OSM slippy tiles + Natural Earth 50m + OurAirports
  function project(lat, lon) {
    var cLat = Math.max(LAT_MIN, Math.min(LAT_MAX, lat));
    var phi = cLat * DEG;
    var x = (lon + 180) / 360;
    var y = (1 - Math.log(Math.tan(phi) + 1 / Math.cos(phi)) / Math.PI) / 2;
    return { x: x, y: y };
  }

  function unproject(x, y) {
    var lon = x * 360 - 180;
    var lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * RAD;
    return { lat: lat, lon: lon };
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    var dLat = (lat2 - lat1) * DEG;
    var dLon = (lon2 - lon1) * DEG;
    var a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * DEG) * Math.cos(lat2 * DEG) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * EARTH_R_KM * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function toVec(lat, lon) {
    var phi = lat * DEG, lam = lon * DEG, cp = Math.cos(phi);
    return [cp * Math.cos(lam), cp * Math.sin(lam), Math.sin(phi)];
  }

  function fromVec(v) {
    return {
      lat: Math.asin(Math.max(-1, Math.min(1, v[2]))) * RAD,
      lon: Math.atan2(v[1], v[0]) * RAD
    };
  }

  function slerpLatLon(lat1, lon1, lat2, lon2, t) {
    var a = toVec(lat1, lon1), b = toVec(lat2, lon2);
    var dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
    var omega = Math.acos(dot);
    if (omega < 1e-6) return { lat: lat1, lon: lon1 };
    var sinO = Math.sin(omega);
    var w1 = Math.sin((1 - t) * omega) / sinO;
    var w2 = Math.sin(t * omega) / sinO;
    return fromVec([w1 * a[0] + w2 * b[0], w1 * a[1] + w2 * b[1], w1 * a[2] + w2 * b[2]]);
  }

  function splitAntimeridian(pts) {
    if (!pts.length) return [];
    var segs = [[pts[0]]];
    for (var i = 1; i < pts.length; i++) {
      if (Math.abs(pts[i].lon - pts[i - 1].lon) > 180) segs.push([pts[i]]);
      else segs[segs.length - 1].push(pts[i]);
    }
    return segs;
  }

  function greatCirclePoints(lat1, lon1, lat2, lon2, segments) {
    var n = segments || 44;
    var pts = [];
    for (var i = 0; i <= n; i++) pts.push(slerpLatLon(lat1, lon1, lat2, lon2, i / n));
    return splitAntimeridian(pts);
  }

  function interpolateGreatCircle(lat1, lon1, lat2, lon2, t) {
    var clamped = Math.max(0, Math.min(1, t));
    var p = slerpLatLon(lat1, lon1, lat2, lon2, clamped);
    var eps = 0.008;
    var p1 = slerpLatLon(lat1, lon1, lat2, lon2, Math.max(0, clamped - eps));
    var p2 = slerpLatLon(lat1, lon1, lat2, lon2, Math.min(1, clamped + eps));
    var a = project(p1.lat, p1.lon), b = project(p2.lat, p2.lon);
    var dx = b.x - a.x;
    if (dx > 0.5) dx -= 1;
    if (dx < -0.5) dx += 1;
    return { lat: p.lat, lon: p.lon, bearingRad: Math.atan2(b.y - a.y, dx) };
  }

  function rangeCirclePolygons(lat, lon, radiusKm, steps) {
    var n = steps || 96;
    var angDist = Math.min(Math.PI - 0.02, radiusKm / EARTH_R_KM);
    var phi1 = lat * DEG, lam1 = lon * DEG;
    var sinPhi1 = Math.sin(phi1), cosPhi1 = Math.cos(phi1);
    var sinD = Math.sin(angDist), cosD = Math.cos(angDist);
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var brg = (i / n) * Math.PI * 2;
      var sinPhi2 = sinPhi1 * cosD + cosPhi1 * sinD * Math.cos(brg);
      var phi2 = Math.asin(Math.max(-1, Math.min(1, sinPhi2)));
      var lam2 = lam1 + Math.atan2(Math.sin(brg) * sinD * cosPhi1, cosD - sinPhi1 * Math.sin(phi2));
      pts.push({ lat: phi2 * RAD, lon: ((lam2 * RAD + 540) % 360) - 180 });
    }
    return splitAntimeridian(pts);
  }

  function rangeCircleGeometry(lat, lon, radiusKm, steps) {
    var n = steps || 96;
    var d = Math.min(Math.PI - 0.02, radiusKm / EARTH_R_KM);
    var phi1 = lat * DEG, lam1 = lon * DEG;
    var absPhi = Math.abs(phi1);

    function buildUnwrappedRing(cLat, cLon, angDist) {
      var p1 = cLat * DEG, l1 = cLon * DEG;
      var sP1 = Math.sin(p1), cP1 = Math.cos(p1);
      var sD = Math.sin(angDist), cD = Math.cos(angDist);
      var centerX = (cLon + 180) / 360;
      var pts = [];
      var prevX = null;
      for (var i = 0; i <= n; i++) {
        var brg = (i / n) * Math.PI * 2;
        var sP2 = sP1 * cD + cP1 * sD * Math.cos(brg);
        var p2 = Math.asin(Math.max(-1, Math.min(1, sP2)));
        var l2 = l1 + Math.atan2(Math.sin(brg) * sD * cP1, cD - sP1 * Math.sin(p2));
        var lonDeg = ((l2 * RAD + 540) % 360) - 180;
        var proj = project(p2 * RAD, lonDeg);
        var x = proj.x;
        if (prevX === null) {
          while (x - centerX > 0.5) x -= 1;
          while (x - centerX < -0.5) x += 1;
        } else {
          while (x - prevX > 0.5) x -= 1;
          while (x - prevX < -0.5) x += 1;
        }
        prevX = x;
        pts.push({ x: x, y: proj.y });
      }
      return pts;
    }

    if (d < Math.PI / 2 - absPhi) {
      return { mode: 'circle', pole: null, pts: buildUnwrappedRing(lat, lon, d) };
    }
    if (d >= Math.PI / 2 + absPhi) {
      var antiLat = -lat;
      var antiLon = lon >= 0 ? lon - 180 : lon + 180;
      var dAnti = Math.max(0.02, Math.PI - d);
      return { mode: 'antipode', pole: null, pts: buildUnwrappedRing(antiLat, antiLon, dAnti) };
    }

    var pole = phi1 >= 0 ? 'north' : 'south';
    var A = Math.sin(phi1);
    var C = Math.cos(d);
    var ptsP = [];
    for (var i = 0; i <= n; i++) {
      var lonDeg = -180 + (360 * i) / n;
      var dlon = (lonDeg - lon) * DEG;
      var B = Math.cos(phi1) * Math.cos(dlon);
      var R_ab = Math.sqrt(A * A + B * B);
      var ratio = Math.max(-1, Math.min(1, C / Math.max(1e-9, R_ab)));
      var phi;
      if (pole === 'north') {
        phi = Math.asin(ratio) - Math.atan2(B, Math.max(1e-9, A));
      } else {
        phi = -(Math.asin(ratio) - Math.atan2(B, Math.max(1e-9, -A)));
      }
      var latDeg = Math.max(LAT_MIN, Math.min(LAT_MAX, phi * RAD));
      ptsP.push({ x: (lonDeg + 180) / 360, y: project(latDeg, lonDeg).y });
    }
    return { mode: 'polar', pole: pole, pts: ptsP };
  }

  function solarTerminatorPolygon(dayOfYear, utcMinutes) {
    var decl = -23.44 * Math.cos((360 / 365) * (dayOfYear + 10) * DEG);
    var tanD = Math.tan(decl * DEG);
    var sunLon = 180 - (utcMinutes / 4);
    var pts = [];
    var steps = 90;
    for (var i = 0; i <= steps; i++) {
      var lon = -180 + (360 * i) / steps;
      var ha = (lon - sunLon) * DEG;
      var lat = Math.abs(tanD) < 1e-4 ? (Math.cos(ha) > 0 ? -66 : 66) : Math.atan(-Math.cos(ha) / tanD) * RAD;
      pts.push({ lat: Math.max(-72, Math.min(72, lat)), lon: lon });
    }
    var nightPole = decl >= 0 ? -78 : 78;
    pts.push({ lat: nightPole, lon: 180 });
    pts.push({ lat: nightPole, lon: -180 });
    return pts;
  }

  window.FL.Geo = {
    LAT_MIN: LAT_MIN,
    LAT_MAX: LAT_MAX,
    project: project,
    unproject: unproject,
    haversineKm: haversineKm,
    greatCirclePoints: greatCirclePoints,
    interpolateGreatCircle: interpolateGreatCircle,
    rangeCirclePolygons: rangeCirclePolygons,
    rangeCircleGeometry: rangeCircleGeometry,
    solarTerminatorPolygon: solarTerminatorPolygon
  };
})();
