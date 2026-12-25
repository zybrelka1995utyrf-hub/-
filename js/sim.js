// Логика пряток. Ничего не рисует и не звучит: о событиях сообщает через emit().
// Поведение каждого человечка — генератор: yield означает «подождать один кадр».
const CELL = 20;
const TIME = { count: 12, seek: 85 };

const LINES = {
  hide: ['Меня тут нет', 'Я мебель', 'Тсс…', 'Гениально!', 'Не дышу', 'Тут уютно', 'Ноги, прячьтесь!', 'Лучшее место', 'А чай тут дают?'],
  costume: {
    box: ['Я коробка', 'Хрупкое. Не кантовать'], shade: ['Я лампа', 'Щёлк. Свечу'], hands: ['Я вас не вижу — вы меня тоже', 'Темно. Значит, спрятано'],
    leaf: ['Я куст', 'Шур-шур'], cap: ['Я гриб', 'Несъедобный гриб!'], bucket: ['Я ведро', 'Тут пусто. Эхо…'],
  },
  fear: ['Ой-ой-ой', 'Не смотри сюда', 'Мимо, мимо…', 'Только не чихнуть'],
  relief: ['Фух…', 'Хи-хи', 'Пронесло!'],
  miss: ['Никого!', 'Показалось', 'Хм, странно…', 'Тут пусто. Точно', 'Просто сопит что-то'],
  missCostume: ['Какая странная вещь', 'Раньше этого тут не было', 'Красивое. Пойду дальше'],
  empty: ['Пусто', 'И тут никого', 'Хм…', 'Не-а', 'Только пыль'],
  found: ['Вот ты где!', 'Ага!', 'Нашлась пропажа!', 'Ку-ку!'],
  caught: ['Ой!', 'Ну вот…', 'Как?!', 'Хи-хи, сдаюсь', 'Это всё ноги'],
  flee: ['Не догонишь!', 'Бежим!', 'А-а-а!'],
  chase: ['Стой!', 'Куда?!', 'Держи!'],
  lost: ['Ну и ладно', 'Куда всё делось?', 'Уф… устали ноги'],
  hear: ['Что там?', 'Кто чихнул?', 'Слышу-слышу', 'О, звук!'],
  think: ['Где же они…', 'Ищу, ищу…', 'А что я ищу?', 'Думай, голова', 'Может, чаю?'],
  snack: ['Ням!', 'Пять минут перерыв', 'Это тоже поиск'],
  doubt: ['Не, плохое место', 'Не влезаю!', 'Передумаю-ка'],
  busy: ['Занято!', 'Тут уже я!'],
  bump: ['Ой!', 'Бум', 'Извини!'],
  trip: ['Ай!', 'Так и надо было', 'Кто тут пол положил?'],
  win: ['Та-дам!', 'А я тут!', 'Победа!'],
  lose: ['Ещё разок?', 'Как так-то!', 'Весело!'],
  poke: ['Хи-хи!', 'Щекотно!', 'Эй!', 'Ой, кто это?'],
  hush: ['Тише ты!', 'Не выдавай!', 'Меня нет!'],
};
const BEASTS = {
  cat: { speed: 62, say: ['Мяу!', 'Мур?', 'Мяу! Сюда!'], shoo: ['Кыш, котик!', 'Не сейчас, кот'], zzz: 1 },
  squirrel: { speed: 104, say: ['Цок-цок!', 'Орех?', 'Цок! Сюда!'], shoo: ['Белка, тише!', 'Нет у меня орехов'] },
  crab: { speed: 50, say: ['Щёлк!', 'Щёлк-щёлк'], shoo: ['Ай! Краб!', 'Только не за палец'], pinch: 1 },
  vacuum: { speed: 46, say: ['Бзз…', 'Обнаружен мусор', 'Бип!'], shoo: ['Я не мусор!', 'Выключись, миленький'] },
};

class World {
  constructor(map, portrait, people, nSeek, nHide, opt = {}) {
    this.map = map; this.portrait = portrait; this.rnd = opt.rnd || Math.random; this.emit = opt.emit || (() => {});
    this.W = portrait ? 680 : 1000; this.H = portrait ? 1000 : 680;
    const i = portrait ? 1 : 0;
    this.walls = map.walls[i]; this.base = { x: map.base[i][0], y: map.base[i][1] };
    this.props = map.p.map((a, id) => ({ id, kind: a[0], x: a[1 + i * 2], y: a[2 + i * 2], def: KINDS[a[0]], taken: null, shake: 0, seen: -99 }));
    this.time = 0; this.dt = 0; this.round = 0; this.turn = 0; this.nSeek = nSeek; this.nHide = nHide;
    this.buildGrid();
    for (const p of this.props) p.at = this.near(p.x, p.y + 28);
    this.chars = people.slice(0, nSeek + nHide).map((look, n) => {
      const at = this.near(this.base.x + (n % 5 - 2) * 34, this.base.y + (n / 5 | 0) * 40);
      return { id: n, look, x: at.x, y: at.y, dir: { x: 0, y: 1 }, walk: 0, hop: 0, lift: 0, seed: this.rnd() * 9 };
    });
    const b = this.randomPoint();
    this.beast = { beast: map.animal, x: b.x, y: b.y, dir: { x: 1, y: 0 }, walk: 0, hop: 0, seed: 1 };
    this.beast.brain = this.beastBrain(this.beast);
    this.startRound();
  }

  // ---------- мелочи ----------
  r(a, b) { return a + this.rnd() * (b - a); }
  chance(p) { return this.rnd() < p; }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  pos(c) { return c.spot || c; }
  get seekers() { return this.chars.filter(c => c.role === 'seek'); }
  get hiders() { return this.chars.filter(c => c.role === 'hide'); }
  get foundCount() { return this.hiders.filter(c => c.found).length; }
  say(c, list, force) {
    if (!force && (c.say || this.chars.filter(o => o.say).length > 2)) return;
    c.say = { text: Array.isArray(list) ? this.pick(list) : list, t: 0, life: 2.3 };
  }

  // ---------- сетка и поиск пути ----------
  buildGrid() {
    this.cols = this.W / CELL; this.rows = this.H / CELL; this.grid = new Uint8Array(this.cols * this.rows);
    for (let j = 0; j < this.rows; j++) for (let i = 0; i < this.cols; i++) {
      const x = (i + .5) * CELL, y = (j + .5) * CELL;
      const hit = (l, t, w, h, m) => x > l - m && x < l + w + m && y > t - m && y < t + h + m;
      this.grid[j * this.cols + i] = x < 20 || y < this.map.top + 10 || x > this.W - 20 || y > this.H - 10
        || this.walls.some(w => hit(...w, 12)) || this.props.some(p => hit(p.x - p.def.w / 2, p.y - p.def.d, p.def.w, p.def.d, 11)) ? 1 : 0;
    }
    // Оставляем только клетки, до которых можно дойти от сборного места
    const seen = new Uint8Array(this.grid.length), q = [this.cellNear(this.base.x, this.base.y)]; seen[q[0]] = 1;
    while (q.length) { const c = q.pop(); for (const n of this.nbr(c)) if (!seen[n[0]]) { seen[n[0]] = 1; q.push(n[0]); } }
    this.free = []; seen.forEach((s, k) => { if (s) this.free.push(k); else this.grid[k] = 1; });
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
    const pts = [end]; for (let k = e; from.has(k);) { k = from.get(k); pts.push(this.xy(k)); } pts.reverse();
    const out = []; let i = 0;
    while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !this.clear(pts[i], pts[j])) j--; out.push(pts[j]); i = j; }
    return out;
  }
  sees(a, b, far) {
    const d = this.dist(a, b); if (d > far) return false;
    for (let s = 0; s < d; s += 8) { const x = a.x + (b.x - a.x) * s / d, y = a.y + (b.y - a.y) * s / d; if (this.walls.some(w => x > w[0] && x < w[0] + w[2] && y > w[1] && y < w[1] + w[3])) return false; }
    return true;
  }
  randomPoint(ok = () => true) { let p; for (let i = 0; i < 40; i++) { p = this.xy(this.pick(this.free)); if (ok(p)) break; } return p; }

  // ---------- простые действия ----------
  *wait(t) { for (let e = 0; e < t; e += this.dt) yield; }
  face(c, p) { const d = this.dist(c, p) || 1; c.dir = { x: (p.x - c.x) / d, y: (p.y - c.y) / d }; }
  *go(c, to, speed, { clumsy = true, until } = {}) {
    for (const p of this.path(c, to)) {
      while (this.dist(c, p) > 2) {
        if (until && until()) { c.moving = false; return false; }
        const d = this.dist(c, p), step = Math.min(d, speed * this.dt);
        this.face(c, p); c.x += c.dir.x * step; c.y += c.dir.y * step; c.walk += step; c.moving = true;
        if (Math.floor(c.walk / 34) !== Math.floor((c.walk - step) / 34)) this.emit('step', c);
        if (clumsy && this.chance((speed > 100 ? .05 : .014) * this.dt)) { c.moving = false; yield* this.fall(c); }
        yield;
      }
    }
    c.moving = false; return true;
  }
  *fall(c) {
    c.pose = 'fall'; c.mood = 'dizzy'; this.emit('fall', c); this.say(c, LINES.trip);
    yield* this.wait(1.5); c.pose = null; c.mood = null;
  }
  setBrain(c, gen) { c.brain = gen; c.moving = false; c.pose = null; c.mood = null; c.busy = false; c.target = null; }

  // ---------- раунд ----------
  startRound() {
    this.round++; this.phase = 'count'; this.t = 0; this.emit('round', this);
    const n = this.chars.length;
    this.chars.forEach((c, i) => {
      this.leave(c); c.found = false; c.tries = 0; c.role = (i - this.turn + n * 9) % n < this.nSeek ? 'seek' : 'hide';
    });
    // Чья очередь искать в следующий раз
    this.turn = (this.turn + this.nSeek) % n;
    this.seekers.forEach((c, i) => this.setBrain(c, this.seekBrain(c, null, i)));
    this.hiders.forEach(c => this.setBrain(c, this.hideBrain(c, true)));
  }
  endRound() {
    this.phase = 'end'; this.t = 0; this.allFound = this.foundCount === this.hiders.length; this.noneFound = !this.foundCount;
    this.chars.forEach((c, i) => this.setBrain(c, this.endBrain(c, i)));
    this.emit('end', this);
  }
  *endBrain(c, i) {
    const won = c.role === 'hide' ? !c.found : this.allFound;
    if (c.spot || c.costume) { yield* this.wait(this.r(.3, 1.4)); this.leave(c); c.hop = 1; this.say(c, LINES.win, true); this.emit('tada', c); yield* this.wait(1); }
    const n = this.chars.length, a = i / n * 6.28;
    yield* this.go(c, { x: this.base.x + Math.cos(a) * (36 + n * 11), y: this.base.y + 24 + Math.sin(a) * (24 + n * 6) }, 115, { clumsy: false });
    c.dir = { x: 0, y: 1 }; c.pose = won ? 'dance' : this.pick(['laugh', 'shrug', 'dance']); c.mood = 'happy';
    if (!won) this.say(c, LINES.lose);
    while (true) yield;
  }

  // ---------- кто прячется ----------
  leave(c) {
    if (c.spot) { c.x = c.spot.at.x; c.y = c.spot.at.y; c.spot.shake = 1; c.spot.taken = null; }
    c.spot = null; c.costume = null; c.lift = 0; c.mood = null; c.asleep = false;
  }
  *hideBrain(c, fresh) {
    if (fresh) { yield* this.wait(this.r(.1, 1)); if (this.chance(.4)) this.say(c, ['Прячемся!', 'Куда бы…', 'Быстрее!']); }
    while (true) {
      const speed = this.phase === 'count' ? 92 : 58;
      if (this.chance(.24)) {
        const at = this.randomPoint(p => this.dist(p, this.base) > 170 && this.chars.every(o => o === c || this.dist(this.pos(o), p) > 90));
        yield* this.go(c, at, speed);
        c.costume = this.pick(this.map.costumes); c.dir = { x: 0, y: 1 }; this.emit('rustle', c);
      } else {
        const free = this.props.filter(p => p.def.spot && !p.taken && p !== c.last && this.seekers.every(s => this.phase === 'count' || this.dist(s, p) > 130));
        if (!free.length) { yield* this.wait(1); continue; }
        const p = this.pick(free);
        yield* this.go(c, p.at, speed);
        if (p.taken) { this.say(p.taken, LINES.busy, true); p.shake = 1; c.hop = 1; this.emit('oops', c); yield* this.wait(1); continue; }
        if (this.chance(.12)) { c.pose = 'shrug'; this.say(c, LINES.doubt); yield* this.wait(1.2); c.pose = null; continue; }
        p.taken = c; c.spot = p; c.last = p; p.shake = 1; this.emit('rustle', c);
      }
      yield* this.stayHidden(c);
      this.leave(c);
    }
  }
  *stayHidden(c) {
    let peek = this.r(1, 3), idea = this.r(5, 10), scared = 0, still = 0, target = 0;
    while (true) {
      const me = this.pos(c), near = this.phase === 'seek' && this.seekers.some(s => this.dist(s, me) < 125);
      peek -= this.dt; idea -= this.dt;
      if (near) { if (!scared) { this.say(c, LINES.fear); c.asleep = false; } scared = 1.2; }
      else if (scared > 0) { scared -= this.dt; if (scared <= 0) { scared = 0; if (this.chance(.5)) this.say(c, LINES.relief); } }
      c.mood = scared ? 'scared' : c.asleep ? 'sleep' : null;
      if (peek < 0) { target = target ? 0 : 1; peek = target ? this.r(.8, 1.8) : this.r(2, 5); }
      const want = scared || c.asleep ? 0 : target;
      c.lift += (want - c.lift) * Math.min(1, this.dt * 7);
      if (idea < 0 && this.phase === 'seek') {
        idea = this.r(6, 12);
        const k = this.rnd();
        if (scared ? k < .3 : k < .13) yield* this.sneeze(c);
        else if (!scared && k < .3) { c.asleep = true; this.emit('snore', c); }
        else if (!scared && k < .44 && this.t < TIME.seek - 15) { this.say(c, ['Пойду-ка отсюда', 'На цыпочках…']); return; }
        else if (!scared) this.say(c, c.costume ? LINES.costume[c.costume] : LINES.hide);
      }
      // В костюме — мелкими шажками, пока никто не смотрит
      if (c.costume && !scared && (still -= this.dt) < 0) {
        const a = this.r(0, 6.28), to = { x: c.x + Math.cos(a) * 60, y: c.y + Math.sin(a) * 40 };
        if (this.clear(c, to)) yield* this.go(c, to, 26, { clumsy: false, until: () => this.seekers.some(s => this.dist(s, c) < 125) });
        c.dir = { x: 0, y: 1 }; still = this.r(2, 6);
      }
      yield;
    }
  }
  *sneeze(c) {
    c.asleep = false; c.mood = 'scared'; this.say(c, 'А… а-а…', true); yield* this.wait(.9);
    this.say(c, 'Апчхи!', true); c.hop = 1; c.lift = 1.3; if (c.spot) c.spot.shake = 1.5; this.emit('sneeze', c);
    this.noise(c, 330); yield* this.wait(.6);
  }

  // ---------- кто ищет ----------
  noise(src, far, p = .75) {
    if (this.phase !== 'seek') return;
    const at = this.pos(src), s = this.seekers.filter(o => !o.busy && this.dist(o, at) < far).sort((a, b) => this.dist(a, at) - this.dist(b, at))[0];
    if (!s || !this.chance(p)) return;
    const hint = src.spot || src; this.say(s, LINES.hear, true); s.hop = .6;
    this.setBrain(s, this.seekBrain(s, hint));
  }
  *seekBrain(s, hint, order) {
    if (this.phase === 'count') {
      yield* this.go(s, { x: this.base.x + (order - (this.nSeek - 1) / 2) * 44, y: this.base.y }, 110, { clumsy: false });
      s.dir = { x: 0, y: 1 }; s.pose = 'cover';
      const jokes = this.pick([['1…', '2…', '3…', '4…', '5…'], ['1…', '2…', '5…', '9…', '10!'], ['Раз…', 'Два…', 'Сбился…', 'Раз…', 'Пять!'], ['1…', '2…', '2 с половиной…', '3…', 'Всё!']]);
      let n = 0;
      while (this.phase === 'count') {
        if (!order && this.t > 1.5 + n * 2.1 && n < 5) { this.say(s, jokes[n++], true); this.emit('count', s); }
        if (order && this.chance(.05 * this.dt)) { s.pose = 'peek'; this.say(s, 'Я не подглядываю'); yield* this.wait(1); s.pose = 'cover'; }
        yield;
      }
      s.pose = null; this.say(s, ['Иду искать!', 'Кто не спрятался…', 'Ну, держитесь!']); s.hop = 1; yield* this.wait(.7 + order * .3);
    }
    if (hint) yield* this.wait(.5);
    while (true) {
      const goal = hint || this.chooseGoal(s), heard = !!hint; hint = null; s.target = goal;
      const to = goal.at || goal;
      const arrived = yield* this.go(s, goal.at ? to : this.near(to.x + 26, to.y + 6), heard ? 96 : 70, { until: () => this.lookAround(s) });
      if (!arrived) { yield; continue; }
      yield* this.inspect(s, goal, heard);
      if (this.chance(.2)) { this.say(s, LINES.think); s.pose = 'shrug'; yield* this.wait(1.6); s.pose = null; }
    }
  }
  chooseGoal(s) {
    const taken = this.seekers.filter(o => o !== s).map(o => o.target);
    const list = [...this.props.filter(p => p.def.spot || p.def.snack), ...this.hiders.filter(h => h.costume && !h.found)].filter(p => !taken.includes(p));
    const w = list.map(p => (p.def?.snack ? .35 : 1) * Math.min(1, (this.time - (p.seen ?? -99)) / 60 + .04) / (1 + this.dist(s, p) / 260));
    let k = this.rnd() * w.reduce((a, b) => a + b, 0);
    return list[w.findIndex(v => (k -= v) <= 0)] || list[0];
  }
  // Прячущегося, который перебегает на виду, можно заметить
  lookAround(s) {
    const h = this.hiders.find(h => !h.found && !h.spot && !h.costume && !h.busy && this.sees(s, h, 150));
    if (!h || !this.chance(1.6 / this.nSeek * this.dt)) return false;
    this.startChase(s, h); return true;
  }
  *inspect(s, goal, heard) {
    const isChar = !!goal.look, h = isChar ? goal : goal.taken;
    goal.seen = this.time; this.face(s, isChar ? goal : { x: goal.x, y: goal.y - 20 });
    if (goal.def?.snack) { s.pose = 'eat'; s.mood = 'happy'; this.say(s, LINES.snack); this.emit('munch', s); yield* this.wait(2.6); s.pose = null; s.mood = null; return; }
    s.pose = 'look'; if (goal.def) { goal.shake = 1; this.emit('rustle', s); }
    yield* this.wait(this.r(1.3, 2.2)); s.pose = null;
    const here = h && !h.found && (isChar ? h.costume && this.dist(s, h) < 70 : goal.taken === h);
    if (here && this.chance(.52 / this.nSeek ** .85 + h.tries * .07 + (heard ? .1 : 0))) {
      if (this.chance(.25)) this.startChase(s, h); else this.catchHim(s, h);
      yield; return;
    }
    if (here) { h.tries++; this.say(s, h.costume ? LINES.missCostume : LINES.miss, true); }
    else this.say(s, LINES.empty);
    yield* this.wait(1);
  }
  catchHim(s, h) {
    this.leave(h); h.found = true; h.hop = 1; this.face(s, h); this.face(h, s); this.emit('found', h);
    this.say(s, LINES.found, true); this.say(h, LINES.caught, true);
    this.setBrain(h, this.caughtBrain(h)); this.setBrain(s, this.gladBrain(s)); s.busy = true;
    if (this.foundCount === this.hiders.length) this.finishIn = 2.6;
  }
  *gladBrain(s) { s.pose = 'point'; s.mood = 'happy'; yield* this.wait(1.4); s.pose = 'dance'; yield* this.wait(1.1); s.pose = null; s.mood = null; s.busy = false; yield* this.seekBrain(s); }
  *caughtBrain(h) {
    h.mood = 'wow'; yield* this.wait(1); h.mood = 'happy'; h.pose = 'laugh'; yield* this.wait(1.4); h.pose = null;
    const i = this.hiders.indexOf(h);
    yield* this.go(h, { x: this.base.x + (i - (this.nHide - 1) / 2) * 44, y: this.base.y + 6 }, 60);
    h.dir = { x: 0, y: 1 }; h.pose = 'sit'; h.mood = 'happy';
    while (true) { yield* this.wait(this.r(6, 14)); this.say(h, ['Холодно… холодно…', 'Болею за наших!', 'А мне видно!', 'Ля-ля-ля']); }
  }
  startChase(s, h) {
    this.leave(h); h.hop = 1; this.say(h, LINES.flee, true); this.say(s, LINES.chase, true); this.emit('chase', h);
    this.setBrain(h, this.fleeBrain(h, s)); this.setBrain(s, this.chaseBrain(s, h)); h.busy = s.busy = true;
  }
  *fleeBrain(h, s) {
    h.mood = 'wow'; const stop = this.time + this.r(3.5, 6);
    while (this.time < stop) {
      const to = this.randomPoint(p => this.dist(p, s) > 260);
      yield* this.go(h, to, 126, { until: () => this.time > stop }); yield;
    }
    h.mood = null; h.busy = false; yield* this.hideBrain(h);
  }
  *chaseBrain(s, h) {
    yield* this.wait(.35);
    while (h.busy && !h.found) {
      let e = 0;
      yield* this.go(s, h, 128, { until: () => (e += this.dt) > .4 || this.dist(s, h) < 30 || !h.busy });
      if (h.busy && this.dist(s, h) < 32) { this.catchHim(s, h); yield; return; }
      yield;
    }
    s.pose = 'shrug'; this.say(s, LINES.lost, true); yield* this.wait(1.6); s.pose = null; s.busy = false; yield* this.seekBrain(s);
  }
  *bumpBrain(s) { s.busy = true; s.mood = 'dizzy'; s.pose = 'stun'; yield* this.wait(1.7); s.pose = null; s.mood = null; s.busy = false; yield* this.seekBrain(s); }

  // ---------- зверь-помеха ----------
  *beastBrain(b) {
    const d = BEASTS[b.beast];
    while (true) {
      const k = this.rnd(), hid = this.hiders.filter(h => h.spot || h.costume);
      if (this.phase === 'seek' && k < .3 && hid.length) {
        const h = this.pick(hid), at = h.spot ? h.spot.at : this.near(h.x + 26, h.y + 8);
        yield* this.go(b, at, d.speed, { clumsy: false });
        if (h.spot || h.costume) {
          this.face(b, this.pos(h)); this.say(b, d.say, true); this.emit('beast', b); b.hop = 1; yield* this.wait(1.1);
          if (h.spot || h.costume) { this.say(h, d.shoo, true); if (d.pinch) { h.hop = 1; h.lift = 1.3; this.emit('oops', h); } this.noise(h, 300, .55); }
          yield* this.wait(2.5);
        }
      } else if (this.phase === 'seek' && k < .42) {
        const s = this.pick(this.seekers);
        yield* this.go(b, s, d.speed * 1.2, { clumsy: false, until: () => this.dist(b, s) < 44 });
        if (this.dist(b, s) < 60 && !s.busy) { this.say(b, d.say, true); this.emit('beast', b); b.hop = 1; s.hop = 1.2; this.say(s, ['Ой! Напугал зверь', 'А! Кто тут?!', 'Уф, это ты'], true); this.emit('oops', s); }
        yield* this.wait(2);
      } else { yield* this.go(b, this.randomPoint(), d.speed, { clumsy: false }); b.rest = true; yield* this.wait(this.r(2, 7)); b.rest = false; }
      yield;
    }
  }

  // ---------- шалости зрителя ----------
  poke(what, x, y) {
    if (what.beast) { what.hop = 1; this.say(what, BEASTS[what.beast].say, true); this.emit('beast', what); this.noise(what, 200, .4); return; }
    if (what.look) {
      what.asleep = false; what.hop = 1;
      if (what.spot || what.costume) { what.lift = 1.4; if (what.spot) what.spot.shake = 1.4; this.say(what, LINES.hush, true); this.emit('giggle', what); this.noise(what, 280, .6); }
      else { this.say(what, LINES.poke, true); this.emit('giggle', what); }
      return;
    }
    if (what.def) { what.shake = 1.6; this.emit('knock', what); if (what.taken) { what.taken.lift = 1.4; what.taken.asleep = false; this.say(what.taken, LINES.hush, true); } this.noise(what, 300, .6); return; }
    this.emit('tap', { x, y }); if (x > 0 && y > this.map.top && x < this.W && y < this.H) this.noise(this.near(x, y), 220, .5);
  }

  // ---------- один шаг времени ----------
  update(dt) {
    this.dt = dt; this.time += dt; this.t += dt;
    if (this.phase === 'count' && this.t > TIME.count) { this.phase = 'seek'; this.t = 0; this.emit('go', this); }
    if (this.phase === 'seek') { if (this.finishIn && (this.finishIn -= dt) <= 0) { this.finishIn = 0; this.endRound(); } else if (this.t > TIME.seek) { this.finishIn = 0; this.endRound(); } }
    if (this.phase === 'end' && this.t > 10) this.startRound();
    for (const c of [...this.chars, this.beast]) {
      c.brain.next();
      c.hop = Math.max(0, c.hop - dt * 2.2);
      if (c.say && (c.say.t += dt) > c.say.life) c.say = null;
    }
    for (const p of this.props) p.shake = Math.max(0, p.shake - dt * 1.6);
    if (this.phase === 'seek') {
      const s = this.seekers.filter(o => o.moving && !o.busy);
      for (const a of s) for (const b of s) if (a.id < b.id && !a.busy && !b.busy && this.dist(a, b) < 26 && this.time > (this.nextBump || 0)) {
        this.nextBump = this.time + 14; this.face(a, b); this.face(b, a); a.hop = b.hop = .6;
        this.setBrain(a, this.bumpBrain(a)); this.setBrain(b, this.bumpBrain(b)); a.busy = b.busy = true;
        this.say(a, LINES.bump, true); this.emit('bonk', { x: (a.x + b.x) / 2, y: a.y });
      }
    }
  }
}
