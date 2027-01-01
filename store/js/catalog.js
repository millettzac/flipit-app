/* Everything you would normally want to change by hand lives in this file.
   The Manage page edits the same values in the browser.
   Colours are [name, body, trim, thread]. */
const DEFAULT_STORE = {
  brand: 'Maison Dorvane',
  headline: 'Knitwear for the long table',
  intro: 'Turtlenecks, sweaters and hoodies in deep colours, finished with gold thread.',
  theme: { ground: '#3a0810', deep: '#21090a', brown: '#3e2417', gold: '#cda75f', text: '#f5e8d3' },
  products: [
    { id: 'le-grand-duc', name: 'Le Grand Duc', type: 'turtleneck', price: 1480, knit: 'cable', emblem: 'none', fabric: 'Heavy cable knit, cashmere and wool',
      desc: 'A braid down the centre, ropes on either side, and a collar that folds once and stays there.',
      colors: [['Oxblood', '#640e1a', '#560b16', '#cda75f'], ['Camel', '#b98a55', '#a97b48', '#5a1018'], ['Ivory', '#eadfc8', '#e0d3b8', '#cda75f']] },
    { id: 'comte-d-or', name: "Comte d'Or", type: 'sweater', price: 1650, knit: 'monogram', emblem: 'none', fabric: 'House jacquard, merino with gold yarn',
      desc: 'The house lozenge and wheat, woven edge to edge in gold on brown.',
      colors: [['Espresso and gold', '#4a2a1a', '#351c11', '#cfa658'], ['Oxblood and gold', '#64101b', '#4a0a13', '#cfa658'], ['Camel and maroon', '#b8895a', '#6b111d', '#6b111d']] },
    { id: 'palais-minuit', name: 'Palais Minuit', type: 'hoodie', price: 1290, knit: 'fleece', emblem: 'crest', place: 'center', size: 56, fabric: 'Brushed cashmere fleece',
      desc: 'A heavy hood, metal-tipped cords and the crest embroidered across the chest.',
      colors: [['Maroon', '#5a0c17', '#560b15', '#d2ab60'], ['Cocoa', '#553322', '#452818', '#d2ab60'], ['Ink', '#1d1a1f', '#151317', '#d2ab60']] },
    { id: 'l-heritier', name: "L'Héritier", type: 'sweater', price: 1180, knit: 'argyle', emblem: 'none', fabric: 'Intarsia merino, twelve gauge',
      desc: 'Large diamonds crossed with a fine gold line. The one you will be asked about.',
      colors: [['Maroon and brown', '#5c0d18', '#472717', '#d0a95e'], ['Camel and oxblood', '#b58753', '#70121f', '#f0e0c0']] },
    { id: 'vicomte-noir', name: 'Vicomte Noir', type: 'turtleneck', price: 1120, knit: 'jersey', emblem: 'crest', place: 'chest', size: 52, fabric: 'Fine merino jersey',
      desc: 'Close, light and plain enough for a dinner jacket. Small crest at the chest.',
      colors: [['Black coffee', '#2a1a15', '#22140f', '#d0a95e'], ['Burgundy', '#5f0d19', '#520a15', '#d0a95e'], ['Antique gold', '#b08a45', '#a07c3b', '#4b0c14']] },
    { id: 'chateau-rouge', name: 'Château Ardent', type: 'sweater', price: 1390, knit: 'quilt', emblem: 'none', fabric: 'Double-faced wool, diamond stitch',
      desc: 'Raised diamonds that catch light along every edge.',
      colors: [['Claret', '#6c121f', '#5a0d18', '#cda75f'], ['Tobacco', '#83552f', '#5d3a1f', '#cda75f'], ['Ivory', '#e8dcc4', '#d9caac', '#cda75f']] },
    { id: 'baron-dore', name: 'Baron Doré', type: 'hoodie', price: 1540, knit: 'monogram', emblem: 'none', fabric: 'House jacquard, fleece back',
      desc: 'Full jacquard body and sleeves with a plain hood and pocket.',
      colors: [['Maroon and gold', '#5c0c17', '#470810', '#cfa658'], ['Espresso and gold', '#41251a', '#301a11', '#cfa658']] },
    { id: 'marquise', name: 'La Marquise', type: 'turtleneck', price: 1260, knit: 'rib', emblem: 'none', fabric: 'Wide rib, wool and silk',
      desc: 'A long wide rib with a deep folded collar. Falls straight from the shoulder.',
      colors: [['Old gold', '#bd944b', '#ad853f', '#5a1018'], ['Oxblood', '#610e1b', '#610d1a', '#cda75f'], ['Chocolate', '#4e2e1e', '#432617', '#cda75f']] },
    { id: 'ambassadeur', name: "L'Ambassadeur", type: 'sweater', price: 980, knit: 'stripe', emblem: 'none', fabric: 'Merino jersey',
      desc: 'One broad band at the chest, edged in gold.',
      colors: [['Ivory and maroon', '#eadfc9', '#6f111e', '#c79f55'], ['Espresso and camel', '#3f2418', '#b28350', '#d5b06a']] },
    { id: 'monte-regale', name: 'Monte Régale', type: 'hoodie', price: 1190, knit: 'fleece', emblem: 'name', place: 'center', size: 62, fabric: 'Brushed cashmere fleece',
      desc: 'The house name in satin stitch, on the softest cloth in the collection.',
      colors: [['Camel', '#b78a59', '#a67a4a', '#5c0e18'], ['Maroon', '#650e1a', '#520a14', '#d2ab60'], ['Ivory', '#e9ddc7', '#dccdb0', '#6b111d']] },
    { id: 'le-dauphin', name: 'Le Dauphin', type: 'tee', price: 420, knit: 'jersey', emblem: 'crest', place: 'chest', size: 56, fabric: 'Knitted silk and cotton',
      desc: 'A knitted T-shirt with the weight of a light sweater.',
      colors: [['Ivory', '#eee4d0', '#e4d8bf', '#b98d3f'], ['Maroon', '#6b101c', '#5a0c17', '#d0a95e'], ['Espresso', '#3c2319', '#311b12', '#d0a95e']] },
    { id: 'grand-salon', name: 'Grand Salon', type: 'tee', price: 490, knit: 'monogram', emblem: 'none', fabric: 'Jacquard silk and cotton',
      desc: 'The house pattern at its lightest.',
      colors: [['Cocoa and gold', '#55321f', '#412416', '#cfa658'], ['Burgundy and gold', '#5f0e19', '#4b0a12', '#cfa658']] }
  ]
};
const TYPES = { turtleneck: 'Turtlenecks', sweater: 'Sweaters', hoodie: 'Hoodies', tee: 'T-shirts' };
const TYPE_ONE = { turtleneck: 'Turtleneck', sweater: 'Sweater', hoodie: 'Hoodie', tee: 'T-shirt' };
const KNIT_NAMES = { jersey: 'Fine jersey', cable: 'Cable', rib: 'Wide rib', monogram: 'Monogram', argyle: 'Argyle', quilt: 'Diamond', stripe: 'Chest band', fleece: 'Fleece' };
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
