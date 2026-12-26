// Четыре карты отличаются только парой спокойных оттенков. На каждой: две комнаты, два входа, два кубика, один трамплин.
const MAPS = [
  { id: 'home', name: 'Уютный дом', bg: '#e6ded3', yard: '#d8cdbf', floor: '#f0e9df', wall: '#c6b6a4', top: '#f8f4ee', cube: '#b59b85', ink: '#4a4350' },
  { id: 'forest', name: 'Лесная поляна', bg: '#d3dbcd', yard: '#c3cdbb', floor: '#e4eadf', wall: '#a5b29b', top: '#f0f4ec', cube: '#8a9c83', ink: '#414a42' },
  { id: 'beach', name: 'Тёплый пляж', bg: '#d3dfe1', yard: '#e5dac8', floor: '#f3ecdf', wall: '#a6bcc0', top: '#f4f8f8', cube: '#8aa6ac', ink: '#3f4a50' },
  { id: 'office', name: 'Ночной офис', bg: '#41455a', yard: '#4f5469', floor: '#646a81', wall: '#7f86a0', top: '#a3aac0', cube: '#959eba', ink: '#e8e8f0' },
];
const CUBE = { w: 78, d: 36, h: 78, top: 72 }, TRAMP = { w: 112, d: 46, h: 22 };
// Планировка: лёжа и стоя. rest — где кубик стоит в комнате, когда вход свободен (от верха комнаты).
const PLANS = [
  { W: 1000, H: 690, top: 40, w: 390, h: 320, at: [[80, 120], [530, 120]], rest: 190, tramp: 516, base: 570, edge: 600, side: 652 },
  { W: 680, H: 990, top: 50, w: 290, h: 500, at: [[36, 130], [354, 130]], rest: 270, tramp: 740, base: 820, edge: 884, side: 948 },
];
