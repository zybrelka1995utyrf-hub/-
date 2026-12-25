// Карты и предметы. На каждой карте две комнаты: в комнате три предмета и «засов» — то, чем задвигают вход.
// w, d — место на полу, h — высота рисунка, vw — ширина рисунка, top — край, за которым торчит макушка.
const KINDS = {
  sofa: { w: 170, d: 46, h: 84, top: 76 }, armchair: { w: 84, d: 46, h: 84, top: 78 }, table: { w: 124, d: 56, h: 74, top: 58 },
  box: { w: 66, d: 40, h: 52, top: 46 }, basket: { w: 64, d: 40, h: 58, top: 52 },
  bush: { w: 100, d: 34, h: 72, top: 58 }, stump: { w: 64, d: 36, h: 42, top: 38 }, log: { w: 146, d: 32, h: 46, top: 38 },
  castle: { w: 120, d: 44, h: 96, top: 58 }, coolbox: { w: 76, d: 38, h: 52, top: 44 }, mound: { w: 120, d: 34, h: 30, top: 28 }, barrel: { w: 58, d: 34, h: 66, top: 60 },
  desk: { w: 134, d: 50, h: 100, top: 56 }, printer: { w: 84, d: 40, h: 84, top: 72 }, bin: { w: 48, d: 32, h: 56, top: 52 },
  wardrobe: { w: 104, d: 36, h: 150 }, fridge: { w: 70, d: 36, h: 136 }, logs: { w: 98, d: 36, h: 96 }, rock: { w: 100, d: 38, h: 76, vw: 116 },
  boatup: { w: 88, d: 32, h: 142 }, cratepile: { w: 86, d: 36, h: 104 }, vending: { w: 86, d: 38, h: 150 }, cabinet: { w: 96, d: 34, h: 146 },
};
const MAPS = [
  { id: 'home', name: 'Уютный дом', rooms: [{ bar: 'wardrobe', items: ['sofa', 'armchair', 'box'] }, { bar: 'fridge', items: ['table', 'basket', 'box'] }] },
  { id: 'forest', name: 'Лесная поляна', rooms: [{ bar: 'logs', items: ['log', 'bush', 'stump'] }, { bar: 'rock', items: ['bush', 'stump', 'bush'] }] },
  { id: 'beach', name: 'Тёплый пляж', rooms: [{ bar: 'boatup', items: ['castle', 'coolbox', 'barrel'] }, { bar: 'cratepile', items: ['mound', 'barrel', 'coolbox'] }] },
  { id: 'office', name: 'Ночной офис', night: 1, rooms: [{ bar: 'vending', items: ['desk', 'printer', 'bin'] }, { bar: 'cabinet', items: ['sofa', 'armchair', 'box'] }] },
];
// Планировка одна для всех карт: лёжа и стоя. Места предметов, окна, двери и засова — от угла комнаты.
const PLANS = [
  { W: 1000, H: 690, top: 40, w: 390, h: 320, at: [[80, 120], [530, 120]], slots: [[196, 112], [326, 196], [66, 212]], win: 60, door: 190, bar: 316, edge: 596, side: 650 },
  { W: 680, H: 1040, top: 50, w: 290, h: 540, at: [[36, 130], [354, 130]], slots: [[98, 140], [212, 280], [88, 372]], win: 48, door: 134, bar: 228, edge: 934, side: 1000 },
];
