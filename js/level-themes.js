/* Dix décors procéduraux détaillés, avec éclairage et animations propres à chaque zone. */
(function () {
  'use strict';
  const PB = window.PB;

  function mesh(geometry, color, options) {
    return PB.mesh(geometry, color, options || {});
  }

  function add(parent, object, x, y, z, scale) {
    object.position.set(x || 0, y || 0, z || 0);
    if (scale) object.scale.setScalar(scale);
    parent.add(object);
    return object;
  }

  function makeBoat(color, sailColor) {
    const boat = new THREE.Group();
    const hull = PB.box(2.6, 1, 5.5, color || 0x64351f);
    hull.position.y = 0.35;
    boat.add(hull);
    const bow = mesh(new THREE.ConeGeometry(1.3, 2.4, 4), color || 0x64351f);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.position.set(0, 0.3, -3.35);
    boat.add(bow);
    const deck = PB.box(2.65, 0.18, 5, 0xa87340);
    deck.position.y = 0.95;
    boat.add(deck);
    [-1, 1].forEach(side => {
      const rail = PB.box(0.12, 0.5, 5.1, 0x3c2519);
      rail.position.set(side * 1.28, 1.2, 0);
      boat.add(rail);
      for (let i = 0; i < 5; i++) {
        const post = PB.cylinder(0.055, 0.065, 0.65, 0x362219, 6);
        post.position.set(side * 1.28, 1.2, -2 + i);
        boat.add(post);
      }
    });
    const mast = PB.cylinder(0.09, 0.14, 6.4, 0x452819, 8);
    mast.position.y = 4;
    boat.add(mast);
    const sail = mesh(new THREE.PlaneGeometry(4.2, 3.3, 5, 3), sailColor || 0xe4d5ae, { side: THREE.DoubleSide });
    sail.rotation.y = Math.PI / 2;
    sail.position.y = 4.4;
    boat.add(sail);
    const stripe = PB.box(0.06, 0.35, 3.8, 0x98372c);
    stripe.position.y = 4.4;
    boat.add(stripe);
    const flag = PB.box(0.06, 0.65, 1.25, 0x242124);
    flag.position.set(0, 7.1, 0.55);
    boat.add(flag);
    for (let i = 0; i < 3; i++) {
      const barrel = PB.cylinder(0.28, 0.3, 0.65, 0x85502d, 8);
      barrel.position.set(-0.65 + i * 0.65, 1.35, 1.4);
      boat.add(barrel);
    }
    return boat;
  }

  function makeUmbrella(color) {
    const group = new THREE.Group();
    const pole = PB.cylinder(0.055, 0.075, 3.7, 0x6e4a2e, 8);
    pole.position.y = 1.85;
    group.add(pole);
    const canopy = mesh(new THREE.ConeGeometry(2.05, 0.85, 12), color, { side: THREE.DoubleSide });
    canopy.position.y = 3.55;
    group.add(canopy);
    for (let i = 0; i < 6; i++) {
      const rib = PB.rodBetween(new THREE.Vector3(0, 3.95, 0), new THREE.Vector3(Math.cos(i * Math.PI / 3) * 1.95, 3.15, Math.sin(i * Math.PI / 3) * 1.95), 0.025, 0xf5e2b5);
      group.add(rib);
    }
    return group;
  }

  function makeSandcastle(scale) {
    const castle = new THREE.Group();
    const base = PB.box(2.5, 0.65, 1.8, 0xddba70);
    base.position.y = 0.32;
    castle.add(base);
    [[-0.95, -0.55], [0.95, -0.55], [-0.95, 0.55], [0.95, 0.55]].forEach((p, index) => {
      const tower = PB.cylinder(0.35, 0.42, 1.35 + index % 2 * 0.25, 0xe5c37b, 8);
      tower.position.set(p[0], 0.85, p[1]);
      castle.add(tower);
      for (let j = 0; j < 6; j++) {
        const tooth = PB.box(0.16, 0.22, 0.16, 0xe5c37b);
        tooth.position.set(p[0] + Math.cos(j * Math.PI / 3) * 0.31, 1.58 + index % 2 * 0.12, p[1] + Math.sin(j * Math.PI / 3) * 0.31);
        castle.add(tooth);
      }
    });
    const gate = PB.box(0.55, 0.55, 0.08, 0x8e693d);
    gate.position.set(0, 0.3, 0.94);
    castle.add(gate);
    castle.scale.setScalar(scale || 1);
    return castle;
  }

  function makeJellyfish(color, size) {
    const jelly = new THREE.Group();
    const bell = mesh(new THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.62), color, {
      transparent: true, opacity: 0.68, emissive: color, emissiveIntensity: 0.55,
      side: THREE.DoubleSide, depthWrite: false, roughness: 0.2
    });
    bell.scale.set(1, 0.8, 1);
    jelly.add(bell);
    const rim = mesh(new THREE.TorusGeometry(0.91, 0.075, 6, 20), 0xc6f7ef, { emissive: color, emissiveIntensity: 0.8, transparent: true, opacity: 0.75 });
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.35;
    jelly.add(rim);
    for (let i = 0; i < 6; i++) {
      const angle = i / 6 * Math.PI * 2;
      const x = Math.cos(angle) * 0.55;
      const z = Math.sin(angle) * 0.55;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, -0.35, z),
        new THREE.Vector3(x + 0.25, -1, z),
        new THREE.Vector3(x - 0.2, -1.8, z + 0.15),
        new THREE.Vector3(x + 0.12, -2.65, z)
      ]);
      const tentacle = mesh(new THREE.TubeGeometry(curve, 8, 0.035, 4, false), color, { emissive: color, emissiveIntensity: 0.65, transparent: true, opacity: 0.8 });
      jelly.add(tentacle);
    }
    jelly.scale.setScalar(size || 1);
    return jelly;
  }

  function makeCoral(color, size) {
    const coral = new THREE.Group();
    for (let i = 0; i < 5; i++) {
      const height = 0.8 + (i % 3) * 0.42;
      const branch = PB.cylinder(0.07, 0.16, height, color, 6);
      branch.position.set((i - 2) * 0.24, height / 2, 0);
      branch.rotation.z = (i - 2) * -0.18;
      coral.add(branch);
      const tip = PB.sphere(0.13, color, 0);
      tip.position.set((i - 2) * 0.36, height * 0.92, 0);
      coral.add(tip);
      if (i % 2 === 0) {
        const fork = PB.cylinder(0.05, 0.08, 0.55, color, 5);
        fork.position.set((i - 2) * 0.35, height * 0.55, 0);
        fork.rotation.z = (i - 2) * 0.35 + 0.6;
        coral.add(fork);
      }
    }
    coral.scale.setScalar(size || 1);
    return coral;
  }

  function makeUnderwear(color, emblem) {
    const group = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(-1, 0.5);
    shape.lineTo(1, 0.5);
    shape.lineTo(0.78, -0.2);
    shape.lineTo(0.45, -0.7);
    shape.lineTo(0.16, -0.62);
    shape.lineTo(0, -0.25);
    shape.lineTo(-0.16, -0.62);
    shape.lineTo(-0.45, -0.7);
    shape.lineTo(-0.78, -0.2);
    shape.closePath();
    const cloth = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.035, bevelThickness: 0.035 }), color, { side: THREE.DoubleSide, roughness: 1 });
    group.add(cloth);
    const waist = PB.box(2.02, 0.2, 0.2, 0x4c3024);
    waist.position.y = 0.47;
    group.add(waist);
    [-0.62, 0.62].forEach(x => {
      const pin = PB.box(0.13, 0.42, 0.18, 0xc18b4d);
      pin.position.set(x, 0.7, 0.05);
      group.add(pin);
    });
    if (emblem) {
      const skull = PB.sphere(0.23, 0xeee1bf, 1);
      skull.scale.z = 0.25;
      skull.position.set(0, 0.05, 0.17);
      group.add(skull);
      [-1, 1].forEach(side => {
        const bone = PB.box(0.65, 0.07, 0.06, 0xeee1bf);
        bone.position.set(0, -0.23, 0.16);
        bone.rotation.z = side * 0.5;
        group.add(bone);
      });
    }
    return group;
  }

  class ThemeManager {
    constructor(scene, environment, particles) {
      this.scene = scene;
      this.environment = environment;
      this.particles = particles;
      this.root = null;
      this.animations = [];
      this.level = 1;
      this.eventTimer = 4;
      this.time = 0;
    }

    setLevel(level, game) {
      if (this.root) PB.disposeObject(this.root);
      this.root = new THREE.Group();
      this.scene.add(this.root);
      this.animations.length = 0;
      this.rain = null;
      this.bubbles = null;
      this.bubbleSpeeds = null;
      this.level = level;
      this.eventTimer = 3.5;
      this.environment.setLevel(level);
      this.applyMood(level, game);
      const builders = {
        1: this.buildOcean,
        2: this.buildDock,
        3: this.buildBeach,
        4: this.buildAccordion,
        5: this.buildNavalBattle,
        6: this.buildJellyfish,
        7: this.buildLaundry,
        8: this.buildTsunami,
        9: this.buildUnderwater,
        10: this.buildTreasure
      };
      builders[level].call(this);
    }

    applyMood(level, game) {
      const moods = {
        1: { bg: 0x91cfd0, fog: [48, 105], water: 0x087e98, height: 1.5, speed: 1.05, crest: 0.68, sun: 0xffd39a, sunPower: 0.9, hemi: 0.68 },
        2: { bg: 0x82b2bd, fog: [43, 95], water: 0x176a7b, height: 0.8, speed: 0.8, crest: 0.35, sun: 0xffc987, sunPower: 0.82, hemi: 0.58 },
        3: { bg: 0xa7d8d2, fog: [50, 110], water: 0x1593a7, height: 1.1, speed: 1, crest: 0.5, sun: 0xffdf9f, sunPower: 1, hemi: 0.72 },
        4: { bg: 0x302938, fog: [32, 80], water: 0x222838, visible: false, height: 0, crest: 0, sun: 0xffbd83, sunPower: 0.8, hemi: 0.52 },
        5: { bg: 0x6f8793, fog: [37, 88], water: 0x14566c, height: 1.35, speed: 1.1, crest: 0.5, sun: 0xffc08a, sunPower: 0.75, hemi: 0.5 },
        6: { bg: 0x292b52, fog: [28, 72], water: 0x173b62, height: 0.65, speed: 0.6, crest: 0.12, sun: 0xb7a0ff, sunPower: 0.48, hemi: 0.52 },
        7: { bg: 0xc7b68e, fog: [45, 96], water: 0x6c8b83, visible: false, height: 0, crest: 0, sun: 0xffd398, sunPower: 0.9, hemi: 0.65 },
        8: { bg: 0x354d5e, fog: [25, 66], water: 0x123f56, height: 2.5, speed: 1.8, crest: 0.78, sun: 0x9fb9c8, sunPower: 0.48, hemi: 0.42 },
        9: { bg: 0x062e47, fog: [17, 59], water: 0x062e47, visible: false, height: 0, crest: 0, sun: 0x72d9d5, sunPower: 0.5, hemi: 0.55 },
        10: { bg: 0x69a5a0, fog: [42, 95], water: 0x176b78, height: 0.85, speed: 0.75, crest: 0.38, sun: 0xffcf72, sunPower: 1.05, hemi: 0.67 }
      };
      const mood = moods[level];
      this.scene.background.setHex(mood.bg);
      this.scene.fog.color.setHex(mood.bg);
      this.scene.fog.near = mood.fog[0];
      this.scene.fog.far = mood.fog[1];
      this.environment.ocean.setMood({ color: mood.water, waveHeight: mood.height, waveSpeed: mood.speed, crestOpacity: mood.crest, visible: mood.visible });
      game.sun.color.setHex(mood.sun);
      game.sun.intensity = mood.sunPower;
      game.hemisphere.intensity = mood.hemi;
      game.hemisphere.color.setHex(level === 9 ? 0x6cd5d9 : level === 6 ? 0xc0a5ef : 0xffe7b0);
      game.hemisphere.groundColor.setHex(level === 4 ? 0x2a1720 : level === 9 ? 0x062a38 : 0x1a6171);
      game.fill.color.setHex(level === 10 ? 0xffa33e : level === 8 ? 0x7396b5 : 0x79cddd);
      game.fill.intensity = level === 8 ? 0.16 : 0.25;
      game.renderer.toneMappingExposure = level === 9 ? 0.8 : 0.92;
    }

    floor(color, width, depth, y) {
      const floor = PB.box(width || 70, 0.65, depth || 70, color);
      floor.position.y = y === undefined ? -0.55 : y;
      this.root.add(floor);
      return floor;
    }

    buildOcean() {
      // Débris détaillés et petites voiles lointaines enrichissent le plan d'eau sans masquer les vagues.
      for (let i = 0; i < 10; i++) {
        const barrel = PB.cylinder(0.22, 0.25, 0.55, i % 3 ? 0x8b562f : 0xa83c2c, 8);
        barrel.rotation.z = Math.PI / 2;
        const side = i % 2 ? -1 : 1;
        add(this.root, barrel, side * PB.rand(12.8, 16), -0.02, PB.rand(-12, 11));
        this.animations.push({ type: 'bob', object: barrel, baseY: barrel.position.y, phase: i, amount: 0.12 });
      }
      [-1, 1].forEach((side, index) => {
        const boat = makeBoat(0x704127, 0xeee0bd);
        boat.scale.setScalar(0.42);
        add(this.root, boat, side * 22, 0, -23 - index * 4);
        this.animations.push({ type: 'bob', object: boat, baseY: 0, phase: index * 2, amount: 0.2 });
      });
      const bottle = PB.cylinder(0.13, 0.22, 0.65, 0x3f8c76, 8, { transparent: true, opacity: 0.8 });
      bottle.rotation.z = 1.2;
      add(this.root, bottle, -12.8, 0, 7);
      this.animations.push({ type: 'bob', object: bottle, baseY: 0, phase: 2, amount: 0.1 });
    }

    buildDock() {
      this.floor(0x174f60, 70, 70, -0.8);
      // Planches individuelles, veines et clous instanciés.
      for (let i = 0; i < 23; i++) {
        const plank = PB.box(23.8, 0.32, 1.12, i % 3 === 0 ? 0x8b5b36 : i % 3 === 1 ? 0x79502f : 0x95643c);
        plank.position.set(0, -0.22 + (i % 2) * 0.018, -12.5 + i * 1.13);
        this.root.add(plank);
        for (let j = 0; j < 2; j++) {
          const grain = PB.box(PB.rand(3, 7), 0.018, 0.035, 0x55351f);
          grain.position.set(PB.rand(-7, 7), -0.045, plank.position.z + (j ? 0.25 : -0.25));
          this.root.add(grain);
        }
      }
      const nailGeometry = new THREE.CylinderGeometry(0.045, 0.045, 0.025, 6);
      const nails = new THREE.InstancedMesh(nailGeometry, PB.material(0x2e3434, { metalness: 0.75 }), 92);
      const matrix = new THREE.Matrix4();
      let index = 0;
      for (let i = 0; i < 23; i++) {
        [-10.8, -5.5, 5.5, 10.8].forEach(x => {
          matrix.makeTranslation(x, -0.035, -12.5 + i * 1.13);
          nails.setMatrixAt(index++, matrix);
        });
      }
      nails.castShadow = true;
      this.root.add(nails);
      [-1, 1].forEach(side => {
        for (let i = 0; i < 7; i++) {
          const pile = PB.cylinder(0.19, 0.25, 3.2, 0x4a321f, 8);
          add(this.root, pile, side * 12.4, -0.2, -11 + i * 4);
          const cap = PB.cylinder(0.28, 0.28, 0.16, 0x2f281f, 8);
          add(this.root, cap, side * 12.4, 1.43, -11 + i * 4);
        }
        const boat = makeBoat(side > 0 ? 0x613224 : 0x365264, 0xdccfaa);
        boat.scale.setScalar(0.85);
        add(this.root, boat, side * 16, -0.05, -8 + side * 3);
        boat.rotation.y = side * 0.18;
        this.animations.push({ type: 'bob', object: boat, baseY: -0.05, phase: side, amount: 0.16 });
        for (let i = 0; i < 3; i++) {
          const crate = PB.box(1.2, 1.1, 1.1, 0x9a6338);
          add(this.root, crate, side * (13.3 + i * 0.4), 0.45 + i * 0.4, 7 + i * 1.1);
          crate.rotation.y = i * 0.3;
        }
        const lanternPost = PB.cylinder(0.07, 0.09, 3.3, 0x34281e, 7);
        add(this.root, lanternPost, side * 11.8, 1.4, 10);
        const lantern = PB.box(0.42, 0.62, 0.42, 0xffc45c, { emissive: 0xff9c32, emissiveIntensity: 1 });
        add(this.root, lantern, side * 11.8, 3.1, 10);
      });
    }

    buildBeach() {
      const island = PB.cylinder(17.5, 19, 0.9, 0xe2bd72, 32);
      island.scale.z = 1.08;
      add(this.root, island, 0, -0.48, 0);
      // Sable sculpté, coquillages et étoiles de mer.
      for (let i = 0; i < 55; i++) {
        const shell = i % 5 === 0 ? mesh(new THREE.ConeGeometry(0.16, 0.32, 5), 0xf2d2ae) : PB.sphere(PB.rand(0.045, 0.1), i % 2 ? 0xf0d49b : 0xc99864, 0);
        const x = PB.rand(-15, 15);
        const z = PB.rand(-14, 14);
        if (Math.abs(x) < 9 && z < 1 && z > -12) continue;
        add(this.root, shell, x, 0.05, z);
        shell.rotation.y = PB.rand(0, 6);
      }
      const umbrellas = [[-11, -7, 0xe85b4b], [11, -5, 0x4b9ec4], [-12, 7, 0xf0c84e]];
      umbrellas.forEach((data, index) => {
        const umbrella = makeUmbrella(data[2]);
        add(this.root, umbrella, data[0], 0, data[1]);
        umbrella.rotation.z = (index - 1) * 0.08;
      });
      const castle = makeSandcastle(1.3);
      add(this.root, castle, 0, 0, -16);
      for (let i = 0; i < 4; i++) {
        const ball = PB.sphere(0.58, i % 2 ? 0xf0d550 : 0xef6959, 2);
        add(this.root, ball, -12 + i * 8, 0.55, 7 + (i % 2) * 2);
        const band = mesh(new THREE.TorusGeometry(0.5, 0.055, 5, 16), 0xf4eee0);
        band.rotation.x = Math.PI / 2;
        ball.add(band);
        this.animations.push({ type: 'beachball', object: ball, baseY: 0.55, phase: i });
      }
      [-1, 1].forEach(side => {
        const board = PB.sphere(1, side > 0 ? 0x54b7b3 : 0xe77d53, 2);
        board.scale.set(0.48, 0.1, 1.8);
        add(this.root, board, side * 13.5, 0.18, 1);
        board.rotation.y = side * 0.4;
        const bucket = PB.cylinder(0.38, 0.28, 0.65, side > 0 ? 0x5fa9d1 : 0xe45645, 10);
        add(this.root, bucket, side * 10.8, 0.35, 11.5);
        const shovel = PB.box(0.12, 1.3, 0.08, 0xf0cc4d);
        add(this.root, shovel, side * 11.2, 0.65, 11.3);
        shovel.rotation.z = side * 0.5;
      });
      // Terrain de volley au fond.
      [-6, 6].forEach(x => add(this.root, PB.cylinder(0.08, 0.11, 3.8, 0x6a4b31, 7), x, 1.7, -15));
      const volleyballNet = new THREE.GridHelper(12, 12, 0xe9e1c4, 0xe9e1c4);
      volleyballNet.rotation.x = Math.PI / 2;
      volleyballNet.scale.z = 0.25;
      add(this.root, volleyballNet, 0, 2.1, -15);
    }

    buildAccordion() {
      this.floor(0x241c28, 80, 80, -0.9);
      const base = PB.box(28, 0.75, 29, 0x552732);
      add(this.root, base, 0, -0.4, 0);
      // Soufflet central : plis alternés visibles entre les deux caisses.
      for (let i = 0; i < 25; i++) {
        const fold = PB.box(24, 0.22, 0.82, i % 2 ? 0x342d35 : 0xd2b998);
        fold.position.set(0, -0.02 + (i % 2) * 0.06, -13.2 + i * 1.08);
        fold.rotation.z = (i % 2 ? 1 : -1) * 0.008;
        this.root.add(fold);
      }
      [-1, 1].forEach(side => {
        const cabinet = PB.box(3.6, 4.2, 27.5, side > 0 ? 0x8d3034 : 0x75303a);
        add(this.root, cabinet, side * 13.3, 1.25, 0);
        const trim = PB.box(3.75, 0.18, 27.7, 0xd5aa55, { metalness: 0.5 });
        add(this.root, trim, side * 13.3, 3.4, 0);
        for (let i = 0; i < 12; i++) {
          const inlay = PB.box(3.68, 0.06, 0.08, 0xc7974a);
          add(this.root, inlay, side * 13.3, 2.4, -12 + i * 2.1);
        }
      });
      // Boutons de basse à gauche.
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 3; col++) {
          const button = PB.cylinder(0.14, 0.14, 0.12, (row + col) % 3 ? 0xeee1c6 : 0x27262b, 10);
          button.rotation.z = Math.PI / 2;
          add(this.root, button, -11.45, 1 + col * 0.65, -8 + row * 2.5);
        }
      }
      // Grille dorée du côté aigu.
      for (let i = 0; i < 15; i++) {
        const grille = PB.box(0.08, 2.3, 0.12, 0xd5aa55, { metalness: 0.65 });
        add(this.root, grille, 11.43, 1.7, -10 + i * 1.45);
      }
      for (let i = 0; i < 5; i++) {
        const stud = PB.sphere(0.18, 0xe8bd59, 1, { metalness: 0.7 });
        add(this.root, stud, -12 + i * 6, 0.4, 13.4);
      }
      const backPanel = PB.box(26, 5, 1.2, 0x702b34);
      add(this.root, backPanel, 0, 2, -16);
      for (let i = 0; i < 17; i++) {
        const ridge = PB.box(0.65, 4.5 + (i % 2), 0.8, i % 2 ? 0xc6ac8e : 0x383039);
        add(this.root, ridge, -12 + i * 1.5, 2.2, -15.25);
      }
    }

    buildNavalBattle() {
      [-1, 1].forEach((side, index) => {
        const warship = makeBoat(side > 0 ? 0x4c2924 : 0x303f4a, side > 0 ? 0xc9b18e : 0xbbbfc1);
        warship.scale.setScalar(1.3);
        add(this.root, warship, side * 15.5, 0, -14);
        warship.rotation.y = side * 0.5;
        this.animations.push({ type: 'bob', object: warship, baseY: 0, phase: index * 2, amount: 0.25 });
        for (let i = 0; i < 5; i++) {
          const cannon = PB.cylinder(0.14, 0.22, 1.1, 0x22292c, 8, { metalness: 0.75 });
          cannon.rotation.z = Math.PI / 2;
          add(warship, cannon, -side * 1.6, 1.2, -2 + i);
        }
        const smoke = PB.sphere(1, 0x5d676a, 1, { transparent: true, opacity: 0.25, depthWrite: false });
        smoke.scale.set(2.5, 1, 1);
        add(this.root, smoke, side * 11, 2, -12);
        this.animations.push({ type: 'smoke', object: smoke, baseY: 2, phase: index });
      });
      for (let i = 0; i < 16; i++) {
        const debris = PB.box(PB.rand(0.3, 1.3), 0.12, PB.rand(0.3, 1), i % 2 ? 0x654029 : 0x333c3e);
        add(this.root, debris, PB.rand(-13, 13), -0.05, PB.rand(-14, 10));
        debris.rotation.y = PB.rand(0, 6);
        this.animations.push({ type: 'bob', object: debris, baseY: -0.05, phase: i, amount: 0.1 });
      }
    }

    buildJellyfish() {
      const colors = [0x65d8d0, 0xb178dc, 0xee7ea2, 0x728fe5];
      for (let i = 0; i < 15; i++) {
        const side = i % 2 ? -1 : 1;
        const jelly = makeJellyfish(colors[i % colors.length], PB.rand(0.55, 1.35));
        const x = i < 10 ? side * PB.rand(12.5, 19) : PB.rand(-12, 12);
        const z = i < 10 ? PB.rand(-13, 11) : PB.rand(-24, -17);
        const y = PB.rand(2.2, 6.5);
        add(this.root, jelly, x, y, z);
        this.animations.push({ type: 'jelly', object: jelly, baseY: y, phase: i * 0.7, amount: PB.rand(0.35, 0.75) });
      }
      for (let i = 0; i < 18; i++) {
        const coral = makeCoral(colors[i % colors.length], PB.rand(0.5, 1));
        add(this.root, coral, (i % 2 ? -1 : 1) * PB.rand(12, 17), -0.2, PB.rand(-16, 12));
      }
      const glow = new THREE.PointLight(0x9b69d4, 1.2, 35);
      glow.position.set(0, 8, -12);
      this.root.add(glow);
    }

    buildLaundry() {
      this.floor(0xc4a56d, 80, 80, -0.5);
      const grass = PB.box(70, 0.12, 18, 0x718c50);
      add(this.root, grass, 0, -0.12, -20);
      const lines = [{ z: -14.5, y: 5.4, count: 7 }, { z: 6, y: 4, count: 4 }];
      lines.forEach((line, lineIndex) => {
        [-12.5, 12.5].forEach(x => {
          const post = PB.cylinder(0.13, 0.18, line.y + 1, 0x67432a, 8);
          add(this.root, post, x, line.y / 2, line.z);
          const cap = PB.sphere(0.22, 0x39291f, 1);
          add(this.root, cap, x, line.y + 0.55, line.z);
        });
        const rope = PB.rodBetween(new THREE.Vector3(-12.5, line.y, line.z), new THREE.Vector3(12.5, line.y, line.z), 0.035, 0xdbc998);
        this.root.add(rope);
        for (let i = 0; i < line.count; i++) {
          const colors = [0xe2d4b3, 0x9c3c35, 0x4f788b, 0xd3a644, 0x6e4e79];
          const cloth = makeUnderwear(colors[(i + lineIndex) % colors.length], i % 2 === 0);
          const x = (i - (line.count - 1) / 2) * (lineIndex ? 4.6 : 3.3);
          const y = line.y - 1.05;
          add(this.root, cloth, x, y, line.z);
          cloth.scale.setScalar(lineIndex ? 0.8 : 1.05);
          this.animations.push({ type: 'cloth', object: cloth, baseY: y, phase: i * 0.8 + lineIndex, amount: 0.12 });
          if (i % 3 === 0) {
            for (let stripe = 0; stripe < 3; stripe++) {
              const band = PB.box(1.65, 0.08, 0.16, 0x49352e);
              band.position.set(0, 0.25 - stripe * 0.25, 0.16);
              cloth.add(band);
            }
          }
        }
      });
      // Bas rayés, chemises et panier à linge sur les côtés.
      [-1, 1].forEach(side => {
        const basket = PB.cylinder(1.1, 0.85, 1.25, 0x9a7141, 12);
        add(this.root, basket, side * 14, 0.55, 8);
        for (let i = 0; i < 8; i++) {
          const weave = mesh(new THREE.TorusGeometry(0.88 + i * 0.025, 0.035, 4, 16), 0x5d422a);
          weave.rotation.x = Math.PI / 2;
          add(this.root, weave, side * 14, 0.05 + i * 0.14, 8);
        }
        for (let i = 0; i < 5; i++) {
          const cloth = PB.box(0.8, 0.25, 0.7, i % 2 ? 0xb4453f : 0xe2d3ae);
          add(this.root, cloth, side * 14 + PB.rand(-0.5, 0.5), 1.2 + i * 0.15, 8 + PB.rand(-0.4, 0.4));
          cloth.rotation.set(PB.rand(0, 1), PB.rand(0, 2), PB.rand(0, 1));
        }
      });
    }

    buildTsunami() {
      // Mur d'eau courbé : surface paramétrique maison, crête et écume.
      const xSegments = 28;
      const curlSegments = 16;
      const vertices = [];
      const indices = [];
      for (let xIndex = 0; xIndex <= xSegments; xIndex++) {
        const x = -28 + xIndex / xSegments * 56;
        for (let j = 0; j <= curlSegments; j++) {
          const angle = j / curlSegments * 2.35;
          const radius = 8.5 + Math.sin(x * 0.18) * 0.7;
          vertices.push(x, Math.sin(angle) * radius, Math.cos(angle) * 5.5 + Math.sin(x * 0.22) * 0.5);
        }
      }
      for (let i = 0; i < xSegments; i++) {
        for (let j = 0; j < curlSegments; j++) {
          const a = i * (curlSegments + 1) + j;
          const b = a + curlSegments + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const wave = mesh(geometry, 0x146c83, { side: THREE.DoubleSide, roughness: 0.22, metalness: 0.12 });
      wave.scale.y = 0.74;
      add(this.root, wave, 0, -0.2, -25);
      this.animations.push({ type: 'tsunami', object: wave, baseY: -0.2, phase: 0, amount: 0.25 });
      for (let i = 0; i < 32; i++) {
        const foam = PB.sphere(PB.rand(0.45, 1), 0xd5f1e9, 1, { transparent: true, opacity: 0.82 });
        foam.scale.set(1.6, 0.65, 0.8);
        add(this.root, foam, -27 + i * 1.75, 6.1 + Math.sin(i * 0.4) * 0.35, -22.4);
        this.animations.push({ type: 'foam', object: foam, baseY: foam.position.y, phase: i, amount: 0.22 });
      }
      // Ruisseaux d'écume qui épousent la face de la vague et soulignent sa courbure.
      for (let i = 0; i < 22; i++) {
        const x = -25 + i * 2.4;
        const points = [];
        for (let j = 0; j < 8; j++) {
          const y = 0.35 + j * 0.7;
          points.push(new THREE.Vector3(x + Math.sin(j + i) * 0.16, y, -19.35 - j * 0.4));
        }
        const trickle = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0xa8deda, transparent: true, opacity: 0.38 }));
        this.root.add(trickle);
      }
      const rainPositions = new Float32Array(420 * 6);
      for (let i = 0; i < 420; i++) {
        const x = PB.rand(-30, 30);
        const y = PB.rand(0, 24);
        const z = PB.rand(-28, 18);
        rainPositions.set([x, y, z, x - 0.18, y - 0.8, z + 0.15], i * 6);
      }
      const rainGeometry = new THREE.BufferGeometry();
      rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
      const rain = new THREE.LineSegments(rainGeometry, new THREE.LineBasicMaterial({ color: 0xb5d4dc, transparent: true, opacity: 0.38 }));
      rain.frustumCulled = false;
      this.root.add(rain);
      this.rain = rain;
      for (let i = 0; i < 9; i++) {
        const cloud = PB.sphere(PB.rand(2, 4), 0x38454f, 1);
        cloud.scale.z = 0.65;
        add(this.root, cloud, -25 + i * 7, 15 + (i % 2), -35);
      }
      for (let i = 0; i < 12; i++) {
        const debris = PB.box(PB.rand(0.4, 1.4), 0.14, PB.rand(0.4, 1.1), 0x594334);
        add(this.root, debris, PB.rand(-14, 14), 0, PB.rand(-12, 10));
        this.animations.push({ type: 'bob', object: debris, baseY: 0, phase: i, amount: 0.25 });
      }
    }

    buildUnderwater() {
      this.floor(0x315f61, 100, 100, -0.75);
      const sand = PB.cylinder(20, 22, 0.65, 0x76927a, 28);
      sand.scale.z = 1.1;
      add(this.root, sand, 0, -0.45, 0);
      const colors = [0xe47772, 0xbc76c9, 0xe0a45e, 0x5baaa0];
      for (let i = 0; i < 30; i++) {
        const coral = makeCoral(colors[i % colors.length], PB.rand(0.45, 1.35));
        const side = i % 2 ? -1 : 1;
        add(this.root, coral, side * PB.rand(11.8, 20), -0.1, PB.rand(-20, 14));
      }
      for (let i = 0; i < 32; i++) {
        const weed = new THREE.Group();
        for (let j = 0; j < 4; j++) {
          const blade = mesh(new THREE.ConeGeometry(0.13, 1.8 + j * 0.3, 5), i % 2 ? 0x397d68 : 0x4b9470);
          blade.position.set((j - 1.5) * 0.18, 0.9 + j * 0.15, 0);
          blade.rotation.z = (j - 1.5) * 0.12;
          weed.add(blade);
        }
        add(this.root, weed, (i % 2 ? -1 : 1) * PB.rand(12, 19), 0, PB.rand(-18, 12));
        this.animations.push({ type: 'weed', object: weed, baseY: 0, phase: i, amount: 0.08 });
      }
      const bubblePositions = new Float32Array(220 * 3);
      this.bubbleSpeeds = new Float32Array(220);
      for (let i = 0; i < 220; i++) {
        bubblePositions.set([PB.rand(-20, 20), PB.rand(0, 18), PB.rand(-24, 15)], i * 3);
        this.bubbleSpeeds[i] = PB.rand(0.4, 1.4);
      }
      const bubbleGeometry = new THREE.BufferGeometry();
      bubbleGeometry.setAttribute('position', new THREE.BufferAttribute(bubblePositions, 3));
      const bubbles = new THREE.Points(bubbleGeometry, new THREE.PointsMaterial({ color: 0xb9f7ed, size: 0.13, transparent: true, opacity: 0.65, depthWrite: false }));
      this.root.add(bubbles);
      this.bubbles = bubbles;
      // Rayons de lumière filtrée.
      for (let i = 0; i < 6; i++) {
        const ray = mesh(new THREE.ConeGeometry(2.2, 24, 8, 1, true), 0x8de4d9, { transparent: true, opacity: 0.035, side: THREE.DoubleSide, depthWrite: false });
        ray.rotation.z = Math.PI;
        add(this.root, ray, -18 + i * 7, 11, -12 - i * 2);
      }
      for (let i = 0; i < 12; i++) {
        const fish = new THREE.Group();
        const body = PB.sphere(0.38, colors[i % colors.length], 1);
        body.scale.set(1.4, 0.7, 0.55);
        fish.add(body);
        const tail = mesh(new THREE.ConeGeometry(0.28, 0.55, 3), colors[(i + 1) % colors.length]);
        tail.rotation.z = Math.PI / 2;
        tail.position.x = -0.65;
        fish.add(tail);
        const x = PB.rand(-18, 18);
        const y = PB.rand(3, 9);
        const z = PB.rand(-22, -13);
        add(this.root, fish, x, y, z);
        this.animations.push({ type: 'fish', object: fish, baseY: y, phase: i, speed: PB.rand(0.7, 1.4) });
      }
      // Tortue au-dessus du récif.
      const turtle = new THREE.Group();
      const shell = PB.sphere(1.2, 0x477a62, 2);
      shell.scale.set(1.25, 0.5, 1);
      turtle.add(shell);
      const head = PB.sphere(0.35, 0x79a578, 1);
      head.position.x = 1.45;
      turtle.add(head);
      [-1, 1].forEach(side => {
        const flipper = mesh(new THREE.ConeGeometry(0.38, 1.4, 5), 0x6a9972);
        flipper.rotation.x = side * 1.2;
        flipper.position.set(0.2, -0.2, side * 1.1);
        turtle.add(flipper);
      });
      add(this.root, turtle, -8, 7, -19);
      this.animations.push({ type: 'fish', object: turtle, baseY: 7, phase: 0, speed: 0.35 });
    }

    buildTreasure() {
      const island = PB.cylinder(18, 20, 1.2, 0xd6ad62, 30);
      island.scale.z = 1.08;
      add(this.root, island, 0, -0.55, 0);
      const chest = new THREE.Group();
      const base = PB.box(10, 4.2, 5.4, 0x65351f);
      base.position.y = 2.1;
      chest.add(base);
      [-4.2, -2.1, 0, 2.1, 4.2].forEach(x => {
        const band = PB.box(0.28, 4.35, 5.55, 0xd3a23c, { metalness: 0.72, roughness: 0.25 });
        band.position.set(x, 2.1, 0);
        chest.add(band);
      });
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 4.15, -2.55);
      lidPivot.rotation.x = -1.05;
      const lid = PB.box(10.2, 1.4, 5.4, 0x774125);
      lid.position.set(0, 0.5, 2.55);
      lidPivot.add(lid);
      [-4.2, 0, 4.2].forEach(x => {
        const band = PB.box(0.3, 1.5, 5.5, 0xe1b344, { metalness: 0.72 });
        band.position.set(x, 0.5, 2.55);
        lidPivot.add(band);
      });
      chest.add(lidPivot);
      const lock = PB.box(1.2, 1.5, 0.35, 0xf0c44f, { metalness: 0.8 });
      lock.position.set(0, 3.1, 2.85);
      chest.add(lock);
      add(this.root, chest, 0, 0, -17);

      // Des centaines de doublons en une seule géométrie instanciée.
      const coinGeometry = new THREE.CylinderGeometry(0.19, 0.19, 0.055, 10);
      const coins = new THREE.InstancedMesh(coinGeometry, PB.material(0xf2bd3d, { metalness: 0.78, roughness: 0.22 }), 520);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 520; i++) {
        let x;
        let z;
        if (i < 300) {
          x = PB.rand(-4.5, 4.5);
          z = PB.rand(-18, -12);
        } else {
          const side = i % 2 ? -1 : 1;
          x = side * PB.rand(8.5, 15.5);
          z = PB.rand(-12, 11);
        }
        const mound = i < 300 ? Math.max(0.2, 4.2 - Math.abs(x) * 0.55 - Math.abs(z + 16) * 0.45) : PB.rand(0.05, 0.7);
        dummy.position.set(x, mound * PB.rand(0.45, 1), z);
        dummy.rotation.set(PB.rand(-0.35, 0.35), PB.rand(0, Math.PI * 2), PB.rand(-0.35, 0.35));
        dummy.scale.setScalar(PB.rand(0.75, 1.25));
        dummy.updateMatrix();
        coins.setMatrixAt(i, dummy.matrix);
      }
      coins.castShadow = true;
      coins.receiveShadow = true;
      this.root.add(coins);
      for (let i = 0; i < 24; i++) {
        const jewel = mesh(new THREE.OctahedronGeometry(PB.rand(0.16, 0.32), 0), [0x51d6c8, 0xd74b56, 0x7658c7][i % 3], { emissive: 0x193e46, emissiveIntensity: 0.4, metalness: 0.25 });
        add(this.root, jewel, (i % 2 ? -1 : 1) * PB.rand(9, 14), PB.rand(0.2, 0.65), PB.rand(-10, 9));
        this.animations.push({ type: 'jewel', object: jewel, baseY: jewel.position.y, phase: i, amount: 0.08 });
      }
      const pirate = this.createPirate();
      add(this.root, pirate, 7, 0.2, -15.5);
      this.animations.push({ type: 'pirate', object: pirate, baseY: 0.2, phase: 0, amount: 0.12 });
      const glow = new THREE.PointLight(0xffad3d, 2.2, 42);
      glow.position.set(0, 7, -13);
      this.root.add(glow);
      // Carte, sabres et coupe au premier plan latéral.
      [-1, 1].forEach(side => {
        const sword = PB.box(0.12, 0.08, 3.3, 0xb9c5c3, { metalness: 0.8 });
        add(this.root, sword, side * 13, 0.25, 7);
        sword.rotation.y = side * 0.6;
        const guard = PB.box(1, 0.12, 0.14, 0xd8aa42);
        guard.position.set(0, 0, 1.5);
        sword.add(guard);
        const goblet = PB.cylinder(0.3, 0.15, 0.65, 0xe0b548, 10, { metalness: 0.8 });
        add(this.root, goblet, side * 12, 0.4, 9);
      });
    }

    createPirate() {
      const pirate = new THREE.Group();
      [-0.42, 0.42].forEach(x => {
        const boot = PB.box(0.55, 0.65, 0.9, 0x2b2421);
        boot.position.set(x, 0.35, 0.2);
        pirate.add(boot);
        const leg = PB.cylinder(0.22, 0.25, 1.5, 0x3c4c5b, 7);
        leg.position.set(x, 1.35, 0);
        pirate.add(leg);
      });
      const coat = PB.cylinder(0.85, 1.15, 2.4, 0x9d352e, 8);
      coat.position.y = 3;
      pirate.add(coat);
      const belt = PB.cylinder(1.02, 1.02, 0.28, 0x34251e, 8);
      belt.position.y = 2.45;
      pirate.add(belt);
      const buckle = PB.box(0.48, 0.4, 0.15, 0xe0b343, { metalness: 0.75 });
      buckle.position.set(0, 2.45, 0.95);
      pirate.add(buckle);
      const head = PB.sphere(0.72, 0xd69b6b, 2);
      head.position.y = 4.85;
      pirate.add(head);
      const beard = mesh(new THREE.ConeGeometry(0.7, 1.25, 7), 0x493025);
      beard.position.set(0, 4.35, 0.35);
      pirate.add(beard);
      const nose = PB.sphere(0.16, 0xe2a87a, 1);
      nose.position.set(0, 4.85, 0.68);
      pirate.add(nose);
      const eye = PB.sphere(0.07, 0x17191a, 0);
      eye.position.set(-0.24, 5.05, 0.64);
      pirate.add(eye);
      const patch = PB.box(0.34, 0.22, 0.08, 0x252124);
      patch.position.set(0.27, 5.05, 0.64);
      pirate.add(patch);
      const brim = PB.cylinder(1.25, 1.25, 0.18, 0x262226, 3);
      brim.position.y = 5.48;
      pirate.add(brim);
      const hat = PB.cylinder(0.62, 0.85, 0.85, 0x30252a, 7);
      hat.position.y = 5.85;
      pirate.add(hat);
      [-1, 1].forEach(side => {
        const pivot = new THREE.Group();
        pivot.position.set(side * 0.95, 3.8, 0);
        const arm = PB.cylinder(0.2, 0.25, 1.9, 0x9d352e, 7);
        arm.position.y = -0.75;
        pivot.add(arm);
        pivot.rotation.z = side * -1.1;
        pirate.add(pivot);
        if (!pirate.userData.arms) pirate.userData.arms = [];
        pirate.userData.arms.push(pivot);
      });
      return pirate;
    }

    update(dt, time, game) {
      this.time = time;
      this.animations.forEach(animation => {
        const object = animation.object;
        const wave = Math.sin(time * 1.5 + animation.phase);
        if (animation.type === 'bob') {
          object.position.y = animation.baseY + wave * animation.amount;
          object.rotation.z = wave * 0.04;
        } else if (animation.type === 'beachball') {
          object.position.y = animation.baseY + Math.abs(Math.sin(time * 1.2 + animation.phase)) * 0.35;
          object.rotation.y += dt * 0.4;
        } else if (animation.type === 'jelly') {
          object.position.y = animation.baseY + wave * animation.amount;
          object.scale.y = object.scale.x * (0.9 + Math.sin(time * 2.3 + animation.phase) * 0.1);
          object.rotation.y += dt * 0.12;
        } else if (animation.type === 'cloth') {
          object.rotation.y = Math.sin(time * 1.8 + animation.phase) * 0.28;
          object.rotation.z = Math.sin(time * 1.15 + animation.phase) * 0.045;
        } else if (animation.type === 'fish') {
          object.position.x += animation.speed * dt;
          if (object.position.x > 20) object.position.x = -20;
          object.position.y = animation.baseY + wave * 0.35;
        } else if (animation.type === 'weed') {
          object.rotation.z = wave * animation.amount;
        } else if (animation.type === 'smoke') {
          object.position.y = animation.baseY + (time * 0.3 + animation.phase) % 1.5;
          object.material.opacity = 0.12 + (wave + 1) * 0.07;
        } else if (animation.type === 'tsunami' || animation.type === 'foam') {
          object.position.y = animation.baseY + wave * animation.amount;
        } else if (animation.type === 'jewel') {
          object.rotation.y += dt;
          object.position.y = animation.baseY + wave * animation.amount;
        } else if (animation.type === 'pirate') {
          object.position.y = animation.baseY + Math.abs(wave) * animation.amount;
          object.userData.arms.forEach((arm, index) => { arm.rotation.z = (index ? 1 : -1) * (1.05 + wave * 0.25); });
        }
      });

      if (this.rain) {
        const positions = this.rain.geometry.attributes.position;
        for (let i = 0; i < positions.count; i += 2) {
          let y = positions.getY(i) - dt * 17;
          let z = positions.getZ(i) + dt * 3;
          if (y < 0) { y = 24; z = PB.rand(-28, 18); }
          positions.setY(i, y);
          positions.setY(i + 1, y - 0.8);
          positions.setZ(i, z);
          positions.setZ(i + 1, z + 0.15);
        }
        positions.needsUpdate = true;
      }
      if (this.bubbles) {
        const positions = this.bubbles.geometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
          let y = positions.getY(i) + this.bubbleSpeeds[i] * dt;
          if (y > 18) y = 0;
          positions.setY(i, y);
          positions.setX(i, positions.getX(i) + Math.sin(time * 1.5 + i) * dt * 0.025);
        }
        positions.needsUpdate = true;
      }

      if (game.state === 'playing') this.eventTimer -= dt;
      if (this.eventTimer <= 0 && game.state === 'playing') {
        if (this.level === 5) {
          const side = PB.chance(0.5) ? -1 : 1;
          this.particles.burst(new THREE.Vector3(side * 12, 2, -12), { count: 30, color: 0x768083, speed: 3, life: 1.4, size: 0.9, gravity: -0.3, up: 3 });
          game.audio.explosion();
          game.shake = Math.max(game.shake, 0.25);
          this.eventTimer = PB.rand(3, 5);
        } else if (this.level === 8) {
          const wave = this.particles.ring(0, -12, 0xc5f4ed, 26, 3.4, 0.02);
          game.waves.push(wave);
          game.audio.wave();
          game.shake = Math.max(game.shake, 0.45);
          this.eventTimer = PB.rand(6, 8);
        } else if (this.level === 9) {
          game.balls.forEach(ball => {
            if (!ball.attached) {
              ball.velocity.x += Math.sin(time) * 0.6;
              ball.limitSpeed(7.2, 14.5);
            }
          });
          this.eventTimer = 5;
        } else {
          this.eventTimer = 5;
        }
      }
    }
  }

  PB.ThemeManager = ThemeManager;
}());
