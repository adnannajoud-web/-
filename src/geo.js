/* AirLink — geo: WGS84 geodesy, coordinate parsing, formatting.
 * Pure functions, no DOM. Works in Node (tests) and inlined in the app. */
(function (root) {
  'use strict';
  const A = 6378137.0, F = 1 / 298.257223563, B = A * (1 - F);
  const RAD = Math.PI / 180, DEG = 180 / Math.PI;
  const R_MEAN = 6371008.8;

  const norm360 = (d) => ((d % 360) + 360) % 360;

  function haversine(lat1, lon1, lat2, lon2) {
    const dLat = (lat2 - lat1) * RAD, dLon = (lon2 - lon1) * RAD;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * RAD) * Math.cos(lat2 * RAD) * Math.sin(dLon / 2) ** 2;
    return 2 * R_MEAN * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  function bearingSphere(lat1, lon1, lat2, lon2) {
    const p1 = lat1 * RAD, p2 = lat2 * RAD, dl = (lon2 - lon1) * RAD;
    return norm360(Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) * DEG);
  }

  /** Vincenty inverse on WGS84. Returns {dist (m), az1, az2 (deg, true north)}. */
  function inverse(lat1, lon1, lat2, lon2) {
    if (lat1 === lat2 && lon1 === lon2) return { dist: 0, az1: 0, az2: 0 };
    const U1 = Math.atan((1 - F) * Math.tan(lat1 * RAD)), U2 = Math.atan((1 - F) * Math.tan(lat2 * RAD));
    const L = (lon2 - lon1) * RAD;
    const sU1 = Math.sin(U1), cU1 = Math.cos(U1), sU2 = Math.sin(U2), cU2 = Math.cos(U2);
    let lam = L, lamP, it = 0, sS, cS, sig, sAl, c2A, c2SM, C, sL, cL;
    do {
      sL = Math.sin(lam); cL = Math.cos(lam);
      sS = Math.sqrt((cU2 * sL) ** 2 + (cU1 * sU2 - sU1 * cU2 * cL) ** 2);
      if (sS === 0) return { dist: 0, az1: 0, az2: 0 };
      cS = sU1 * sU2 + cU1 * cU2 * cL;
      sig = Math.atan2(sS, cS);
      sAl = (cU1 * cU2 * sL) / sS;
      c2A = 1 - sAl * sAl;
      c2SM = c2A !== 0 ? cS - (2 * sU1 * sU2) / c2A : 0;
      C = (F / 16) * c2A * (4 + F * (4 - 3 * c2A));
      lamP = lam;
      lam = L + (1 - C) * F * sAl * (sig + C * sS * (c2SM + C * cS * (-1 + 2 * c2SM * c2SM)));
    } while (Math.abs(lam - lamP) > 1e-12 && ++it < 200);
    if (it >= 200) {
      return { dist: haversine(lat1, lon1, lat2, lon2), az1: bearingSphere(lat1, lon1, lat2, lon2), az2: norm360(bearingSphere(lat2, lon2, lat1, lon1) + 180) };
    }
    const u2 = (c2A * (A * A - B * B)) / (B * B);
    const k1 = (Math.sqrt(1 + u2) - 1) / (Math.sqrt(1 + u2) + 1);
    const a = (1 + (k1 * k1) / 4) / (1 - k1);
    const b = k1 * (1 - (3 * k1 * k1) / 8);
    const dS = b * sS * (c2SM + (b / 4) * (cS * (-1 + 2 * c2SM * c2SM) - (b / 6) * c2SM * (-3 + 4 * sS * sS) * (-3 + 4 * c2SM * c2SM)));
    const dist = B * a * (sig - dS);
    const az1 = Math.atan2(cU2 * sL, cU1 * sU2 - sU1 * cU2 * cL) * DEG;
    const az2 = Math.atan2(cU1 * sL, -sU1 * cU2 + cU1 * sU2 * cL) * DEG;
    return { dist, az1: norm360(az1), az2: norm360(az2) };
  }

  /** Vincenty direct. Returns {lat, lon}. */
  function destination(lat, lon, az, dist) {
    const a1 = az * RAD, sA1 = Math.sin(a1), cA1 = Math.cos(a1);
    const tU1 = (1 - F) * Math.tan(lat * RAD), cU1 = 1 / Math.sqrt(1 + tU1 * tU1), sU1 = tU1 * cU1;
    const s1 = Math.atan2(tU1, cA1);
    const sAl = cU1 * sA1, c2A = 1 - sAl * sAl;
    const u2 = (c2A * (A * A - B * B)) / (B * B);
    const k1 = (Math.sqrt(1 + u2) - 1) / (Math.sqrt(1 + u2) + 1);
    const a = (1 + (k1 * k1) / 4) / (1 - k1), b = k1 * (1 - (3 * k1 * k1) / 8);
    let sig = dist / (B * a), sigP, it = 0, c2SM, sS, cS;
    do {
      c2SM = Math.cos(2 * s1 + sig); sS = Math.sin(sig); cS = Math.cos(sig);
      const dS = b * sS * (c2SM + (b / 4) * (cS * (-1 + 2 * c2SM * c2SM) - (b / 6) * c2SM * (-3 + 4 * sS * sS) * (-3 + 4 * c2SM * c2SM)));
      sigP = sig; sig = dist / (B * a) + dS;
    } while (Math.abs(sig - sigP) > 1e-12 && ++it < 100);
    sS = Math.sin(sig); cS = Math.cos(sig);
    const x = sU1 * sS - cU1 * cS * cA1;
    const phi2 = Math.atan2(sU1 * cS + cU1 * sS * cA1, (1 - F) * Math.sqrt(sAl * sAl + x * x));
    const lam = Math.atan2(sS * sA1, cU1 * cS - sU1 * sS * cA1);
    const C = (F / 16) * c2A * (4 + F * (4 - 3 * c2A));
    const Ld = lam - (1 - C) * F * sAl * (sig + C * sS * (c2SM + C * cS * (-1 + 2 * c2SM * c2SM)));
    let lon2 = lon + Ld * DEG; lon2 = ((lon2 + 540) % 360) - 180;
    return { lat: phi2 * DEG, lon: lon2 };
  }

  /** Sample N points along geodesic with spacing <= maxStep (m). Includes endpoints. */
  function samplePath(lat1, lon1, lat2, lon2, maxStep) {
    const inv = inverse(lat1, lon1, lat2, lon2);
    const n = Math.max(1, Math.ceil(inv.dist / (maxStep || 30)));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const d = (inv.dist * i) / n;
      const p = i === 0 ? { lat: lat1, lon: lon1 } : i === n ? { lat: lat2, lon: lon2 } : destination(lat1, lon1, inv.az1, d);
      pts.push({ lat: p.lat, lon: p.lon, d });
    }
    return { total: inv.dist, az1: inv.az1, az2: inv.az2, points: pts };
  }

  // ---------- Coordinate parsing ----------
  const AR_DIGITS = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9, '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9 };
  function latinDigits(s) {
    return String(s).replace(/[٠-٩۰-۹]/g, (c) => AR_DIGITS[c]).replace(/[٫]/g, '.').replace(/[،؛]/g, ',').replace(/[−–—]/g, '-').replace(/[°º˚]/g, '°').replace(/[′ʹ’‘]/g, "'").replace(/[″“”]/g, '"');
  }
  const validLL = (lat, lon) => isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

  /** Parse one DMS/decimal component like `34°43'51.2"N` or `-34.73` or `N 34 43 51`. Returns {v, hemi}. */
  function parseComponent(str) {
    let s = str.trim();
    let hemi = null;
    const hm = s.match(/[NSEW]/i);
    if (hm) { hemi = hm[0].toUpperCase(); s = s.replace(/[NSEW]/gi, ' ').trim(); }
    const nums = s.replace(/[°'"]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!nums.length || nums.length > 3 || nums.some((x) => !/^-?\d+(\.\d+)?$/.test(x))) return null;
    const sign = nums[0].startsWith('-') ? -1 : 1;
    const [d, m = 0, sec = 0] = nums.map((x) => Math.abs(parseFloat(x)));
    if (m >= 60 || sec >= 60) return null;
    let v = sign * (d + m / 60 + sec / 3600);
    if (hemi === 'S' || hemi === 'W') v = -Math.abs(v);
    return { v, hemi };
  }

  /** Parse a single coordinate pair from free text. Returns {lat, lon} or null. */
  function parseCoordPair(text) {
    const s = latinDigits(text).trim();
    if (!s) return null;
    // Google Maps style: @lat,lon  or !3dLAT!4dLON  or ?q=lat,lon  or ll=lat,lon
    let m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || s.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || s.match(/[?&](?:q|ll|query|center)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/);
    if (m && validLL(+m[1], +m[2])) return { lat: +m[1], lon: +m[2] };
    // DMS with hemisphere letters, two components
    const dms = s.match(/([NSns]?\s*-?\d+\s*°?\s*(?:\d+(?:\.\d+)?\s*'?\s*)?(?:\d+(?:\.\d+)?\s*"?\s*)?[NSns]?)\s*[,;\s]\s*([EWew]?\s*-?\d+\s*°?\s*(?:\d+(?:\.\d+)?\s*'?\s*)?(?:\d+(?:\.\d+)?\s*"?\s*)?[EWew]?)/);
    if (/[°'"]|[NSEW]/i.test(s)) {
      // split at the boundary after the first N/S letter or after first comma
      let parts = null;
      const m2 = s.match(/^(.*?[NSns])\s*[,;]?\s*(.*?[EWew])\s*$/) || s.match(/^([NSns].*?\d)\s*[,;]?\s*([EWew].*)$/) || s.match(/^(.+?)\s*[,;]\s*(.+)$/);
      if (m2) parts = [m2[1], m2[2]];
      if (parts) {
        let a = parseComponent(parts[0]), b = parseComponent(parts[1]);
        if (a && b) {
          if (a.hemi === 'E' || a.hemi === 'W' || b.hemi === 'N' || b.hemi === 'S') [a, b] = [b, a];
          if (validLL(a.v, b.v)) return { lat: a.v, lon: b.v };
        }
      }
    }
    // Decimal "lat, lon" (comma, semicolon or whitespace separated)
    m = s.match(/^\(?\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*\)?$/);
    if (m && validLL(+m[1], +m[2])) return { lat: +m[1], lon: +m[2] };
    return null;
  }

  /** Find all coordinate pairs in free text (used for “two sites in one paste”). */
  function extractCoordPairs(text) {
    const out = [];
    const s = latinDigits(text);
    const lines = s.split(/[\n\r]+/).map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      const direct = parseCoordPair(line);
      if (direct) { out.push(direct); continue; }
      // scan decimals inside the line
      const re = /(-?\d{1,3}\.\d{3,})\s*[,;\s]\s*(-?\d{1,3}\.\d{3,})/g;
      let m;
      while ((m = re.exec(line))) if (validLL(+m[1], +m[2])) out.push({ lat: +m[1], lon: +m[2] });
    }
    return out;
  }

  // ---------- Formatting ----------
  const MINUS = '−';
  const fmt = (v, dp, ui = true) => { const s = Number(v).toFixed(dp); return ui ? s.replace('-', MINUS) : s; };
  const fmtCoord = (v) => Number(v).toFixed(6);
  const mapsLink = (lat, lon) => `https://www.google.com/maps?q=${fmtCoord(lat)},${fmtCoord(lon)}`;
  const navLink = (lat, lon) => `https://www.google.com/maps/dir/?api=1&destination=${fmtCoord(lat)},${fmtCoord(lon)}`;

  // ---------- Earth curvature / Fresnel / tilt ----------
  const K_FACTOR = 4 / 3; // standard atmosphere effective earth radius
  /** Earth bulge (m) at distance d1 from A on a path of total length D (m). */
  function bulge(d1, D, k = K_FACTOR) { return (d1 * (D - d1)) / (2 * k * R_MEAN); }
  /** First Fresnel zone radius (m) at d1/d2 (m) for freq (MHz). */
  function fresnelR1(d1, d2, fMHz) {
    const lam = 299792458 / (fMHz * 1e6);
    return Math.sqrt((lam * d1 * d2) / (d1 + d2));
  }
  /** Mechanical tilt (deg, + = up) from point at height hFrom to hTo over distance D with curvature. */
  function tiltDeg(hFrom, hTo, D, k = K_FACTOR) {
    const dh = hTo - hFrom - D * D / (2 * k * R_MEAN);
    return Math.atan2(dh, D) * DEG;
  }
  /** Free-space path loss, dB (d in km, f in MHz). */
  const fspl = (dKm, fMHz) => 20 * Math.log10(dKm) + 20 * Math.log10(fMHz) + 32.44;

  const api = { A, B, F, R_MEAN, norm360, haversine, inverse, destination, samplePath, latinDigits, parseCoordPair, extractCoordPairs, fmt, fmtCoord, mapsLink, navLink, bulge, fresnelR1, tiltDeg, fspl, K_FACTOR, MINUS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.AirLink = root.AirLink || {}; root.AirLink.geo = api; }
})(typeof self !== 'undefined' ? self : globalThis);
