/* Skala & daftar aset kit CC0 (Kenney) untuk "Hacker Gagal". Skala = hasil ukur bounding box (Dimas = 2,2 satuan).
   Semua nama yang dipakai KitProp WAJIB ada di HG_KIT (Kit3DProvider urls). */
export type Item = [name: string, x: number, y: number, z: number, ry?: number, s?: number, tint?: string];

const F = "kenney/furniture-kit/", FO = "kenney/food-kit/", MS = "kenney/mini-shop/", RU = "kenney/retro-urban-kit/", SU = "kenney/city-kit-suburban/", RD = "kenney/city-kit-roads/", NA = "kenney/nature-kit/", CA = "kenney/car-kit/", SV = "kenney/survival-kit/";
export const K = { F, FO, MS, RU, SU, RD, NA, CA, SV };
/** skala per kit agar proporsional dengan Dimas */
export const SK = { F: 2.4, can: 1.3, crushed: 1.15, pizza: 0.55, cup: 0.85, shelf: 2.6, dumpster: 3.6, pallet: 1.6, bench: 2.5, house: 7, fence: 6, planter: 4, treeL: 8, treeS: 7, path: 6, pole: 13, lamp: 10, car: 1.8, pot: 2.2, bush: 2.5, flower: 2.0, nfence: 3.5, box: 3, barrel: 3.5 };

/* ---------------- SET A: KAMAR HACKER ---------------- */
export const LIST_A: Item[] = [
  // meja panjang (3 modul) + kursi
  [F + "desk", -1.75, 0, -0.2, 0, SK.F, "#8c78c0"], [F + "desk", 0, 0, -0.2, 0, SK.F, "#8c78c0"], [F + "desk", 1.75, 0, -0.2, 0, SK.F, "#8c78c0"],
  [F + "deskCorner", -3.4, 0, -0.5, 0, SK.F, "#8c78c0"], [F + "deskCorner", 3.4, 0, -0.5, Math.PI / 2, SK.F, "#8c78c0"],
  [F + "chairDesk", 0, 0, -1.55, 0, SK.F, "#5a4aa8"], [F + "chairDesk", -4.7, 0, 1.2, 0.8, SK.F, "#7a3a6a"],
  [F + "computerKeyboard", 0, 0.91, 0.1, 0, SK.F], [F + "computerMouse", 0.9, 0.91, 0.12, 0, SK.F], [F + "laptop", -3.5, 0.91, -0.3, 0.5, SK.F * 0.8],
  [F + "computerScreen", -3.3, 0.91, -0.7, 0.5, SK.F], [F + "computerScreen", 3.3, 0.91, -0.7, -0.5, SK.F],
  [F + "speaker", -2.6, 0.91, -0.6, 0.2, SK.F], [F + "speaker", 2.6, 0.91, -0.6, -0.2, SK.F],
  [F + "books", 1.2, 0.91, -0.5, 0.4, SK.F], [F + "books", -1.3, 0.91, -0.6, -0.3, SK.F],
  // makanan & minuman di meja
  [FO + "pizza-box", 1.8, 0.91, 0.1, 0.2, SK.pizza], [FO + "pizza-box", 1.8, 1.0, 0.1, 0.5, SK.pizza], [FO + "pizza-box", 2.0, 0.91, -0.45, -0.3, SK.pizza],
  [FO + "cup-coffee", -1.9, 0.91, 0.2, 0, SK.cup], [FO + "cup-coffee", 0.5, 0.91, -0.6, 1, SK.cup],
  [FO + "soda-can", -1.0, 0.91, 0.4, 0, SK.can], [FO + "soda-can", -0.75, 0.91, 0.5, 0.6, SK.can], [FO + "soda-can", -1.25, 0.91, 0.52, 1.1, SK.can],
  // rak, kardus, sampah
  [F + "bookcaseOpen", -9.3, 0, -3.6, Math.PI / 2, SK.F * 1.5, "#7a68b0"], [F + "bookcaseOpen", -9.3, 0, -1.2, Math.PI / 2, SK.F * 1.5, "#7a68b0"], [F + "bookcaseOpenLow", -9.3, 0, 1.2, Math.PI / 2, SK.F * 1.4, "#7a68b0"],
  [F + "cardboardBoxClosed", -8.2, 0, 3.4, 0.3, SK.F * 1.1], [F + "cardboardBoxOpen", -7.2, 0, 3.9, -0.4, SK.F * 1.1], [F + "cardboardBoxClosed", -8.3, 1.2, 3.3, 0.7, SK.F * 0.9],
  [F + "cardboardBoxClosed", 6.8, 0, 3.6, -0.2, SK.F * 1.1], [F + "cardboardBoxOpen", 7.6, 0, 2.4, 0.5, SK.F * 1.0],
  [F + "trashcan", 4.9, 0, 1.6, 0, SK.F * 1.2], [F + "trashcan", -5.3, 0, 2.2, 0, SK.F * 1.2],
  [F + "televisionVintage", -9.2, 2.4, -3.4, Math.PI / 2, SK.F], [F + "radio", -9.3, 2.4, -1.0, Math.PI / 2, SK.F],
  [F + "lampSquareFloor", -5.8, 0, -5.4, 0, SK.F], [F + "lampSquareFloor", 5.8, 0, -5.8, 0, SK.F],
  [F + "pottedPlant", 8.6, 0, -1.4, 0, SK.F * 1.2, "#7a8a4a"], [F + "pillow", 3.6, 0.0, 3.5, 0.4, SK.F, "#a894e0"], [F + "pillow", 4.5, 0.0, 3.9, 1.2, SK.F, "#c04bff"],
  [F + "rugRectangle", 0, 0.03, 2.8, 0, SK.F * 1.9, "#5a4a9a"],
  [MS + "shelf-boxes", 9.0, 0, -4.2, -Math.PI / 2, SK.shelf * 0.8], [RU + "pallet", 6.6, 0, 5.0, 0.2, SK.pallet],
  [RU + "detail-cables-type-a", 0, 0.05, -2.4, 0, 6], [RU + "detail-cables-type-b", -3.5, 0.05, -2.8, 0.4, 5],
];
export const SEBAR_A_CRUSHED: Item[] = [[FO + "soda-can-crushed", 0, 0, 0, 0, SK.crushed]];

/* ---------------- SET B: GANG / HALAMAN ---------------- */
export const LIST_B: Item[] = [
  ...[-18, -9, 0, 9, 18].map((x, i): Item => [SU + `building-type-${"abdhk"[i]}`, x, 0, -11, 0, SK.house]),
  ...[-22, -13.5, -4.5, 4.5, 13.5, 22].map((x): Item => [SU + "fence", x, 0, -4.2, 0, SK.fence]),
  ...[-12, -4, 4, 12].map((x): Item => [RD + "electricity-pole", x, 0, -3.2, 0, SK.pole]),
  ...[-8, 0, 8].map((x): Item => [RD + "electricity-wires", x, 0, -3.2, 0, SK.pole]),
  [RD + "light-square", -16, 0, -2.6, 0, SK.lamp], [RD + "light-square", 8, 0, -2.6, Math.PI, SK.lamp],
  [CA + "sedan", -15, 0, 6.5, 0.15, SK.car, "#b04a3a"], [CA + "van", 3, 0, 11.5, -0.1, SK.car, "#e8d8a0"], [CA + "hatchback-sports", -7, 0, 12.5, 0.05, SK.car, "#3a8ac8"],
  [RU + "detail-dumpster-closed", -4.5, 0, -1.2, 0.1, SK.dumpster], [RU + "detail-dumpster-open", 5.5, 0, -1.2, -0.2, SK.dumpster], [RU + "pallet", 14.8, 0, -1.0, 0.2, SK.pallet],
  [RU + "detail-bench", -1.0, 0, -1.6, 0, SK.bench], [SU + "planter", -6.4, 0, -2.4, 0, SK.planter], [SU + "planter", 10.5, 0, -2.4, 0, SK.planter],
  [SU + "tree-large", -20.5, 0, -2.6, 0, SK.treeL], [SU + "tree-large", 20.5, 0, -2.8, 0, SK.treeL], [SU + "tree-small", -2.2, 0, -8.2, 0, SK.treeS], [SU + "tree-small", 7.4, 0, -8.0, 0, SK.treeS],
  [NA + "pot_large", -7.4, 0, -1.8, 0, SK.pot], [NA + "plant_bushDetailed", -8.0, 0, -2.2, 0, SK.bush], [NA + "plant_bushLarge", 11.8, 0, -2.0, 0.4, SK.bush], [NA + "flower_redA", 12.6, 0, -1.4, 0, SK.flower], [NA + "flower_yellowB", 12.9, 0, -1.1, 0.8, SK.flower],
  [SV + "barrel", 1.8, 0, -1.0, 0, SK.barrel], [SV + "box", 2.6, 0, -1.0, 0.3, SK.box], [RD + "construction-cone", -12.4, 0, 1.0, 0, SK.lamp], [RD + "construction-cone", -11.4, 0, 1.6, 0, SK.lamp],
  [FO + "soda-can-crushed", -3.0, 0, 1.2, 0.4, SK.crushed], [FO + "pizza-box", 6.4, 0, 1.4, 0.7, SK.pizza],
];
export const SEBAR_B_RUMPUT: Item[] = [[NA + "plant_bush", 0, 0, 0, 0, SK.bush * 0.7], [NA + "flower_purpleA", 0, 0, 0, 0, SK.flower], [NA + "flower_redB", 0, 0, 0, 0, SK.flower], [NA + "plant_flatTall", 0, 0, 0, 0, SK.bush]];

/* ---------------- SET C: TERAS BU TINI ---------------- */
export const LIST_C: Item[] = [
  [SU + "building-type-c", -3.5, 0, -9, 0, SK.house], [SU + "building-type-m", 9, 0, -10, 0, SK.house * 0.9], [SU + "building-type-f", -15, 0, -10, 0, SK.house],
  ...[-9, -5.2, -1.4, 6.2, 10, 13.8].map((x): Item => [SU + "fence", x, 0, -2.4, 0, SK.fence]),
  ...[-6, -2, 2].map((x): Item => [SU + "path-long", 1.7 + 0 * x, 0, x - 1.6, 0, SK.path]),
  [SU + "driveway-short", 9, 0, 1, 0, SK.path],
  ...[-8, -4.5, 4.5, 8].map((x): Item => [SU + "planter", x, 0, -3.4, 0, SK.planter]),
  [SU + "tree-large", -11, 0, -6, 0, SK.treeL], [SU + "tree-large", 12, 0, -6.5, 0, SK.treeL], [SU + "tree-small", 6.4, 0, -6.5, 0, SK.treeS],
  [NA + "pot_large", -2.2, 0, -5.6, 0, SK.pot], [NA + "pot_large", 3.8, 0, -5.6, 0, SK.pot], [NA + "pot_small", -2.8, 0, -4.8, 0, SK.pot], [NA + "pot_small", 4.4, 0, -4.8, 0, SK.pot],
  [NA + "plant_bushDetailed", -2.2, 0.35, -5.6, 0, SK.bush * 0.9], [NA + "plant_bushLarge", 3.8, 0.35, -5.6, 0, SK.bush * 0.9],
  [NA + "flower_redA", -3.4, 0, -4.2, 0, SK.flower], [NA + "flower_yellowA", -3.7, 0, -4.4, 0.7, SK.flower], [NA + "flower_purpleB", 5.0, 0, -4.2, 0, SK.flower], [NA + "flower_redC", 5.3, 0, -4.0, 0.4, SK.flower],
  [F + "pottedPlant", -4.8, 0, -6.2, 0, SK.F * 1.2], [F + "table", 5.6, 0, -6.6, 0, SK.F], [F + "chair", 4.6, 0, -6.2, 0.4, SK.F], [F + "chair", 6.6, 0, -6.4, -0.5, SK.F],
  [NA + "fence_simpleLow", -6.6, 0, -7.6, 0, SK.nfence], [NA + "log_stack", 10.4, 0, -4.6, 0.3, 2.4], [SV + "bucket", 8.2, 0, -5.4, 0, SK.box],
];
export const SEBAR_C_TAMAN: Item[] = [[NA + "flower_redA", 0, 0, 0, 0, SK.flower * 1.8], [NA + "flower_yellowC", 0, 0, 0, 0, SK.flower * 1.8], [NA + "flower_purpleC", 0, 0, 0, 0, SK.flower * 1.8], [NA + "plant_bush", 0, 0, 0, 0, SK.bush * 1.2], [NA + "plant_flatShort", 0, 0, 0, 0, SK.bush * 1.4]];

/* ---------------- SET D: RUANG TENGAH BU TINI ---------------- */
export const LIST_D: Item[] = [
  [F + "loungeSofa", -3.2, 0, -4.4, 0, SK.F, "#c8607a"], [F + "loungeSofaCorner", -6.2, 0, -3.4, Math.PI / 2, SK.F, "#c8607a"], [F + "loungeSofaOttoman", -1.8, 0, -2.2, 0.2, SK.F, "#d8a05a"],
  [F + "tableCoffee", -3.0, 0, -2.4, 0, SK.F], [F + "cabinetTelevision", 3.4, 0, -5.8, 0, SK.F], [F + "televisionVintage", 3.4, 0.78 * 1.3, -5.8, 0, SK.F], [F + "speaker", 5.0, 0, -5.8, 0, SK.F], [F + "speakerSmall", 1.8, 0, -5.8, 0, SK.F],
  [F + "bookcaseClosed", 7.2, 0, -4.2, -Math.PI / 2, SK.F * 1.4], [F + "bookcaseClosedDoors", 7.2, 0, -1.4, -Math.PI / 2, SK.F * 1.4], [F + "books", 7.0, 2.4, -4.2, 0, SK.F],
  [F + "lampSquareFloor", -7.2, 0, -5.8, 0, SK.F], [F + "lampSquareFloor", 6.2, 0, -6.2, 0, SK.F], [F + "pottedPlant", -7.4, 0, -1.2, 0, SK.F * 1.3], [F + "plantSmall1", 0.6, 0, -6.2, 0, SK.F * 1.4],
  [F + "rugRectangle", -2.4, 0.03, -3.0, 0, SK.F * 2.0], [F + "pillow", -3.6, 0.9, -4.4, 0.3, SK.F, "#f2c94a"], [F + "pillowBlue", -2.6, 0.9, -4.5, -0.4, SK.F],
  [F + "tableRound", 3.8, 0, 0.6, 0, SK.F], [F + "chair", 2.7, 0, 0.4, 0.8, SK.F], [F + "chair", 4.9, 0, 0.9, -0.7, SK.F], [F + "tableCloth", 3.8, 0, 0.6, 0, SK.F * 1.02],
  [F + "kitchenFridgeSmall", -7.4, 0, 1.8, Math.PI / 2, SK.F * 1.3], [F + "kitchenCabinet", -7.4, 0, 3.6, Math.PI / 2, SK.F * 1.3], [F + "coatRackStanding", 7.6, 0, 1.6, 0, SK.F * 1.2],
  [F + "ceilingFan", 0, 5.4, -2, 0, SK.F * 1.4], [F + "sideTable", -0.2, 0, -6.0, 0, SK.F], [FO + "cup-tea", 4.5, 0.92, 0.9, 0, SK.cup], [FO + "cup", 3.0, 0.92, 0.2, 0, SK.cup],
  [SV + "box", -5.6, 0, 3.2, 0.2, SK.box * 0.8], [NA + "pot_small", 7.4, 0, 3.4, 0, SK.pot],
];

const all = [...LIST_A, ...SEBAR_A_CRUSHED, ...LIST_B, ...SEBAR_B_RUMPUT, ...LIST_C, ...SEBAR_C_TAMAN, ...LIST_D];
/** daftar unik untuk Kit3DProvider urls (nama relatif terhadap models/kit/, tanpa .glb) */
export const HG_KIT: string[] = [...new Set(all.map((i) => i[0]).concat([RU + "detail-cables-type-b", RU + "detail-dumpster-open", F + "kitchenCabinet"]))];
