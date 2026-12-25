// Проверка логики без браузера: node tests/sim.test.js [карта]
// Быстрее — по карте на процесс: for m in home forest beach office; do node tests/sim.test.js $m & done; wait
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = ['maps', 'sim'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
const { MAPS: ALL, World } = new Function(src + ';return {MAPS,World}')();
const MAPS = ALL.filter(m => !process.argv[2] || m.id === process.argv[2]); assert(MAPS.length, 'нет такой карты');
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, people = Array.from({ length: 10 }, (_, i) => ({ name: 'Ч' + i }));

for (const map of MAPS) for (const portrait of [false, true]) {
  const w = new World(map, portrait, people, 2, 2, { rnd }), tag = map.id + (portrait ? ' стоя' : ' лёжа');
  for (const r of w.rooms) {
    const box = r.items.concat(r.bar).map(p => [p.kind, p.x - p.def.w / 2, p.y - p.def.d, p.x + p.def.w / 2, p.y]);
    box.forEach((a, i) => { assert(a[1] >= r.x && a[3] <= r.x + r.w && a[2] >= r.y && a[4] <= r.b, `${tag}: ${a[0]} не помещается`); box.slice(i + 1).forEach(b => assert(!(a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]), `${tag}: ${a[0]} на ${b[0]}`)); });
    for (const p of r.items) { assert(w.roomAt(p.behind) === r && p.behind.y < p.y - p.def.d && Math.abs(p.behind.x - p.x) < 24, `${tag}: за ${p.kind} не спрятаться`); assert(w.path(w.base, p.behind), `${tag}: к ${p.kind} не пройти`); }
    assert(r.points.length > 3); w.gate(r, true); assert(!w.path(w.base, r.items[0].behind), `${tag}: засов не закрывает вход`); w.gate(r, false);
    // Взгляд: прямо — видно, наискосок и сквозь предмет — нет
    const p = r.items[0], h = p.behind; assert(!w.line({ x: h.x, y: p.y + 30 }, h) && !w.line({ x: h.x + 100, y: h.y + 60 }, h)); assert(w.line({ x: h.x + 60, y: h.y }, h));
  }
}
for (const map of MAPS) for (const portrait of [false, true]) for (const [s, h] of [[2, 2], [1, 1], [1, 5], [5, 1], [5, 5]]) {
  const st = { rounds: 0, hid: 0, found: 0, all: 0, none: 0, rooms: 0, held: 0 }, ways = {}, roles = {};
  const w = new World(map, portrait, people, s, h, { rnd, emit: (t, o) => { if (t === 'end') { st.rounds++; st.hid += h; st.found += o.foundCount; st.all += o.allFound; st.none += o.noneFound; for (const r of o.rooms) if (r.held) { st.rooms++; st.held += !r.breached; const k = r.breached ? r.first || 'увидели в окно' : 'устояла'; ways[k] = (ways[k] || 0) + 1; } } } });
  for (let i = 0; i < 40 * 60 * 30; i++) {
    const ph = w.phase; w.update(1 / 30); if (ph === 'end' && w.phase === 'count') w.seekers.forEach(c => roles[c.id] = (roles[c.id] || 0) + 1);
    if (ph === 'count' && w.phase === 'seek') for (const x of w.hiders) { assert(w.roomAt(x) === x.home, 'не успел спрятаться'); assert(x.home.shut, 'вход не закрыт'); }
    for (const c of w.chars) { assert(isFinite(c.x) && c.x > 0 && c.y > 0 && c.x < w.W && c.y < w.H, 'убежал с карты'); assert(c.y <= w.plan.edge || c.found || w.phase !== 'seek', 'за краем только попавшиеся'); }
    if (i % 1997 === 0) w.poke(w.chars[i % w.chars.length], 0, 0);
  }
  assert(Object.keys(roles).length === s + h && Math.max(...Object.values(roles)) - Math.min(...Object.values(roles)) <= 1, 'роли меняются нечестно');
  assert(st.found > 0 && st.found < st.hid, 'должны находить не всегда и не никогда');
  const pc = (a, b) => Math.round(a / b * 100) + '%';
  console.log(map.id, portrait ? 'стоя' : 'лёжа', `${s}×${h}: раундов ${st.rounds}, найдено ${pc(st.found, st.hid)}, всех ${pc(st.all, st.rounds)}, никого ${pc(st.none, st.rounds)}, комната устояла ${pc(st.held, st.rooms)}`, JSON.stringify(ways));
}
console.log('Всё в порядке');
