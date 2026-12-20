import type { Relation } from "./data";

/** Среднее и разброс сырых сумм на выборке случайных пар. Сгенерировано scripts/calibrate-compat.ts — не править вручную. */
export const CAL: {
  sphere: Record<Relation, Record<string, [number, number]>>;
  system: Record<Relation, Record<string, [number, number]>>;
  index: Record<Relation, [number, number]>;
} = {
  sphere: {
    love: {
      feelings: [7.371, 4.182],
      passion: [2.803, 2.099],
      communication: [3.093, 2.582],
      daily: [2.598, 3.977],
      money: [0.559, 1.765],
      goals: [1.883, 2.854],
    },
    friend: {
      trust: [2.989, 2.693],
      communication: [2.774, 2.094],
      fun: [2.957, 2.236],
      support: [5.143, 2.716],
      goals: [1.425, 2.154],
    },
    work: {
      communication: [3.774, 1.839],
      roles: [0.047, 1.831],
      trust: [5.026, 2.653],
      money: [0.564, 1.051],
      goals: [1.338, 1.581],
    },
    family: {
      feelings: [5.253, 3.188],
      communication: [3.338, 2.072],
      support: [3.228, 1.886],
      daily: [0.103, 2.486],
      growth: [1.673, 1.337],
    },
  },
  system: {
    love: {
      astrology: [1.503, 3.403],
      vedic: [2.18, 3.65],
      numerology: [2.468, 0.779],
      chinese: [0.832, 1.826],
      bazi: [0.924, 1.439],
      humandesign: [1.409, 0.867],
      tzolkin: [0.411, 0.727],
      ninestar: [0.407, 1.063],
      loshu: [0.603, 0.594],
      matrix: [0.121, 0.308],
      fengshui: [0.195, 0.8],
      kabbalah: [0, 0.05],
    },
    friend: {
      astrology: [1.503, 3.403],
      vedic: [1.39, 2.211],
      numerology: [2.468, 0.779],
      chinese: [0.62, 1.374],
      bazi: [0.924, 1.439],
      humandesign: [1.409, 0.867],
      tzolkin: [0.411, 0.727],
      ninestar: [0.407, 1.063],
      loshu: [0.603, 0.594],
      matrix: [0.121, 0.308],
      fengshui: [0.195, 0.8],
      kabbalah: [0, 0.05],
    },
    work: {
      astrology: [1.503, 3.403],
      vedic: [1.39, 2.211],
      numerology: [2.468, 0.779],
      chinese: [0.62, 1.374],
      bazi: [0.924, 1.439],
      humandesign: [1.409, 0.867],
      tzolkin: [0.411, 0.727],
      ninestar: [0.407, 1.063],
      loshu: [0.603, 0.594],
      matrix: [0.121, 0.308],
      fengshui: [0.195, 0.8],
      kabbalah: [0, 0.05],
    },
    family: {
      astrology: [1.503, 3.403],
      vedic: [1.39, 2.211],
      numerology: [2.468, 0.779],
      chinese: [0.62, 1.374],
      bazi: [0.924, 1.439],
      humandesign: [1.409, 0.867],
      tzolkin: [0.411, 0.727],
      ninestar: [0.407, 1.063],
      loshu: [0.603, 0.594],
      matrix: [0.121, 0.308],
      fengshui: [0.195, 0.8],
      kabbalah: [0, 0.05],
    },
  },
  index: {
    love: [0.053, 0.598],
    friend: [0, 0.683],
    work: [0, 0.646],
    family: [0, 0.676],
  },
};
