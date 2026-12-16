/* Décor vivant : océan déformé, île, singes, baleine et bateaux pirates. */
(function () {
  'use strict';
  const PB = window.PB;

  class Ocean {
    constructor(scene) {
      const geometry = new THREE.PlaneGeometry(130, 130, 68, 68);
      geometry.rotateX(-Math.PI / 2);
      this.positions = geometry.attributes.position;
      this.base = new Float32Array(this.positions.array);
      this.waterColors = new Float32Array(this.positions.count * 3);
      this.waterColors.fill(1);
      geometry.setAttribute('color', new THREE.BufferAttribute(this.waterColors, 3));
      this.mesh = new THREE.Mesh(geometry, PB.material(0x087e98, {
        roughness: 0.28,
        metalness: 0.16,
        flatShading: true,
        vertexColors: true,
        transparent: false
      }));
      this.mesh.position.y = -0.48;
      this.mesh.receiveShadow = true;
      scene.add(this.mesh);
      this.frame = 0;
      this.foam = [];
      this.crests = [];
      this.waveHeight = 1.35;
      this.waveSpeed = 1;
      this.crestOpacity = 0.55;

      [[-11.8, -5], [11.8, 3], [-11.9, 8], [11.7, -10]].forEach((point, index) => {
        const material = new THREE.MeshBasicMaterial({ color: 0xc6fff2, transparent: true, opacity: 0.34, depthWrite: false });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.06, 4, 22), material);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(point[0], -0.18, point[1]);
        ring.scale.y = 0.65;
        scene.add(ring);
        this.foam.push({ mesh: ring, phase: index * 1.7 });
      });
      // Crêtes blanches mobiles : elles rendent la houle lisible même à hauteur de caméra.
      for (let i = 0; i < 30; i++) {
        const points = [];
        for (let j = 0; j <= 8; j++) {
          const x = -0.85 + j * 0.2125;
          points.push(new THREE.Vector3(x, Math.sin(j / 8 * Math.PI) * 0.09, Math.cos(j / 8 * Math.PI) * 0.18));
        }
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0xd7fff5, transparent: true, opacity: 0.5, depthWrite: false }));
        line.position.set(PB.rand(-11, 11), -0.12, PB.rand(-12, 12));
        line.rotation.y = PB.rand(-0.35, 0.35);
        line.scale.setScalar(PB.rand(0.65, 1.35));
        scene.add(line);
        this.crests.push({ mesh: line, phase: PB.rand(0, Math.PI * 2), speed: PB.rand(0.3, 0.65) });
      }
    }

    setMood(options) {
      const mood = options || {};
      this.mesh.material.color.setHex(mood.color === undefined ? 0x087e98 : mood.color);
      this.mesh.visible = mood.visible !== false;
      this.waveHeight = mood.waveHeight === undefined ? 1.35 : mood.waveHeight;
      this.waveSpeed = mood.waveSpeed === undefined ? 1 : mood.waveSpeed;
      this.crestOpacity = mood.crestOpacity === undefined ? 0.55 : mood.crestOpacity;
      this.foam.forEach(patch => { patch.mesh.visible = this.mesh.visible && this.crestOpacity > 0; });
      this.crests.forEach(crest => { crest.mesh.visible = this.mesh.visible && this.crestOpacity > 0; });
    }

    update(time, dt) {
      const array = this.positions.array;
      const t = time * this.waveSpeed;
      for (let i = 0; i < array.length; i += 3) {
        const x = this.base[i];
        const z = this.base[i + 2];
        array[i + 1] = (Math.sin(x * 0.34 + t * 1.25) * 0.19
          + Math.cos(z * 0.29 - t * 0.95) * 0.15
          + Math.sin((x + z) * 0.17 + t * 0.6) * 0.09) * this.waveHeight;
        const crest = PB.clamp(array[i + 1] / Math.max(0.2, this.waveHeight * 0.43), -1, 1);
        const shade = 0.88 + crest * 0.22;
        this.waterColors[i] = shade * 0.88;
        this.waterColors[i + 1] = shade;
        this.waterColors[i + 2] = Math.min(1.25, shade * 1.08);
      }
      this.positions.needsUpdate = true;
      this.mesh.geometry.attributes.color.needsUpdate = true;
      if (++this.frame % 3 === 0) this.mesh.geometry.computeVertexNormals();
      this.foam.forEach(patch => {
        const pulse = 1 + Math.sin(time * 1.7 + patch.phase) * 0.18;
        patch.mesh.scale.set(pulse, pulse * 0.65, pulse);
        patch.mesh.material.opacity = 0.28 + Math.sin(time * 1.4 + patch.phase) * 0.12;
      });
      this.crests.forEach(crest => {
        crest.mesh.position.z += crest.speed * (dt || 0.016) * this.waveSpeed;
        if (crest.mesh.position.z > 13) crest.mesh.position.z = -13;
        crest.mesh.position.y = -0.1 + Math.sin(time * 1.5 + crest.phase) * 0.1 * this.waveHeight;
        crest.mesh.material.opacity = this.crestOpacity * (0.65 + Math.sin(time * 1.8 + crest.phase) * 0.3);
      });
    }
  }

  function createPalm(height) {
    const palm = new THREE.Group();
    const segments = 5;
    for (let i = 0; i < segments; i++) {
      const trunk = PB.cylinder(0.18 - i * 0.018, 0.24 - i * 0.018, height / segments + 0.08, 0x8b5a32, 7);
      trunk.position.set(Math.sin(i * 0.35) * 0.25, (i + 0.5) * height / segments, 0);
      trunk.rotation.z = -0.08 - i * 0.018;
      palm.add(trunk);
    }
    const crown = new THREE.Group();
    crown.position.set(0.4, height, 0);
    for (let i = 0; i < 7; i++) {
      const angle = i / 7 * Math.PI * 2;
      const leaf = PB.mesh(new THREE.ConeGeometry(0.52, 3.3, 4), i % 2 ? 0x3e8d4e : 0x55a84e);
      leaf.rotation.z = Math.PI / 2 + 0.22;
      leaf.rotation.y = -angle;
      leaf.position.set(Math.cos(angle) * 1.25, -0.22, Math.sin(angle) * 1.25);
      leaf.scale.y = 1;
      crown.add(leaf);
    }
    for (let i = 0; i < 3; i++) {
      const coconut = PB.sphere(0.22, 0x74502c, 1);
      coconut.position.set(Math.cos(i * 2.1) * 0.35, -0.35, Math.sin(i * 2.1) * 0.35);
      crown.add(coconut);
    }
    palm.add(crown);
    palm.userData.crown = crown;
    return palm;
  }

  function createMonkey() {
    const monkey = new THREE.Group();
    const body = PB.sphere(0.42, 0x70462c, 1);
    body.scale.y = 1.2;
    monkey.add(body);
    const belly = PB.sphere(0.28, 0xc18c58, 1);
    belly.scale.set(0.8, 1, 0.35);
    belly.position.set(0, -0.05, 0.35);
    monkey.add(belly);
    const head = PB.sphere(0.34, 0x765037, 1);
    head.position.y = 0.57;
    monkey.add(head);
    const face = PB.sphere(0.25, 0xd5a36e, 1);
    face.scale.set(0.85, 0.75, 0.45);
    face.position.set(0, 0.52, 0.25);
    monkey.add(face);
    [-1, 1].forEach(side => {
      const ear = PB.sphere(0.13, 0xb87c50, 1);
      ear.position.set(side * 0.33, 0.62, 0);
      monkey.add(ear);
      const eye = PB.sphere(0.035, 0x16110d, 0);
      eye.position.set(side * 0.1, 0.61, 0.43);
      monkey.add(eye);
      const arm = PB.cylinder(0.07, 0.09, 0.65, 0x70462c, 6);
      arm.position.set(side * 0.43, 0.05, 0);
      arm.rotation.z = side * -0.65;
      monkey.add(arm);
    });
    const tail = PB.mesh(new THREE.TorusGeometry(0.38, 0.055, 5, 12, Math.PI * 1.45), 0x70462c);
    tail.position.set(-0.35, 0.05, -0.25);
    tail.rotation.y = Math.PI / 2;
    monkey.add(tail);
    return monkey;
  }

  class Island {
    constructor(scene, onCoconut) {
      this.group = new THREE.Group();
      this.group.position.set(-4.5, -0.25, -27);
      this.onCoconut = onCoconut;
      this.throwTimer = 5;
      this.monkeys = [];
      this.palms = [];

      const sand = PB.cylinder(9.2, 10.8, 1.2, 0xe3be70, 14);
      sand.position.y = -0.05;
      this.group.add(sand);
      const grass = PB.cylinder(7.5, 8.6, 0.65, 0x79a951, 13);
      grass.position.y = 0.62;
      this.group.add(grass);

      [[-4.8, 0.4, 5.2], [4.7, -1.2, 4.5], [1.8, 2.8, 5.8]].forEach(data => {
        const palm = createPalm(data[2]);
        palm.position.set(data[0], 0.85, data[1]);
        palm.rotation.y = PB.rand(0, Math.PI * 2);
        this.group.add(palm);
        this.palms.push(palm);
      });

      // Cabane pirate en bois et son toit de chaume.
      const hut = new THREE.Group();
      hut.position.set(-0.7, 1, 0.5);
      const cabin = PB.box(4.1, 2.5, 3.2, 0x9a6035);
      cabin.position.y = 1.25;
      hut.add(cabin);
      const roof = PB.mesh(new THREE.ConeGeometry(3.45, 2, 4), 0x72502e);
      roof.position.y = 3.35;
      roof.rotation.y = Math.PI / 4;
      roof.scale.z = 0.8;
      hut.add(roof);
      const door = PB.box(1, 1.75, 0.12, 0x40291d);
      door.position.set(0.4, 0.9, 1.65);
      hut.add(door);
      const windowFrame = PB.box(0.85, 0.75, 0.12, 0x3b251a);
      windowFrame.position.set(-1.05, 1.55, 1.65);
      hut.add(windowFrame);
      const windowGlow = PB.box(0.58, 0.49, 0.13, 0xffc65b, { emissive: 0xff9d32, emissiveIntensity: 0.6 });
      windowGlow.position.set(-1.05, 1.55, 1.68);
      hut.add(windowGlow);
      this.group.add(hut);

      [[-3, 1.1, 3], [3.3, 1.1, 1.8], [1.4, 4.7, -1.5]].forEach((position, index) => {
        const monkey = createMonkey();
        monkey.position.set(position[0], position[1], position[2]);
        monkey.scale.setScalar(0.85);
        monkey.userData.baseY = position[1];
        monkey.userData.phase = index * 2.2;
        this.group.add(monkey);
        this.monkeys.push(monkey);
      });
      scene.add(this.group);
    }

    update(dt, time) {
      this.palms.forEach((palm, i) => {
        palm.userData.crown.rotation.z = Math.sin(time * 0.85 + i) * 0.045;
      });
      this.monkeys.forEach(monkey => {
        const jump = Math.max(0, Math.sin(time * 1.7 + monkey.userData.phase));
        monkey.position.y = monkey.userData.baseY + jump * jump * 0.8;
        monkey.rotation.y = Math.sin(time * 0.8 + monkey.userData.phase) * 0.5;
      });
      this.throwTimer -= dt;
      if (this.throwTimer <= 0) {
        const monkey = PB.pick(this.monkeys);
        const start = new THREE.Vector3();
        monkey.getWorldPosition(start);
        start.y += 1;
        const target = new THREE.Vector3(PB.rand(-9, 9), 0.25, PB.rand(-8, 6));
        this.onCoconut(start, target);
        this.throwTimer = PB.rand(8, 13);
      }
    }
  }

  class Whale {
    constructor(scene, onSpout) {
      this.group = new THREE.Group();
      this.group.position.set(17, -0.05, -20);
      this.group.rotation.y = -0.35;
      this.onSpout = onSpout;
      this.spoutTimer = 3.5;
      const body = PB.sphere(2.1, 0x386c83, 2);
      body.scale.set(1.75, 0.75, 0.85);
      this.group.add(body);
      const belly = PB.sphere(1.75, 0x91b5b4, 2);
      belly.scale.set(1.55, 0.35, 0.72);
      belly.position.y = -0.72;
      this.group.add(belly);
      const head = PB.sphere(1.45, 0x3c758a, 2);
      head.scale.set(1.1, 0.75, 0.9);
      head.position.x = -2.35;
      this.group.add(head);
      [-1, 1].forEach(side => {
        const eye = PB.sphere(0.12, 0x101b20, 1);
        eye.position.set(-2.85, 0.42, side * 1.03);
        this.group.add(eye);
        const flipper = PB.mesh(new THREE.ConeGeometry(0.48, 2.2, 5), 0x315e74);
        flipper.position.set(-0.3, -0.6, side * 1.55);
        flipper.rotation.x = side * 1.05;
        this.group.add(flipper);
      });
      this.tail = new THREE.Group();
      this.tail.position.x = 3.6;
      [-1, 1].forEach(side => {
        const fluke = PB.mesh(new THREE.ConeGeometry(0.75, 2.2, 5), 0x315f76);
        fluke.rotation.x = side * Math.PI / 2;
        fluke.position.z = side * 0.8;
        this.tail.add(fluke);
      });
      this.group.add(this.tail);
      scene.add(this.group);
    }

    update(dt, time) {
      this.group.position.x = 17 + Math.sin(time * 0.19) * 2;
      this.group.position.y = -0.12 + Math.sin(time * 0.72) * 0.18;
      this.group.position.z = -20 + Math.cos(time * 0.19) * 1.2;
      this.tail.rotation.z = Math.sin(time * 1.25) * 0.24;
      this.spoutTimer -= dt;
      if (this.spoutTimer <= 0) {
        const origin = new THREE.Vector3(-1.25, 1.45, 0);
        this.group.localToWorld(origin);
        this.onSpout(origin);
        this.spoutTimer = PB.rand(7, 10);
      }
    }
  }

  class PirateShip {
    constructor(scene, side, z, onFire) {
      this.side = side;
      this.z = z;
      this.onFire = onFire;
      this.fireTimer = PB.rand(4, 8);
      this.group = new THREE.Group();
      this.group.position.set(side * 14.2, 0, z);
      this.group.rotation.y = side > 0 ? -0.25 : 0.25;
      const hull = PB.box(2.4, 1.15, 5.2, 0x5b301f);
      hull.position.y = 0.2;
      this.group.add(hull);
      const bow = PB.mesh(new THREE.ConeGeometry(1.2, 2.2, 4), 0x673724);
      bow.rotation.x = Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.position.set(0, 0.15, -3.1);
      this.group.add(bow);
      const deck = PB.box(2.5, 0.18, 4.7, 0xa06a3b);
      deck.position.y = 0.85;
      this.group.add(deck);
      const mast = PB.cylinder(0.1, 0.14, 5.5, 0x4a2a1a, 8);
      mast.position.y = 3.3;
      this.group.add(mast);
      const sail = PB.mesh(new THREE.PlaneGeometry(3.6, 2.8, 4, 2), 0xe6d7af, { side: THREE.DoubleSide });
      sail.position.set(0, 3.8, 0);
      sail.rotation.y = Math.PI / 2;
      this.group.add(sail);
      const stripe = PB.box(0.05, 0.38, 3.1, 0x8b3428);
      stripe.position.set(0, 3.8, 0);
      this.group.add(stripe);
      const cannon = PB.cylinder(0.18, 0.28, 1.4, 0x282d2e, 9, { metalness: 0.7 });
      cannon.rotation.z = Math.PI / 2;
      cannon.position.set(-side * 1.25, 0.85, 0.5);
      this.group.add(cannon);
      scene.add(this.group);
    }

    update(dt, time) {
      this.group.position.y = Math.sin(time * 1.25 + this.side) * 0.16;
      this.group.rotation.z = Math.sin(time * 0.9 + this.side) * 0.035;
      this.fireTimer -= dt;
      if (this.fireTimer <= 0) {
        this.onFire(this.side, PB.rand(-5, 7.5));
        this.fireTimer = PB.rand(7, 12);
      }
    }
  }

  class Environment {
    constructor(scene, callbacks) {
      this.ocean = new Ocean(scene);
      this.island = new Island(scene, callbacks.coconut);
      this.whale = new Whale(scene, callbacks.spout);
      this.ships = [
        new PirateShip(scene, -1, -1.5, callbacks.cannon),
        new PirateShip(scene, 1, 2.5, callbacks.cannon)
      ];
      this.distant = new THREE.Group();
      scene.add(this.distant);
      this.buoys = new THREE.Group();
      scene.add(this.buoys);
      this.buildDistantScenery(this.distant);
      this.buildBoundaryBuoys(this.buoys);
      this.setLevel(1);
    }

    setLevel(level) {
      this.level = level;
      this.island.group.visible = level === 1;
      this.whale.group.visible = [1, 6, 8, 9].includes(level);
      this.ships.forEach(ship => { ship.group.visible = [1, 2, 5, 8].includes(level); });
      this.distant.visible = ![4, 6, 7, 9, 10].includes(level);
      this.buoys.visible = [1, 2, 5, 6, 8].includes(level);
    }

    buildDistantScenery(scene) {
      const sun = PB.mesh(new THREE.CircleGeometry(5, 32), 0xffd780, { emissive: 0xffc45e, emissiveIntensity: 0.8 });
      sun.position.set(-24, 19, -52);
      sun.castShadow = false;
      scene.add(sun);
      for (let c = 0; c < 5; c++) {
        const cloud = new THREE.Group();
        cloud.position.set(-28 + c * 14, 13 + (c % 2) * 3, -43 - (c % 3) * 4);
        for (let i = 0; i < 4; i++) {
          const puff = PB.sphere(1.8 + (i % 2) * 0.6, 0xf4e8cf, 1, { fog: true });
          puff.castShadow = false;
          puff.position.set(i * 1.5, Math.sin(i) * 0.6, 0);
          puff.scale.z = 0.55;
          cloud.add(puff);
        }
        scene.add(cloud);
      }
    }

    buildBoundaryBuoys(scene) {
      [-1, 1].forEach(side => {
        for (let i = 0; i < 9; i++) {
          const buoy = new THREE.Group();
          buoy.position.set(side * 12.15, -0.15, -11.5 + i * 2.8);
          const body = PB.cylinder(0.16, 0.22, 0.55, i % 2 ? 0xe1b34d : 0xb84b36, 7);
          body.rotation.z = side * 0.25;
          buoy.add(body);
          scene.add(buoy);
        }
      });
    }

    update(dt, time) {
      this.ocean.update(time, dt);
      if (this.island.group.visible) this.island.update(dt, time);
      if (this.whale.group.visible) this.whale.update(dt, time);
      this.ships.forEach(ship => { if (ship.group.visible) ship.update(dt, time); });
    }
  }

  PB.Environment = Environment;
}());
