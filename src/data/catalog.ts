export type GarmentId = 'overcoat' | 'blazer' | 'trench';

export type GarmentCategory = 'all' | 'outerwear' | 'tailoring';

export type GarmentSize = 'XS' | 'S' | 'M' | 'L' | 'XL';

export interface FabricSwatch {
  id: string;
  name: string;
  hex: string;
  sheenHex: string;
  liningHex: string;
  buttonHex: string;
  weaveLabel: string;
}

export interface GarmentProduct {
  id: GarmentId;
  sku: string;
  name: string;
  subtitle: string;
  category: Exclude<GarmentCategory, 'all'>;
  price: number;
  description: string;
  fabricWeight: string;
  composition: string;
  origin: string;
  hardware: string;
  careNote: string;
  defaultColorId: string;
  imageUrl: string;
  imageAlt: string;
  sizes: GarmentSize[];
  availableColors: string[];
}

export const FABRIC_SWATCHES: Record<string, FabricSwatch> = {
  camel: {
    id: 'camel',
    name: 'Camel',
    hex: '#9B7148',
    sheenHex: '#C9A27C',
    liningHex: '#5B422B',
    buttonHex: '#231A13',
    weaveLabel: 'Double-faced twill',
  },
  obsidian: {
    id: 'obsidian',
    name: 'Obsidian',
    hex: '#141413',
    sheenHex: '#2C2B29',
    liningHex: '#1D1C1B',
    buttonHex: '#0D0C0B',
    weaveLabel: 'Brushed barathea',
  },
  slate: {
    id: 'slate',
    name: 'Slate Navy',
    hex: '#223142',
    sheenHex: '#3E546D',
    liningHex: '#161F2A',
    buttonHex: '#171C22',
    weaveLabel: 'Dense gabardine',
  },
  chalk: {
    id: 'chalk',
    name: 'Chalk',
    hex: '#CFC7B9',
    sheenHex: '#ECE6DA',
    liningHex: '#9C9486',
    buttonHex: '#4F4436',
    weaveLabel: 'Virgin melton',
  },
  forest: {
    id: 'forest',
    name: 'Forest',
    hex: '#1F3026',
    sheenHex: '#395143',
    liningHex: '#141F19',
    buttonHex: '#231F19',
    weaveLabel: 'Carded cashmere blend',
  },
};

export const SWATCH_LIST: FabricSwatch[] = [
  FABRIC_SWATCHES.camel,
  FABRIC_SWATCHES.obsidian,
  FABRIC_SWATCHES.slate,
  FABRIC_SWATCHES.chalk,
  FABRIC_SWATCHES.forest,
];

export const GARMENTS: GarmentProduct[] = [
  {
    id: 'overcoat',
    sku: 'MV-AW26-01',
    name: 'Veren Belted Overcoat',
    subtitle: 'Double-Faced Cashmere Wool',
    category: 'outerwear',
    price: 1480,
    description:
      'Cut with an architectural shoulder line and draped waist tie, hand-finished without lining weight for effortless layering.',
    fabricWeight: '620 g/m²',
    composition: '70% Virgin Wool · 30% Inner Mongolian Cashmere',
    origin: 'Milan, Italy',
    hardware: 'Carved dark buffalo horn buttons',
    careNote: 'Specialist dry clean only',
    defaultColorId: 'camel',
    imageUrl: '/src/assets/images/product_overcoat_camel_1798212589830.jpg',
    imageAlt: 'Veren Belted Overcoat in camel double-faced cashmere wool on a limestone studio backdrop',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    availableColors: ['camel', 'obsidian', 'slate', 'chalk', 'forest'],
  },
  {
    id: 'blazer',
    sku: 'MV-AW26-02',
    name: 'Soren Double-Breasted Blazer',
    subtitle: 'Structured Barathea Tailoring',
    category: 'tailoring',
    price: 980,
    description:
      'Sculpted with full horsehair chest canvas, sharp peak lapels, and waist suppression balancing modern fluidity and discipline.',
    fabricWeight: '340 g/m²',
    composition: '100% Super 150s Merino Barathea',
    origin: 'Biella & Milan, Italy',
    hardware: 'Six matte smoked horn buttons · Kissing cuffs',
    careNote: 'Steam gently and dry clean sparingly',
    defaultColorId: 'obsidian',
    imageUrl: '/src/assets/images/product_blazer_obsidian_1798212591368.jpg',
    imageAlt: 'Soren Double-Breasted Blazer in obsidian wool with peak lapels on a limestone studio backdrop',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    availableColors: ['obsidian', 'camel', 'slate', 'chalk', 'forest'],
  },
  {
    id: 'trench',
    sku: 'MV-AW26-03',
    name: 'Laurent Gabardine Trench',
    subtitle: 'Water-Repellent Storm Coat',
    category: 'outerwear',
    price: 1290,
    description:
      'Engineered from densely woven long-staple cotton gabardine with sculpted storm flap, shoulder epaulettes, and antique brass hardware.',
    fabricWeight: '390 g/m²',
    composition: '100% Two-Ply Organic Cotton Gabardine',
    origin: 'Como, Italy',
    hardware: 'Brushed antique brass D-ring & cuff buckles',
    careNote: 'Proofed finish; dry clean recommended',
    defaultColorId: 'slate',
    imageUrl: '/src/assets/images/product_trench_slate_1798212589985.jpg',
    imageAlt: 'Laurent Gabardine Trench in slate navy cotton with brass buckle on a limestone studio backdrop',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    availableColors: ['slate', 'camel', 'obsidian', 'chalk', 'forest'],
  },
];

export const EDITORIAL_MEDIA = {
  atelier: {
    url: '/src/assets/images/editorial_atelier_tailoring_1798212591026.jpg',
    alt: 'Sunlit Maison Veren Milanese atelier with travertine cutting table, folded wool bolts, and brass tailor shears',
  },
  fabricMacro: {
    url: '/src/assets/images/editorial_fabric_macro_1798212590846.jpg',
    alt: 'Close-up of double-faced wool twill fabric folds beside carved horn buttons and brushed antique brass buckle on travertine stone',
  },
};
