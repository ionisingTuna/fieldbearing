/* Browser-independent survey rules. */
(function (root) {
  'use strict';
  const WIDTH = 720, HEIGHT = 310, COST = Object.freeze({ region: 150, detail: 300 });
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const wrap = (lon) => ((lon + 180) % 360 + 360) % 360 - 180;
  const point = ({ lat, lon }) => [(lon + 180) * 2, (85 - lat) * 2];
  const coordinates = (x, y) => ({ lat: 85 - clamp(y, 0, HEIGHT) / 2, lon: clamp(x, 0, WIDTH) / 2 - 180 });
  const rad = (x) => x * Math.PI / 180;
  function distance(a, b) {
    const dLat = rad(b.lat - a.lat), dLon = rad(wrap(b.lon - a.lon));
    const v = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 6371.0088 * 2 * Math.asin(Math.sqrt(clamp(v, 0, 1)));
  }
  const award = (km, paid = 0) => Math.max(0, Math.round(1000 * Math.exp(-Math.max(0, km) / 1900)) - paid);
  function randomFrom(seed) {
    let n = 2166136261;
    for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
    return () => {
      n = (n + 0x6D2B79F5) | 0;
      let z = Math.imul(n ^ n >>> 15, n | 1);
      z ^= z + Math.imul(z ^ z >>> 7, z | 61);
      return ((z ^ z >>> 14) >>> 0) / 4294967296;
    };
  }
  function survey(photos, random = Math.random, count = 5) {
    const shuffle = (values) => {
      const items = [...values];
      for (let i = items.length - 1; i > 0; i--) {
        const k = Math.floor(random() * (i + 1));
        [items[i], items[k]] = [items[k], items[i]];
      }
      return items;
    };
    const orders = shuffle(photos), first = [], rest = [], seen = new Set();
    for (const p of orders) {
      if (seen.has(p.region)) rest.push(p);
      else { first.push(p); seen.add(p.region); }
    }
    return [...shuffle(first), ...rest].slice(0, count);
  }
  function linkPoints(from, to) {
    const [x, y] = from, [x2, y2] = to, dx = x2 - x;
    if (Math.abs(dx) <= WIDTH / 2) return [[x, y, x2, y2]];
    const exit = dx < 0 ? WIDTH : 0;
    const shifted = x2 + (dx < 0 ? WIDTH : -WIDTH);
    if (shifted === x) return [[x, y, x, y2], [x2, y, x2, y2]];
    const mid = y + (exit - x) * (y2 - y) / (shifted - x);
    return [[x, y, exit, mid], [WIDTH - exit, mid, x2, y2]];
  }
  const game = Object.freeze({ clamp, point, coordinates, distance, award, randomFrom, survey, linkPoints, COST, WIDTH, HEIGHT });
  if (typeof module !== 'undefined' && module.exports) module.exports = game;
  else root.FieldGame = game;
})(globalThis);
