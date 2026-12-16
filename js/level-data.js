/* Définition des dix tableaux : géométrie des formations, habillage et obstacles. */
(function () {
  'use strict';
  const PB = window.PB;
  const TYPE = { w: 'wood', r: 'rum', e: 'explosive', t: 'treasure' };
  const EDGE_ROCKS = [[-9.8, -1.2, 0.9], [9.8, 0.4, 1], [-9.7, 3.8, 0.8], [9.8, -4.3, 0.8]];

  const LEVELS = [null,
    {
      name: 'L’OCÉAN DU CAPITAINE', short: 'Océan', style: 'classic', gulls: true,
      rocks: EDGE_ROCKS, nets: true, rockStyle: 'stone',
      rows: [
        'wwrwwwwwrww',
        'wweewtweeww',
        '.wwrwwwrww.',
        '..wwrwrww..',
        '...wwwww...',
        '....wrw....',
        '.....e.....'
      ]
    },
    {
      name: 'LE QUAI DES CORSAIRES', short: 'Quai', style: 'dock', gulls: true,
      rocks: [[-10, -1, 0.8], [10, -1, 0.8], [-10, 5, 0.8], [10, 5, 0.8]], nets: true, rockStyle: 'dock',
      rows: [
        'ww...t...ww',
        'wwr..w..rww',
        'wwww.w.wwww',
        '.we..r..ew.',
        '.ww..w..ww.',
        '..wrrtrrw..',
        '..wwwwwww..'
      ]
    },
    {
      name: 'LA PLAGE AUX TOURNOIS', short: 'Plage', style: 'beach', gulls: true,
      rocks: [[-10, 1, 0.9], [10, 1, 0.9], [-9.7, 5, 0.75], [9.7, 5, 0.75]], nets: true, rockStyle: 'sand',
      rows: [
        '....ttt....',
        '..wwwwwww..',
        '.wwrwrwrww.',
        '..wwwwwww..',
        '....wew....',
        '..r..w..r..',
        '.ww..e..ww.'
      ]
    },
    {
      name: 'L’ACCORDÉON GÉANT', short: 'Accordéon', style: 'accordion', gulls: true,
      rocks: [], nets: false, rockStyle: 'stone',
      rows: [
        'wwwwwwwwwww',
        'w.r.w.r.w.w',
        'wwwwwwwwwww',
        '.r.w.r.w.r.',
        'wwwwwwwwwww',
        'e..t...t..e'
      ]
    },
    {
      name: 'LA BATAILLE NAVALE', short: 'Bataille', style: 'navy', gulls: true,
      rocks: EDGE_ROCKS, nets: false, rockStyle: 'stone',
      rows: [
        '..ww...ww..',
        '.wrww.wwrw.',
        'wwwe...ewww',
        '.wwr...rww.',
        '..e.....e..',
        '.wwt...tww.',
        '..ww...ww..'
      ]
    },
    {
      name: 'LA VALLÉE DES MÉDUSES', short: 'Méduses', style: 'jelly', gulls: false,
      rocks: [[-10, 1.5, 0.9], [10, 1.5, 0.9]], nets: false, rockStyle: 'coral',
      rows: [
        '.ww.www.ww.',
        'wwwwwwwwwww',
        'wrwrwrwrwrw',
        '.w.w.w.w.w.',
        '.r.r.r.r.r.',
        '..w..t..w..',
        '..e..w..e..'
      ]
    },
    {
      name: 'LA CORDE À LINGE DU PIRATE', short: 'Linge pirate', style: 'underwear', gulls: true,
      rocks: [], nets: false, rockStyle: 'stone',
      rows: [
        'w.w.w.w.w.w',
        '.r.r.r.r.r.',
        '..w.wtw.w..',
        'w.w.w.w.w.w',
        '.e.r.w.r.e.',
        '..w.w.w.w..'
      ]
    },
    {
      name: 'LE TSUNAMI', short: 'Tsunami', style: 'wreck', gulls: true,
      rocks: [[-10, 2, 1], [10, -1, 1], [-9.8, 5, 0.8]], nets: true, rockStyle: 'wreck',
      rows: [
        '........www',
        '......wwwww',
        '....wwwwwww',
        '..wwwwrwww.',
        '.wwwwwwww..',
        '..wwwee....',
        '.wwttr.....'
      ]
    },
    {
      name: 'LES ABYSSES PERLÉS', short: 'Sous la mer', style: 'coral', gulls: false,
      rocks: [[-10, 0, 1], [10, 0, 1], [-9.7, 4, 0.8], [9.7, 4, 0.8]], nets: false, rockStyle: 'coral',
      rows: [
        '...wwwww...',
        '.wwwwwwwww.',
        '..wrwwwrw..',
        'wwwwwwwwwww',
        '.e..t.t..e.',
        '...r...r...',
        '..w.....w..'
      ]
    },
    {
      name: 'LE TRÉSOR DU CAPITAINE', short: 'Trésor', style: 'royal', gulls: true,
      rocks: [[-10, 1, 0.9], [10, 1, 0.9]], nets: false, rockStyle: 'gold',
      rows: [
        '..wwwwwwwww',
        '.wwtttttww.',
        '.wtttttttw.',
        '..rrrrrrr..',
        '.wwwwwwwww.',
        '...wweww...',
        '....ttt....'
      ]
    }
  ];

  PB.LEVELS = LEVELS;
  PB.getLevelDefinition = level => LEVELS[PB.clamp(level, 1, 10)];

  PB.getLevelLayout = function (level) {
    const definition = PB.getLevelDefinition(level);
    const columns = Math.max(...definition.rows.map(row => row.length));
    const spacing = columns > 9 ? 1.83 : 2.15;
    const scaleX = Math.min(1, (spacing - 0.16) / 2.02);
    const bricks = [];
    definition.rows.forEach((row, rowIndex) => {
      row.padEnd(columns, '.').split('').forEach((symbol, column) => {
        if (!TYPE[symbol]) return;
        bricks.push({
          type: TYPE[symbol],
          x: (column - (columns - 1) / 2) * spacing,
          z: -10.55 + rowIndex * 1.38,
          scaleX,
          style: definition.style
        });
      });
    });
    return { definition, bricks };
  };
}());
