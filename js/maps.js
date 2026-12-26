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
  { W: 780, H: 546, top: 32, w: 320, h: 222, at: [[50, 84], [410, 84]], rest: 136, tramp: 386, base: 430, edge: 462, side: 512 },
  { W: 500, H: 830, top: 46, w: 216, h: 380, at: [[20, 100], [264, 100]], rest: 205, tramp: 590, base: 664, edge: 716, side: 780 },
];
