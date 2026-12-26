// Логика пряток. Ничего не рисует и не звучит: о событиях сообщает через emit().
// Поведение каждого человечка — генератор: yield означает «подождать один кадр».
const CELL = 20, TIME = { count: 12, seek: 100, end: 10 }, DOOR = 66, WALL = 12;
const LINES = {
  inside: ['Мы в домике', 'Нас тут нет', 'Не дышу', 'Тут уютно', 'Сидим тихо', 'Кубик, держись', 'А чай тут есть?'],
  closing: ['Двигаем!', 'Тяжёлый…', 'Закрыто!'], brace: ['Держим!', 'Не пустим!', 'Упрись!', 'Занято!'],
  push: ['Раз-два, взяли!', 'Навались!', 'Ещё чуть-чуть!', 'Тяжёлый кубик'], help: ['Помоги!', 'Давай вдвоём!'], tired: ['Уф, не идёт', 'Крепко заперлись', 'Перекур'],
  jump: ['Сейчас полечу!', 'Расступись!', 'И-и-и…'], flop: ['Не долетел…', 'Стена. Понятно', 'Ещё немного бы', 'Мягкая посадка'], landed: ['Долетел!', 'А вот и я!', 'Сюрприз!'],
  open: ['Открыто!', 'Мы внутри!', 'Поддался!'], hide: ['Тсс…', 'Ой-ой-ой'], near: ['Не дышу', 'Только не чихнуть', 'Мимо, мимо…'], empty: ['Тут пусто', 'Никого', 'Показалось'], think: ['Как бы войти…', 'Должен быть способ', 'Думай, голова'], cheer: ['Давай-давай!', 'Почти!', 'Ух!', 'Я верю в тебя'], care: ['Живой?', 'Красиво летел', 'Почти получилось', 'Ой-ой'],
  dodge: ['Фух…', 'Не заметили!', 'Хи-хи'],
  found: ['Вот ты где!', 'Вижу!', 'Ку-ку!'], caught: ['Ну вот…', 'Ладно, выхожу', 'Эх, линия!', 'Хи-хи, сдаюсь'], bench: ['Отсюда всё видно!', 'Болею за наших', 'Ля-ля-ля', 'Холодно… теплее…'],
  win: ['Та-дам!', 'Мы выстояли!', 'А мы тут!'], lose: ['Ещё разок?', 'Весело!', 'Хороший кубик'], poke: ['Хи-хи!', 'Щекотно!', 'Эй!'], hush: ['Тише ты!', 'Не выдавай!'], count: ['1…', '2…', '3…', 'Сбился счёт…', '10!'],
};

class World {
  constructor(map, portrait, people, nSeek, nHide, opt = {}) {
    this.map = map; this.portrait = portrait; this.rnd = opt.rnd || Math.random; this.emit = opt.emit || (() => {});
    const P = this.plan = PLANS[portrait ? 1 : 0]; this.W = P.W; this.H = P.H; this.walls = [];
    this.rooms = P.at.map(([x, y], id) => {
      const b = y + P.h, door = x + P.w / 2, left = x - WALL, right = x + P.w + WALL, a = door - DOOR / 2, c = door + DOOR / 2;
      this.walls.push({ x: left, y: y - WALL, w: right - left, h: WALL, back: 1 }, { x: left, y, w: WALL, h: P.h }, { x: right - WALL, y, w: WALL, h: P.h }, { x: left, y: b, w: a - left, h: WALL }, { x: c, y: b, w: right - c, h: WALL });
      const r = { id, x, y, w: P.w, h: P.h, b, door, shut: false, rest: y + P.rest };
      r.cube = { isCube: true, room: r, x: door, y: r.rest, shake: 0 }; return r;
    });
    this.cubes = this.rooms.map(r => r.cube); this.tramp = { isTramp: true, x: P.W / 2, y: P.tramp, dip: 0 };
    this.base = { x: P.W / 2, y: P.base };
    this.time = 0; this.dt = 0; this.round = 0; this.turn = 0; this.nSeek = nSeek; this.nHide = nHide;
    this.buildGrid();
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
  inRoom(r, role) { return this.chars.filter(c => c.role === role && !c.found && !c.air && this.roomAt(c) === r); }
  roomAt(c) { return this.rooms.find(r => c.x > r.x && c.x < r.x + r.w && c.y > r.y && c.y < r.b) || null; }
  say(c, list, force) {
    if (!force && (c.say || this.chars.filter(o => o.say).length > 1)) return;
    c.say = { text: Array.isArray(list) ? this.pick(list) : list, t: 0, life: 2.3 };
  }

  // ---------- сетка и поиск пути ----------
  buildGrid() {
    this.cols = Math.ceil(this.W / CELL); this.rows = Math.ceil(this.H / CELL); this.solid = new Uint8Array(this.cols * this.rows); const T = this.tramp;
    const hit = (p, l, t, w, h, m) => p.x > l - m && p.x < l + w + m && p.y > t - m && p.y < t + h + m;
    for (let k = 0; k < this.solid.length; k++) {
      const p = this.xy(k), outside = !this.rooms.some(r => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.b + WALL);
      this.solid[k] = p.x < 20 || p.x > this.W - 20 || p.y > this.plan.edge - 12 || (outside && p.y < this.rooms[0].b + WALL + 8) || this.walls.some(w => hit(p, w.x, w.y, w.w, w.h, 10)) || hit(p, T.x - TRAMP.w / 2, T.y - TRAMP.d, TRAMP.w, TRAMP.d, 6) ? 1 : 0;
    }
    this.placeCubes();
  }
  // Кубик занимает место либо в проходе, либо посреди комнаты
  placeCubes() {
    this.grid = this.solid.slice();
    for (const r of this.rooms) { const y = r.shut ? r.b - 3 : r.rest; this.grid.forEach((v, k) => { const p = this.xy(k); if (Math.abs(p.x - r.door) < CUBE.w / 2 + 9 && p.y > y - CUBE.d - 9 && p.y < y + (r.shut ? WALL + 4 : 9)) this.grid[k] = 1; }); }
  }
  gate(r, shut) { r.shut = shut; this.placeCubes(); }
  // Места вокруг кубика, где можно притаиться
  nooks(r) {
    const y = r.shut ? r.b - 3 : r.rest, out = [['N', r.door, y - CUBE.d - 18], ['W', r.door - CUBE.w / 2 - 26, y - 16], ['E', r.door + CUBE.w / 2 + 26, y - 16]]; if (!r.shut) out.push(['S', r.door, y + 28]);
    return out.map(([side, x, y]) => ({ side, ...this.near(x, y) }));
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
    if (this.walls.some(w => cross(w.x, w.y, w.w, w.h)) || this.cubes.some(o => cross(o.x - CUBE.w / 2, o.y - CUBE.d, CUBE.w, CUBE.d))) return null;
    if (this.rooms.some(r => r.shut && cross(r.door - DOOR / 2, r.b, DOOR, WALL))) return null;
    return horiz ? { x: Math.sign(dx) || 1, y: 0 } : { x: 0, y: Math.sign(dy) || 1 };
  }
  // Докуда достаёт взгляд: до первой стены или кубика
  beam(s) {
    const g = this.gaze(s); let d = 0;
    for (; d < 900; d += 4) {
      const x = s.x + g.x * d, y = s.y + g.y * d, hit = (l, t, w, h) => x > l && x < l + w && y > t && y < t + h;
      if (x < 0 || y < 0 || x > this.W || y > this.plan.edge || this.walls.some(w => hit(w.x, w.y, w.w, w.h)) || this.cubes.some(o => hit(o.x - CUBE.w / 2, o.y - CUBE.d, CUBE.w, CUBE.d)) || this.rooms.some(r => r.shut && hit(r.door - DOOR / 2, r.b, DOOR, WALL))) break;
    }
    return { x: s.x + g.x * d, y: s.y + g.y * d };
  }
  looking(s) { return s.role === 'seek' && !s.busy && !s.air && this.phase === 'seek' && !!this.roomAt(s) && !['fall', 'push', 'shrug'].includes(s.pose); }
  gaze(c) { return Math.abs(c.dir.x) > Math.abs(c.dir.y) ? { x: Math.sign(c.dir.x), y: 0 } : { x: 0, y: Math.sign(c.dir.y) || 1 }; }
  lookPoint(r) { let p; for (let i = 0; i < 30; i++) { p = this.near(this.r(r.x + 24, r.x + r.w - 24), this.r(r.y + 24, r.b - 30)); if (this.roomAt(p) === r && this.dist(p, { x: r.door, y: r.cube.y - 18 }) > 70) break; } return p; }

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
  setBrain(c, gen) { c.brain = gen; c.moving = false; c.pose = c.mood = c.job = c.nook = null; c.busy = c.asleep = c.holding = c.air = false; c.lift = c.z = 0; }

  // ---------- раунд ----------
  startRound() {
    this.round++; this.phase = 'count'; this.t = 0; this.rays = []; this.finishIn = 0;
    const n = this.chars.length;
    this.chars.forEach((c, i) => { c.found = false; c.home = null; c.role = (i - this.turn + n * 9) % n < this.nSeek ? 'seek' : 'hide'; });
    this.turn = (this.turn + this.nSeek) % n;
    // Примерно в трети раундов комната — настоящая крепость
    for (const r of this.rooms) { Object.assign(r, { shut: false, push: 0, checked: -99, hint: -99, held: false, first: null, ease: this.chance(.22) ? .12 : 1, tries: 0 }); r.cube.y = r.rest; }
    this.placeCubes(); this.act = null; this.story = 'Прячутся'; this.director = this.direct();
    const first = this.chance(.5) ? 1 : 0;
    this.hiders.forEach((c, i) => { c.home = this.rooms[(i + first) % 2]; this.setBrain(c, this.hideBrain(c, i < 2)); });
    this.seekers.forEach((c, i) => this.setBrain(c, this.countBrain(c, i)));
    this.emit('round', this);
  }
  endRound() {
    this.phase = 'end'; this.t = 0; this.act = null; this.allFound = this.foundCount === this.hiders.length; this.noneFound = !this.foundCount;
    this.rays = []; this.chars.forEach((c, i) => this.setBrain(c, this.endBrain(c, i))); this.emit('end', this);
  }
  *endBrain(c, i) {
    const r = this.roomAt(c), won = c.role === 'hide' ? !c.found : this.allFound;
    if (r) { if (c.role === 'hide') { c.hop = 1; this.say(c, LINES.win, true); this.emit('tada', c); } yield* this.wait(.8); this.release(r); yield* this.wait(.7); }
    const n = this.chars.length, a = i / n * 6.28, to = this.near(this.base.x + Math.cos(a) * (60 + n * 16), this.base.y + Math.sin(a) * 38);
    if (c.y > this.plan.edge - 10) yield* this.slide(c, this.near(c.x, this.plan.edge - 24), 120);
    yield* this.go(c, to, 120);
    c.dir = { x: 0, y: 1 }; c.pose = won ? 'dance' : this.pick(['laugh', 'shrug']); c.mood = 'happy'; if (!won) this.say(c, LINES.lose);
    while (true) yield;
  }

  // ---------- кубик ----------
  release(r) { if (r.shut) { this.gate(r, false); r.push = 0; r.cube.shake = 1; this.emit('slide', r.cube); } }
  breach(r, c, how) { r.first ||= how; if (how === 'push') this.release(r); this.say(c, how === 'push' ? LINES.open : LINES.landed, true); this.emit('open', c); }
  // Сдвинуть кубик изнутри, чтобы выйти
  *unlock(c, r) {
    if (!r.shut) return; yield* this.go(c, { x: r.door - 58, y: r.b - 24 }, 66); if (!r.shut) return;
    c.pose = 'push'; c.dir = { x: 1, y: -.2 }; yield* this.wait(.7); r.first ||= 'inside'; this.release(r); c.pose = null; yield* this.wait(.7);
  }

  // ---------- кто прячется ----------
  *hideBrain(c, closer) {
    const r = c.home; yield* this.wait(this.r(.1, .8)); if (closer) this.say(c, ['Сюда!', 'В домик!']);
    if (closer) {
      yield* this.go(c, { x: r.door, y: r.rest - CUBE.d - 18 }, 112);
      while (this.phase === 'count' && this.t < 7 && this.hiders.some(h => h.home === r && (this.roomAt(h) !== r || h.y > r.b - 60))) yield;
      this.say(c, LINES.closing, true); c.pose = 'push'; c.x = r.door; this.emit('slide', r.cube);
      while (r.cube.y < r.b - 3) { const v = Math.min(62 * this.dt, r.b - 3 - r.cube.y); r.cube.y += v; c.y += v; c.walk += v; c.dir = { x: 0, y: 1 }; yield; }
      this.gate(r, true); r.held = true; r.cube.shake = .6; this.emit('knock', r.cube); c.pose = null;
    } else { yield* this.go(c, { x: r.door + (c.id % 2 ? 110 : -110), y: r.rest }, 112); while (!r.shut && this.phase === 'count') yield; }
    while (true) {
      const act = yield* this.sit(c, r); c.nook = null; c.lift = 0; c.mood = null; c.asleep = false;
      if (act === 'brace') yield* this.brace(c, r);
      c.job = null; yield;
    }
  }
  // Тихо сидим у кубика. Если рядом ищущий — на цыпочках обходим кубик, чтобы не попасть на его линию
  *sit(c, r) {
    let peek = this.r(1, 3), idea = this.r(4, 9), up = 0, knock = null, wasShut = null, rethink = 0;
    while (true) {
      const near = this.inRoom(r, 'seek'), pushers = this.pushers(r), free = !near.length && r.shut && this.phase === 'seek';
      rethink -= this.dt;
      if (wasShut !== r.shut || near.length && rethink < 0) {
        const mine = c.nook, taken = this.hiders.filter(h => h !== c && h.nook && h.home === r).map(h => h.nook.side), list = this.nooks(r).filter(n => !taken.includes(n.side));
        // Чем дальше место от прямых линий ищущих, тем оно спокойнее
        const calm = n => Math.min(200, ...near.map(s => Math.min(Math.abs(s.x - n.x), Math.abs(s.y - n.y)) + (this.line(s, n) ? -60 : 25)));
        const best = near.length ? list.sort((a, b) => calm(b) - calm(a))[0] : list.find(n => n.side === 'N') || this.pick(list);
        if (best && (wasShut !== r.shut || best.side !== mine?.side && this.chance(.6))) { if (near.length) this.say(c, LINES.hide); wasShut = r.shut; c.nook = null; c.job = 'nook'; c.nook = best; yield* this.go(c, best, near.length ? 62 : 84, { until: () => r.shut !== wasShut }); c.dir = { x: 0, y: 1 }; this.emit('rustle', c); }
        rethink = this.r(.7, 1.7);
      }
      if (!pushers.length) knock = null; else if (knock === null) knock = this.chance(.7) ? this.r(.4, 1.6) : 99;
      if (free && knock !== null && (knock -= this.dt) < 0 && this.hiders.filter(h => h.home === r && h.job === 'brace').length < 2) { c.job = 'brace'; return 'brace'; }
      peek -= this.dt; idea -= this.dt;
      if (peek < 0) { up = up ? 0 : 1; peek = up ? this.r(.8, 1.8) : this.r(2, 5); }
      if (near.length) { c.asleep = false; if (c.mood !== 'scared') this.say(c, LINES.near); c.mood = 'scared'; up = 0; } else c.mood = c.asleep ? 'sleep' : null;
      c.lift += ((c.asleep ? 0 : up) - c.lift) * Math.min(1, this.dt * 7);
      if (idea < 0 && this.phase === 'seek') {
        idea = this.r(7, 14); const k = this.rnd();
        if (k < .15) { c.asleep = false; this.say(c, 'А… а-а…', true); yield* this.wait(.9); this.say(c, 'Апчхи!', true); c.hop = .6; c.lift = 1.3; r.hint = this.time; this.emit('sneeze', c); }
        else if (k < .32 && !near.length) { c.asleep = true; this.emit('snore', c); } else if (!near.length) this.say(c, LINES.inside);
      }
      yield;
    }
  }
  *brace(c, r) {
    const n = this.hiders.filter(h => h !== c && h.job === 'brace' && h.home === r).length;
    yield* this.go(c, { x: r.door, y: r.b - CUBE.d - 21 }, 96); if (!r.shut) return; c.x = r.door + (n ? 17 : -13); let quiet = 0;
    this.say(c, LINES.brace); c.pose = 'push'; c.dir = { x: 0, y: 1 }; c.holding = true;
    while (r.shut && quiet < .8) { quiet = this.pushers(r).length ? 0 : quiet + this.dt; c.y = r.cube.y - CUBE.d - 18; yield; }
    c.pose = null; c.holding = false;
  }

  // ---------- кто ищет ----------
  pushers(r) { return this.seekers.filter(s => s.pushing === r); }
  *countBrain(s, i) {
    s.pushing = s.task = null; s.last = 0; yield* this.go(s, this.near(this.base.x + (i - (this.nSeek - 1) / 2) * 56, this.base.y + 8), 110);
    s.dir = { x: 0, y: 1 }; s.pose = 'cover'; let n = 0;
    while (this.phase === 'count') { if (!i && this.t > 2 + n * 2 && n < 5) { this.say(s, LINES.count[n++], true); this.emit('count', s); } yield; }
    s.pose = null; s.hop = .7; this.say(s, ['Иду искать!', 'Кто не спрятался…']); yield* this.wait(.6 + i * .5);
    yield* this.seekBrain(s);
  }
  // Ищущие выполняют поручения режиссёра
  *seekBrain(s) {
    s.job = s.pushing = s.pose = s.mood = null;
    while (true) { const k = s.task; if (k) { s.task = null; s.job = k.kind; yield* this[k.kind](s, k.room, k); s.job = s.pushing = s.pose = s.mood = null; } yield; }
  }
  // Режиссёр: одно событие за раз, чтобы за историей было легко следить
  *direct() {
    yield* this.wait(1.5); let r = null;
    while (true) {
      const next = this.chooseRoom(r); r = next; let kind = this.chance(.55) ? 'push' : 'jump';
      for (let i = 0; i < 3 && r.shut && !this.inRoom(r, 'seek').length; i++) {
        yield* this.play(kind, r); kind = kind === 'push' ? 'jump' : 'push';
        if (r.shut && !this.inRoom(r, 'seek').length && this.chance(.4)) yield* this.play('think', r);
      }
      if (!r.shut || this.inRoom(r, 'seek').length) yield* this.play('search', r);
      yield;
    }
  }
  chooseRoom(last) {
    const left = r => this.hiders.some(h => h.home === r && !h.found), score = r => (left(r) ? 2 : r.checked > 0 ? -9 : 1) - (r === last ? 1.5 : 0) + (this.time - r.hint < 15 ? 1 : 0) - (r.checked > 0 ? 1 : 0) + this.rnd();
    return score(this.rooms[0]) > score(this.rooms[1]) ? this.rooms[0] : this.rooms[1];
  }
  *play(kind, r) {
    while (this.seekers.some(s => s.busy)) yield;
    const act = this.act = { kind, room: r, force: 0 }; this.story = { push: 'Толкают кубик', jump: 'Прыжок через стену', search: 'Ищут в комнате', think: 'Думают, как войти' }[kind];
    const inside = this.seekers.filter(s => this.roomAt(s) === r), crew = [...this.seekers].sort((a, b) => (a.last || 0) - (b.last || 0));
    act.crew = kind === 'search' ? (r.shut ? inside : [...inside, ...crew.filter(s => !inside.includes(s))].slice(0, Math.max(2, inside.length))) : crew.slice(0, kind === 'jump' ? 1 : 2);
    if (kind === 'jump') act.crew[0].last = this.time;
    act.ok = this.chance((kind === 'push' ? act.crew.length > 1 ? .4 : .3 : .42) * r.ease);
    this.seekers.forEach((s, i) => { s.task = act.crew.includes(s) ? act : { kind: 'watch', room: r, act, n: i }; });
    const stop = this.time + 40; let settled = 0;
    // Событие закончено, когда все участники освободились
    while (this.time < stop && settled < .3) { settled = act.crew.some(s => s.task || s.job || s.busy) ? 0 : settled + this.dt; yield; }
  }
  // Остальные не мешают: стоят рядом, смотрят и переживают
  *watch(s, r, k) {
    const x = r.door + (r.id ? -1 : 1) * (62 + k.n * 30) , y = this.rooms[0].b + 62 + k.n % 2 * 26, quit = () => !!s.task;
    if (this.roomAt(s)) { yield* this.unlock(s, this.roomAt(s)); } yield* this.go(s, this.near(x, y), 84, { until: quit }); let talk = this.r(2, 5);
    while (!s.task && this.act === k.act) {
      this.face(s, k.act.kind === 'jump' ? k.act.crew[0] : { x: r.door, y: r.b });
      if (k.act.flop) { k.act.flop = false; s.hop = .5; this.say(s, LINES.care, true); s.pose = 'laugh'; yield* this.wait(1.3); s.pose = null; }
      if ((talk -= this.dt) < 0) { talk = this.r(5, 9); if (k.act.kind !== 'search') this.say(s, LINES.cheer); }
      yield;
    }
  }
  *think(s, r) { yield* this.go(s, this.near(r.door + (s.id % 2 ? 40 : -40), r.b + 50), 80); s.dir = { x: 0, y: -.5 }; s.pose = 'shrug'; this.say(s, LINES.think); yield* this.wait(2); }
  *push(s, r, act) {
    const lead = act.crew[0] === s, alone = act.crew.length < 2, dx = alone ? 0 : lead ? -17 : 17;
    yield* this.go(s, { x: r.door + dx, y: r.b + 34 }, 84); s.x = r.door + dx; s.y = r.b + 21; s.dir = { x: 0, y: -1 }; s.pose = 'push'; s.pushing = r;
    if (!lead) { while (!act.over && !act.crew[0].busy) yield; }
    else {
      for (let e = 0; !alone && act.crew[1].pushing !== r && e < 6; e += this.dt) yield;
      this.say(s, alone ? ['Сам справлюсь', 'И-и-и раз!'] : LINES.push, true); const top = this.r(.5, .82), beats = 4;
      // Толкают рывками: кубик то поддаётся, то съезжает обратно
      for (let b = 1; b <= beats && r.shut; b++) {
        const from = r.push, to = Math.min(1, (act.ok ? b / beats : top * Math.sin(b / beats * 2.2) / .95) + act.force); this.emit('knock', r.cube); r.cube.shake = .4;
        for (let e = 0; e < 1.7; e += this.dt) { r.push = from + (to - from) * Math.min(1, e / .7) - Math.max(0, e - .8) * .05; yield; }
        if (to >= 1) break; if (b === 2) this.say(s, LINES.push);
      }
      const won = r.push > .9 && r.shut; act.over = true; if (won) { this.breach(r, s, 'push'); for (const o of act.crew) { o.pushing = o.pose = null; o.hop = .6; } }
    }
    s.pushing = s.pose = null; if (r.shut) { s.mood = 'dizzy'; if (lead) this.say(s, LINES.tired, true); s.pose = 'stun'; yield* this.wait(1.5); } else yield* this.wait(.8);
  }
  // Полёт по дуге от точки к точке
  *fly(c, to, high, time) {
    const a = { x: c.x, y: c.y }; c.air = true; this.face(c, to);
    for (let e = 0; e < time; e += this.dt) { const k = e / time; c.x = a.x + (to.x - a.x) * k; c.y = a.y + (to.y - a.y) * k; c.z = Math.sin(k * Math.PI) * high; yield; }
    c.x = to.x; c.y = to.y; c.z = 0; c.air = false;
  }
  *jump(s, r, act) {
    const T = this.tramp, side = r.id ? -1 : 1; // разбег с дальней от комнаты стороны
    yield* this.go(s, { x: T.x + side * 92, y: T.y - 14 }, 84);
    this.say(s, LINES.jump, true); this.face(s, T); yield* this.wait(.9); const land = () => { T.dip = 1; this.emit('boing', s); };
    yield* this.fly(s, { x: T.x, y: T.y - 18 }, 40, .45); land();
    for (const h of [44, 78]) { yield* this.fly(s, { x: T.x, y: T.y - 18 }, h, .55 + h / 240); land(); }
    if (act.ok) {
      const p = this.near(r.door + side * this.r(60, 100), this.r(r.y + r.h * .5, r.b - 60)); yield* this.fly(s, p, 170, 1.35);
      s.hop = .4; this.emit('fall', s); this.breach(r, s, 'jump'); s.pose = 'dance'; yield* this.wait(1.1); s.pose = null; return;
    }
    // Не долетел: шлёпнулся о стену и сполз во двор
    yield* this.fly(s, this.near(r.door + side * this.r(64, 90), r.b + 34), 105, .95);
    s.pose = 'fall'; s.mood = 'dizzy'; act.flop = true; this.emit('fall', s); this.say(s, LINES.flop, true); yield* this.wait(2);
  }
  *search(s, r) {
    s.job = 'search'; if (this.roomAt(s) !== r) yield* this.go(s, { x: r.door + (s.id % 2 ? 50 : -50), y: r.b - 34 }, 78);
    for (let i = 0; i < 3; i++) {
      yield* this.go(s, this.lookPoint(r), 52);
      for (const d of [[-1, 0], [0, -1], [1, 0], [0, 1]].sort(() => this.rnd() - .5).slice(0, 3)) { s.dir = { x: d[0], y: d[1] }; s.pose = 'look'; yield* this.wait(.75); }
      s.pose = null; if (r.checked > 0 && !this.inRoom(r, 'hide').length) break;
    }
    yield* this.leave(s, r);
  }
  *leave(s, r) { r.checked = this.time; this.say(s, LINES.empty); s.pose = 'shrug'; yield* this.wait(1); s.pose = null; yield* this.unlock(s, r); yield* this.go(s, { x: r.door, y: r.b + 44 }, 78); }
  // Пунктир соединил взгляд и человечка: найден
  spotted(s, h) {
    h.found = true; const r = h.home;
    const g = this.gaze(s), ray = { s, h, t: 0, life: 3, from: { x: s.x, y: s.y }, to: g.x ? { x: h.x, y: s.y } : { x: s.x, y: h.y } }; this.rays.push(ray);
    this.setBrain(h, this.outBrain(h, r)); this.setBrain(s, this.sawBrain(s, r, ray, g)); s.busy = h.busy = true;
    this.face(s, h); this.face(h, s); this.emit('found', h);
    this.story = 'Нашли!'; if (this.foundCount === this.hiders.length) this.finishIn = 9;
  }
  *sawBrain(s, r, ray, g) {
    s.pushing = null; s.mood = 'wow';
    // Заметил вплотную — удивлённо отступает по той же прямой, чтобы пунктир был виден
    for (let e = 0; e < .8; e += this.dt) {
      const v = 110 * this.dt, p = { x: s.x - g.x * v, y: s.y - g.y * v };
      s.moving = this.dist(s, ray.to) < 110 && this.clear(p, p); if (s.moving) { s.x = p.x; s.y = p.y; s.walk += v; ray.from = { x: s.x, y: s.y }; } yield;
    }
    s.moving = false; this.say(s, LINES.found, true); s.pose = 'point'; s.mood = 'happy'; yield* this.wait(1.9); s.pose = s.mood = null; s.busy = false;
    this.story = 'Ищут остальных'; if (this.roomAt(s) === r) { if (this.inRoom(r, 'hide').length) yield* this.search(s, r); else { r.checked = this.time; yield* this.wait(1.5); yield* this.unlock(s, r); yield* this.go(s, { x: r.door, y: r.b + 44 }, 78); } }
    yield* this.seekBrain(s);
  }
  // Попавшийся сам отодвигает кубик и спокойно уходит на полосу за краем карты
  *outBrain(h, r) {
    h.mood = 'wow'; yield* this.wait(1.4); h.hop = .6; h.mood = 'happy'; this.say(h, LINES.caught, true); yield* this.wait(1.2); h.mood = null;
    yield* this.unlock(h, r); const i = this.hiders.filter(c => c.found).indexOf(h), x = this.W / 2 + (i - (this.nHide - 1) / 2) * 84;
    yield* this.go(h, { x, y: this.plan.edge - 24 }, 66); yield* this.slide(h, { x, y: this.plan.side }, 60); h.out = true;
    h.dir = { x: 0, y: -.5 }; h.mood = 'happy'; h.busy = false;
    while (true) { yield* this.wait(this.r(7, 15)); this.say(h, LINES.bench); h.hop = .4; }
  }

  // ---------- шалости зрителя ----------
  poke(what, x, y) {
    if (what.look) { what.asleep = false; what.hop = .7; this.emit('giggle', what); if (what.nook) { what.lift = 1.4; what.home.hint = this.time; this.say(what, LINES.hush, true); } else this.say(what, LINES.poke, true); return; }
    if (what.isCube) { what.shake = 1.2; this.emit('knock', what); if (this.act?.kind === 'push' && this.act.room === what.room) this.act.force += .3; return; }
    if (what.isTramp) { what.dip = 1; this.emit('boing', this.chars[0]); return; }
    this.emit('tap', { x, y }); for (const c of this.chars) if (!c.pose && !c.moving && !c.nook && !c.air && this.dist(c, { x, y }) < 220) this.face(c, { x, y });
  }

  // ---------- один шаг времени ----------
  update(dt) {
    this.dt = dt; this.time += dt; this.t += dt;
    if (this.phase === 'count' && this.t > TIME.count) { this.phase = 'seek'; this.t = 0; this.emit('go', this); }
    if (this.phase === 'seek' && (this.t > TIME.seek || this.finishIn && (this.finishIn -= dt) <= 0)) this.endRound();
    if (this.phase === 'end' && this.t > TIME.end) this.startRound();
    for (const c of this.chars) { c.brain.next(); c.hop = Math.max(0, c.hop - dt * 2.2); if (c.say && (c.say.t += dt) > c.say.life) c.say = null; }
    this.tramp.dip = Math.max(0, this.tramp.dip - dt * 1.8);
    for (const r of this.rooms) {
      const n = this.pushers(r).length, q = r.cube; q.shake = Math.max(0, q.shake - dt * 1.6);
      if (r.shut) { if (!n) r.push = Math.max(0, r.push - dt * .5); q.y = r.b - 3 - r.push * 24; }
      else if (this.phase !== 'count' && q.y > r.rest) q.y = Math.max(r.rest, q.y - dt * 150);
    }
    this.rays = this.rays.filter(q => (q.t += dt) < q.life);
    if (this.phase === 'seek') {
      this.director.next();
      // Нужно задержать взгляд на долю секунды: иногда человечек успевает ускользнуть
      for (const h of this.hiders) {
        if (h.found) continue;
        const s = this.seekers.find(s => { if (!this.looking(s)) return false; const g = this.gaze(s), d = this.line(s, h); return d && d.x === g.x && d.y === g.y; });
        if (s) { if ((h.seen = (h.seen || 0) + dt) > .22) this.spotted(s, h); } else { if (h.seen > .05 && !h.found) this.say(h, LINES.dodge); h.seen = 0; }
      }
    }
  }
}
