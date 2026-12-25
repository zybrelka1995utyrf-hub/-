// Логика пряток. Ничего не рисует и не звучит: о событиях сообщает через emit().
// Поведение каждого человечка — генератор: yield означает «подождать один кадр».
const CELL = 20, TIME = { count: 14, seek: 110, end: 10 }, DOOR = 64, WIN = 62, WALL = 12;
const LINES = {
  inside: ['Мы в домике', 'Нас тут нет', 'Крепко!', 'Не дышу', 'Тут уютно', 'А чай тут есть?', 'Сидим тихо', 'Это не вход, это стена'],
  closing: ['Двигаем!', 'Тяжёлый…', 'Закрыто!'], brace: ['Держим!', 'Не пустим!', 'Упрись!', 'Занято!'], plug: ['Подушку сюда!', 'Окно закрыто', 'Сквозняк…'],
  push: ['Раз-два, взяли!', 'Навались!', 'Ещё чуть-чуть!', 'Тут что-то тяжёлое'], help: ['Помоги!', 'Давай вдвоём!'], tired: ['Уф, не идёт', 'Крепко заперлись', 'Перекур'],
  window: ['Попробую в окно', 'Ага, окно!'], stuck: ['Застряло!', 'Тяни назад!', 'Живот мешает'], pillow: ['Тут подушка…', 'Мягкое окно'],
  key: ['Ключ не тот', 'Это от велосипеда', 'И этот не тот…'], dig: ['Копаю!', 'Подкоп — это надёжно'], stone: ['Камень!', 'Тупик…'], lost: ['Ой, не там вылез', 'Где это я?'],
  trick: ['Пицца!', 'Вам посылка!', 'Мы ушли домой…', 'Мороженое, бесплатно!', 'Проверка окон!'], no: ['Не поверю!', 'А пароль?', 'Мы не заказывали', 'Хорошая попытка'], yes: ['О, нам?', 'С грибами?', 'Правда?'], fooled: ['Попались!', 'Сработало!'],
  open: ['Открыто!', 'Ура!', 'Мы внутри!'], hide: ['Прячемся!', 'Тсс…', 'Ой-ой-ой'], near: ['Не дышу', 'Только не чихнуть', 'Мимо, мимо…'],
  empty: ['Тут пусто', 'Никого', 'Показалось'], think: ['Как бы войти…', 'Должен быть способ', 'Думай, голова'],
  found: ['Вот ты где!', 'Вижу!', 'Ку-ку!'], caught: ['Ну вот…', 'Ладно, выхожу', 'Эх, линия!', 'Хи-хи, сдаюсь'], bench: ['Отсюда всё видно!', 'Болею за наших', 'Ля-ля-ля', 'Холодно… теплее…'],
  win: ['Та-дам!', 'Мы выстояли!', 'А мы тут!'], lose: ['Ещё разок?', 'Весело!', 'Хороший шкаф'], poke: ['Хи-хи!', 'Щекотно!', 'Эй!'], hush: ['Тише ты!', 'Не выдавай!'], count: ['1…', '2…', '3…', 'Сбился счёт…', '10!'],
};

class World {
  constructor(map, portrait, people, nSeek, nHide, opt = {}) {
    this.map = map; this.portrait = portrait; this.rnd = opt.rnd || Math.random; this.emit = opt.emit || (() => {});
    const P = this.plan = PLANS[portrait ? 1 : 0]; this.W = P.W; this.H = P.H; this.walls = []; this.props = [];
    this.rooms = map.rooms.map((r, i) => {
      const [x, y] = P.at[i], b = y + P.h, win = x + P.win, door = x + P.door, right = x + P.w + WALL, left = x - WALL;
      const seg = (a, c, o) => this.walls.push({ x: a, y: b, w: c - a, h: WALL, ...o });
      this.walls.push({ x: left, y: y - WALL, w: P.w + WALL * 2, h: WALL, back: 1 }, { x: left, y, w: WALL, h: P.h }, { x: right - WALL, y, w: WALL, h: P.h });
      const room = { id: i, x, y, w: P.w, h: P.h, b, win, door };
      seg(left, win - WIN / 2); seg(win - WIN / 2, win + WIN / 2, { window: room }); seg(win + WIN / 2, door - DOOR / 2); seg(door + DOOR / 2, right);
      room.items = r.items.map((kind, k) => ({ kind, def: KINDS[kind], x: x + P.slots[k][0], y: y + P.slots[k][1], shake: 0, room }));
      room.bar = { kind: r.bar, def: KINDS[r.bar], home: x + P.bar, x: x + P.bar, y: b - 3, shake: 0, room, isBar: true };
      this.props.push(...room.items, room.bar); return room;
    });
    this.base = { x: P.W / 2, y: P.at[0][1] + P.h + (portrait ? 110 : 74) };
    this.time = 0; this.dt = 0; this.round = 0; this.turn = 0; this.nSeek = nSeek; this.nHide = nHide;
    this.ease = .85 * nSeek ** -.9; // чем больше ищущих, тем труднее каждому: исход остаётся непредсказуемым
    this.buildGrid();
    for (const r of this.rooms) { for (const p of r.items) p.behind = this.near(p.x, p.y - p.def.d - 18); r.points = this.lookPoints(r); }
    this.chars = people.slice(0, nSeek + nHide).map((look, id) => ({ id, look, ...this.near(this.base.x + (id % 5 - 2) * 44, this.base.y + (id / 5 | 0) * 40), dir: { x: 0, y: 1 }, walk: 0, hop: 0, lift: 0, seed: this.rnd() * 9 }));
    this.startRound();
  }

  // ---------- мелочи ----------
  r(a, b) { return a + this.rnd() * (b - a); }
  chance(p) { return this.rnd() < p; }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  get seekers() { return this.chars.filter(c => c.role === 'seek'); }
  get hiders() { return this.chars.filter(c => c.role === 'hide'); }
  get foundCount() { return this.hiders.filter(c => c.found).length; }
  inRoom(r, role) { return this.chars.filter(c => c.role === role && !c.found && !c.under && this.roomAt(c) === r); }
  roomAt(c) { return this.rooms.find(r => c.x > r.x && c.x < r.x + r.w && c.y > r.y && c.y < r.b) || null; }
  say(c, list, force) {
    if (!force && (c.say || this.chars.filter(o => o.say).length > 2)) return;
    c.say = { text: Array.isArray(list) ? this.pick(list) : list, t: 0, life: 2.3 };
  }

  // ---------- сетка и поиск пути ----------
  buildGrid() {
    this.cols = Math.ceil(this.W / CELL); this.rows = Math.ceil(this.H / CELL); this.grid = new Uint8Array(this.cols * this.rows);
    for (let k = 0; k < this.grid.length; k++) {
      const { x, y } = this.xy(k), hit = (l, t, w, h, m) => x > l - m && x < l + w + m && y > t - m && y < t + h + m;
      const outside = !this.rooms.some(r => x > r.x && x < r.x + r.w && y > r.y && y < r.b + WALL);
      this.grid[k] = x < 20 || x > this.W - 20 || y > this.plan.edge - 12 || (outside && y < this.rooms[0].b + WALL + 8)
        || this.walls.some(w => hit(w.x, w.y, w.w, w.h, 10)) || this.props.some(p => hit(p.x - p.def.w / 2, p.y - p.def.d, p.def.w, p.def.d, 9)) ? 1 : 0;
    }
  }
  // Засов у двери перекрывает проход, у стены — освобождает
  gate(r, shut) {
    r.shut = shut;
    if (!r.cells) r.cells = [...this.grid.keys()].filter(k => { const p = this.xy(k); return !this.grid[k] && Math.abs(p.x - r.door) < DOOR / 2 + 8 && p.y > r.b - 34 && p.y < r.b + WALL; });
    for (const k of r.cells) this.grid[k] = shut ? 1 : 0;
  }
  xy(k) { return { x: (k % this.cols + .5) * CELL, y: (Math.floor(k / this.cols) + .5) * CELL }; }
  cellNear(x, y) {
    let best = 0, bd = 1e9;
    for (let k = 0; k < this.grid.length; k++) if (!this.grid[k]) { const p = this.xy(k), d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = k; } }
    return best;
  }
  near(x, y) { return this.xy(this.cellNear(x, y)); }
  nbr(k) {
    const out = [], i = k % this.cols, j = Math.floor(k / this.cols), ok = (a, b) => a >= 0 && b >= 0 && a < this.cols && b < this.rows && !this.grid[b * this.cols + a];
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && ok(i + a, j + b) && ok(i + a, j) && ok(i, j + b)) out.push([(j + b) * this.cols + i + a, a && b ? 1.41 : 1]);
    return out;
  }
  clear(a, b) {
    const n = Math.ceil(this.dist(a, b) / 6);
    for (let s = 0; s <= n; s++) { const x = a.x + (b.x - a.x) * s / (n || 1), y = a.y + (b.y - a.y) * s / (n || 1); if (this.grid[Math.floor(y / CELL) * this.cols + Math.floor(x / CELL)]) return false; }
    return true;
  }
  path(a, b) {
    const s = this.cellNear(a.x, a.y), e = this.cellNear(b.x, b.y), end = this.xy(e), g = new Map([[s, 0]]), from = new Map(), open = [[0, s]], done = new Set();
    while (open.length) {
      let m = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[m][0]) m = i;
      const k = open[m][1]; open[m] = open[open.length - 1]; open.pop();
      if (k === e) break; if (done.has(k)) continue; done.add(k);
      for (const [n, c] of this.nbr(k)) { const v = g.get(k) + c; if (v < (g.get(n) ?? 1e9)) { g.set(n, v); from.set(n, k); const p = this.xy(n); open.push([v + Math.hypot(p.x - end.x, p.y - end.y) / CELL, n]); } }
    }
    if (s !== e && !from.has(e)) return null;
    const pts = [end]; for (let k = e; from.has(k);) { k = from.get(k); pts.push(this.xy(k)); } pts.reverse();
    const out = pts.length < 2 ? [end] : []; let i = 0;
    while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !this.clear(pts[i], pts[j])) j--; out.push(pts[j]); i = j; }
    return out;
  }

  // ---------- взгляд строго по прямой ----------
  // Сторона, в которой seeker видит p, или null: только вверх, вниз, влево, вправо и без преград
  line(s, p) {
    const dx = p.x - s.x, dy = p.y - s.y, tol = 9, horiz = Math.abs(dy) <= tol; if (!horiz && Math.abs(dx) > tol) return null;
    const x0 = Math.min(s.x, p.x), x1 = Math.max(s.x, p.x), y0 = Math.min(s.y, p.y), y1 = Math.max(s.y, p.y), hit = (x, y, w, h) => x < x1 && x + w > x0 && y < y1 + .1 && y + h > y0 - .1;
    const cross = (x, y, w, h) => horiz ? hit(x, y, w, h) && y < s.y && y + h > s.y : hit(x, y, w, h) && x < s.x && x + w > s.x;
    if (this.walls.some(w => !(w.window && !w.window.plug) && cross(w.x, w.y, w.w, w.h))) return null;
    if (this.props.some(o => cross(o.x - o.def.w / 2, o.y - o.def.d, o.def.w, o.def.d))) return null;
    if (this.rooms.some(r => r.shut && cross(r.door - DOOR / 2, r.b, DOOR, WALL))) return null;
    return horiz ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
  }
  gaze(c) { return Math.abs(c.dir.x) > Math.abs(c.dir.y) ? { x: Math.sign(c.dir.x), y: 0 } : { x: 0, y: Math.sign(c.dir.y) || 1 }; }
  // Точки осмотра: свободные клетки рядом с предметами, на разных рядах и столбцах
  lookPoints(r) {
    const out = [], add = (x, y) => { const p = this.near(x, y); if (this.roomAt(p) === r && !out.some(o => this.dist(o, p) < 30)) out.push(p); };
    for (const i of r.items) { add(i.x, i.y + 30); add(i.x - i.def.w / 2 - 26, i.behind.y); add(i.x + i.def.w / 2 + 26, i.behind.y); add(i.x + i.def.w / 2 + 20, i.y + 10); }
    return out;
  }

  // ---------- простые действия ----------
  *wait(t) { for (let e = 0; e < t; e += this.dt) yield; }
  face(c, p) { const d = this.dist(c, p) || 1; c.dir = { x: (p.x - c.x) / d, y: (p.y - c.y) / d }; }
  *slide(c, p, speed, until) {
    while (this.dist(c, p) > 1.5) {
      if (until?.()) { c.moving = false; return false; }
      const step = Math.min(this.dist(c, p), speed * this.dt); this.face(c, p); c.x += c.dir.x * step; c.y += c.dir.y * step; c.walk += step; c.moving = true;
      if (Math.floor(c.walk / 34) !== Math.floor((c.walk - step) / 34)) this.emit('step', c);
      yield;
    }
    c.moving = false; return true;
  }
  *go(c, to, speed, { clumsy, until } = {}) {
    const path = this.path(c, to); if (!path) { yield; return false; }
    for (const p of path) {
      if (!(yield* this.slide(c, p, speed, until))) return false;
      if (clumsy && this.chance(.035)) { c.pose = 'fall'; c.mood = 'dizzy'; this.emit('fall', c); this.say(c, ['Ай!', 'Кто тут пол положил?']); yield* this.wait(1.4); c.pose = c.mood = null; }
    }
    return true;
  }
  setBrain(c, gen) { c.brain = gen; c.moving = false; c.pose = c.mood = c.job = c.spot = null; c.busy = c.under = c.asleep = false; c.lift = 0; }

  // ---------- раунд ----------
  startRound() {
    this.round++; this.phase = 'count'; this.t = 0; this.rays = []; this.holes = []; this.finishIn = 0;
    const n = this.chars.length;
    this.chars.forEach((c, i) => { c.found = false; c.home = null; c.role = (i - this.turn + n * 9) % n < this.nSeek ? 'seek' : 'hide'; });
    this.turn = (this.turn + this.nSeek) % n;
    // Примерно в трети раундов комната — настоящая крепость
    for (const r of this.rooms) { this.gate(r, false); Object.assign(r, { plug: false, push: 0, way: null, call: null, trick: null, checked: -99, hint: -99, held: false, breached: false, first: null,
      ease: this.ease * (this.chance(.22) ? .12 : 1) });
      r.bar.x = r.bar.home; for (const i of r.items) i.taken = null; }
    const first = this.chance(.5) ? 1 : 0;
    this.hiders.forEach((c, i) => { c.home = this.rooms[(i + first) % 2]; this.setBrain(c, this.hideBrain(c, i < 2)); });
    this.seekers.forEach((c, i) => this.setBrain(c, this.countBrain(c, i)));
    this.emit('round', this);
  }
  endRound() {
    this.phase = 'end'; this.t = 0; this.allFound = this.foundCount === this.hiders.length; this.noneFound = !this.foundCount;
    this.rays = []; this.chars.forEach((c, i) => this.setBrain(c, this.endBrain(c, i))); this.emit('end', this);
  }
  *endBrain(c, i) {
    const r = this.roomAt(c), won = c.role === 'hide' ? !c.found : this.allFound;
    if (r) { if (c.role === 'hide') { c.hop = 1; this.say(c, LINES.win, true); this.emit('tada', c); } yield* this.wait(.8); this.release(r); yield* this.wait(.7); }
    const n = this.chars.length, a = i / n * 6.28, to = this.near(this.base.x + Math.cos(a) * (60 + n * 16), this.base.y + Math.sin(a) * 38);
    if (c.y > this.plan.edge - 10) yield* this.slide(c, this.near(c.x, this.plan.edge - 24), 120);
    yield* this.go(c, to, 120);
    c.dir = { x: 0, y: 1 }; c.pose = won ? 'dance' : this.pick(['laugh', 'shrug', 'dance']); c.mood = 'happy'; if (!won) this.say(c, LINES.lose);
    while (true) yield;
  }

  // ---------- засов ----------
  release(r) { if (r.shut) { this.gate(r, false); r.opening = true; r.push = 0; r.bar.shake = 1; this.emit('slide', r.bar); } }
  breach(r, c, how) { r.breached = true; r.first ||= how; r.way = how; if (how === 'door') this.release(r); this.say(c, how === 'trick' ? LINES.fooled : LINES.open, true); c.hop = 1; this.emit('open', c); }

  // ---------- кто прячется ----------
  *hideBrain(c, closer) {
    const r = c.home, spot = () => { const f = r.items.filter(i => !i.taken || i.taken === c); return this.pick(f); };
    yield* this.wait(this.r(.1, .8)); if (closer) this.say(c, ['Сюда!', 'В домик!']);
    if (closer) {
      yield* this.go(c, { x: r.door, y: r.b - 60 }, 112);
      while (this.phase === 'count' && this.t < 8 && this.hiders.some(h => h.home === r && this.roomAt(h) !== r)) yield;
      // Задвигаем вход: встаём сбоку от засова и толкаем
      yield* this.go(c, { x: r.bar.home, y: r.bar.y - r.bar.def.d - 14 }, 112);
      this.say(c, LINES.closing, true); c.pose = 'push'; this.emit('slide', r.bar);
      while (Math.abs(r.bar.x - r.door) > 1) { const v = Math.min(66 * this.dt, r.bar.x - r.door); r.bar.x -= v; c.x -= v; c.walk += v; c.dir = { x: -.7, y: .7 }; yield; }
      this.gate(r, true); r.held = true; r.bar.shake = .7; this.emit('knock', r.bar); c.pose = null;
      if (this.chance(r.ease < this.ease ? 1 : .5)) yield* this.plug(c, r);
    }
    let last = null;
    while (true) {
      const p = this.chance(.4) && last && (!last.taken || last.taken === c) ? last : spot();
      if (!p) { yield* this.wait(.5); continue; }
      p.taken = c; last = p; const danger = this.inRoom(r, 'seek').length || r.breached;
      if (danger) this.say(c, LINES.hide);
      yield* this.go(c, p.behind, danger ? 88 : 60); c.spot = p; p.shake = .6; this.emit('rustle', c);
      const act = yield* this.sit(c, r); c.spot = null; c.lift = 0; c.mood = null; c.asleep = false; p.taken = null;
      if (act === 'brace') yield* this.brace(c, r);
      if (act === 'plug') yield* this.plug(c, r);
      if (act === 'trick') yield* this.answer(c, r);
      c.job = null;
    }
  }
  // Сидим за предметом. Возвращаем дело, ради которого стоит вылезти
  *sit(c, r) {
    let peek = this.r(1, 3), idea = this.r(4, 9), up = 0, knock = null, look = false, shy = this.r(5, 10);
    while (true) {
      const near = this.inRoom(r, 'seek'), free = !near.length && r.shut && this.phase === 'seek', team = this.inRoom(r, 'hide'), job = j => team.some(h => h.job === j);
      const pushers = this.pushers(r);
      if (!pushers.length) knock = null; else if (knock === null) knock = this.chance(.7) ? this.r(.4, 1.6) : 99;
      if (free && knock !== null && (knock -= this.dt) < 0 && team.filter(h => h.job === 'brace').length < 2) { c.job = 'brace'; return 'brace'; }
      const atWin = this.seekers.some(s => s.job === 'window' && s.goal === r);
      if (!atWin) look = false; else if (!look && free && !r.plug) { look = true; if (!job('plug') && this.chance(.5)) { c.job = 'plug'; return 'plug'; } }
      if (free && r.trick && !r.trick.who) { r.trick.who = c; c.job = 'trick'; return 'trick'; }
      peek -= this.dt; idea -= this.dt; shy -= this.dt;
      if (peek < 0) { up = up ? 0 : 1; peek = up ? this.r(.8, 1.8) : this.r(2, 5); }
      if (near.length) { c.asleep = false; if (c.mood !== 'scared') this.say(c, LINES.near); c.mood = 'scared'; up = 0; } else c.mood = c.asleep ? 'sleep' : null;
      c.lift += ((c.asleep ? 0 : up) - c.lift) * Math.min(1, this.dt * 7);
      // Пока ищущий смотрит в другую сторону, можно тихонько перейти за соседний предмет
      if (near.length && shy < 0) { shy = this.r(4, 9); if (this.chance(.5) && near.every(s => this.dist(s, c) > 90) && r.items.some(i => !i.taken)) return 'move'; }
      if (idea < 0 && this.phase === 'seek') {
        idea = this.r(6, 13); const k = this.rnd();
        if (k < .16) { c.asleep = false; this.say(c, 'А… а-а…', true); yield* this.wait(.9); this.say(c, 'Апчхи!', true); c.hop = 1; c.lift = 1.3; c.spot.shake = 1.3; r.hint = this.time; this.emit('sneeze', c); }
        else if (k < .3 && !near.length) { c.asleep = true; this.emit('snore', c); } else if (!near.length) this.say(c, LINES.inside);
      }
      yield;
    }
  }
  *brace(c, r) {
    const n = this.hiders.filter(h => h !== c && h.job === 'brace' && h.home === r).length;
    yield* this.go(c, { x: r.door + (n ? 22 : -12), y: r.bar.y - r.bar.def.d - 12 }, 96); let quiet = 0;
    this.say(c, LINES.brace); c.pose = 'push'; c.dir = { x: 0, y: 1 }; c.holding = true;
    while (r.shut && quiet < .8) { quiet = this.pushers(r).length ? 0 : quiet + this.dt; yield; }
    c.pose = null; c.holding = false;
  }
  *plug(c, r) {
    c.job = 'plug'; if (!(yield* this.go(c, { x: r.win, y: r.b - 24 }, 96))) return;
    if (this.inRoom(r, 'seek').length) return; c.dir = { x: 0, y: 1 }; c.pose = 'push'; yield* this.wait(.9); c.pose = null;
    if (!this.chars.some(s => s.climb === r)) { r.plug = true; this.say(c, LINES.plug); this.emit('rustle', c); }
  }
  *answer(c, r) {
    yield* this.go(c, { x: r.door + 10, y: r.b - 58 }, 74); if (!r.trick || !r.shut) return;
    c.dir = { x: 0, y: 1 }; const yes = this.chance(.36 * r.ease); this.say(c, yes ? LINES.yes : LINES.no, true); yield* this.wait(1.3);
    if (r.trick && r.shut) { r.trick.answer = yes ? 'yes' : 'no'; if (yes) { c.mood = 'happy'; c.pose = 'push'; r.breached = true; r.way = 'door'; this.release(r); yield* this.wait(1); c.mood = 'wow'; c.pose = null; yield* this.wait(.7); c.mood = null; } }
  }

  // ---------- кто ищет ----------
  pushers(r) { return this.seekers.filter(s => s.pushing === r); }
  *countBrain(s, i) {
    s.pushing = null; s.climb = null; s.goal = null; const a = this.near(this.base.x + (i - (this.nSeek - 1) / 2) * 50, this.base.y + 14);
    yield* this.go(s, a, 110); s.dir = { x: 0, y: 1 }; s.pose = 'cover'; let n = 0;
    while (this.phase === 'count') { if (!i && this.t > 2 + n * 2.3 && n < 5) { this.say(s, LINES.count[n++], true); this.emit('count', s); } yield; }
    s.pose = null; s.hop = 1; this.say(s, ['Иду искать!', 'Кто не спрятался…']); yield* this.wait(.6 + i * .5);
    yield* this.seekBrain(s);
  }
  *seekBrain(s) {
    while (true) {
      s.job = s.pushing = s.climb = s.pose = null;
      const r = s.goal = this.chooseRoom(s);
      if (!r.shut || r.way) { yield* this.enter(s, r); continue; }
      const busy = j => this.seekers.some(o => o !== s && o.goal === r && o.job === j), door = busy('push') || busy('trick') || busy('key'), n = this.pushers(r).length;
      const plan = [];
      if (n < 2 && !busy('trick') && !busy('key')) plan.push(['push', n ? 6 : 2.4]);
      if (!busy('window')) plan.push(['window', 1.6]); if (!door) plan.push(['trick', 1.3], ['key', .7]); if (!busy('dig')) plan.push(['dig', .8]);
      const list = plan.filter(p => p[0] !== s.tried || p[0] === 'push' && n), all = list.length ? list : [['think', 1]];
      let k = this.rnd() * all.reduce((a, b) => a + b[1], 0); const act = (all.find(p => (k -= p[1]) <= 0) || all[0])[0];
      s.job = s.tried = act; yield* this[act](s, r); s.pushing = s.climb = s.pose = s.mood = null;
      if (this.chance(.25)) yield* this.think(s);
    }
  }
  chooseRoom(s) {
    const w = this.rooms.map(r => {
      let v = 1; const empty = !this.hiders.some(h => h.home === r && !h.found);
      if (this.time - r.checked < 45) v *= .06; if (empty && r.checked > 0) v *= .02; if (this.time - r.hint < 12) v *= 3;
      if (this.pushers(r).length === 1) v *= 3; if (!r.shut || r.way) v *= 3; if (s.goal === r) v *= 1.6; return v;
    });
    return this.rnd() * (w[0] + w[1]) < w[0] ? this.rooms[0] : this.rooms[1];
  }
  *think(s) { s.pose = 'shrug'; this.say(s, LINES.think); yield* this.wait(1.5); s.pose = null; }
  *toDoor(s, r, dx = 0) { return yield* this.go(s, { x: r.door + dx, y: r.b + 34 }, 84, { clumsy: true, until: () => !r.shut }); }
  *push(s, r) {
    if (!(yield* this.toDoor(s, r, this.pushers(r).some(o => o.x < r.door) ? 18 : -18))) return;
    s.x = r.door + (this.pushers(r).some(o => o.x < r.door) ? 15 : -15); s.y = r.b + 22;
    s.dir = { x: 0, y: -1 }; s.pose = 'push'; s.pushing = r; const stop = this.time + this.r(8, 12); let shout = 0;
    this.say(s, this.pushers(r).length > 1 ? LINES.push : LINES.help, true);
    while (r.shut && this.time < stop) {
      if ((shout += this.dt) > 3) { shout = 0; this.say(s, LINES.push); this.emit('knock', r.bar); r.bar.shake = .5; }
      if (r.push >= 1) { this.breach(r, s, 'door'); s.pushing = s.pose = null; yield* this.wait(.8); return; }
      yield;
    }
    s.pushing = s.pose = null; if (r.shut) { s.mood = 'dizzy'; this.say(s, LINES.tired); yield* this.wait(1.3); }
  }
  *window(s, r) {
    this.say(s, LINES.window); if (!(yield* this.go(s, { x: r.win, y: r.b + 34 }, 84, { clumsy: true }))) return;
    s.x = r.win; s.y = r.b + 24; s.dir = { x: 0, y: -1 }; yield* this.wait(1.2);
    if (r.plug) {
      s.pose = 'push'; this.say(s, LINES.pillow, true); this.emit('rustle', s); yield* this.wait(1.8); s.pose = null;
      if (!this.chance(.4 * r.ease)) return; r.plug = false; this.emit('oops', s); yield* this.wait(.8);
    }
    s.climb = r; s.pose = 'climb'; const pal = this.seekers.find(o => o !== s && !o.busy && this.dist(o, s) < 140); yield* this.wait(1.4);
    if (r.plug || !this.chance((pal ? .75 : .5) * r.ease)) {
      this.say(s, LINES.stuck, true); this.emit('oops', s); yield* this.wait(2.2); s.pose = 'fall'; s.y = r.b + 40; s.mood = 'dizzy'; this.emit('fall', s); yield* this.wait(1.3); return;
    }
    s.pose = null; s.climb = null; this.breach(r, s, 'window'); yield* this.through(s, r, true); yield* this.search(s, r);
  }
  *trick(s, r) {
    if (!(yield* this.toDoor(s, r, -12))) return; s.y = r.b + 24; s.dir = { x: 0, y: -1 }; this.emit('knock', r.bar); s.pose = 'push'; yield* this.wait(.5); s.pose = null;
    this.say(s, LINES.trick, true); const t = r.trick = {}, stop = this.time + 7;
    while (this.time < stop && !t.answer && r.shut) yield;
    r.trick = null; if (t.answer === 'yes') { this.breach(r, s, 'trick'); r.way = 'door'; yield* this.wait(.8); } else yield* this.wait(1);
  }
  *key(s, r) {
    if (!(yield* this.toDoor(s, r, 10))) return; s.y = r.b + 24; s.dir = { x: 0, y: -1 }; s.pose = 'push';
    for (let i = 0; i < 3 && r.shut; i++) { this.emit('key', s); yield* this.wait(1); if (i !== 1) this.say(s, LINES.key, true); yield* this.wait(.8); }
  }
  *dig(s, r) {
    const x = r.x + r.w - 34 - this.r(0, 20); if (!(yield* this.go(s, { x, y: r.b + 44 }, 84, { clumsy: true }))) return;
    const hole = { x: s.x, y: s.y, size: 0 }; this.holes.push(hole); s.pose = 'dig'; this.say(s, LINES.dig, true);
    for (let i = 0; i < 6; i++) { hole.size = (i + 1) / 6; this.emit('dig', s); yield* this.wait(.75); }
    const k = this.rnd();
    if (k < .3) { this.say(s, LINES.stone, true); this.emit('knock', s); s.pose = null; yield* this.wait(1.2); return; }
    s.under = true; s.pose = null; yield* this.wait(2.2);
    const luck = .3 + .5 * r.ease, to = k < luck ? r : k < luck + .1 * r.ease ? this.rooms[1 - r.id] : null, spot = to ? this.near(to.x + to.w / 2, to.b - 88) : this.near(this.W * this.r(.2, .8), this.plan.edge - 30);
    s.x = spot.x; s.y = spot.y; s.under = false; s.hop = 1; this.holes.push({ ...spot, size: 1 }); this.emit('dig', s);
    if (!to) { this.say(s, LINES.lost, true); yield* this.wait(1.2); return; }
    to.tunnel = [{ x: hole.x, y: hole.y }, spot]; s.goal = to; if (to.shut) this.breach(to, s, 'tunnel'); yield* this.wait(.5); yield* this.search(s, to);
  }
  // Войти или выйти: через дверь, а если она закрыта — тем путём, который уже нашли
  *through(s, r, into) {
    if (!r.shut) { yield* this.go(s, into ? { x: r.door, y: r.b - 64 } : { x: r.door, y: r.b + 44 }, 84); return; }
    if (r.way === 'tunnel') {
      const [a, b] = into ? r.tunnel : [...r.tunnel].reverse(); yield* this.go(s, a, 84); s.under = true; yield* this.wait(1.2); s.x = b.x; s.y = b.y; s.under = false; s.hop = .6; return;
    }
    const a = into ? { x: r.win, y: r.b + 30 } : { x: r.win, y: r.b - 24 }, b = into ? { x: r.win, y: r.b - 24 } : { x: r.win, y: r.b + 34 };
    yield* this.go(s, a, 84); r.plug = false; s.hop = 1; yield* this.slide(s, b, 60);
  }
  *enter(s, r) { yield* this.through(s, r, true); if (this.roomAt(s) === r) yield* this.search(s, r); else yield* this.think(s); }
  *search(s, r) {
    s.job = 'search'; const pts = [...r.points].sort(() => this.rnd() - .5).slice(0, 3);
    for (const p of pts) {
      yield* this.go(s, p, 56);
      for (const d of [[-1, 0], [0, -1], [1, 0], [0, 1]].sort(() => this.rnd() - .5).slice(0, 3)) { s.dir = { x: d[0], y: d[1] }; s.pose = 'look'; yield* this.wait(.65); }
      s.pose = null;
      if (r.checked > 0 && !this.inRoom(r, 'hide').length) break;
    }
    r.checked = this.time; this.say(s, LINES.empty); s.pose = 'shrug'; yield* this.wait(1); s.pose = null; yield* this.through(s, r, false);
  }
  // Пунктир соединил взгляд и человечка: найден
  spotted(s, h) {
    h.found = true; const r = h.home; for (const i of r.items) if (i.taken === h) i.taken = null; h.holding = false;
    this.rays.push({ s, h, t: 0, life: 2.6, from: { x: s.x, y: s.y }, to: this.gaze(s).x ? { x: h.x, y: s.y } : { x: s.x, y: h.y } });
    const inside = this.roomAt(s) === r; this.setBrain(h, this.outBrain(h, r)); this.setBrain(s, this.sawBrain(s, r, inside)); s.busy = h.busy = true;
    this.face(s, h); this.face(h, s); this.emit('found', h);
    if (this.foundCount === this.hiders.length) this.finishIn = 9;
  }
  *sawBrain(s, r, inside) {
    s.pushing = s.climb = null; yield* this.wait(.7); this.say(s, LINES.found, true); s.pose = 'point'; s.mood = 'happy'; yield* this.wait(1.9); s.pose = s.mood = null; s.busy = false;
    if (inside) { if (this.inRoom(r, 'hide').length) yield* this.search(s, r); else { r.checked = this.time; yield* this.through(s, r, false); } }
    yield* this.seekBrain(s);
  }
  // Попавшийся сам отодвигает засов и спокойно уходит на полосу за краем карты
  *outBrain(h, r) {
    h.mood = 'wow'; yield* this.wait(1.4); h.hop = 1; h.mood = 'happy'; this.say(h, LINES.caught, true); yield* this.wait(1.2); h.mood = null;
    if (r.shut) { yield* this.go(h, { x: r.door, y: r.b - 58 }, 66); h.pose = 'push'; h.dir = { x: 0, y: 1 }; yield* this.wait(.7); r.way = 'door'; r.breached = true; this.release(r); h.pose = null; yield* this.wait(.8); }
    const i = this.hiders.filter(c => c.found).indexOf(h), x = this.W / 2 + (i - (this.nHide - 1) / 2) * 84;
    yield* this.go(h, { x, y: this.plan.edge - 24 }, 66); yield* this.slide(h, { x, y: this.plan.side }, 60); h.out = true;
    h.dir = { x: 0, y: -.5 }; h.mood = 'happy'; h.busy = false;
    while (true) { yield* this.wait(this.r(6, 14)); this.say(h, LINES.bench); h.hop = .5; }
  }

  // ---------- шалости зрителя ----------
  poke(what, x, y) {
    if (what.look) { what.asleep = false; what.hop = 1; this.emit('giggle', what); if (what.spot) { what.lift = 1.4; what.spot.shake = 1.4; what.home.hint = this.time; this.say(what, LINES.hush, true); } else this.say(what, LINES.poke, true); return; }
    if (what.isBar) { what.shake = 1.4; this.emit('knock', what); if (what.room.shut && this.phase === 'seek') what.room.push = Math.min(1, what.room.push + .12); return; }
    if (what.def) { what.shake = 1.5; this.emit('knock', what); if (what.taken?.spot) { what.taken.lift = 1.4; this.say(what.taken, LINES.hush, true); what.room.hint = this.time; } return; }
    if (what.plug) { what.plug = false; this.emit('oops', this.chars[0]); return; }
    this.emit('tap', { x, y }); for (const c of this.chars) if (!c.pose && !c.moving && !c.spot && this.dist(c, { x, y }) < 220) this.face(c, { x, y });
  }

  // ---------- один шаг времени ----------
  update(dt) {
    this.dt = dt; this.time += dt; this.t += dt;
    if (this.phase === 'count' && this.t > TIME.count) { this.phase = 'seek'; this.t = 0; this.emit('go', this); }
    if (this.phase === 'seek' && (this.t > TIME.seek || this.finishIn && (this.finishIn -= dt) <= 0)) this.endRound();
    if (this.phase === 'end' && this.t > TIME.end) this.startRound();
    for (const c of this.chars) { c.brain.next(); c.hop = Math.max(0, c.hop - dt * 2.2); if (c.say && (c.say.t += dt) > c.say.life) c.say = null; }
    for (const p of this.props) p.shake = Math.max(0, p.shake - dt * 1.6);
    for (const r of this.rooms) {
      const n = this.pushers(r).length, held = this.hiders.filter(h => h.holding && h.home === r).length;
      if (r.shut) { r.push = Math.max(0, Math.min(1, r.push + dt * (n ? r.ease * ([0, .07, .155][Math.min(2, n)] - held * .035) : -.012))); r.bar.y = r.b - 3 - r.push * 13; }
      if (r.opening) { r.bar.y += (r.b - 3 - r.bar.y) * Math.min(1, dt * 6); r.bar.x = Math.min(r.bar.home, r.bar.x + dt * 150); if (r.bar.x >= r.bar.home) r.opening = false; }
    }
    this.rays = this.rays.filter(q => (q.t += dt) < q.life);
    if (this.phase === 'seek') for (const s of this.seekers) {
      if (s.busy || s.under || s.hop > 0 || ['fall', 'climb', 'push', 'dig', 'shrug'].includes(s.pose)) continue;
      const g = this.gaze(s);
      for (const h of this.hiders) { if (h.found || h.busy) continue; const d = this.line(s, h); if (d && d.x === g.x && d.y === g.y) { this.spotted(s, h); break; } }
    }
  }
}
