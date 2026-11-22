const assert = require('assert');
const g = require('../src/geo.js');
let pass = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('ok  -', name); } catch (e) { console.error('FAIL -', name, '\n   ', e.message); process.exitCode = 1; } };
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} got ${a}, want ${b} ±${tol}`);
const dms = (d, m, s) => (d < 0 ? -1 : 1) * (Math.abs(d) + m / 60 + s / 3600);

// Reference: Geoscience Australia Vincenty example (Flinders Peak -> Buninyong): 54972.271 m, 306°52'05.37"
t('vincenty inverse vs published reference', () => {
  const r = g.inverse(dms(-37, 57, 3.7203), dms(144, 25, 29.5244), dms(-37, 39, 10.1561), dms(143, 55, 35.3839));
  near(r.dist, 54972.271, 0.01, 'dist');
  near(r.az1, dms(306, 52, 5.37), 0.0001, 'az1');
});
t('direct/inverse round trip (30 km, az 47°)', () => {
  const p = g.destination(34.7324, 36.7137, 47, 30000);
  const r = g.inverse(34.7324, 36.7137, p.lat, p.lon);
  near(r.dist, 30000, 0.001); near(r.az1, 47, 1e-6);
});
t('equator 1° of longitude = 111319.49 m', () => near(g.inverse(0, 0, 0, 1).dist, 111319.49, 0.01));
t('az reverse differs by ~180', () => { const r = g.inverse(33.5, 36.3, 34.9, 36.7); near(((r.az2 - r.az1 + 540) % 360) - 180, 0, 3); });
t('samplePath spacing <= 30 m', () => { const s = g.samplePath(34.7, 36.7, 34.8, 36.8, 30); assert.ok(s.points.length >= 2); near(s.points[s.points.length - 1].d, s.total, 1e-6); assert.ok(s.total / (s.points.length - 1) <= 30); });

t('parse decimal', () => assert.deepStrictEqual(g.parseCoordPair('34.7324, 36.7137'), { lat: 34.7324, lon: 36.7137 }));
t('parse Arabic digits', () => assert.deepStrictEqual(g.parseCoordPair('٣٤٫٧٣٢٤، ٣٦٫٧١٣٧'), { lat: 34.7324, lon: 36.7137 }));
t('parse DMS with N/E', () => { const r = g.parseCoordPair(`34°43'56.6"N 36°42'49.3"E`); near(r.lat, 34.732389, 1e-5); near(r.lon, 36.713694, 1e-5); });
t('parse DMS with S/W', () => { const r = g.parseCoordPair(`10°30'00"S 20°15'00"W`); near(r.lat, -10.5, 1e-9); near(r.lon, -20.25, 1e-9); });
t('parse hemisphere-first', () => { const r = g.parseCoordPair('N 34.5 E 36.25'); near(r.lat, 34.5, 1e-9); near(r.lon, 36.25, 1e-9); });
t('parse Google Maps @', () => assert.deepStrictEqual(g.parseCoordPair('https://www.google.com/maps/@34.7324,36.7137,17z'), { lat: 34.7324, lon: 36.7137 }));
t('parse Google Maps !3d!4d', () => assert.deepStrictEqual(g.parseCoordPair('https://www.google.com/maps/place/x/data=!3d34.73!4d36.71'), { lat: 34.73, lon: 36.71 }));
t('reject out of range', () => assert.strictEqual(g.parseCoordPair('134.5, 36.2'), null));
t('two sites in one paste', () => { const p = g.extractCoordPairs('34.7324, 36.7137\n34.8001, 36.8002'); assert.strictEqual(p.length, 2); });
t('earth bulge 10 km mid-path (k=4/3) ≈ 1.47 m (hand calc 25/(12.74·4/3))', () => near(g.bulge(5000, 10000), 1.4717, 0.01));
t('fresnel r1 at mid 10 km 5.8 GHz ≈ 11.4 m', () => near(g.fresnelR1(5000, 5000, 5800), 11.35, 0.1));
t('FSPL 10 km 5.8 GHz ≈ 127.7 dB', () => near(g.fspl(10, 5800), 127.7, 0.1));
t('ui minus uses U+2212', () => assert.strictEqual(g.fmt(-58, 0), '−58'));
console.log(`\n${pass} passed`);
