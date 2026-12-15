export const RANDOM_COLORS = [
  "madder crimson",
  "faded saffron",
  "deep indigo",
  "burnt terracotta",
  "chartreuse",
  "vermilion red",
  "moss green",
  "raw ecru",
  "cobalt blue",
  "marigold yellow",
  "oxblood",
  "dusty rose",
  "ochre gold",
  "peacock teal",
];

export const RANDOM_TEXTURES = [
  "loose basketweave",
  "fine chalk pinstripe",
  "pebbled bouclé",
  "crisp herringbone twill",
  "hand-blocked botanical print",
  "subtle ikat weave",
  "brushed waffle texture",
  "micro houndstooth",
  "slubbed plain weave",
  "vintage windowpane check",
  "matte jacquard damask",
  "crinkled seersucker",
  "heavy ribbed corduroy",
  "delicate ticking stripe",
];

export const RANDOM_FABRICS = [
  "Belgian linen",
  "raw silk noil",
  "merino wool and silk blend",
  "heavyweight organic cotton",
  "alpaca-wool blend",
  "washed hemp canvas",
  "brushed cotton velvet",
  "selvedge cotton denim",
  "handspun khadi cotton",
  "glazed cotton chintz",
  "cashmere twill",
  "mulberry silk crepe",
];

export function buildRandomFabricPrompt(): string {
  const pick = <T,>(arr: T[]): T =>
    arr[Math.floor(Math.random() * arr.length)];
  return `${pick(RANDOM_COLORS)} ${pick(RANDOM_FABRICS)} with ${pick(RANDOM_TEXTURES)}`;
}

export const TEXTURE_OPTIONS = [
  "Velvet",
  "Bouclé",
  "Herringbone twill",
  "Basketweave",
  "Jacquard",
  "Corduroy",
  "Satin sheen",
  "Waffle weave",
] as const;

export const FABRIC_OPTIONS = [
  "Linen",
  "Silk",
  "Wool",
  "Cotton",
  "Cashmere",
  "Alpaca",
  "Hemp",
  "Denim",
] as const;
