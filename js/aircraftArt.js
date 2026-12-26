window.FL = window.FL || {};

(function () {
  var HOUSE_COLORS = {
    Airbus: { primary: '#0f4c81', secondary: '#7dd3fc', pattern: 'wave' },
    Boeing: { primary: '#1b4d8e', secondary: '#93c5fd', pattern: 'stripe' },
    Embraer: { primary: '#0f766e', secondary: '#6ee7b7', pattern: 'chevron' },
    Bombardier: { primary: '#334155', secondary: '#94a3b8', pattern: 'stripe' },
    ATR: { primary: '#475569', secondary: '#cbd5e1', pattern: 'minimal' }
  };

  function esc(str) {
    return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function makeUid(prefix) {
    return prefix + '_' + Math.floor(Math.random() * 1e9);
  }

  function getLiveryColors(typeId, livery) {
    var tp = (window.FL.AIRCRAFT_MAP && window.FL.AIRCRAFT_MAP[typeId]) || null;
    if (livery && livery.primary) {
      return {
        primary: livery.primary,
        secondary: livery.secondary || '#94a3b8',
        pattern: livery.pattern || 'wave',
        iata: livery.iata || ''
      };
    }
    var hc = (tp && HOUSE_COLORS[tp.manufacturer]) || HOUSE_COLORS.Airbus;
    return { primary: hc.primary, secondary: hc.secondary, pattern: hc.pattern, iata: '' };
  }

  // Geometry specs per aircraft family (viewBox 0 0 320 96, nose left, tail right)
  var SPECS = {
    // Regional (5)
    atr72:    { kind: 'prop',    x0: 28,  x1: 268, yC: 50, h: 17, tailTop: 12, wingX: 112, wingW: 66, winCount: 16, doors: [58, 224], label: 'ATR 72-600' },
    crj900:   { kind: 'rear',    x0: 26,  x1: 274, yC: 52, h: 16, tailTop: 14, wingX: 128, wingW: 54, winCount: 20, doors: [58, 222], label: 'CRJ-900' },
    e195e2:   { kind: 'reg',     x0: 22,  x1: 278, yC: 50, h: 19, tailTop: 15, wingX: 118, wingW: 56, winCount: 24, doors: [56, 232], engR: 6.2, label: 'E195-E2' },
    a220_100: { kind: 'reg',     x0: 27,  x1: 273, yC: 50, h: 20, tailTop: 15, wingX: 118, wingW: 54, winCount: 22, doors: [58, 226], engR: 6.6, mask: true, label: 'A220-100' },
    a220:     { kind: 'reg',     x0: 22,  x1: 278, yC: 50, h: 20, tailTop: 15, wingX: 116, wingW: 56, winCount: 25, doors: [54, 152, 232], engR: 6.8, mask: true, label: 'A220-300' },

    // Narrowbody (16)
    a319:     { kind: 'narrow',  x0: 26,  x1: 276, yC: 49, h: 22, tailTop: 14, wingX: 118, wingW: 56, winCount: 22, doors: [56, 146, 230], engR: 6.8, label: 'A319ceo' },
    a319neo:  { kind: 'narrow',  x0: 26,  x1: 276, yC: 49, h: 22, tailTop: 14, wingX: 118, wingW: 56, winCount: 22, doors: [56, 146, 230], engR: 7.5, mask: true, sharklet: true, label: 'A319neo' },
    b737:     { kind: 'b737',    x0: 28,  x1: 274, yC: 49, h: 22, tailTop: 14, wingX: 118, wingW: 55, winCount: 23, doors: [58, 144, 228], engR: 6.6, label: '737-700' },
    b37m:     { kind: 'b737',    x0: 26,  x1: 276, yC: 49, h: 22, tailTop: 14, wingX: 118, wingW: 56, winCount: 24, doors: [56, 144, 230], engR: 7.4, chevron: true, splitWing: true, label: '737 MAX 7' },
    a320:     { kind: 'narrow',  x0: 20,  x1: 282, yC: 49, h: 22, tailTop: 13, wingX: 118, wingW: 58, winCount: 27, doors: [50, 142, 152, 236], engR: 6.9, label: 'A320ceo' },
    b738:     { kind: 'b737',    x0: 22,  x1: 280, yC: 49, h: 22, tailTop: 14, wingX: 116, wingW: 58, winCount: 28, doors: [52, 138, 150, 234], engR: 6.8, label: '737-800' },
    a320neo:  { kind: 'narrow',  x0: 20,  x1: 282, yC: 49, h: 22, tailTop: 13, wingX: 118, wingW: 58, winCount: 27, doors: [50, 142, 152, 236], engR: 7.6, mask: true, sharklet: true, label: 'A320neo' },
    b38m:     { kind: 'b737',    x0: 22,  x1: 280, yC: 49, h: 22, tailTop: 14, wingX: 116, wingW: 58, winCount: 28, doors: [52, 138, 150, 234], engR: 7.5, chevron: true, splitWing: true, label: '737 MAX 8' },
    b752:     { kind: 'narrow',  x0: 14,  x1: 288, yC: 49, h: 21, tailTop: 11, wingX: 118, wingW: 62, winCount: 33, doors: [44, 108, 198, 246], engR: 8.0, label: '757-200' },
    b739:     { kind: 'b737',    x0: 18,  x1: 284, yC: 49, h: 22, tailTop: 13, wingX: 116, wingW: 60, winCount: 31, doors: [48, 136, 148, 238], engR: 6.9, label: '737-900ER' },
    b39m:     { kind: 'b737',    x0: 18,  x1: 284, yC: 49, h: 22, tailTop: 13, wingX: 116, wingW: 60, winCount: 31, doors: [48, 136, 148, 238], engR: 7.5, chevron: true, splitWing: true, label: '737 MAX 9' },
    a321:     { kind: 'narrow',  x0: 14,  x1: 288, yC: 49, h: 22, tailTop: 12, wingX: 122, wingW: 62, winCount: 34, doors: [42, 108, 198, 246], engR: 7.0, label: 'A321ceo' },
    a321neo:  { kind: 'narrow',  x0: 14,  x1: 288, yC: 49, h: 22, tailTop: 12, wingX: 122, wingW: 62, winCount: 34, doors: [42, 108, 198, 246], engR: 7.7, mask: true, sharklet: true, label: 'A321neo' },
    a321lr:   { kind: 'narrow',  x0: 14,  x1: 288, yC: 49, h: 22, tailTop: 12, wingX: 122, wingW: 62, winCount: 33, doors: [42, 108, 198, 246], engR: 7.8, mask: true, sharklet: true, label: 'A321LR' },
    b3xm:     { kind: 'b737',    x0: 14,  x1: 288, yC: 49, h: 22, tailTop: 13, wingX: 118, wingW: 62, winCount: 34, doors: [44, 136, 148, 244], engR: 7.7, chevron: true, splitWing: true, label: '737 MAX 10' },
    a321xlr:  { kind: 'narrow',  x0: 14,  x1: 288, yC: 49, h: 22, tailTop: 12, wingX: 122, wingW: 62, winCount: 34, doors: [42, 108, 198, 246], engR: 7.8, mask: true, sharklet: true, label: 'A321XLR' },

    // Widebody (18)
    b788:     { kind: 'wide',    x0: 18,  x1: 284, yC: 49, h: 26, tailTop: 10, wingX: 116, wingW: 64, winCount: 30, doors: [50, 108, 196, 238], engR: 9.0, chevron: true, raked: true, label: '787-8' },
    a338:     { kind: 'wide',    x0: 18,  x1: 284, yC: 49, h: 26, tailTop: 10, wingX: 114, wingW: 66, winCount: 31, doors: [48, 102, 194, 238], engR: 9.0, mask: true, sharklet: true, label: 'A330-800neo' },
    a332:     { kind: 'wide',    x0: 18,  x1: 284, yC: 49, h: 26, tailTop: 10, wingX: 114, wingW: 66, winCount: 31, doors: [48, 102, 194, 238], engR: 8.8, label: 'A330-200' },
    b763:     { kind: 'wide',    x0: 18,  x1: 284, yC: 49, h: 25, tailTop: 11, wingX: 116, wingW: 64, winCount: 32, doors: [48, 108, 194, 238], engR: 8.6, label: '767-300ER' },
    a333:     { kind: 'wide',    x0: 12,  x1: 290, yC: 49, h: 26, tailTop: 9,  wingX: 114, wingW: 70, winCount: 36, doors: [42, 100, 196, 244], engR: 9.0, label: 'A330-300' },
    a339:     { kind: 'wide',    x0: 12,  x1: 290, yC: 49, h: 26, tailTop: 9,  wingX: 114, wingW: 70, winCount: 36, doors: [42, 100, 196, 244], engR: 9.2, mask: true, sharklet: true, label: 'A330-900neo' },
    b789:     { kind: 'wide',    x0: 14,  x1: 288, yC: 49, h: 26, tailTop: 10, wingX: 116, wingW: 68, winCount: 34, doors: [46, 108, 198, 242], engR: 9.2, chevron: true, raked: true, label: '787-9' },
    b772:     { kind: 'wide',    x0: 14,  x1: 288, yC: 49, h: 28, tailTop: 9,  wingX: 116, wingW: 70, winCount: 35, doors: [44, 102, 196, 242], engR: 11.0, raked: true, label: '777-200ER' },
    b772lr:   { kind: 'wide',    x0: 14,  x1: 288, yC: 49, h: 28, tailTop: 9,  wingX: 116, wingW: 72, winCount: 35, doors: [44, 102, 196, 242], engR: 11.3, raked: true, label: '777-200LR' },
    a359ulr:  { kind: 'wide',    x0: 12,  x1: 290, yC: 49, h: 27, tailTop: 9,  wingX: 116, wingW: 74, winCount: 36, doors: [42, 104, 202, 246], engR: 9.8, mask: true, sharklet: true, label: 'A350-900ULR' },
    a359:     { kind: 'wide',    x0: 12,  x1: 290, yC: 49, h: 27, tailTop: 9,  wingX: 116, wingW: 72, winCount: 38, doors: [42, 104, 202, 246], engR: 9.8, mask: true, sharklet: true, label: 'A350-900' },
    b78x:     { kind: 'wide',    x0: 10,  x1: 294, yC: 49, h: 26, tailTop: 10, wingX: 118, wingW: 72, winCount: 40, doors: [40, 104, 204, 250], engR: 9.4, chevron: true, raked: true, label: '787-10' },
    a35k:     { kind: 'wide',    x0: 8,   x1: 296, yC: 49, h: 27, tailTop: 8,  wingX: 116, wingW: 76, winCount: 42, doors: [38, 102, 208, 252], engR: 10.2, mask: true, sharklet: true, label: 'A350-1000' },
    b77w:     { kind: 'wide',    x0: 8,   x1: 296, yC: 49, h: 28, tailTop: 8,  wingX: 118, wingW: 76, winCount: 42, doors: [38, 98, 162, 212, 252], engR: 11.2, raked: true, label: '777-300ER' },
    b778:     { kind: 'wide',    x0: 10,  x1: 294, yC: 49, h: 28, tailTop: 8,  wingX: 116, wingW: 78, winCount: 40, doors: [40, 100, 160, 208, 248], engR: 11.5, chevron: true, raked: true, label: '777-8' },
    b779:     { kind: 'wide',    x0: 6,   x1: 298, yC: 49, h: 28, tailTop: 7,  wingX: 116, wingW: 82, winCount: 46, doors: [36, 94, 158, 214, 254], engR: 11.8, chevron: true, raked: true, label: '777-9' },
    b748:     { kind: 'b747',    x0: 8,   x1: 296, yC: 52, h: 28, tailTop: 5,  wingX: 112, wingW: 82, winCount: 38, doors: [42, 102, 164, 214, 252], engR: 8.6, chevron: true, label: '747-8I' },
    a380:     { kind: 'a380',    x0: 10,  x1: 294, yC: 50, h: 36, tailTop: 5,  wingX: 112, wingW: 84, winCount: 38, doors: [46, 104, 166, 218, 252], engR: 8.6, label: 'A380-800' },

    // Cargo Freighters (11)
    a320f:    { kind: 'narrow',  freighter: true, x0: 20, x1: 282, yC: 49, h: 22, tailTop: 13, wingX: 118, wingW: 58, winCount: 0, doors: [50, 236], cargoDoor: { x: 64, w: 28 }, engR: 7.0, label: 'A320P2F' },
    b738f:    { kind: 'b737',    freighter: true, x0: 22, x1: 280, yC: 49, h: 22, tailTop: 14, wingX: 116, wingW: 58, winCount: 0, doors: [50, 234], cargoDoor: { x: 64, w: 28 }, engR: 6.8, label: '737-800BCF' },
    a321f:    { kind: 'narrow',  freighter: true, x0: 14, x1: 288, yC: 49, h: 22, tailTop: 12, wingX: 122, wingW: 62, winCount: 0, doors: [42, 246], cargoDoor: { x: 58, w: 32 }, engR: 7.2, label: 'A321P2F' },
    b752f:    { kind: 'narrow',  freighter: true, x0: 14, x1: 288, yC: 49, h: 21, tailTop: 11, wingX: 118, wingW: 62, winCount: 0, doors: [44, 246], cargoDoor: { x: 60, w: 32 }, engR: 8.0, label: '757-200PCF' },
    b763f:    { kind: 'wide',    freighter: true, x0: 18, x1: 284, yC: 49, h: 25, tailTop: 11, wingX: 116, wingW: 64, winCount: 0, doors: [48, 238], cargoDoor: { x: 60, w: 32 }, engR: 8.6, label: '767-300F' },
    a333f:    { kind: 'wide',    freighter: true, x0: 12, x1: 290, yC: 49, h: 26, tailTop: 9,  wingX: 114, wingW: 70, winCount: 0, doors: [42, 244], cargoDoor: { x: 56, w: 36 }, engR: 9.0, label: 'A330-300P2F' },
    a330f:    { kind: 'wide',    freighter: true, x0: 14, x1: 288, yC: 49, h: 26, tailTop: 9,  wingX: 114, wingW: 68, winCount: 0, doors: [44, 240], cargoDoor: { x: 58, w: 34 }, engR: 9.0, sharklet: true, label: 'A330-200F' },
    b777f:    { kind: 'wide',    freighter: true, x0: 10, x1: 294, yC: 49, h: 28, tailTop: 8,  wingX: 116, wingW: 74, winCount: 0, doors: [40, 248], cargoDoor: { x: 56, w: 38 }, engR: 11.2, raked: true, label: '777F' },
    a350f:    { kind: 'wide',    freighter: true, x0: 10, x1: 294, yC: 49, h: 27, tailTop: 8,  wingX: 116, wingW: 76, winCount: 0, doors: [40, 250], cargoDoor: { x: 54, w: 40 }, engR: 10.2, mask: true, sharklet: true, label: 'A350F' },
    b778f:    { kind: 'wide',    freighter: true, x0: 10, x1: 294, yC: 49, h: 28, tailTop: 8,  wingX: 116, wingW: 78, winCount: 0, doors: [40, 248], cargoDoor: { x: 54, w: 40 }, engR: 11.5, chevron: true, raked: true, label: '777-8F' },
    b748f:    { kind: 'b747',    freighter: true, x0: 8,  x1: 296, yC: 52, h: 28, tailTop: 5,  wingX: 112, wingW: 82, winCount: 0, doors: [42, 252], cargoDoor: { x: 184, w: 36 }, engR: 8.6, chevron: true, label: '747-8F' }
  };

  function buildFuselagePath(sp) {
    var x0 = sp.x0, x1 = sp.x1, yC = sp.yC, r = sp.h / 2;
    if (sp.kind === 'b747') {
      // Iconic Boeing 747-8 upper-deck hump behind the nose
      var humpEnd = sp.freighter ? x0 + 84 : x0 + 114;
      var humpTop = yC - r - 8.5;
      return 'M ' + x0 + ' ' + (yC + 4) +
        ' C ' + x0 + ' ' + (yC - 4) + ', ' + (x0 + 16) + ' ' + (humpTop + 3) + ', ' + (x0 + 36) + ' ' + humpTop +
        ' L ' + humpEnd + ' ' + humpTop +
        ' C ' + (humpEnd + 14) + ' ' + humpTop + ', ' + (humpEnd + 20) + ' ' + (yC - r) + ', ' + (humpEnd + 34) + ' ' + (yC - r) +
        ' L ' + (x1 - 56) + ' ' + (yC - r) +
        ' C ' + (x1 - 24) + ' ' + (yC - r + 1) + ', ' + (x1 - 6) + ' ' + (yC - 6) + ', ' + x1 + ' ' + (yC - 2) +
        ' C ' + (x1 - 6) + ' ' + (yC + 7) + ', ' + (x1 - 30) + ' ' + (yC + r) + ', ' + (x1 - 62) + ' ' + (yC + r) +
        ' L ' + (x0 + 44) + ' ' + (yC + r) +
        ' C ' + (x0 + 16) + ' ' + (yC + r) + ', ' + x0 + ' ' + (yC + 12) + ', ' + x0 + ' ' + (yC + 4) + ' Z';
    }
    if (sp.kind === 'a380') {
      // Iconic double-deck bulbous nose & towering fuselage profile
      return 'M ' + x0 + ' ' + (yC + 4) +
        ' C ' + x0 + ' ' + (yC - 8) + ', ' + (x0 + 18) + ' ' + (yC - r - 1) + ', ' + (x0 + 52) + ' ' + (yC - r) +
        ' L ' + (x1 - 56) + ' ' + (yC - r) +
        ' C ' + (x1 - 24) + ' ' + (yC - r + 2) + ', ' + (x1 - 4) + ' ' + (yC - 8) + ', ' + x1 + ' ' + (yC - 3) +
        ' C ' + (x1 - 4) + ' ' + (yC + 7) + ', ' + (x1 - 28) + ' ' + (yC + r) + ', ' + (x1 - 62) + ' ' + (yC + r) +
        ' L ' + (x0 + 48) + ' ' + (yC + r) +
        ' C ' + (x0 + 18) + ' ' + (yC + r) + ', ' + x0 + ' ' + (yC + 14) + ', ' + x0 + ' ' + (yC + 4) + ' Z';
    }
    var noseLen = sp.kind === 'b737' ? 30 : (sp.kind === 'prop' ? 28 : 34);
    var noseDip = sp.kind === 'b737' ? 3 : 1;
    var tailTipY = sp.kind === 'rear' || sp.kind === 'prop' ? yC - 5 : yC - 3;
    return 'M ' + x0 + ' ' + (yC + noseDip) +
      ' C ' + (x0 + 2) + ' ' + (yC - r * 0.65) + ', ' + (x0 + noseLen * 0.55) + ' ' + (yC - r) + ', ' + (x0 + noseLen) + ' ' + (yC - r) +
      ' L ' + (x1 - 52) + ' ' + (yC - r) +
      ' C ' + (x1 - 26) + ' ' + (yC - r + 1) + ', ' + (x1 - 10) + ' ' + (tailTipY - 4) + ', ' + x1 + ' ' + tailTipY +
      ' C ' + (x1 - 10) + ' ' + (tailTipY + 9) + ', ' + (x1 - 30) + ' ' + (yC + r) + ', ' + (x1 - 58) + ' ' + (yC + r) +
      ' L ' + (x0 + noseLen + 2) + ' ' + (yC + r) +
      ' C ' + (x0 + noseLen * 0.5) + ' ' + (yC + r) + ', ' + (x0 + 1) + ' ' + (yC + r * 0.58) + ', ' + x0 + ' ' + (yC + noseDip) + ' Z';
  }

  function buildTailPath(sp) {
    var yBase = sp.yC - sp.h / 2 + 4;
    if (sp.kind === 'prop' || sp.kind === 'rear') {
      // Swept T-tail stabilizer
      return 'M ' + (sp.x1 - 48) + ' ' + yBase +
        ' L ' + (sp.x1 - 18) + ' ' + sp.tailTop +
        ' L ' + (sp.x1 - 2) + ' ' + sp.tailTop +
        ' L ' + (sp.x1 - 14) + ' ' + (yBase + 4) + ' Z';
    }
    var leadX = sp.x1 - (sp.kind === 'a380' ? 68 : (sp.kind === 'b747' ? 66 : (sp.kind === 'wide' ? 62 : 52)));
    var topX1 = sp.x1 - (sp.kind === 'a380' || sp.kind === 'b747' ? 24 : 20);
    var topX2 = sp.x1 - (sp.kind === 'a380' || sp.kind === 'b747' ? 4 : 5);
    return 'M ' + leadX + ' ' + yBase +
      ' L ' + topX1 + ' ' + sp.tailTop +
      ' L ' + topX2 + ' ' + sp.tailTop +
      ' L ' + (sp.x1 - 10) + ' ' + (yBase + 6) + ' Z';
  }

  function renderLiveryOverlay(sp, liv) {
    var p = liv.primary, s = liv.secondary, pat = liv.pattern;
    var yC = sp.yC, r = sp.h / 2;
    if (pat === 'stripe') {
      return '<rect x="' + sp.x0 + '" y="' + (yC + 1) + '" width="' + (sp.x1 - sp.x0) + '" height="4.5" fill="' + p + '"/>' +
        '<rect x="' + sp.x0 + '" y="' + (yC + 5.5) + '" width="' + (sp.x1 - sp.x0) + '" height="2" fill="' + s + '"/>';
    }
    if (pat === 'wave') {
      return '<path d="M ' + (sp.x0 + 18) + ' ' + (yC + 8) + ' Q ' + (sp.x0 + 98) + ' ' + (yC - 4) + ' ' + (sp.x1 - 80) + ' ' + (yC + 6) + ' T ' + sp.x1 + ' ' + (yC - r + 2) + ' L ' + sp.x1 + ' ' + (yC + r + 2) + ' L ' + sp.x0 + ' ' + (yC + r + 2) + ' Z" fill="' + p + '" opacity="0.90"/>' +
        '<path d="M ' + (sp.x0 + 22) + ' ' + (yC + 10) + ' Q ' + (sp.x0 + 106) + ' ' + (yC - 1) + ' ' + (sp.x1 - 74) + ' ' + (yC + 8) + ' T ' + sp.x1 + ' ' + (yC - 2) + '" stroke="' + s + '" stroke-width="1.8" fill="none"/>';
    }
    if (pat === 'chevron') {
      return '<polygon points="' + (sp.x1 - 88) + ',' + (yC + r + 2) + ' ' + (sp.x1 - 46) + ',' + (yC - r - 2) + ' ' + (sp.x1 - 24) + ',' + (yC - r - 2) + ' ' + (sp.x1 - 62) + ',' + (yC + r + 2) + '" fill="' + p + '"/>' +
        '<polygon points="' + (sp.x1 - 104) + ',' + (yC + r + 2) + ' ' + (sp.x1 - 62) + ',' + (yC - r - 2) + ' ' + (sp.x1 - 50) + ',' + (yC - r - 2) + ' ' + (sp.x1 - 92) + ',' + (yC + r + 2) + '" fill="' + s + '"/>';
    }
    return '<rect x="' + (sp.x0 + 14) + '" y="' + (yC + r - 6.5) + '" width="' + (sp.x1 - sp.x0 - 20) + '" height="3.2" fill="' + p + '"/>';
  }

  function renderProfile(typeId, livery, opts) {
    opts = opts || {};
    var sp = SPECS[typeId] || SPECS.a320neo;
    var liv = getLiveryColors(typeId, livery);
    var isLight = window.FL.getTheme() === 'light';
    var uid = makeUid('ac');
    var fusePath = buildFuselagePath(sp);
    var tailPath = buildTailPath(sp);
    var h = opts.height || 66;
    var bgGrid = opts.blueprint
      ? '<pattern id="' + uid + '_g" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M 16 0 L 0 0 0 16" fill="none" stroke="' + (isLight ? 'rgba(29,79,145,0.09)' : 'rgba(148,163,184,0.08)') + '" stroke-width="0.7"/></pattern><rect width="320" height="96" fill="url(#' + uid + '_g)"/>'
      : '';

    var fuseTop = isLight ? '#ffffff' : '#dce4ee';
    var fuseBot = isLight ? '#cbd5e1' : '#94a3b8';
    var strokeCol = isLight ? '#475569' : '#334155';
    var wingCol = isLight ? '#94a3b8' : '#7b8a9e';

    // Windows (passenger) or Main-Deck Cargo Door + CARGO stencil (freighter)
    var wins = '';
    if (sp.freighter) {
      var cd = sp.cargoDoor || { x: 60, w: 32 };
      var cdY = sp.yC - sp.h / 2 + 2.6;
      var cdH = sp.h * 0.52;
      var stencilX = sp.kind === 'b747' ? Math.round(sp.x0 + 116) : Math.round((cd.x + cd.w + sp.x1 - 56) / 2);
      var stencilY = sp.yC - 1.2;
      var stencilCol = isLight ? '#334155' : '#1e293b';
      var noseSeam = sp.kind === 'b747'
        ? '<path d="M ' + (sp.x0 + 3) + ' ' + (sp.yC - 1) + ' Q ' + (sp.x0 + 24) + ' ' + (sp.yC - 4) + ' ' + (sp.x0 + 32) + ' ' + (sp.yC + 10) + '" fill="none" stroke="' + strokeCol + '" stroke-width="0.85" stroke-dasharray="2.5 1.8" opacity="0.75"/>'
        : '';
      wins = noseSeam +
        '<rect x="' + cd.x + '" y="' + cdY.toFixed(1) + '" width="' + cd.w + '" height="' + cdH.toFixed(1) + '" rx="1.2" fill="' + (isLight ? 'rgba(20,32,48,0.06)' : 'rgba(15,23,42,0.16)') + '" stroke="' + strokeCol + '" stroke-width="0.95"/>' +
        '<line x1="' + (cd.x + 4) + '" y1="' + (cdY + 2.2).toFixed(1) + '" x2="' + (cd.x + cd.w - 4) + '" y2="' + (cdY + 2.2).toFixed(1) + '" stroke="' + strokeCol + '" stroke-width="0.6" opacity="0.7"/>' +
        '<line x1="' + (cd.x + 2) + '" y1="' + (cdY + cdH - 2.2).toFixed(1) + '" x2="' + (cd.x + cd.w - 2) + '" y2="' + (cdY + cdH - 2.2).toFixed(1) + '" stroke="' + strokeCol + '" stroke-width="0.55" stroke-dasharray="2.5 2" opacity="0.65"/>' +
        '<rect x="' + (sp.x1 - 92) + '" y="' + (sp.yC + sp.h / 2 - 7.5).toFixed(1) + '" width="14" height="5.5" rx="0.8" fill="none" stroke="' + strokeCol + '" stroke-width="0.6" opacity="0.55"/>' +
        '<text x="' + stencilX + '" y="' + stencilY.toFixed(1) + '" fill="' + stencilCol + '" font-size="' + (sp.kind === 'wide' || sp.kind === 'b747' ? '7.2' : '6.4') + '" font-weight="800" letter-spacing="1.6" text-anchor="middle" font-family="Consolas, monospace" opacity="0.72">CARGO</text>';
    } else if (sp.kind === 'b747') {
      // Iconic upper-deck hump windows + full main-deck window row
      for (var hw = 0; hw < 14; hw++) {
        wins += '<rect x="' + (sp.x0 + 44 + hw * 5.2) + '" y="' + (sp.yC - sp.h / 2 - 4.2) + '" width="2.2" height="2.9" rx="0.9" fill="#1e293b" opacity="0.82"/>';
      }
      var startX7 = sp.x0 + 26, endX7 = sp.x1 - 58, step7 = (endX7 - startX7) / Math.max(1, sp.winCount - 1);
      for (var j7 = 0; j7 < sp.winCount; j7++) {
        wins += '<rect x="' + (startX7 + j7 * step7).toFixed(1) + '" y="' + (sp.yC - 3.6) + '" width="2.3" height="3.1" rx="1" fill="#1e293b" opacity="0.80"/>';
      }
    } else if (sp.kind === 'a380') {
      // Upper deck + main deck window rows
      for (var uw = 0; uw < 26; uw++) {
        wins += '<rect x="' + (sp.x0 + 50 + uw * 6.5) + '" y="' + (sp.yC - 11.5) + '" width="2.4" height="3.1" rx="1" fill="#1e293b" opacity="0.82"/>';
      }
      for (var mw = 0; mw < 33; mw++) {
        wins += '<rect x="' + (sp.x0 + 36 + mw * 5.7).toFixed(1) + '" y="' + (sp.yC - 1.5) + '" width="2.4" height="3.1" rx="1" fill="#1e293b" opacity="0.82"/>';
      }
    } else {
      var startX = sp.x0 + 38, endX = sp.x1 - 58, step = (endX - startX) / Math.max(1, sp.winCount - 1);
      for (var i = 0; i < sp.winCount; i++) {
        wins += '<rect x="' + (startX + i * step).toFixed(1) + '" y="' + (sp.yC - 4.2) + '" width="2.3" height="3.2" rx="1" fill="#1e293b" opacity="0.80"/>';
      }
    }

    // Doors
    var doors = sp.doors.map(function (dx) {
      var dh = sp.kind === 'a380' ? 9 : 8.5;
      return '<rect x="' + dx + '" y="' + (sp.yC - 5) + '" width="4.4" height="' + dh + '" rx="1" fill="none" stroke="' + strokeCol + '" stroke-width="0.65" opacity="0.65"/>';
    }).join('');

    // Cockpit windshield (+ optional Airbus raccoon mask)
    var mask = sp.mask
      ? '<path d="M ' + (sp.x0 + 9) + ' ' + (sp.yC - 7.5) + ' L ' + (sp.x0 + 25) + ' ' + (sp.yC - 8.5) + ' L ' + (sp.x0 + 26) + ' ' + (sp.yC - 3.5) + ' L ' + (sp.x0 + 6) + ' ' + (sp.yC - 3) + ' Z" fill="#0f172a"/>'
      : '<path d="M ' + (sp.x0 + 11) + ' ' + (sp.yC - 7.2) + ' L ' + (sp.x0 + 24) + ' ' + (sp.yC - 8) + ' L ' + (sp.x0 + 24) + ' ' + (sp.yC - 3.8) + ' L ' + (sp.x0 + 9) + ' ' + (sp.yC - 3.4) + ' Z" fill="#1e293b"/>';
    if (sp.kind === 'a380') {
      mask = '<path d="M ' + (sp.x0 + 10) + ' ' + (sp.yC - 5.5) + ' L ' + (sp.x0 + 26) + ' ' + (sp.yC - 7) + ' L ' + (sp.x0 + 26) + ' ' + (sp.yC - 2.5) + ' L ' + (sp.x0 + 8) + ' ' + (yCMinus(sp, 2)) + ' Z" fill="#1e293b"/>';
    } else if (sp.kind === 'b747') {
      var ht = sp.yC - sp.h / 2 - 8.5;
      mask = '<path d="M ' + (sp.x0 + 20) + ' ' + (ht + 2.5) + ' L ' + (sp.x0 + 36) + ' ' + (ht + 1.8) + ' L ' + (sp.x0 + 37) + ' ' + (ht + 6.2) + ' L ' + (sp.x0 + 16) + ' ' + (ht + 6.8) + ' Z" fill="#1e293b"/>';
    }

    // Wings & Engines (unique per family!)
    var propOrEng = '';
    if (sp.kind === 'prop') {
      // High wing + turboprop nacelle + spinning blur disc
      propOrEng =
        '<path d="M ' + sp.wingX + ' ' + (sp.yC - sp.h / 2 + 2) + ' L ' + (sp.wingX + sp.wingW) + ' ' + (sp.yC - sp.h / 2 + 2) + ' L ' + (sp.wingX + sp.wingW - 10) + ' ' + (sp.yC - sp.h / 2 - 4) + ' L ' + (sp.wingX + 8) + ' ' + (sp.yC - sp.h / 2 - 4) + ' Z" fill="' + wingCol + '" stroke="' + strokeCol + '" stroke-width="0.6"/>' +
        '<path d="M ' + (sp.wingX + 10) + ' ' + (sp.yC - 7) + ' L ' + (sp.wingX + 42) + ' ' + (sp.yC - 7) + ' L ' + (sp.wingX + 46) + ' ' + (sp.yC - 1) + ' L ' + (sp.wingX + 10) + ' ' + (sp.yC - 1) + ' Z" fill="' + liv.primary + '" stroke="' + strokeCol + '" stroke-width="0.6"/>' +
        '<ellipse cx="' + (sp.wingX + 8) + '" cy="' + (sp.yC - 4) + '" rx="1.6" ry="15" fill="#475569" opacity="0.45"/>' +
        '<line x1="' + (sp.wingX + 8) + '" y1="' + (sp.yC - 18) + '" x2="' + (sp.wingX + 8) + '" y2="' + (sp.yC + 10) + '" stroke="#1e293b" stroke-width="1.3"/>' +
        '<path d="M ' + (sp.x1 - 36) + ' ' + sp.tailTop + ' L ' + (sp.x1 - 4) + ' ' + sp.tailTop + ' L ' + (sp.x1 - 2) + ' ' + (sp.tailTop + 4) + ' L ' + (sp.x1 - 32) + ' ' + (sp.tailTop + 4) + ' Z" fill="' + wingCol + '" stroke="' + strokeCol + '" stroke-width="0.5"/>';
    } else if (sp.kind === 'rear') {
      // CRJ T-tail + aft fuselage-mounted twin engines
      propOrEng =
        '<path d="M ' + sp.wingX + ' ' + (sp.yC + 2) + ' L ' + (sp.wingX + sp.wingW) + ' ' + (sp.yC + 2) + ' L ' + (sp.wingX + sp.wingW + 24) + ' ' + (sp.yC + 14) + ' L ' + (sp.wingX + 28) + ' ' + (sp.yC + 14) + ' Z" fill="' + wingCol + '" stroke="' + strokeCol + '" stroke-width="0.6"/>' +
        '<rect x="' + (sp.x1 - 74) + '" y="' + (sp.yC - 8) + '" width="27" height="9" rx="4.2" fill="' + liv.primary + '" stroke="' + strokeCol + '" stroke-width="0.7"/>' +
        '<rect x="' + (sp.x1 - 73) + '" y="' + (sp.yC - 7) + '" width="5" height="7" rx="1.5" fill="#1e293b"/>' +
        '<path d="M ' + (sp.x1 - 36) + ' ' + sp.tailTop + ' L ' + (sp.x1 - 2) + ' ' + sp.tailTop + ' L ' + (sp.x1) + ' ' + (sp.tailTop + 4) + ' L ' + (sp.x1 - 32) + ' ' + (sp.tailTop + 4) + ' Z" fill="' + wingCol + '" stroke="' + strokeCol + '" stroke-width="0.5"/>';
    } else if (sp.kind === 'a380' || sp.kind === 'b747') {
      // Quad-jet widebody swept wing + 4 underwing engines (inner & outer)
      var c7 = sp.chevron ? '<path d="M ' + (sp.wingX + 28) + ' ' + (sp.yC + 12) + ' L ' + (sp.wingX + 32) + ' ' + (sp.yC + 14.5) + ' L ' + (sp.wingX + 28) + ' ' + (sp.yC + 17) + ' L ' + (sp.wingX + 32) + ' ' + (sp.yC + 19.5) + ' L ' + (sp.wingX + 28) + ' ' + (sp.yC + 22) + '" stroke="#0f172a" stroke-width="0.85" fill="none"/>' : '';
      propOrEng =
        '<path d="M ' + (sp.wingX - 10) + ' ' + (sp.yC + 7) + ' L ' + (sp.wingX + sp.wingW + 10) + ' ' + (sp.yC + 7) + ' L ' + (sp.wingX + sp.wingW + 30) + ' ' + (sp.yC + 22) + ' L ' + (sp.wingX + 36) + ' ' + (sp.yC + 22) + ' Z" fill="' + wingCol + '" stroke="' + strokeCol + '" stroke-width="0.7"/>' +
        '<rect x="' + (sp.wingX + 8) + '" y="' + (sp.yC + 12) + '" width="24" height="10.5" rx="4.5" fill="' + fuseBot + '" stroke="' + strokeCol + '" stroke-width="0.7"/>' +
        '<rect x="' + (sp.wingX + 8) + '" y="' + (sp.yC + 13) + '" width="5" height="8.5" rx="1.5" fill="#1e293b"/>' + c7 +
        '<rect x="' + (sp.wingX + 42) + '" y="' + (sp.yC + 16) + '" width="20" height="9" rx="3.8" fill="' + fuseBot + '" stroke="' + strokeCol + '" stroke-width="0.65"/>' +
        '<rect x="' + (sp.wingX + 42) + '" y="' + (sp.yC + 17) + '" width="4" height="7" rx="1.2" fill="#1e293b"/>' +
        '<path d="M ' + (sp.x1 - 56) + ' ' + (sp.yC + 5) + ' L ' + (sp.x1 - 14) + ' ' + (sp.yC + 5) + ' L ' + (sp.x1 - 4) + ' ' + (sp.yC + 13) + ' L ' + (sp.x1 - 36) + ' ' + (sp.yC + 13) + ' Z" fill="' + wingCol + '" stroke="' + strokeCol + '" stroke-width="0.6"/>';
    } else {
      // Modern underwing turbofan + pylon + optional chevron/sharklet/splitWing/raked wingtip
      var eW = Math.round(sp.engR * 3.1), eH = Math.round(sp.engR * 1.45);
      var ex = sp.wingX + 6, ey = sp.yC + sp.h / 2 - 4;
      var wingTipX = sp.wingX + sp.wingW + 28, wingTipY = sp.yC + sp.h / 2 + 8;
      var tipSvg = '';
      if (sp.sharklet) {
        tipSvg = '<path d="M ' + (wingTipX - 3) + ' ' + wingTipY + ' L ' + (wingTipX + 2) + ' ' + (wingTipY - 8) + ' L ' + (wingTipX + 5) + ' ' + (wingTipY - 7) + ' L ' + (wingTipX + 1) + ' ' + wingTipY + ' Z" fill="' + liv.primary + '" stroke="' + strokeCol + '" stroke-width="0.55"/>';
      } else if (sp.splitWing) {
        tipSvg = '<path d="M ' + (wingTipX - 3) + ' ' + wingTipY + ' L ' + (wingTipX + 2) + ' ' + (wingTipY - 7.5) + ' L ' + (wingTipX + 4.5) + ' ' + (wingTipY - 6.8) + ' L ' + (wingTipX + 1) + ' ' + wingTipY + ' Z" fill="' + liv.primary + '" stroke="' + strokeCol + '" stroke-width="0.5"/>' +
          '<path d="M ' + (wingTipX - 2) + ' ' + wingTipY + ' L ' + (wingTipX + 3.2) + ' ' + (wingTipY + 5.2) + ' L ' + (wingTipX + 5.2) + ' ' + (wingTipY + 4.6) + ' L ' + (wingTipX + 1) + ' ' + wingTipY + ' Z" fill="' + liv.secondary + '" stroke="' + strokeCol + '" stroke-width="0.45"/>';
      } else if (sp.raked) {
        tipSvg = '<path d="M ' + (wingTipX - 4) + ' ' + (wingTipY - 2.2) + ' L ' + (wingTipX + 8) + ' ' + (wingTipY - 3.6) + ' L ' + (wingTipX + 9.2) + ' ' + (wingTipY - 1.2) + ' L ' + wingTipX + ' ' + wingTipY + ' Z" fill="' + wingCol + '" stroke="' + strokeCol + '" stroke-width="0.55"/>';
      }
      var chev = sp.chevron ? '<path d="M ' + (ex + eW - 4) + ' ' + ey + ' L ' + (ex + eW) + ' ' + (ey + eH * 0.25) + ' L ' + (ex + eW - 4) + ' ' + (ey + eH * 0.5) + ' L ' + (ex + eW) + ' ' + (ey + eH * 0.75) + ' L ' + (ex + eW - 4) + ' ' + (ey + eH) + '" stroke="#0f172a" stroke-width="0.9" fill="none"/>' : '';
      propOrEng =
        '<path d="M ' + sp.wingX + ' ' + (sp.yC + sp.h / 2 - 7) + ' L ' + (sp.wingX + sp.wingW) + ' ' + (sp.yC + sp.h / 2 - 7) + ' L ' + wingTipX + ' ' + wingTipY + ' L ' + (sp.wingX + 34) + ' ' + wingTipY + ' Z" fill="' + wingCol + '" stroke="' + strokeCol + '" stroke-width="0.65"/>' +
        tipSvg +
        '<rect x="' + ex + '" y="' + ey + '" width="' + eW + '" height="' + eH + '" rx="' + (eH / 2.2) + '" fill="' + (isLight ? '#e2e8f0' : '#cbd5e1') + '" stroke="' + strokeCol + '" stroke-width="0.7"/>' +
        '<rect x="' + (ex + 2) + '" y="' + (ey + 1.2) + '" width="' + Math.round(eW * 0.22) + '" height="' + (eH - 2.4) + '" rx="1.8" fill="#1e293b"/>' +
        chev +
        '<rect x="' + (ex + 3) + '" y="' + (ey + eH * 0.34) + '" width="' + (eW - 6) + '" height="2.2" fill="' + liv.primary + '" opacity="0.85"/>' +
        '<path d="M ' + (sp.x1 - 50) + ' ' + (sp.yC + 3) + ' L ' + (sp.x1 - 12) + ' ' + (sp.yC + 3) + ' L ' + (sp.x1 - 2) + ' ' + (sp.yC + 10) + ' L ' + (sp.x1 - 30) + ' ' + (sp.yC + 10) + ' Z" fill="' + wingCol + '" stroke="' + strokeCol + '" stroke-width="0.55"/>';
    }

    var tailBadge = liv.iata
      ? '<text x="' + (sp.x1 - (sp.kind === 'a380' || sp.kind === 'b747' ? 28 : 24)) + '" y="' + (sp.tailTop + (sp.kind === 'a380' || sp.kind === 'b747' ? 22 : 16)) + '" fill="#ffffff" font-size="9.5" font-weight="800" text-anchor="middle" font-family="Consolas, monospace">' + esc(liv.iata) + '</text>'
      : '';

    var metaTxt = opts.blueprint
      ? '<text x="8" y="90" fill="' + (isLight ? '#64748b' : '#94a3b8') + '" font-size="8" font-family="Consolas, monospace">' + esc(sp.label) + ' · ' + esc(liv.pattern.toUpperCase()) + '</text>'
      : '';

    var shadow = '<ellipse cx="160" cy="84" rx="115" ry="3.2" fill="' + (isLight ? 'rgba(20,32,48,0.10)' : 'rgba(0,0,0,0.28)') + '"/>';

    return '<svg viewBox="0 0 320 96" class="' + (opts.className || 'ac-profile-svg') + '" style="height:' + h + 'px" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
        '<linearGradient id="' + uid + '_f" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + fuseTop + '"/><stop offset="65%" stop-color="' + fuseTop + '"/><stop offset="100%" stop-color="' + fuseBot + '"/></linearGradient>' +
        '<clipPath id="' + uid + '_c"><path d="' + fusePath + '"/></clipPath>' +
      '</defs>' +
      bgGrid + shadow +
      '<path d="' + tailPath + '" fill="' + liv.primary + '" stroke="' + strokeCol + '" stroke-width="0.7"/>' +
      '<path d="' + fusePath + '" fill="url(#' + uid + '_f)" stroke="' + strokeCol + '" stroke-width="0.85"/>' +
      '<g clip-path="url(#' + uid + '_c)">' + renderLiveryOverlay(sp, liv) + '</g>' +
      mask + wins + doors + propOrEng + tailBadge + metaTxt +
    '</svg>';
  }

  function yCMinus(sp, d) { return sp.yC - d; }

  // ===================== AUTHENTIC TOP-DOWN CABIN SEAT MAP =====================
  function buildCabinRows(count, cols, cls) {
    var rows = [], rem = Math.max(0, count || 0);
    while (rem > 0) {
      var take = Math.min(cols, rem);
      rows.push({ cls: cls, seats: take, cols: cols });
      rem -= take;
    }
    return rows;
  }

  function distributeGroups(seatCount, groups) {
    // Spread seats across left/middle/right blocks separated by aisles
    var total = groups.reduce(function (a, b) { return a + b; }, 0);
    var rowHtml = '', left = seatCount;
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi];
      if (gi > 0) rowHtml += '<span class="sm-aisle"></span>';
      rowHtml += '<span class="sm-blk">';
      for (var s = 0; s < g; s++) {
        var filled = left > 0;
        left -= 1;
        rowHtml += '<i class="sm-seat' + (filled ? '' : ' empty') + '"></i>';
      }
      rowHtml += '</span>';
    }
    return { html: rowHtml, total: total };
  }

  function renderDeck(title, layoutLabel, fCount, bCount, eCount, lay, isUpper, lavCount) {
    var fGroups = lay.firstCols || [1, 1];
    var bGroups = lay.bizCols || [2, 2];
    var eGroups = lay.ecoCols || [3, 3];
    var fPerRow = fGroups.reduce(function (a, b) { return a + b; }, 0);
    var bPerRow = bGroups.reduce(function (a, b) { return a + b; }, 0);
    var ePerRow = eGroups.reduce(function (a, b) { return a + b; }, 0);

    var fRows = buildCabinRows(fCount, fPerRow, 'first');
    var bRows = buildCabinRows(bCount, bPerRow, 'biz');
    var eRows = buildCabinRows(eCount, ePerRow, 'eco');
    var allRows = fRows.concat(bRows, eRows);
    var wingStart = Math.max(2, Math.floor(allRows.length * 0.34));
    var wingEnd = Math.min(allRows.length - 1, Math.floor(allRows.length * 0.62));

    var rowsHtml = '';
    var rowNo = 1;
    allRows.forEach(function (r, idx) {
      var groups = r.cls === 'first' ? fGroups : (r.cls === 'biz' ? bGroups : eGroups);
      var d = distributeGroups(r.seats, groups);
      var isWing = idx >= wingStart && idx <= wingEnd;
      var clsSep = (idx > 0 && allRows[idx - 1].cls !== r.cls) ? '<div class="sm-bulkhead"></div>' : '';
      rowsHtml += clsSep +
        '<div class="sm-row ' + r.cls + (isWing ? ' wing' : '') + '">' +
          '<span class="sm-rn mono">' + rowNo + '</span>' +
          '<div class="sm-seats">' + d.html + '</div>' +
          '<span class="sm-rn mono"></span>' +
        '</div>';
      rowNo += 1;
    });

    if (!allRows.length) {
      rowsHtml = '<div class="sm-empty muted small">—</div>';
    }

    var tr = function (key, fallback, params) {
      return (window.FL && window.FL.t) ? window.FL.t(key, params) : fallback;
    };

    var lavPill = (typeof lavCount === 'number' && lavCount > 0)
      ? ' · LAV ×' + lavCount
      : '';

    return '<div class="sm-deck' + (isUpper ? ' upper' : '') + '">' +
      '<div class="sm-deck-head"><span class="mono">' + esc(title) + '</span><span class="tag blue mono">' + esc(layoutLabel) + '</span></div>' +
      '<div class="sm-fuselage">' +
        '<div class="sm-nose"><div class="sm-cockpit"></div></div>' +
        '<div class="sm-galley mono">' + esc(tr('galleyLbl', 'GALLEY')) + lavPill + '</div>' +
        '<div class="sm-body">' + rowsHtml + '</div>' +
        '<div class="sm-galley mono">' + esc(tr('galleyExitLbl', 'GALLEY · EXIT')) + '</div>' +
        '<div class="sm-tail"></div>' +
      '</div>' +
    '</div>';
  }

  function renderFreighterMap(tp, typeId) {
    var tr = function (key, fallback, params) {
      return (window.FL && window.FL.t) ? window.FL.t(key, params) : fallback;
    };
    var capTon = tp && tp.cargoTon ? tp.cargoTon : 50;
    var isNarrow = capTon < 40;
    var cols = isNarrow ? 1 : 2;
    var rowMap = {
      a320f: 10, b738f: 11, a321f: 14, b752f: 15,
      b763f: 11, a330f: 11, a333f: 13, b777f: 13,
      a350f: 15, b778f: 15, b748f: 17
    };
    var rows = rowMap[typeId] || Math.max(8, Math.round(capTon / (cols === 1 ? 2.2 : 6)));
    var hasNosePos = capTon >= 100;
    var totalPos = rows * cols + (hasNosePos ? 1 : 0);
    var wingStart = Math.floor(rows * 0.32);
    var wingEnd = Math.floor(rows * 0.64);

    var palletStyle = 'display:inline-flex;align-items:center;justify-content:center;height:14px;border-radius:2px;font-size:8px;font-weight:700;letter-spacing:0.3px;border:1px solid var(--amber);background:var(--amber-soft);color:var(--amber);';
    var rowsHtml = '';
    if (hasNosePos) {
      rowsHtml += '<div class="sm-row"><span class="sm-rn mono">N1</span><div class="sm-seats"><span style="' + palletStyle + 'width:46px;">PMC</span></div><span class="sm-rn mono"></span></div>';
    }
    for (var r = 1; r <= rows; r++) {
      var isWing = r >= wingStart && r <= wingEnd;
      var cells = '';
      if (cols === 1) {
        cells = '<span style="' + palletStyle + 'width:56px;">P' + r + ' · ULD</span>';
      } else {
        cells = '<span style="' + palletStyle + 'width:32px;">L' + r + '</span><span class="sm-aisle"></span><span style="' + palletStyle + 'width:32px;">R' + r + '</span>';
      }
      rowsHtml += '<div class="sm-row' + (isWing ? ' wing' : '') + '">' +
        '<span class="sm-rn mono">' + r + '</span>' +
        '<div class="sm-seats">' + cells + '</div>' +
        '<span class="sm-rn mono"></span>' +
      '</div>';
    }

    var legend =
      '<div class="sm-legend">' +
        '<span><i class="sm-sw" style="background:var(--amber);border-radius:2px;"></i>' + esc(tr('mainDeckUld', 'Main Deck ULD (' + totalPos + ' pos)', { n: totalPos })) + '</span>' +
        '<span class="ml-auto mono"><b>' + capTon.toFixed(1) + ' t</b> max</span>' +
      '</div>';

    return '<div class="cabin-blueprint">' + legend +
      '<div class="sm-deck">' +
        '<div class="sm-deck-head"><span class="mono">' + esc(tp ? tp.name : typeId) + '</span><span class="tag amber mono">' + esc(tr('deckCargo', 'MAIN DECK CARGO')) + '</span></div>' +
        '<div class="sm-fuselage">' +
          '<div class="sm-nose"><div class="sm-cockpit"></div></div>' +
          '<div class="sm-galley mono">' + esc(tr('crewRestCargoDoor', 'CREW REST · CARGO DOOR ▸')) + '</div>' +
          '<div class="sm-body">' + rowsHtml + '</div>' +
          '<div class="sm-galley mono">' + esc(tr('bulkHoldCap', 'BULK HOLD · ' + capTon.toFixed(1) + ' t CAP', { ton: capTon.toFixed(1) })) + '</div>' +
          '<div class="sm-tail"></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderSeatMap(typeId, cabin) {
    cabin = cabin || {};
    var tr = function (key, fallback, params) {
      return (window.FL && window.FL.t) ? window.FL.t(key, params) : fallback;
    };
    var tp = (window.FL.AIRCRAFT_MAP && window.FL.AIRCRAFT_MAP[typeId]) || null;
    if (tp && tp.isFreighter === true) {
      return renderFreighterMap(tp, typeId);
    }

    var lay = (tp && tp.cabinLayout) || { ecoCols: [3, 3], bizCols: [2, 2], firstCols: [1, 1], layoutLabel: '3-3', doubleDeck: false };
    var f = cabin.first || 0, b = cabin.biz || 0, e = cabin.eco || 0;
    var total = f + b + e;
    var lavs = typeof cabin.lavatories === 'number'
      ? cabin.lavatories
      : (tp && typeof tp.defaultLavs === 'number' ? tp.defaultLavs : 2);

    var legend =
      '<div class="sm-legend">' +
        (f > 0 ? '<span><i class="sm-sw first"></i>' + esc(tr('clsFirstShort', 'First')) + ' ' + f + '</span>' : '') +
        '<span><i class="sm-sw biz"></i>' + esc(tr('clsBizShort', 'Biz')) + ' ' + b + '</span>' +
        '<span><i class="sm-sw eco"></i>' + esc(tr('clsEcoShort', 'Eco')) + ' ' + e + '</span>' +
        '<span class="tag mono" title="' + esc(tr('lavTooltip', 'Lavatories & Galleys')) + '">LAV ' + lavs + '</span>' +
        '<span class="ml-auto mono muted">Σ ' + total + '</span>' +
      '</div>';

    if (lay.doubleDeck === 'hump') {
      // Boeing 747-8I: iconic 2-2 upper-deck hump hosts Business (or Economy/First overflow on extreme configs)
      var humpBiz = Math.min(b, 36);
      var mainBiz = Math.max(0, b - humpBiz);
      var humpEco = (b === 0 && e > 0) ? Math.min(e, 32) : 0;
      var mainEcoH = Math.max(0, e - humpEco);
      var humpFirst = (b === 0 && e === 0 && f > 0) ? Math.min(f, 16) : 0;
      var mainFirstH = Math.max(0, f - humpFirst);
      var humpLavs = Math.max(1, Math.round(lavs * 0.20));
      var mainLavsH = Math.max(1, lavs - humpLavs);
      return '<div class="cabin-blueprint">' + legend +
        '<div class="sm-decks">' +
          renderDeck(tr('deckMain', 'MAIN DECK'), '3-4-3', mainFirstH, mainBiz, mainEcoH, { ecoCols: [3, 4, 3], bizCols: [2, 2, 2], firstCols: [1, 2, 1] }, false, mainLavsH) +
          renderDeck(tr('deckUpper', 'UPPER DECK'), '2-2', humpFirst, humpBiz, humpEco, { ecoCols: [2, 2], bizCols: [2, 2], firstCols: [1, 1] }, true, humpLavs) +
        '</div>' +
      '</div>';
    }

    if (lay.doubleDeck) {
      // Split A380 realistically: Upper Deck hosts Business (capped) + rear Eco overflow, Main Deck hosts First + overflow
      var upperBiz = Math.min(b, 96);
      var mainBiz = Math.max(0, b - upperBiz);
      var upperEco = Math.min(e, Math.round(e * 0.22));
      var mainEco = Math.max(0, e - upperEco);
      if (f === 0 && mainEco === 0 && mainBiz === 0 && upperBiz > 4) {
        mainBiz = Math.floor(b * 0.5);
        upperBiz = b - mainBiz;
      }
      var upperLavs = Math.max(1, Math.round(lavs * 0.35));
      var mainLavs = Math.max(1, lavs - upperLavs);
      return '<div class="cabin-blueprint">' + legend +
        '<div class="sm-decks">' +
          renderDeck(tr('deckMain', 'MAIN DECK'), '3-4-3', f, mainBiz, mainEco, { ecoCols: [3, 4, 3], bizCols: [2, 2, 2], firstCols: [1, 2, 1] }, false, mainLavs) +
          renderDeck(tr('deckUpper', 'UPPER DECK'), '1-2-1 / 2-4-2', 0, upperBiz, upperEco, { ecoCols: [2, 4, 2], bizCols: [1, 2, 1], firstCols: [1, 1] }, true, upperLavs) +
        '</div>' +
      '</div>';
    }

    return '<div class="cabin-blueprint">' + legend +
      renderDeck((tp ? tp.name : typeId), lay.layoutLabel, f, b, e, lay, false, lavs) +
    '</div>';
  }

  window.FL.AircraftArt = {
    renderProfile: renderProfile,
    renderSeatMap: renderSeatMap,
    getLiveryColors: getLiveryColors
  };
})();
