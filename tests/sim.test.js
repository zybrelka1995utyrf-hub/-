// Проверка логики без браузера: node tests/sim.test.js [карта]
// Быстрее — по карте на процесс: for m in home forest beach office; do node tests/sim.test.js $m & done; wait
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = ['maps', 'sim'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
const { MAPS: ALL, World } = new Function(src + ';return {MAPS,World}')();
const MAPS = ALL.filter(m => !process.argv[2] || m.id === process.argv[2]); assert(MAPS.length, 'нет такой карты');
let seed = 7 + ALL.indexOf(MAPS[0]) * 1000; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, people = Array.from({ length: 10 }, (_, i) => ({ name: 'Ч' + i }));

for (const portrait of [false, true]) {
  const w = new World(MAPS[0], portrait, people, 2, 2, { rnd }), tag = portrait ? 'стоя' : 'лёжа';
  assert(w.rooms.length === 2 && w.cubes.length === 2 && w.tramp);
  for (const r of w.rooms) {
    const inside = { x: r.x + 40, y: r.y + 60 }; assert(w.path(w.base, inside), tag + ': в комнату не войти');
    assert(w.nooks(r).length === 4 && w.nooks(r).every(n => w.roomAt(n) === r));
    r.cube.y = r.b - 3; w.gate(r, true); assert(!w.path(w.base, inside), tag + ': кубик не закрывает вход'); assert(w.nooks(r).length === 3 && w.nooks(r).every(n => w.roomAt(n) === r)); r.cube.y = r.rest; w.gate(r, false);
    // Взгляд: прямо — видно, наискосок, сквозь кубик и сквозь стену — нет
    const h = { x: r.door, y: r.rest - 60 }; assert(w.line({ x: h.x + 90, y: h.y }, h) && !w.line({ x: h.x + 90, y: h.y + 50 }, h) && !w.line({ x: h.x, y: r.rest + 40 }, h) && !w.line({ x: r.id ? r.x - 60 : r.x + r.w + 60, y: h.y }, h));
  }
}
for (const map of MAPS) for (const portrait of [false, true]) for (const [s, h] of [[2, 2], [1, 1], [1, 5], [5, 1], [5, 5]]) {
  const st = { rounds: 0, hid: 0, found: 0, all: 0, none: 0, rooms: 0 }, ways = {}, roles = {}; let rays = 0, far = 0;
  const w = new World(map, portrait, people, s, h, { rnd, emit: (t, o) => { if (t === 'end') { st.rounds++; st.hid += h; st.found += o.foundCount; st.all += o.allFound; st.none += o.noneFound; for (const r of o.rooms) if (r.held) { st.rooms++; const k = r.first || 'устояла'; ways[k] = (ways[k] || 0) + 1; } } } });
  for (let i = 0; i < 40 * 60 * 30; i++) {
    const ph = w.phase; w.update(1 / 30); if (ph === 'end' && w.phase === 'count') w.seekers.forEach(c => roles[c.id] = (roles[c.id] || 0) + 1);
    if (ph === 'count' && w.phase === 'seek') for (const x of w.hiders) { assert(w.roomAt(x) === x.home, 'не успел спрятаться'); assert(x.home.shut, 'вход не закрыт'); }
    for (const c of w.chars) { assert(isFinite(c.x) && c.x > 0 && c.y > 0 && c.x < w.W && c.y < w.H, 'убежал с карты'); assert(c.y <= w.plan.edge || c.found || w.phase !== 'seek', 'за краем только попавшиеся'); }
    for (const q of w.rays) if (q.t > 1 && !q.seen) { q.seen = 1; rays++; far += Math.hypot(q.from.x - q.to.x, q.from.y - q.to.y) > 70; }
    if (i % 1997 === 0) w.poke(w.chars[i % w.chars.length], 0, 0);
  }
  assert(Object.keys(roles).length === s + h && Math.max(...Object.values(roles)) - Math.min(...Object.values(roles)) <= 1, 'роли меняются нечестно');
  assert(far / rays > .8, 'пунктир слишком часто короткий: ' + far + ' из ' + rays);
  assert(st.found > 0 && st.found < st.hid, 'должны находить не всегда и не никогда');
  const pc = (a, b) => Math.round(a / b * 100) + '%';
  console.log(map.id, portrait ? 'стоя' : 'лёжа', `${s}×${h}: раундов ${st.rounds}, найдено ${pc(st.found, st.hid)}, всех ${pc(st.all, st.rounds)}, никого ${pc(st.none, st.rounds)}, комната устояла ${pc(ways['устояла'] || 0, st.rooms)}`, JSON.stringify(ways));
}
console.log('Всё в порядке');
