/* Everything you would normally want to change by hand lives in this file.
   The Manage page edits the same values in the browser.
   Colors are [name, body, trim, thread]. */
const DEFAULT_STORE = {
  look: 3,
  brand: 'Maison Dorvane',
  headline: 'Heavy knits in black and white',
  intro: 'Turtlenecks, sweaters and hoodies. Nothing extra.',
  theme: { ground: '#ffffff', panel: '#f1f1f1', text: '#000000' },
  products: [
    { id: 'le-grand-duc', name: 'Le Grand Duc', type: 'turtleneck', price: 1480, knit: 'rays', emblem: 'none', fabric: 'Pleated knit, cashmere and silk',
      desc: 'Pleats open out from the collar like rays and run on down the sleeves. One color, all light.',
      colors: [['White', '#f1f1ef', '#e9e9e7', '#f1f1ef'], ['Black', '#1b1b1b', '#151515', '#1b1b1b']] },
    { id: 'palais-minuit', name: 'Palais Minuit', type: 'hoodie', price: 1290, knit: 'fleece', emblem: 'crest', place: 'chest', size: 52, fabric: 'Brushed cashmere fleece',
      desc: 'A heavy hood, metal-tipped cords and a small crest at the chest.',
      colors: [['Black', '#1b1b1b', '#151515', '#e9e9e9'], ['White', '#f1f1ef', '#e9e9e7', '#1a1a1a'], ['Charcoal', '#3d3d3e', '#343435', '#e9e9e9']] },
    { id: 'vicomte-noir', name: 'Vicomte Noir', type: 'turtleneck', price: 1120, knit: 'jersey', emblem: 'none', fabric: 'Fine merino jersey',
      desc: 'Close, light and plain enough for a dinner jacket.',
      colors: [['Black', '#1b1b1b', '#151515', '#e9e9e9'], ['White', '#f1f1ef', '#e9e9e7', '#1a1a1a'], ['Charcoal', '#3d3d3e', '#343435', '#e9e9e9']] },
    { id: 'ambassadeur', name: "L'Ambassadeur", type: 'sweater', price: 980, knit: 'stripe', emblem: 'none', fabric: 'Merino jersey',
      desc: 'One broad band at the chest.',
      colors: [['White and black', '#f1f1ef', '#1a1a1a', '#8a8a8a'], ['Black and white', '#1b1b1b', '#ededeb', '#8a8a8a']] },
    { id: 'chateau-rouge', name: 'Château Ardent', type: 'sweater', price: 1390, knit: 'wave', emblem: 'none', fabric: 'Ripple knit, wool and silk',
      desc: 'Raised rings spread out from the collar, like a drop in water.',
      colors: [['White', '#f1f1ef', '#e9e9e7', '#f1f1ef'], ['Black', '#1b1b1b', '#151515', '#1b1b1b'], ['Silver', '#a9a9ab', '#9a9a9c', '#a9a9ab']] },
    { id: 'l-heritier', name: "L'Héritier", type: 'sweater', price: 1180, knit: 'sparkle', emblem: 'none', fabric: 'Sequin knit on fine merino',
      desc: 'Covered in small sequins, collar to cuff. Not a quiet sweater.',
      colors: [['Silver', '#a9a9ab', '#9a9a9c', '#a9a9ab'], ['Black', '#1b1b1b', '#151515', '#1b1b1b'], ['White', '#f1f1ef', '#e9e9e7', '#f1f1ef']] },
    { id: 'comte-d-or', name: "Comte d'Onyx", type: 'sweater', price: 1650, knit: 'monogram', emblem: 'none', fabric: 'House jacquard, merino',
      desc: 'The house lozenge and wheat, woven tone on tone. You see it when you get close.',
      colors: [['Black on black', '#1c1c1c', '#151515', '#4c4c4c'], ['White on white', '#efefed', '#e6e6e4', '#bdbdbb']] },
    { id: 'monte-regale', name: 'Monte Régale', type: 'hoodie', price: 1190, knit: 'fleece', emblem: 'name', place: 'center', size: 62, fabric: 'Brushed cashmere fleece',
      desc: 'The house name in satin stitch, on the softest cloth in the collection.',
      colors: [['White', '#f1f1ef', '#e9e9e7', '#1a1a1a'], ['Black', '#1b1b1b', '#151515', '#e9e9e9'], ['Grey', '#8c8c8c', '#7e7e7e', '#f4f4f4']] },
    { id: 'marquise', name: 'La Marquise', type: 'turtleneck', price: 1260, knit: 'rib', emblem: 'none', fabric: 'Wide rib, wool and silk',
      desc: 'A long wide rib with a deep folded collar. Falls straight from the shoulder.',
      colors: [['Black', '#1b1b1b', '#151515', '#e9e9e9'], ['Grey', '#8c8c8c', '#7e7e7e', '#f4f4f4'], ['White', '#f1f1ef', '#e9e9e7', '#1a1a1a']] },
    { id: 'le-dauphin', name: 'Le Dauphin', type: 'tee', price: 420, knit: 'jersey', emblem: 'crest', place: 'chest', size: 56, fabric: 'Knitted silk and cotton',
      desc: 'A knitted T-shirt with the weight of a light sweater.',
      colors: [['White', '#f1f1ef', '#e9e9e7', '#1a1a1a'], ['Black', '#1b1b1b', '#151515', '#e9e9e9'], ['Charcoal', '#3d3d3e', '#343435', '#e9e9e9']] }
  ]
};
const TYPES = { turtleneck: 'Turtlenecks', sweater: 'Sweaters', hoodie: 'Hoodies', tee: 'T-shirts' };
const TYPE_ONE = { turtleneck: 'Turtleneck', sweater: 'Sweater', hoodie: 'Hoodie', tee: 'T-shirt' };
const KNIT_NAMES = { jersey: 'Fine jersey', cable: 'Cable', rib: 'Wide rib', monogram: 'Monogram', argyle: 'Argyle', quilt: 'Diamond', stripe: 'Chest band', fleece: 'Fleece', rays: 'Rays', wave: 'Ripple', sparkle: 'Sparkle' };
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

/* Wording of the first, maroon version: lets saved stores move to the new look without losing edits. */
const FIRST_LOOK = {
  "headline": "Knitwear for the long table",
  "intro": "Turtlenecks, sweaters and hoodies in deep colours, finished with gold thread.",
  "desc": {
    "le-grand-duc": "A braid down the centre, ropes on either side, and a collar that folds once and stays there.",
    "chateau-rouge": "Raised diamonds that catch light along every edge.",
    "comte-d-or": "The house lozenge and wheat, woven edge to edge in gold on brown.",
    "palais-minuit": "A heavy hood, metal-tipped cords and the crest embroidered across the chest.",
    "l-heritier": "Large diamonds crossed with a fine gold line. The one you will be asked about.",
    "vicomte-noir": "Close, light and plain enough for a dinner jacket. Small crest at the chest.",
    "ambassadeur": "One broad band at the chest, edged in gold.",
    "monte-regale": "The house name in satin stitch, on the softest cloth in the collection."
  },
  "cut": [
    "baron-dore",
    "grand-salon"
  ]
};
/* The crossed stitches these three pieces had in the second version. */
const SECOND_LOOK = {"le-grand-duc": {"knit": "cable", "fabric": "Heavy cable knit, cashmere and wool", "desc": "A braid down the centre, ropes on either side, and a collar that folds once and stays there.", "colors": [["White", "#f1f1ef", "#e9e9e7", "#1a1a1a"], ["Black", "#1b1b1b", "#151515", "#e9e9e9"], ["Grey", "#8c8c8c", "#7e7e7e", "#f4f4f4"]]}, "chateau-rouge": {"knit": "quilt", "fabric": "Double-faced wool, diamond stitch", "desc": "Raised diamonds that catch light along every edge.", "colors": [["Grey", "#8c8c8c", "#7e7e7e", "#f4f4f4"], ["Black", "#1b1b1b", "#151515", "#e9e9e9"], ["White", "#f1f1ef", "#e9e9e7", "#1a1a1a"]]}, "l-heritier": {"knit": "argyle", "fabric": "Intarsia merino, twelve gauge", "desc": "Large diamonds crossed with one fine line.", "colors": [["Black and charcoal", "#1c1c1c", "#3f3f40", "#cfcfcf"], ["White and grey", "#efefed", "#b9b9b8", "#2a2a2a"]]}};
