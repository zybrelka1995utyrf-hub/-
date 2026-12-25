// Проверка логики без браузера: node tests/sim.test.js [карта]
// Быстрее — по карте на процесс: for m in home forest beach office; do node tests/sim.test.js $m & done; wait
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = ['maps', 'sim'].map(f => fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8')).join('\n');
const { MAPS: ALL, World } = new Function(src + ';return {MAPS,World}')();
const MAPS = ALL.filter(m => !process.argv[2] || m.id === process.argv[2]);
assert(MAPS.length, 'нет такой карты');
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const people = Array.from({ length: 10 }, (_, i) => ({ name: 'Ч' + i }));

for (const map of MAPS) for (const portrait of [false, true]) {
  const w = new World(map, portrait, people, 2, 2, { rnd });
  const tag = map.id + (portrait ? ' стоя' : ' лёжа');
  const boxes = w.props.map(p => [p.kind, p.x - p.def.w / 2, p.y - p.def.d, p.x + p.def.w / 2, p.y]);
  w.walls.forEach((r, i) => boxes.push(['стена' + i, r[0], r[1], r[0] + r[2], r[1] + r[3]]));
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach(b => {
    if (a[0].startsWith('стена') && b[0].startsWith('стена')) return;
    assert(!(a[1] < b[3] && b[1] < a[3] && a[2] < b[4] && b[2] < a[4]), `${tag}: ${a[0]} пересекается с ${b[0]}`);
  }));
  for (const p of w.props) {
    assert(p.x - p.def.w / 2 >= 0 && p.x + p.def.w / 2 <= w.W && p.y <= w.H, `${tag}: ${p.kind} за краем`);
    if (p.def.spot || p.def.snack) assert(Math.hypot(p.at.x - p.x, p.at.y - p.y) < 62, `${tag}: к ${p.kind} не подойти`);
  }
}
for (const map of MAPS) for (const [s, h] of [[2, 2], [1, 1], [1, 5], [5, 1], [5, 5]]) {
  const ev = {}; let hid = 0, found = 0, all = 0, none = 0, rounds = 0, len = 0;
  const w = new World(map, h === 5, people, s, h, { rnd, emit: (t, o) => { ev[t] = (ev[t] || 0) + 1; if (t === 'end') { rounds++; hid += h; found += o.foundCount; all += o.allFound; none += o.noneFound; } } });
  const roles = w.chars.map(() => 0);
  for (let i = 0; i < 30 * 60 * 60; i++) {
    const ph = w.phase; w.update(1 / 30); if (ph === 'end' && w.phase === 'count') w.seekers.forEach(c => roles[c.id]++);
    for (const c of w.chars) assert(isFinite(c.x) && c.x > 0 && c.y > 0 && c.x < w.W && c.y < w.H, 'человечек убежал с карты');
    for (const p of w.props) assert(!p.taken || p.taken.spot === p, 'укрытие занято никем');
    if (i % 997 === 0) w.poke(w.chars[i % w.chars.length], 0, 0);
  }
  assert(w.seekers.length === s && w.hiders.length === h);
  assert(Math.max(...roles) - Math.min(...roles) <= 1, 'роли меняются нечестно');
  assert(found > 0 && found < hid, 'должны находить не всегда и не никогда');
  console.log(map.id, `${s}×${h}`, `раундов ${rounds}, найдено ${Math.round(found / hid * 100)}%, всех ${Math.round(all / rounds * 100)}%, никого ${Math.round(none / rounds * 100)}%`, JSON.stringify(ev));
}
console.log('Всё в порядке');
