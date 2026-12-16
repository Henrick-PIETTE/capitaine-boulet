/* Entités procédurales du jeu : aucune texture ni aucun modèle externe. */
(function () {
  'use strict';
  const PB = window.PB;
  const C = PB.C;

  class Paddle {
    constructor(scene) {
      this.scene = scene;
      this.group = new THREE.Group();
      this.group.position.set(0, 0.18, C.PADDLE_Z);
      this.x = 0;
      this.z = C.PADDLE_Z;
      this.baseWidth = 3.8;
      this.width = this.baseWidth;
      this.targetScale = 1;
      this.cannonsEnabled = false;
      this.recoil = 0;

      const logColors = [0x8a4f2b, 0x9f6034, 0x784125];
      for (let i = 0; i < 8; i++) {
        const log = PB.cylinder(0.25, 0.28, 2.35, logColors[i % 3], 8);
        log.rotation.x = Math.PI / 2;
        log.position.set((i - 3.5) * 0.47, 0, 0);
        this.group.add(log);
      }
      [-0.72, 0.72].forEach(z => {
        const beam = PB.box(4.05, 0.18, 0.24, 0x4c291b);
        beam.position.set(0, 0.25, z);
        this.group.add(beam);
      });
      // Cordages et petites bitts d'amarrage.
      [-1.72, 1.72].forEach(x => {
        [-0.72, 0.72].forEach(z => {
          const post = PB.cylinder(0.09, 0.11, 0.65, 0x3b2418, 7);
          post.position.set(x, 0.47, z);
          this.group.add(post);
        });
      });
      const mast = PB.cylinder(0.055, 0.075, 2.25, 0x4b2b1b, 7);
      mast.position.set(-1.45, 1.25, 0.55);
      this.group.add(mast);
      this.flag = PB.mesh(new THREE.PlaneGeometry(0.95, 0.58, 3, 1), 0x27211e, { side: THREE.DoubleSide });
      this.flag.position.set(-0.96, 2.05, 0.55);
      this.group.add(this.flag);
      const skull = PB.sphere(0.11, 0xeee1bd, 1);
      skull.scale.set(1, 0.8, 0.25);
      skull.position.set(-0.95, 2.06, 0.56);
      this.group.add(skull);

      this.cannonGroup = new THREE.Group();
      [-1.38, 1.38].forEach(x => {
        const carriage = PB.box(0.58, 0.22, 0.78, 0x542c1b);
        carriage.position.set(x, 0.42, -0.25);
        this.cannonGroup.add(carriage);
        const barrel = PB.cylinder(0.16, 0.25, 1.05, 0x252b2d, 10, { metalness: 0.7, roughness: 0.35 });
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(x, 0.7, -0.48);
        this.cannonGroup.add(barrel);
        const rim = PB.mesh(new THREE.TorusGeometry(0.17, 0.045, 6, 12), 0x171c1e, { metalness: 0.8 });
        rim.position.set(x, 0.7, -1.01);
        this.cannonGroup.add(rim);
      });
      this.cannonGroup.visible = false;
      this.group.add(this.cannonGroup);
      scene.add(this.group);
    }

    setWide(active) { this.targetScale = active ? 1.55 : 1; }
    setCannons(active) { this.cannonsEnabled = active; this.cannonGroup.visible = active; }

    update(dt, time) {
      this.width = PB.damp(this.width, this.baseWidth * this.targetScale, 8, dt);
      this.group.scale.x = this.width / this.baseWidth;
      this.x = PB.clamp(this.x, C.LEFT + this.width / 2, C.RIGHT - this.width / 2);
      this.recoil = Math.max(0, this.recoil - dt * 5);
      this.group.position.set(this.x, 0.18 + Math.sin(time * 2.1) * 0.055, this.z + this.recoil * 0.14);
      this.group.rotation.z = Math.sin(time * 1.65) * 0.018;
      this.flag.rotation.y = Math.sin(time * 4.2) * 0.16;
    }

    fireRecoil() { this.recoil = 1; }
  }

  class Ball {
    constructor(scene, x, z, attached) {
      this.group = new THREE.Group();
      const core = PB.sphere(C.BALL_RADIUS, 0x171b1c, 2, { metalness: 0.68, roughness: 0.3 });
      this.group.add(core);
      const band = PB.mesh(new THREE.TorusGeometry(C.BALL_RADIUS * 0.82, 0.025, 5, 16), 0x343b3c, { metalness: 0.8 });
      band.rotation.x = Math.PI / 2;
      this.group.add(band);
      this.fireHalo = PB.mesh(new THREE.IcosahedronGeometry(C.BALL_RADIUS * 1.42, 1), 0xff6a16, {
        transparent: true, opacity: 0.28, emissive: 0xff3500, emissiveIntensity: 1.5, depthWrite: false
      });
      this.fireHalo.visible = false;
      this.group.add(this.fireHalo);
      this.group.position.set(x, C.BALL_Y, z);
      scene.add(this.group);
      this.velocity = new THREE.Vector3();
      this.attached = !!attached;
      this.attachOffset = x;
      this.alive = true;
      this.fire = false;
      this.smokeTimer = 0;
      this.waveCooldown = 0;
      this.aimAngle = 0;
    }

    get x() { return this.group.position.x; }
    get z() { return this.group.position.z; }
    set x(value) { this.group.position.x = value; }
    set z(value) { this.group.position.z = value; }
    get speed() { return Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2); }

    launch(angle, speed) {
      const velocity = speed || 11.2;
      this.attached = false;
      this.velocity.set(Math.sin(angle) * velocity, 0, -Math.cos(angle) * velocity);
    }

    setFire(active) {
      this.fire = active;
      this.fireHalo.visible = active;
    }

    limitSpeed(min, max) {
      const speed = this.speed;
      if (speed < 0.001) return this.launch(PB.rand(-0.2, 0.2), min);
      const target = PB.clamp(speed, min, max);
      this.velocity.multiplyScalar(target / speed);
    }

    updateVisual(dt, time) {
      this.group.rotation.x += this.velocity.z * dt * 0.6;
      this.group.rotation.z -= this.velocity.x * dt * 0.6;
      if (this.fire) {
        this.fireHalo.scale.setScalar(1 + Math.sin(time * 22) * 0.12);
        this.fireHalo.rotation.y += dt * 5;
      }
      this.waveCooldown = Math.max(0, this.waveCooldown - dt);
    }
  }

  const BRICK_DATA = {
    wood: { hp: 1, score: 100, name: 'Caisse' },
    rum: { hp: 2, score: 220, name: 'Tonneau' },
    explosive: { hp: 1, score: 180, name: 'Poudre' },
    treasure: { hp: 3, score: 450, name: 'Coffre' }
  };

  class Brick {
    constructor(scene, type, x, z, style, scaleX) {
      this.type = type;
      this.hp = BRICK_DATA[type].hp;
      this.maxHp = this.hp;
      this.score = BRICK_DATA[type].score;
      this.x = x;
      this.z = z;
      this.baseScaleX = scaleX || 1;
      this.halfW = 1.01 * this.baseScaleX;
      this.halfD = 0.57;
      this.alive = true;
      this.flash = 0;
      this.group = new THREE.Group();
      this.group.position.set(x, 0.58, z);
      this.group.scale.x = this.baseScaleX;
      this.bodyMaterials = [];

      if (style === 'accordion') this.buildAccordionKey();
      else if (style === 'underwear') this.buildUnderwear();
      else if (style === 'jelly') this.buildJellyBrick();
      else if (style === 'coral') this.buildCoralBrick();
      else {
        if (type === 'wood') this.buildCrate();
        else if (type === 'rum' || type === 'explosive') this.buildBarrel(type === 'explosive');
        else this.buildChest();
        if (style === 'royal') this.addRoyalTrim();
        if (style === 'beach') this.addBeachTrim();
        if (style === 'dock' || style === 'navy' || style === 'wreck') this.addNauticalTrim(style);
      }
      scene.add(this.group);
    }

    register(mesh) {
      this.bodyMaterials.push(mesh.material);
      return mesh;
    }

    buildCrate() {
      const body = this.register(PB.box(1.93, 0.92, 1.05, 0x9b5c2f));
      this.group.add(body);
      const slatColor = 0x5d321e;
      [-0.79, 0.79].forEach(x => {
        const slat = PB.box(0.13, 1.02, 1.12, slatColor);
        slat.position.x = x;
        this.group.add(slat);
      });
      [-0.4, 0.4].forEach(y => {
        const slat = PB.box(2.02, 0.1, 1.12, 0xc07a3d);
        slat.position.y = y;
        this.group.add(slat);
      });
      const diagonal = PB.box(0.12, 1.65, 0.06, 0x6b3820);
      diagonal.rotation.z = Math.PI / 2.8;
      diagonal.position.z = 0.56;
      this.group.add(diagonal);
    }

    buildBarrel(explosive) {
      const color = explosive ? 0xa92f24 : 0x82502e;
      const body = this.register(PB.cylinder(0.67, 0.67, 1.03, color, 10));
      body.scale.set(1.35, 1, 0.77);
      this.group.add(body);
      [-0.37, 0.37].forEach(y => {
        const hoop = PB.mesh(new THREE.TorusGeometry(0.69, 0.055, 5, 10), 0x353536, { metalness: 0.72, roughness: 0.35 });
        hoop.rotation.x = Math.PI / 2;
        hoop.scale.x = 1.35;
        hoop.scale.y = 0.77;
        hoop.position.y = y;
        this.group.add(hoop);
      });
      const top = PB.cylinder(0.54, 0.54, 0.035, explosive ? 0xc9472f : 0xa66d3c, 10);
      top.scale.set(1.35, 1, 0.77);
      top.position.y = 0.53;
      this.group.add(top);
      if (explosive) {
        const fuse = PB.rodBetween(new THREE.Vector3(0.25, 0.5, 0), new THREE.Vector3(0.45, 0.95, 0), 0.035, 0x34251a);
        this.group.add(fuse);
        const spark = PB.sphere(0.09, 0xffb229, 0, { emissive: 0xff6a00, emissiveIntensity: 2 });
        spark.position.set(0.45, 0.95, 0);
        this.group.add(spark);
        this.spark = spark;
      }
    }

    buildChest() {
      const body = this.register(PB.box(1.9, 0.68, 1.04, 0x71401f));
      body.position.y = -0.12;
      this.group.add(body);
      const lid = this.register(PB.box(1.93, 0.38, 1.06, 0x8f5527));
      lid.position.y = 0.4;
      lid.rotation.x = -0.08;
      this.group.add(lid);
      [-0.68, 0.68].forEach(x => {
        const band = PB.box(0.15, 1.03, 1.11, 0xd6a52e, { metalness: 0.65, roughness: 0.35 });
        band.position.y = 0.04;
        band.position.x = x;
        this.group.add(band);
      });
      const lock = PB.box(0.28, 0.33, 0.12, 0xf1c34c, { metalness: 0.75 });
      lock.position.set(0, 0.1, 0.59);
      this.group.add(lock);
    }

    buildAccordionKey() {
      const colors = { wood: 0xf3e8cc, rum: 0x252b32, explosive: 0xb7382d, treasure: 0xe4b841 };
      const body = this.register(PB.box(1.94, 0.58, 1.08, colors[this.type], {
        roughness: 0.28,
        metalness: this.type === 'treasure' ? 0.55 : 0.05
      }));
      body.position.y = 0.08;
      this.group.add(body);
      const front = PB.box(1.96, 0.16, 0.12, this.type === 'rum' ? 0x11161b : 0xc7b995);
      front.position.set(0, -0.12, 0.56);
      this.group.add(front);
      const marker = PB.box(0.34, 0.06, 0.16, this.type === 'explosive' ? 0xffb13b : 0x9c3b2e, {
        emissive: this.type === 'explosive' ? 0xff4b12 : 0x000000,
        emissiveIntensity: 0.8
      });
      marker.position.set(0, 0.39, 0.25);
      this.group.add(marker);
    }

    buildUnderwear() {
      const shape = new THREE.Shape();
      shape.moveTo(-0.92, 0.42);
      shape.lineTo(0.92, 0.42);
      shape.lineTo(0.73, -0.12);
      shape.lineTo(0.42, -0.53);
      shape.lineTo(0.15, -0.48);
      shape.lineTo(0, -0.19);
      shape.lineTo(-0.15, -0.48);
      shape.lineTo(-0.42, -0.53);
      shape.lineTo(-0.73, -0.12);
      shape.closePath();
      const colors = { wood: 0xe5d8b7, rum: 0x507b91, explosive: 0xb84034, treasure: 0xd6a83c };
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 1 });
      geometry.center();
      const cloth = this.register(PB.mesh(geometry, colors[this.type], { roughness: 0.95 }));
      cloth.rotation.x = -0.12;
      this.group.add(cloth);
      const waistband = PB.box(1.83, 0.17, 0.34, this.type === 'treasure' ? 0xffd35b : 0x493126);
      waistband.position.y = 0.39;
      this.group.add(waistband);
      [-0.56, 0.56].forEach(x => {
        const pin = PB.box(0.12, 0.38, 0.16, 0xb9894e);
        pin.position.set(x, 0.63, 0);
        pin.rotation.z = x * 0.06;
        this.group.add(pin);
      });
      const skull = PB.sphere(0.15, 0xf4e8ca, 1);
      skull.scale.z = 0.3;
      skull.position.set(0, 0.06, 0.2);
      this.group.add(skull);
      [-1, 1].forEach(side => {
        const bone = PB.box(0.42, 0.055, 0.05, 0xf4e8ca);
        bone.position.set(0, -0.12, 0.2);
        bone.rotation.z = side * 0.55;
        this.group.add(bone);
      });
    }

    buildJellyBrick() {
      const colors = { wood: 0x76d5d1, rum: 0x9b76d3, explosive: 0xef6b79, treasure: 0xf1c95d };
      const color = colors[this.type];
      const bell = this.register(PB.sphere(0.78, color, 1, {
        transparent: true, opacity: 0.88, emissive: color, emissiveIntensity: 0.28, roughness: 0.25
      }));
      bell.scale.set(1.15, 0.62, 0.72);
      bell.position.y = 0.25;
      this.group.add(bell);
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.31;
        const tentacle = PB.cylinder(0.035, 0.055, 0.65 + (i % 2) * 0.2, color, 5, { emissive: color, emissiveIntensity: 0.25 });
        tentacle.position.set(x, -0.38, 0);
        tentacle.rotation.z = (i - 2) * 0.09;
        this.group.add(tentacle);
      }
      const rim = PB.mesh(new THREE.TorusGeometry(0.75, 0.055, 5, 16), 0xd5fff4, { emissive: color, emissiveIntensity: 0.45 });
      rim.rotation.x = Math.PI / 2;
      rim.scale.y = 0.66;
      this.group.add(rim);
    }

    buildCoralBrick() {
      const colors = { wood: 0xe27b68, rum: 0x9b68b5, explosive: 0xe94e45, treasure: 0xe7bd4e };
      const body = this.register(PB.mesh(new THREE.DodecahedronGeometry(0.76, 0), 0x726d70));
      body.scale.set(1.25, 0.55, 0.72);
      body.position.y = -0.22;
      this.group.add(body);
      for (let i = 0; i < 4; i++) {
        const branch = PB.cylinder(0.09, 0.16, 0.72 + i * 0.09, colors[this.type], 6);
        branch.position.set((i - 1.5) * 0.38, 0.18 + i * 0.03, 0);
        branch.rotation.z = (i - 1.5) * -0.15;
        this.group.add(branch);
        const tip = PB.sphere(0.14, colors[this.type], 0);
        tip.position.set(branch.position.x + (i - 1.5) * 0.08, 0.57 + i * 0.07, 0);
        this.group.add(tip);
      }
      const pearl = PB.sphere(0.17, this.type === 'treasure' ? 0xffe98f : 0xe8f9e9, 2, { metalness: 0.25, roughness: 0.15 });
      pearl.position.set(0, 0.1, 0.55);
      this.group.add(pearl);
    }

    addRoyalTrim() {
      [-0.55, 0, 0.55].forEach((x, index) => {
        const coin = PB.cylinder(0.2, 0.2, 0.07, 0xf4c64f, 12, { metalness: 0.75, roughness: 0.22 });
        coin.position.set(x, 0.63 + index * 0.03, 0.1);
        this.group.add(coin);
      });
      const jewel = PB.mesh(new THREE.OctahedronGeometry(0.17, 0), this.type === 'explosive' ? 0xff493d : 0x55d9d0, { emissive: 0x165b62, emissiveIntensity: 0.45 });
      jewel.position.set(0, 0.73, 0.45);
      this.group.add(jewel);
    }

    addBeachTrim() {
      const ball = PB.sphere(0.25, this.type === 'explosive' ? 0xf0493f : 0x4eaac4, 1);
      ball.position.set(0.5, 0.58, 0.2);
      this.group.add(ball);
      const stripe = PB.box(0.32, 0.05, 1.13, 0xf2d665);
      stripe.position.set(-0.45, 0.49, 0);
      this.group.add(stripe);
    }

    addNauticalTrim(style) {
      const color = style === 'wreck' ? 0x333e42 : style === 'navy' ? 0x9f3030 : 0xd1b066;
      const rope = PB.mesh(new THREE.TorusGeometry(0.55, 0.045, 5, 14), color);
      rope.rotation.x = Math.PI / 2;
      rope.scale.set(1.25, 0.7, 1);
      rope.position.y = 0.57;
      this.group.add(rope);
      if (style === 'navy') {
        const flag = PB.box(0.5, 0.32, 0.045, 0xb73530);
        flag.position.set(0.45, 0.83, 0);
        this.group.add(flag);
      }
    }

    hit(damage) {
      if (!this.alive) return false;
      this.hp -= damage || 1;
      this.flash = 0.14;
      if (this.hp <= 0) {
        this.alive = false;
        this.group.visible = false;
        return true;
      }
      this.bodyMaterials.forEach(material => {
        material.color.offsetHSL(0, -0.05, -0.09);
        material.emissive.setHex(0x401800);
      });
      this.group.scale.set(this.baseScaleX * 1.08, 0.82, 1.08);
      return false;
    }

    update(dt, time) {
      if (!this.alive) return;
      this.flash = Math.max(0, this.flash - dt);
      if (!this.flash) this.bodyMaterials.forEach(material => material.emissive.setHex(0x000000));
      this.group.scale.x = PB.damp(this.group.scale.x, this.baseScaleX, 15, dt);
      this.group.scale.y = PB.damp(this.group.scale.y, 1, 15, dt);
      this.group.scale.z = PB.damp(this.group.scale.z, 1, 15, dt);
      if (this.spark) this.spark.scale.setScalar(0.75 + Math.sin(time * 19 + this.x) * 0.3);
    }
  }

  PB.POWERUPS = Object.freeze({
    cannons: { name: 'CANONS LATÉRAUX', short: 'Canons', color: '#ef5350', hex: 0xef5350, duration: 14 },
    wide: { name: 'RALLONGE PONTON', short: 'Ponton large', color: '#62d97b', hex: 0x62d97b, duration: 15 },
    fire: { name: 'BOULET ENFLAMMÉ', short: 'Boulet de feu', color: '#ff922e', hex: 0xff922e, duration: 8 },
    multi: { name: 'MULTI-BOULETS', short: 'Multi-boulets', color: '#4aa8ff', hex: 0x4aa8ff, duration: 0 },
    magnet: { name: 'ANCRE AIMANTÉE', short: 'Ancre aimantée', color: '#bd78ed', hex: 0xbd78ed, duration: 12 },
    gold: { name: 'DOUBLON D’OR +500', short: 'Doublon', color: '#ffd84a', hex: 0xffd84a, duration: 0 },
    rum: { name: 'RHUM MAUDIT — CONTRÔLES INVERSÉS', short: 'Rhum maudit', color: '#b8a0c8', hex: 0x49364f, duration: 6 }
  });

  class PowerUp {
    constructor(scene, type, x, z) {
      this.type = type;
      this.x = x;
      this.z = z;
      this.alive = true;
      this.group = new THREE.Group();
      this.group.position.set(x, 1, z);
      const data = PB.POWERUPS[type];
      const halo = PB.mesh(new THREE.TorusGeometry(0.52, 0.055, 6, 20), data.hex, { emissive: data.hex, emissiveIntensity: 0.55 });
      halo.rotation.x = Math.PI / 2;
      this.group.add(halo);
      this.buildModel(type, data.hex);
      scene.add(this.group);
    }

    buildModel(type, color) {
      if (type === 'gold') {
        const coin = PB.cylinder(0.34, 0.34, 0.1, color, 16, { metalness: 0.75, roughness: 0.25 });
        coin.rotation.z = Math.PI / 2;
        this.group.add(coin);
        const mark = PB.mesh(new THREE.TorusGeometry(0.2, 0.035, 5, 12), 0xfff0a0);
        mark.rotation.y = Math.PI / 2;
        this.group.add(mark);
      } else if (type === 'multi') {
        [-0.25, 0, 0.25].forEach((x, i) => {
          const ball = PB.sphere(0.18, color, 1, { emissive: color, emissiveIntensity: 0.35 });
          ball.position.set(x, i === 1 ? 0.25 : -0.05, 0);
          this.group.add(ball);
        });
      } else if (type === 'magnet') {
        const anchor = new THREE.Group();
        const stem = PB.cylinder(0.055, 0.055, 0.62, color, 7);
        anchor.add(stem);
        const cross = PB.box(0.55, 0.08, 0.08, color);
        cross.position.y = -0.16;
        anchor.add(cross);
        const ring = PB.mesh(new THREE.TorusGeometry(0.14, 0.045, 6, 12), color);
        ring.position.y = 0.37;
        anchor.add(ring);
        [-1, 1].forEach(side => {
          const tip = PB.mesh(new THREE.ConeGeometry(0.13, 0.3, 5), color);
          tip.position.set(side * 0.3, -0.04, 0);
          tip.rotation.z = side * 0.8;
          anchor.add(tip);
        });
        anchor.rotation.z = 0.25;
        this.group.add(anchor);
      } else if (type === 'wide') {
        const arrow = PB.box(0.72, 0.15, 0.18, color);
        this.group.add(arrow);
        [-1, 1].forEach(side => {
          const tip = PB.mesh(new THREE.ConeGeometry(0.23, 0.36, 4), color);
          tip.rotation.z = side * -Math.PI / 2;
          tip.position.x = side * 0.48;
          this.group.add(tip);
        });
      } else if (type === 'cannons') {
        const cannon = PB.cylinder(0.13, 0.21, 0.72, 0x33393b, 9, { metalness: 0.7 });
        cannon.rotation.x = Math.PI / 2;
        this.group.add(cannon);
        const base = PB.box(0.55, 0.17, 0.42, color);
        base.position.y = -0.24;
        this.group.add(base);
      } else if (type === 'fire') {
        const flame = PB.mesh(new THREE.ConeGeometry(0.32, 0.75, 7), color, { emissive: 0xff4500, emissiveIntensity: 1.2 });
        flame.position.y = 0.1;
        this.group.add(flame);
        const core = PB.sphere(0.2, 0xffe16a, 1, { emissive: 0xffa000, emissiveIntensity: 1 });
        core.position.y = -0.17;
        this.group.add(core);
      } else {
        const bottle = PB.cylinder(0.18, 0.27, 0.55, 0x3e293f, 8);
        this.group.add(bottle);
        const neck = PB.cylinder(0.09, 0.12, 0.3, 0x57405b, 8);
        neck.position.y = 0.4;
        this.group.add(neck);
        const skull = PB.sphere(0.12, 0xe4d9c2, 1);
        skull.position.set(0, 0, 0.25);
        this.group.add(skull);
      }
    }

    update(dt, time) {
      this.z += 3.15 * dt;
      this.group.position.set(this.x, 0.95 + Math.sin(time * 4 + this.x) * 0.16, this.z);
      this.group.rotation.y += dt * 2.4;
      this.group.rotation.z = Math.sin(time * 2.7) * 0.15;
      if (this.z > C.BOTTOM + 1) this.alive = false;
    }
  }

  class Rock {
    constructor(scene, x, z, scale, style) {
      this.x = x;
      this.z = z;
      this.radius = 0.78 * (scale || 1);
      this.hp = 2;
      this.alive = true;
      this.group = new THREE.Group();
      this.group.position.set(x, 0.2, z);
      const colors = { stone: 0x6b7772, sand: 0xd9b568, coral: 0x735d83, gold: 0xd5a638, wreck: 0x4b5658, dock: 0x55402c };
      const rock = PB.mesh(new THREE.DodecahedronGeometry(this.radius, 0), colors[style] || colors.stone, style === 'gold' ? { metalness: 0.65, roughness: 0.3 } : {});
      rock.scale.set(1, style === 'dock' ? 0.5 : 0.85, 0.9);
      rock.rotation.set(PB.rand(0, 1), PB.rand(0, 2), PB.rand(0, 1));
      this.group.add(rock);
      if (style === 'sand') {
        for (let i = 0; i < 3; i++) {
          const tower = PB.cylinder(0.22, 0.28, 0.75 + i * 0.12, 0xe2c17b, 8);
          tower.position.set((i - 1) * 0.42, 0.55, 0);
          this.group.add(tower);
          const roof = PB.mesh(new THREE.ConeGeometry(0.34, 0.35, 8), 0xc89b56);
          roof.position.set((i - 1) * 0.42, 1.05 + i * 0.06, 0);
          this.group.add(roof);
        }
      } else if (style === 'coral') {
        [-1, 0, 1].forEach((side, index) => {
          const branch = PB.cylinder(0.08, 0.15, 0.9 + index * 0.15, index % 2 ? 0xf07780 : 0xb674ce, 6);
          branch.position.set(side * 0.35, 0.65, 0);
          branch.rotation.z = side * -0.3;
          this.group.add(branch);
        });
      } else if (style === 'dock') {
        const bollard = PB.cylinder(0.28, 0.35, 1.1, 0x3b332b, 8);
        bollard.position.y = 0.65;
        this.group.add(bollard);
        const top = PB.box(1.1, 0.2, 0.25, 0x342a24);
        top.position.y = 1.15;
        this.group.add(top);
      } else {
        const moss = PB.mesh(new THREE.DodecahedronGeometry(this.radius * 0.55, 0), style === 'gold' ? 0xffd965 : style === 'wreck' ? 0x784b35 : 0x5c8461, style === 'gold' ? { metalness: 0.7 } : {});
        moss.scale.set(1, 0.25, 0.8);
        moss.position.set(-0.12, this.radius * 0.6, 0);
        this.group.add(moss);
      }
      if (style !== 'dock' && style !== 'sand' && style !== 'gold') {
        const foam = new THREE.Mesh(new THREE.TorusGeometry(this.radius * 1.12, 0.045, 4, 24), new THREE.MeshBasicMaterial({ color: 0xc8fff4, transparent: true, opacity: 0.38, depthWrite: false }));
        foam.rotation.x = Math.PI / 2;
        foam.position.y = -0.37;
        foam.scale.y = 0.82;
        this.group.add(foam);
      }
      scene.add(this.group);
    }
    hit() {
      this.hp--;
      this.group.scale.set(1.12, 0.75, 1.12);
      if (this.hp <= 0) { this.alive = false; this.group.visible = false; }
      return !this.alive;
    }
    update(dt) {
      this.group.scale.x = PB.damp(this.group.scale.x, 1, 9, dt);
      this.group.scale.y = PB.damp(this.group.scale.y, 1, 9, dt);
      this.group.scale.z = PB.damp(this.group.scale.z, 1, 9, dt);
    }
  }

  class FishingNet {
    constructor(scene, x, z, width) {
      this.x = x;
      this.z = z;
      this.width = width;
      this.hp = 2;
      this.alive = true;
      this.group = new THREE.Group();
      this.group.position.set(x, 0, z);
      [-width / 2, width / 2].forEach(px => {
        const post = PB.cylinder(0.1, 0.14, 2.65, 0x5f3a22, 7);
        post.position.set(px, 0.8, 0);
        post.rotation.z = px * 0.018;
        this.group.add(post);
      });
      const points = [];
      const columns = 10;
      const rows = 5;
      for (let i = 0; i <= columns; i++) {
        const px = -width / 2 + width * i / columns;
        points.push(px, 0.1, 0, px, 1.75 - 0.15 * Math.cos(px), 0);
      }
      for (let j = 0; j <= rows; j++) {
        const py = 0.1 + 1.65 * j / rows;
        points.push(-width / 2, py, 0, width / 2, py - 0.12, 0);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
      this.web = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: 0xc5b586, transparent: true, opacity: 0.8 }));
      this.group.add(this.web);
      scene.add(this.group);
    }
    hit() {
      this.hp--;
      if (this.hp <= 0) {
        this.alive = false;
        this.web.visible = false;
      } else {
        this.web.material.opacity = 0.48;
        this.web.rotation.z = 0.08;
      }
      return !this.alive;
    }
  }

  class Seagull {
    constructor(scene, direction, z) {
      this.direction = direction;
      this.z = z;
      this.alive = true;
      this.dropTimer = PB.rand(1.8, 3.2);
      this.group = new THREE.Group();
      this.group.position.set(direction > 0 ? -17 : 17, PB.rand(5.6, 7.4), z);
      this.group.rotation.y = direction > 0 ? 0 : Math.PI;
      const body = PB.sphere(0.48, 0xf3f0dc, 1);
      body.scale.set(1.25, 0.68, 0.66);
      this.group.add(body);
      const head = PB.sphere(0.29, 0xffffff, 1);
      head.position.set(0.5, 0.25, 0);
      this.group.add(head);
      const beak = PB.mesh(new THREE.ConeGeometry(0.12, 0.38, 5), 0xe9a72e);
      beak.rotation.z = -Math.PI / 2;
      beak.position.set(0.82, 0.22, 0);
      this.group.add(beak);
      const eye = PB.sphere(0.045, 0x161b1c, 0);
      eye.position.set(0.62, 0.34, 0.22);
      this.group.add(eye);
      this.wings = [];
      [-1, 1].forEach(side => {
        const pivot = new THREE.Group();
        pivot.position.set(0, 0.12, side * 0.24);
        const wing = PB.box(0.62, 0.1, 1.25, 0xdde2df);
        wing.position.z = side * 0.57;
        wing.rotation.y = side * 0.15;
        pivot.add(wing);
        const tip = PB.box(0.45, 0.08, 0.4, 0x454d50);
        tip.position.set(-0.08, 0, side * 1.16);
        pivot.add(tip);
        this.wings.push({ pivot, side });
        this.group.add(pivot);
      });
      scene.add(this.group);
    }

    update(dt, time, dropCallback) {
      this.group.position.x += this.direction * 4.4 * dt;
      this.group.position.y += Math.sin(time * 2.2 + this.z) * dt * 0.22;
      this.group.position.z = this.z + Math.sin(time * 0.65) * 0.65;
      this.wings.forEach(wing => { wing.pivot.rotation.x = wing.side * (0.25 + Math.sin(time * 10) * 0.65); });
      this.dropTimer -= dt;
      if (this.dropTimer <= 0 && Math.abs(this.group.position.x) < 9.5) {
        dropCallback(this);
        this.dropTimer = PB.rand(3.2, 4.5);
      }
      if (Math.abs(this.group.position.x) > 18) this.alive = false;
    }
  }

  class Fish {
    constructor(scene, x, y, z) {
      this.x = x;
      this.y = y;
      this.z = z;
      this.vy = -1;
      this.alive = true;
      this.group = new THREE.Group();
      const body = PB.sphere(0.36, 0x82b9b7, 1, { metalness: 0.25 });
      body.scale.set(0.65, 1.25, 0.55);
      this.group.add(body);
      const tail = PB.mesh(new THREE.ConeGeometry(0.25, 0.4, 3), 0xe28a51);
      tail.position.y = 0.52;
      this.group.add(tail);
      const eye = PB.sphere(0.045, 0x11191c, 0);
      eye.position.set(0.18, -0.25, 0.12);
      this.group.add(eye);
      this.group.position.set(x, y, z);
      scene.add(this.group);
    }
    update(dt) {
      this.vy -= 9.2 * dt;
      this.y += this.vy * dt;
      this.group.position.set(this.x, this.y, this.z);
      this.group.rotation.y += dt * 6;
      if (this.y < -0.4) this.alive = false;
    }
  }

  class Bullet {
    constructor(scene, x, z) {
      this.x = x;
      this.z = z;
      this.alive = true;
      this.group = PB.sphere(0.14, 0xffc15a, 1, { emissive: 0xff6b19, emissiveIntensity: 1.5 });
      this.group.position.set(x, 0.85, z);
      scene.add(this.group);
    }
    update(dt) {
      this.z -= 22 * dt;
      this.group.position.z = this.z;
      if (this.z < C.TOP - 2) this.alive = false;
    }
  }

  class EnemyShot {
    constructor(scene, side, z) {
      this.x = side * 13.1;
      this.z = z;
      this.vx = -side * PB.rand(7, 8.4);
      this.alive = true;
      this.smokeTimer = 0;
      this.group = PB.sphere(0.31, 0x292526, 1, { metalness: 0.6 });
      const fuse = PB.sphere(0.085, 0xff5326, 0, { emissive: 0xff2800, emissiveIntensity: 2 });
      fuse.position.y = 0.3;
      this.group.add(fuse);
      this.group.position.set(this.x, 0.63, z);
      scene.add(this.group);
    }
    update(dt) {
      this.x += this.vx * dt;
      this.group.position.x = this.x;
      this.group.rotation.z += this.vx * dt;
      if (Math.abs(this.x) > 14) this.alive = false;
    }
  }

  class Coconut {
    constructor(scene, start, target) {
      this.start = start.clone();
      this.target = target.clone();
      this.time = 0;
      this.duration = PB.rand(2.6, 3.4);
      this.alive = true;
      this.landed = false;
      this.group = PB.sphere(0.32, 0x654127, 1);
      const husk = PB.mesh(new THREE.TorusGeometry(0.24, 0.035, 4, 8), 0x947044);
      husk.rotation.x = Math.PI / 2;
      this.group.add(husk);
      this.group.position.copy(start);
      scene.add(this.group);
    }
    update(dt) {
      this.time += dt;
      const t = Math.min(1, this.time / this.duration);
      this.group.position.lerpVectors(this.start, this.target, t);
      this.group.position.y = PB.lerp(this.start.y, this.target.y, t) + Math.sin(t * Math.PI) * 8;
      this.group.rotation.x += dt * 6;
      this.group.rotation.z += dt * 4;
      if (t >= 1) { this.alive = false; this.landed = true; }
    }
  }

  Object.assign(PB, { Paddle, Ball, Brick, BRICK_DATA, PowerUp, Rock, FishingNet, Seagull, Fish, Bullet, EnemyShot, Coconut });
}());
