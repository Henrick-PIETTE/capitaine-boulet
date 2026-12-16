/* Boucle principale, physique à pas fixe, règles, niveaux et HUD. */
(function () {
  'use strict';
  const PB = window.PB;
  const C = PB.C;

  class Game {
    constructor(canvas, audio) {
      this.canvas = canvas;
      this.audio = audio;
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x91cfd0);
      this.scene.fog = new THREE.Fog(0x91cfd0, 48, 105);
      this.camera = new THREE.PerspectiveCamera(43, 16 / 9, 0.1, 180);
      this.cameraBase = new THREE.Vector3(0, 18.8, 24.5);
      this.cameraTarget = new THREE.Vector3(0, 0, -2.5);
      this.camera.position.copy(this.cameraBase);

      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(C.WIDTH, C.HEIGHT, false);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputEncoding = THREE.sRGBEncoding;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.92;

      this.buildLights();
      this.particles = new PB.ParticleSystem(this.scene);
      this.paddle = new PB.Paddle(this.scene);
      this.environment = new PB.Environment(this.scene, {
        coconut: (start, target) => this.spawnCoconut(start, target),
        spout: origin => this.whaleSpout(origin),
        cannon: (side, z) => this.enemyFire(side, z)
      });
      this.themes = new PB.ThemeManager(this.scene, this.environment, this.particles);

      this.balls = [];
      this.bricks = [];
      this.powerups = [];
      this.rocks = [];
      this.nets = [];
      this.gulls = [];
      this.fishes = [];
      this.bullets = [];
      this.enemyShots = [];
      this.coconuts = [];
      this.waves = [];
      this.input = { keys: Object.create(null), pointerActive: false, pointerWorldX: 0, space: false };
      this.raycaster = new THREE.Raycaster();
      this.pointer = new THREE.Vector2();
      this.waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

      this.state = 'menu';
      this.score = 0;
      this.lives = 3;
      this.level = 1;
      this.time = 0;
      this.accumulator = 0;
      this.lastFrame = performance.now();
      this.fixedStep = 1 / 120;
      this.active = {};
      this.resetPowerups();
      this.cannonCooldown = 0;
      this.gullTimer = 4;
      this.respawnTimer = 0;
      this.invulnerable = 0;
      this.levelEnding = false;
      this.shake = 0;
      this.combo = 0;
      this.comboTimer = 0;
      this.hudTimer = 0;
      this.toastTimeout = null;
      this.reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const aimGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -5)]);
      this.aimLine = new THREE.Line(aimGeometry, new THREE.LineDashedMaterial({ color: 0xffe09a, transparent: true, opacity: 0.65, dashSize: 0.28, gapSize: 0.2 }));
      this.aimLine.computeLineDistances();
      this.aimLine.visible = false;
      this.scene.add(this.aimLine);

      this.cacheDom();
      this.bindInput();
      this.setupLevel(1);
      this.state = 'menu';
      this.updateHud(true);
      this.loop = this.loop.bind(this);
      requestAnimationFrame(this.loop);
    }

    buildLights() {
      const hemisphere = new THREE.HemisphereLight(0xffe7b0, 0x1a6171, 0.68);
      this.hemisphere = hemisphere;
      this.scene.add(hemisphere);
      const sun = new THREE.DirectionalLight(0xffd39a, 0.9);
      this.sun = sun;
      sun.position.set(-13, 25, 14);
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -27;
      sun.shadow.camera.right = 27;
      sun.shadow.camera.top = 28;
      sun.shadow.camera.bottom = -25;
      sun.shadow.camera.near = 1;
      sun.shadow.camera.far = 75;
      sun.shadow.bias = -0.00035;
      sun.shadow.normalBias = 0.025;
      this.scene.add(sun);
      const fill = new THREE.DirectionalLight(0x79cddd, 0.22);
      this.fill = fill;
      fill.position.set(14, 8, -15);
      this.scene.add(fill);
    }

    cacheDom() {
      this.dom = {
        hud: document.getElementById('hud'),
        score: document.getElementById('score-value'),
        lives: document.getElementById('lives-value'),
        level: document.getElementById('level-value'),
        levelName: document.getElementById('level-name'),
        combo: document.getElementById('combo-value'),
        powers: document.getElementById('active-powerups'),
        toast: document.getElementById('toast'),
        overlay: document.getElementById('overlay'),
        eyebrow: document.getElementById('overlay-eyebrow'),
        title: document.getElementById('overlay-title'),
        emblem: document.getElementById('overlay-emblem'),
        text: document.getElementById('overlay-text'),
        tips: document.getElementById('menu-tips'),
        footnote: document.getElementById('overlay-footnote'),
        primary: document.getElementById('primary-button')
      };
      this.dom.primary.onclick = () => this.startGame();
    }

    bindInput() {
      const updatePointer = event => {
        const rect = this.canvas.getBoundingClientRect();
        this.pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hit = new THREE.Vector3();
        if (this.raycaster.ray.intersectPlane(this.waterPlane, hit)) {
          this.input.pointerWorldX = PB.clamp(hit.x, C.LEFT, C.RIGHT);
          this.input.pointerActive = true;
        }
      };
      this.canvas.addEventListener('pointermove', updatePointer);
      this.canvas.addEventListener('pointerdown', event => {
        updatePointer(event);
        if (this.state === 'playing') this.primaryAction();
      });
      this.canvas.addEventListener('contextmenu', event => event.preventDefault());

      window.addEventListener('keydown', event => {
        if (['ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
        this.input.keys[event.code] = true;
        if (event.code === 'Space') {
          this.input.space = true;
          if (!event.repeat) this.primaryAction();
        }
        if ((event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) this.togglePause();
      });
      window.addEventListener('keyup', event => {
        this.input.keys[event.code] = false;
        if (event.code === 'Space') this.input.space = false;
      });
      window.addEventListener('blur', () => {
        this.input.keys = Object.create(null);
        this.input.space = false;
        if (this.state === 'playing') this.togglePause();
      });
    }

    resetPowerups() {
      this.active = { cannons: 0, wide: 0, fire: 0, magnet: 0, rum: 0 };
      if (this.paddle) {
        this.paddle.setWide(false);
        this.paddle.setCannons(false);
      }
      if (this.balls) this.balls.forEach(ball => ball.setFire(false));
    }

    clearLevel() {
      const collections = [this.balls, this.bricks, this.powerups, this.rocks, this.nets, this.gulls, this.fishes, this.bullets, this.enemyShots, this.coconuts];
      collections.forEach(collection => {
        collection.forEach(entity => PB.disposeObject(entity.group));
        collection.length = 0;
      });
      this.waves.length = 0;
    }

    setupLevel(level) {
      this.clearLevel();
      this.level = level;
      this.levelEnding = false;
      this.resetPowerups();
      this.paddle.x = 0;
      this.paddle.group.visible = true;
      this.cannonCooldown = 0;
      this.gullTimer = PB.rand(3.5, 5.5);
      this.respawnTimer = 0;
      this.invulnerable = 0;
      this.combo = 0;

      this.themes.setLevel(level, this);
      const layout = PB.getLevelLayout(level);
      this.levelDefinition = layout.definition;
      layout.bricks.forEach(data => {
        this.bricks.push(new PB.Brick(this.scene, data.type, data.x, data.z, data.style, data.scaleX));
      });
      layout.definition.rocks.forEach(data => {
        this.rocks.push(new PB.Rock(this.scene, data[0], data[1], data[2], layout.definition.rockStyle));
      });
      if (layout.definition.nets) {
        this.nets.push(new PB.FishingNet(this.scene, -8.35, 6.25, 3.25));
        this.nets.push(new PB.FishingNet(this.scene, 8.35, 6.25, 3.25));
      }
      this.spawnBall(true);
      this.updateHud(true);
    }

    startGame() {
      this.audio.unlock();
      this.audio.click();
      this.score = 0;
      this.lives = 3;
      this.level = 1;
      this.setupLevel(1);
      this.state = 'playing';
      this.hideOverlay();
      this.dom.hud.classList.remove('hidden');
      this.toast('ZONE 1 — ' + PB.getLevelDefinition(1).name);
      this.updateHud(true);
    }

    continueLevel() {
      this.audio.click();
      this.level++;
      this.setupLevel(this.level);
      this.state = 'playing';
      this.hideOverlay();
      this.toast('ZONE ' + this.level + ' — ' + PB.getLevelDefinition(this.level).name);
    }

    togglePause() {
      if (this.state === 'playing') {
        this.state = 'paused';
        this.showOverlay({
          eyebrow: 'LE TEMPS S’EST ARRÊTÉ', title: 'PAUSE', emblem: '⚓',
          text: 'Le capitaine reprend son souffle. La partie vous attend.',
          button: 'REPRENDRE LA MANOEUVRE', footnote: 'Raccourci : P ou Échap',
          action: () => this.togglePause()
        });
      } else if (this.state === 'paused') {
        this.state = 'playing';
        this.hideOverlay();
        this.audio.click();
      }
    }

    showOverlay(options) {
      this.dom.eyebrow.textContent = options.eyebrow;
      this.dom.title.textContent = options.title;
      this.dom.emblem.textContent = options.emblem || '☠';
      this.dom.text.textContent = options.text;
      this.dom.primary.textContent = options.button;
      this.dom.footnote.textContent = options.footnote || '';
      this.dom.tips.style.display = 'none';
      this.dom.primary.onclick = options.action;
      this.dom.overlay.classList.remove('hidden');
    }

    hideOverlay() { this.dom.overlay.classList.add('hidden'); }

    completeLevel() {
      if (this.levelEnding || this.state !== 'playing') return;
      this.levelEnding = true;
      this.score += 1000 * this.level;
      this.audio.level();
      if (this.level >= C.MAX_LEVEL) {
        this.state = 'victory';
        this.audio.victory();
        this.showOverlay({
          eyebrow: 'LES DIX MONDES SONT LIBÉRÉS', title: 'VICTOIRE !', emblem: '♛',
          text: 'Le trésor est à vous, Capitaine ! Butin final : ' + PB.formatScore(this.score) + ' doublons.',
          button: 'NOUVELLE EXPÉDITION', footnote: 'La légende de Capitaine Boulet ne fait que commencer.',
          action: () => this.startGame()
        });
      } else {
        this.state = 'intermission';
        this.showOverlay({
          eyebrow: 'ZONE ' + this.level + ' NETTOYÉE', title: 'BELLE MANOEUVRE !', emblem: '⚑',
          text: 'Bonus de zone : +' + (1000 * this.level) + '. Le prochain rivage est mieux défendu.',
          button: 'VOLER VERS LA ZONE ' + (this.level + 1), footnote: 'Score : ' + PB.formatScore(this.score),
          action: () => this.continueLevel()
        });
      }
      this.updateHud(true);
    }

    endGame() {
      this.state = 'gameover';
      this.audio.gameOver();
      this.showOverlay({
        eyebrow: 'LE NAVIRE A COULÉ', title: 'GAME OVER', emblem: '☠',
        text: 'Votre butin s’élève à ' + PB.formatScore(this.score) + ' doublons. Les singes se souviendront de cette traversée.',
        button: 'REPRENDRE LA MER', footnote: 'Astuce : évitez les poissons, même argentés.',
        action: () => this.startGame()
      });
    }

    primaryAction() {
      if (this.state !== 'playing') return;
      this.audio.unlock();
      const attached = this.balls.filter(ball => ball.alive && ball.attached);
      if (attached.length) {
        attached.forEach((ball, index) => {
          let angle = ball.aimAngle + (index - (attached.length - 1) / 2) * 0.18;
          if (this.input.pointerActive) angle = PB.clamp((this.input.pointerWorldX - ball.x) * 0.09, -1.02, 1.02);
          ball.launch(angle, 10.8 + this.level * 0.25);
        });
        this.audio.wood();
      } else {
        this.fireCannons();
      }
    }

    fireCannons() {
      if (this.active.cannons <= 0 || this.cannonCooldown > 0 || this.state !== 'playing') return;
      [-1, 1].forEach(side => {
        const x = this.paddle.x + side * this.paddle.width * 0.32;
        const z = this.paddle.z - 1.05;
        this.bullets.push(new PB.Bullet(this.scene, x, z));
        this.particles.burst(new THREE.Vector3(x, 0.85, z), { count: 8, color: 0xffb347, speed: 1.5, life: 0.35, size: 0.45, gravity: 1, up: 1.5 });
      });
      this.paddle.fireRecoil();
      this.audio.shoot();
      this.cannonCooldown = 0.34;
    }

    spawnBall(attached, x, z) {
      const ball = new PB.Ball(this.scene, x === undefined ? this.paddle.x : x, z === undefined ? C.PADDLE_Z - 1 : z, attached);
      ball.attachOffset = 0;
      ball.setFire(this.active.fire > 0);
      this.balls.push(ball);
      return ball;
    }

    spawnPowerup(x, z, guaranteed, positiveOnly) {
      if (!guaranteed && !PB.chance(0.25)) return;
      if (this.powerups.length > 14) return;
      let types = ['cannons', 'wide', 'fire', 'multi', 'magnet', 'gold', 'rum'];
      if (positiveOnly) types = types.filter(type => type !== 'rum');
      this.powerups.push(new PB.PowerUp(this.scene, PB.pick(types), x, z));
    }

    activatePowerup(type) {
      const data = PB.POWERUPS[type];
      if (type === 'gold') {
        this.score += 500;
        this.audio.coin();
      } else if (type === 'multi') {
        this.multiplyBalls();
        this.audio.powerup();
      } else {
        this.active[type] = data.duration;
        if (type === 'wide') this.paddle.setWide(true);
        if (type === 'cannons') this.paddle.setCannons(true);
        if (type === 'fire') this.balls.forEach(ball => ball.setFire(true));
        if (type === 'rum') this.audio.malus();
        else this.audio.powerup();
      }
      this.toast(data.name, data.color);
      this.updateHud(true);
    }

    multiplyBalls() {
      const originals = this.balls.filter(ball => ball.alive).slice(0, 3);
      originals.forEach(original => {
        const speed = Math.max(10.5, original.speed);
        const baseAngle = original.speed > 0.1 ? Math.atan2(original.velocity.x, -original.velocity.z) : 0;
        original.launch(baseAngle, speed);
        [-0.38, 0.38].forEach(offset => {
          if (this.balls.length >= 9) return;
          const ball = this.spawnBall(false, original.x, original.z);
          ball.launch(baseAngle + offset, speed);
        });
      });
    }

    updatePowerupTimers(dt) {
      Object.keys(this.active).forEach(key => {
        if (this.active[key] <= 0) return;
        this.active[key] = Math.max(0, this.active[key] - dt);
        if (this.active[key] === 0) {
          if (key === 'wide') this.paddle.setWide(false);
          if (key === 'cannons') this.paddle.setCannons(false);
          if (key === 'fire') this.balls.forEach(ball => ball.setFire(false));
          if (key === 'rum') this.toast('LES CONTRÔLES SONT RÉTABLIS', '#9ff5ef');
        }
      });
    }

    updatePaddle(dt) {
      let direction = 0;
      if (this.input.keys.ArrowLeft || this.input.keys.KeyQ || this.input.keys.KeyA) direction--;
      if (this.input.keys.ArrowRight || this.input.keys.KeyD) direction++;
      const inverted = this.active.rum > 0 ? -1 : 1;
      if (direction) {
        this.paddle.x += direction * inverted * 17 * dt;
        this.input.pointerActive = false;
      } else if (this.input.pointerActive) {
        const target = this.input.pointerWorldX * inverted;
        this.paddle.x = PB.damp(this.paddle.x, target, 18, dt);
      }
      this.paddle.update(dt, this.time);
    }

    updateBalls(dt) {
      for (const ball of this.balls) {
        if (!ball.alive) continue;
        ball.updateVisual(dt, this.time);
        if (ball.attached) {
          ball.x = this.paddle.x + ball.attachOffset;
          ball.z = this.paddle.z - 1.02;
          ball.group.position.y = C.BALL_Y + Math.sin(this.time * 2) * 0.03;
          continue;
        }

        const previousX = ball.x;
        const previousZ = ball.z;
        ball.x += ball.velocity.x * dt;
        ball.z += ball.velocity.z * dt;
        ball.group.position.y = C.BALL_Y;
        ball.smokeTimer -= dt;
        if (ball.smokeTimer <= 0) {
          this.particles.smoke(ball.group.position, ball.fire);
          ball.smokeTimer = ball.fire ? 0.025 : 0.065;
        }

        if (ball.x - C.BALL_RADIUS < C.LEFT) {
          ball.x = C.LEFT + C.BALL_RADIUS;
          ball.velocity.x = Math.abs(ball.velocity.x);
          this.audio.metal();
        } else if (ball.x + C.BALL_RADIUS > C.RIGHT) {
          ball.x = C.RIGHT - C.BALL_RADIUS;
          ball.velocity.x = -Math.abs(ball.velocity.x);
          this.audio.metal();
        }
        if (ball.z - C.BALL_RADIUS < C.TOP) {
          ball.z = C.TOP + C.BALL_RADIUS;
          ball.velocity.z = Math.abs(ball.velocity.z);
          this.audio.metal();
        }

        this.collideBallWithPaddle(ball, previousZ);
        if (ball.attached) continue;
        this.collideBallWithBricks(ball, previousX, previousZ);
        this.collideBallWithRocks(ball);
        this.collideBallWithNets(ball);
        this.collideBallWithEnemyShots(ball);

        if (ball.z - C.BALL_RADIUS > C.BOTTOM) {
          ball.alive = false;
          this.particles.splash(ball.x, C.BOTTOM - 0.3, false);
        }
        ball.limitSpeed(7.2, 14.8);
      }

      for (let i = this.balls.length - 1; i >= 0; i--) {
        if (!this.balls[i].alive) {
          PB.disposeObject(this.balls[i].group);
          this.balls.splice(i, 1);
        }
      }
      if (!this.balls.length && this.respawnTimer <= 0 && this.state === 'playing') {
        this.loseLife('ball');
        if (this.lives > 0) this.respawnTimer = 0.9;
      }
    }

    collideBallWithPaddle(ball, previousZ) {
      if (ball.velocity.z <= 0) return;
      const paddleFront = this.paddle.z - 0.72;
      if (previousZ + C.BALL_RADIUS > paddleFront || ball.z + C.BALL_RADIUS < paddleFront || ball.z > this.paddle.z + 0.45) return;
      if (Math.abs(ball.x - this.paddle.x) > this.paddle.width / 2 + C.BALL_RADIUS * 0.6) return;
      ball.z = paddleFront - C.BALL_RADIUS;
      if (this.active.magnet > 0) {
        ball.attached = true;
        ball.attachOffset = PB.clamp(ball.x - this.paddle.x, -this.paddle.width * 0.38, this.paddle.width * 0.38);
        ball.velocity.set(0, 0, 0);
        ball.aimAngle = PB.clamp(ball.attachOffset * 0.18, -0.8, 0.8);
        this.toast('BOULET RETENU — VISEZ AVEC LA SOURIS', '#bd78ed');
      } else {
        const offset = PB.clamp((ball.x - this.paddle.x) / (this.paddle.width / 2), -1, 1);
        const angle = offset * 1.02;
        const speed = PB.clamp(ball.speed * 1.012, 9.5, 14.2);
        ball.velocity.set(Math.sin(angle) * speed, 0, -Math.cos(angle) * speed);
      }
      this.audio.wood();
      this.particles.burst(ball.group.position, { count: 4, color: 0xe0b072, speed: 1, life: 0.3, size: 0.25, gravity: 3, up: 1 });
    }

    collideBallWithBricks(ball, previousX, previousZ) {
      const radius = C.BALL_RADIUS;
      for (const brick of this.bricks) {
        if (!brick.alive) continue;
        const nearestX = PB.clamp(ball.x, brick.x - brick.halfW, brick.x + brick.halfW);
        const nearestZ = PB.clamp(ball.z, brick.z - brick.halfD, brick.z + brick.halfD);
        const dx = ball.x - nearestX;
        const dz = ball.z - nearestZ;
        if (dx * dx + dz * dz > radius * radius) continue;

        this.hitBrick(brick, ball.fire ? 99 : 1, 'ball');
        if (!ball.fire) {
          const fromSide = previousX + radius <= brick.x - brick.halfW || previousX - radius >= brick.x + brick.halfW;
          const fromFront = previousZ + radius <= brick.z - brick.halfD || previousZ - radius >= brick.z + brick.halfD;
          if (fromSide && !fromFront) {
            ball.velocity.x *= -1;
            ball.x = previousX;
          } else {
            ball.velocity.z *= -1;
            ball.z = previousZ;
          }
          this.audio.wood();
        }
        break;
      }
    }

    collideBallWithRocks(ball) {
      for (const rock of this.rocks) {
        if (!rock.alive || !PB.circleCollision(ball.x, ball.z, C.BALL_RADIUS, rock.x, rock.z, rock.radius)) continue;
        const destroyed = rock.hit();
        this.particles.burst(new THREE.Vector3(rock.x, 0.65, rock.z), { count: destroyed ? 20 : 7, color: 0x829087, speed: destroyed ? 4 : 2, life: 0.7, size: 0.48, gravity: 6, up: 3 });
        if (destroyed) {
          this.score += 150;
          this.spawnPowerup(rock.x, rock.z, false, false);
          this.audio.explosion();
        } else this.audio.metal();
        if (!ball.fire) {
          let nx = ball.x - rock.x;
          let nz = ball.z - rock.z;
          const length = Math.max(0.001, Math.sqrt(nx * nx + nz * nz));
          nx /= length;
          nz /= length;
          const dot = ball.velocity.x * nx + ball.velocity.z * nz;
          ball.velocity.x -= 2 * dot * nx;
          ball.velocity.z -= 2 * dot * nz;
          ball.x = rock.x + nx * (rock.radius + C.BALL_RADIUS + 0.02);
          ball.z = rock.z + nz * (rock.radius + C.BALL_RADIUS + 0.02);
        }
        break;
      }
    }

    collideBallWithNets(ball) {
      for (const net of this.nets) {
        if (!net.alive || Math.abs(ball.z - net.z) > C.BALL_RADIUS + 0.16 || Math.abs(ball.x - net.x) > net.width / 2 + C.BALL_RADIUS) continue;
        const torn = net.hit();
        this.particles.burst(new THREE.Vector3(ball.x, 0.8, net.z), { count: torn ? 18 : 7, color: 0xd7c693, speed: 2, life: 0.6, size: 0.3, gravity: 4, up: 2 });
        ball.velocity.multiplyScalar(torn ? 0.82 : 0.68);
        ball.velocity.z = ball.z > net.z ? Math.abs(ball.velocity.z) : -Math.abs(ball.velocity.z);
        ball.z = net.z + (ball.z > net.z ? 1 : -1) * (C.BALL_RADIUS + 0.18);
        ball.limitSpeed(7.2, 14.8);
        this.audio.wood();
        if (torn) this.toast('FILET DÉCHIRÉ', '#e8d49c');
        break;
      }
    }

    collideBallWithEnemyShots(ball) {
      for (const shot of this.enemyShots) {
        if (!shot.alive || !PB.circleCollision(ball.x, ball.z, C.BALL_RADIUS, shot.x, shot.z, 0.31)) continue;
        shot.alive = false;
        ball.velocity.x = -ball.velocity.x + shot.vx * 0.25;
        ball.limitSpeed(8, 14.5);
        this.particles.burst(shot.group.position, { count: 15, color: 0xff8b3d, speed: 3, life: 0.5, size: 0.45, gravity: 3, up: 3 });
        this.audio.explosion();
        this.score += 50;
        break;
      }
    }

    hitBrick(brick, damage, source) {
      if (!brick.alive) return;
      const destroyed = brick.hit(damage);
      if (!destroyed) {
        this.audio.metal();
        this.particles.burst(brick.group.position, { count: 4, color: 0xd4a263, speed: 1.2, life: 0.3, size: 0.28, gravity: 4, up: 1 });
        return;
      }
      this.destroyBrick(brick, source);
    }

    destroyBrick(brick, source) {
      const colors = { wood: 0xb9793f, rum: 0x9a6338, explosive: 0xff6b27, treasure: 0xf4c74f };
      this.combo++;
      this.comboTimer = 2.6;
      const multiplier = 1 + Math.min(10, this.combo) * 0.05;
      this.score += Math.round(brick.score * multiplier);
      this.particles.burst(brick.group.position, { count: brick.type === 'treasure' ? 26 : 16, color: colors[brick.type], speed: 4, life: 0.85, size: 0.48, gravity: 7, up: 4 });
      this.spawnPowerup(brick.x, brick.z, brick.type === 'treasure', brick.type === 'treasure');
      if (brick.type === 'explosive') {
        this.audio.explosion();
        this.shake = Math.max(this.shake, 0.48);
        this.particles.burst(brick.group.position, { count: 35, color: 0xff9a38, speed: 7, life: 0.75, size: 0.7, gravity: 2, up: 6 });
        this.particles.ring(brick.x, brick.z, 0xffa43b, 3.4, 0.55, 0.5);
        const neighbors = this.bricks.filter(other => other.alive && Math.abs(other.x - brick.x) < 2.55 && Math.abs(other.z - brick.z) < 1.75);
        neighbors.forEach(neighbor => {
          if (neighbor.hit(99)) this.destroyBrick(neighbor, 'explosion');
        });
      } else if (brick.type === 'treasure') {
        this.audio.coin();
        this.particles.ring(brick.x, brick.z, 0xffdc61, 2, 0.7, 0.5);
      } else {
        this.audio.wood();
      }
    }

    updateBricks(dt) {
      this.bricks.forEach(brick => brick.update(dt, this.time));
      this.rocks.forEach(rock => rock.update(dt));
      if (!this.levelEnding && this.bricks.length && this.bricks.every(brick => !brick.alive)) this.completeLevel();
    }

    updateBullets(dt) {
      for (const bullet of this.bullets) {
        if (!bullet.alive) continue;
        bullet.update(dt);
        for (const gull of this.gulls) {
          if (!gull.alive) continue;
          const dx = bullet.x - gull.group.position.x;
          const dz = bullet.z - gull.group.position.z;
          if (dx * dx + dz * dz < 0.85) {
            bullet.alive = false;
            gull.alive = false;
            this.score += 250;
            this.particles.burst(gull.group.position, { count: 25, color: 0xf4f1df, speed: 3.2, life: 1, size: 0.55, gravity: 2, up: 2 });
            this.spawnPowerup(gull.group.position.x, gull.group.position.z, true, true);
            this.audio.powerup();
            this.toast('GOÉLAND ABATTU — BUTIN !', '#ffe077');
            break;
          }
        }
        if (!bullet.alive) continue;
        for (const brick of this.bricks) {
          if (!brick.alive || Math.abs(bullet.x - brick.x) > brick.halfW || Math.abs(bullet.z - brick.z) > brick.halfD) continue;
          bullet.alive = false;
          this.hitBrick(brick, 1, 'cannon');
          break;
        }
        if (!bullet.alive) continue;
        for (const rock of this.rocks) {
          if (rock.alive && PB.circleCollision(bullet.x, bullet.z, 0.14, rock.x, rock.z, rock.radius)) {
            bullet.alive = false;
            if (rock.hit()) {
              this.score += 150;
              this.particles.burst(rock.group.position, { count: 15, color: 0x829087, speed: 3, life: 0.7, size: 0.45, gravity: 6, up: 3 });
            }
            break;
          }
        }
      }
      this.cleanup(this.bullets);
      this.cleanup(this.gulls);
    }

    spawnGull() {
      if (this.gulls.length >= 2) return;
      const direction = PB.chance(0.5) ? 1 : -1;
      this.gulls.push(new PB.Seagull(this.scene, direction, PB.rand(-7, 5)));
      this.audio.gull();
    }

    updateGullsAndFish(dt) {
      this.gullTimer -= dt;
      if (this.gullTimer <= 0 && (!this.levelDefinition || this.levelDefinition.gulls !== false)) {
        this.spawnGull();
        this.gullTimer = PB.rand(Math.max(4.5, 8 - this.level * 0.35), 10);
      }
      this.gulls.forEach(gull => {
        if (gull.alive) gull.update(dt, this.time, bird => {
          this.fishes.push(new PB.Fish(this.scene, bird.group.position.x, bird.group.position.y - 0.5, bird.group.position.z));
        });
      });

      for (const fish of this.fishes) {
        if (!fish.alive) continue;
        fish.update(dt);
        if (fish.y < 1.3 && fish.y > -0.2 && Math.abs(fish.x - this.paddle.x) < this.paddle.width / 2 + 0.25 && Math.abs(fish.z - this.paddle.z) < 1) {
          fish.alive = false;
          this.particles.splash(fish.x, fish.z, true);
          this.loseLife('fish');
        } else if (!fish.alive || fish.y < 0) {
          fish.alive = false;
          this.particles.splash(fish.x, fish.z, false);
          this.audio.splash();
        }
      }
      this.cleanup(this.fishes);
    }

    enemyFire(side, z) {
      if (this.state !== 'playing') return;
      this.enemyShots.push(new PB.EnemyShot(this.scene, side, z));
      const position = new THREE.Vector3(side * 12.8, 0.9, z);
      this.particles.burst(position, { count: 18, color: 0x6c7473, speed: 2, life: 0.8, size: 0.7, gravity: -0.2, up: 2 });
      this.audio.shoot();
      this.shake = Math.max(this.shake, 0.15);
    }

    updateEnemyShots(dt) {
      for (const shot of this.enemyShots) {
        if (!shot.alive) continue;
        shot.update(dt);
        shot.smokeTimer -= dt;
        if (shot.smokeTimer <= 0) {
          this.particles.smoke(shot.group.position, false);
          shot.smokeTimer = 0.08;
        }
        if (Math.abs(shot.x - this.paddle.x) < this.paddle.width / 2 && Math.abs(shot.z - this.paddle.z) < 0.85) {
          shot.alive = false;
          this.particles.splash(shot.x, shot.z, true);
          this.loseLife('cannon');
        }
      }
      this.cleanup(this.enemyShots);
    }

    spawnCoconut(start, target) {
      if (this.state !== 'playing') return;
      this.coconuts.push(new PB.Coconut(this.scene, start, target));
    }

    updateCoconuts(dt) {
      for (const coconut of this.coconuts) {
        if (!coconut.alive) continue;
        coconut.update(dt);
        for (const ball of this.balls) {
          if (ball.attached || coconut.group.position.y > 2 || !PB.circleCollision(ball.x, ball.z, C.BALL_RADIUS, coconut.group.position.x, coconut.group.position.z, 0.32)) continue;
          ball.velocity.x += ball.x > coconut.group.position.x ? 2 : -2;
          ball.velocity.z *= -1;
          ball.limitSpeed(8, 14.5);
          coconut.alive = false;
          this.particles.burst(coconut.group.position, { count: 12, color: 0x9a6b3c, speed: 3, life: 0.7, size: 0.45, gravity: 6, up: 3 });
          this.audio.wood();
          break;
        }
        if (coconut.landed) {
          this.particles.splash(coconut.target.x, coconut.target.z, false);
          this.audio.splash();
        }
      }
      this.cleanup(this.coconuts);
    }

    whaleSpout(origin) {
      for (let i = 0; i < 4; i++) {
        const position = origin.clone();
        position.x += PB.rand(-0.15, 0.15);
        this.particles.burst(position, { count: 12, color: i % 2 ? 0xd9fff5 : 0x8fe5e7, speed: 0.8, life: 1.5, size: 0.75, gravity: 5, up: PB.rand(7, 11), spread: 0.5 });
      }
      this.audio.wave();
      if (this.state === 'playing') {
        const wave = this.particles.ring(8.5, -10.5, 0xa9fff3, 21, 3.2, 0.03);
        this.waves.push(wave);
      }
    }

    updateWaves() {
      for (const wave of this.waves) {
        if (wave.life <= 0) continue;
        for (const ball of this.balls) {
          if (ball.attached || ball.waveCooldown > 0) continue;
          const dx = ball.x - wave.x;
          const dz = ball.z - wave.z;
          const distance = Math.max(0.001, Math.sqrt(dx * dx + dz * dz));
          if (Math.abs(distance - wave.radius) < 0.45) {
            ball.velocity.x += dx / distance * 2.2;
            ball.velocity.z += dz / distance * 2.2;
            ball.limitSpeed(8, 14.5);
            ball.waveCooldown = 1;
          }
        }
      }
      this.waves = this.waves.filter(wave => wave.life > 0);
    }

    updatePowerups(dt) {
      for (const powerup of this.powerups) {
        if (!powerup.alive) continue;
        powerup.update(dt, this.time);
        if (Math.abs(powerup.z - this.paddle.z) < 0.9 && Math.abs(powerup.x - this.paddle.x) < this.paddle.width / 2 + 0.35) {
          powerup.alive = false;
          this.particles.burst(powerup.group.position, { count: 18, color: PB.POWERUPS[powerup.type].hex, speed: 3, life: 0.65, size: 0.5, gravity: 2, up: 4 });
          this.activatePowerup(powerup.type);
        }
      }
      this.cleanup(this.powerups);
    }

    loseLife(reason) {
      if (this.invulnerable > 0 || this.state !== 'playing') return;
      this.lives--;
      this.invulnerable = 1.35;
      this.shake = 1;
      this.audio.loseLife();
      this.particles.splash(this.paddle.x, this.paddle.z, true);
      const messages = { fish: 'POISSON À BORD ! — UNE VIE', ball: 'BOULET PERDU !', cannon: 'LE PONTON EST TOUCHÉ !' };
      this.toast(messages[reason] || 'UNE VIE EN MOINS', '#ff8b72');
      this.fishes.forEach(fish => { fish.alive = false; });
      if (this.lives <= 0) this.endGame();
      this.updateHud(true);
    }

    cleanup(collection) {
      for (let i = collection.length - 1; i >= 0; i--) {
        if (!collection[i].alive) {
          PB.disposeObject(collection[i].group);
          collection.splice(i, 1);
        }
      }
    }

    fixedUpdate(dt) {
      if (this.state !== 'playing') return;
      this.invulnerable = Math.max(0, this.invulnerable - dt);
      this.cannonCooldown = Math.max(0, this.cannonCooldown - dt);
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
      this.updatePowerupTimers(dt);
      this.updatePaddle(dt);
      if (this.input.space && !this.balls.some(ball => ball.attached)) this.fireCannons();
      this.updateBalls(dt);
      if (this.state !== 'playing') return;
      if (!this.balls.length && this.lives > 0) {
        this.respawnTimer -= dt;
        if (this.respawnTimer <= 0) this.spawnBall(true);
      }
      this.updateBricks(dt);
      if (this.state !== 'playing') return;
      this.updateBullets(dt);
      this.updatePowerups(dt);
      this.updateGullsAndFish(dt);
      this.updateEnemyShots(dt);
      this.updateCoconuts(dt);
      this.updateWaves();
    }

    updateAimLine() {
      const ball = this.balls.find(item => item.attached);
      if (!ball || this.state !== 'playing') {
        this.aimLine.visible = false;
        return;
      }
      let angle = ball.aimAngle;
      if (this.input.pointerActive) angle = PB.clamp((this.input.pointerWorldX - ball.x) * 0.09, -1.02, 1.02);
      const positions = this.aimLine.geometry.attributes.position;
      positions.setXYZ(0, ball.x, C.BALL_Y + 0.04, ball.z - 0.35);
      positions.setXYZ(1, ball.x + Math.sin(angle) * 5.5, C.BALL_Y + 0.04, ball.z - Math.cos(angle) * 5.5);
      positions.needsUpdate = true;
      this.aimLine.computeLineDistances();
      this.aimLine.visible = true;
    }

    updateCamera(dt) {
      const motion = this.reducedMotion ? 0.25 : 1;
      this.shake = Math.max(0, this.shake - dt * 2.4);
      const shakeX = (Math.random() - 0.5) * this.shake * 0.4;
      const shakeY = (Math.random() - 0.5) * this.shake * 0.3;
      this.camera.position.set(
        this.cameraBase.x + Math.sin(this.time * 0.23) * 0.08 * motion + shakeX,
        this.cameraBase.y + Math.sin(this.time * 0.41) * 0.09 * motion + shakeY,
        this.cameraBase.z
      );
      this.cameraTarget.x = Math.sin(this.time * 0.19) * 0.06 * motion;
      this.camera.lookAt(this.cameraTarget);
      this.camera.rotateZ(Math.sin(this.time * 0.31) * THREE.MathUtils.degToRad(1.25) * motion);
      this.camera.rotateX(Math.sin(this.time * 0.27) * THREE.MathUtils.degToRad(1.05) * motion);
    }

    updateHud(force) {
      if (!force && this.hudTimer > 0) return;
      this.hudTimer = 0.08;
      this.dom.score.textContent = PB.formatScore(this.score);
      this.dom.level.textContent = this.level;
      this.dom.levelName.textContent = this.levelDefinition ? this.levelDefinition.short : 'Océan';
      this.dom.lives.innerHTML = [0, 1, 2].map(index => '<span class="' + (index >= this.lives ? 'lost' : '') + '">☠</span>').join(' ');
      this.dom.lives.setAttribute('aria-label', this.lives + ' vies');
      this.dom.combo.textContent = this.combo >= 3 ? '×' + this.combo : '';
      const rows = [];
      Object.keys(this.active).forEach(key => {
        const remaining = this.active[key];
        if (remaining <= 0) return;
        const data = PB.POWERUPS[key];
        const percentage = PB.clamp(remaining / data.duration * 100, 0, 100);
        rows.push('<div class="powerup-status" style="--power-color:' + data.color + '"><header><b>' + data.short + '</b><span>' + remaining.toFixed(1) + ' s</span></header><div class="powerup-track"><div class="powerup-fill" style="width:' + percentage + '%"></div></div></div>');
      });
      this.dom.powers.innerHTML = rows.join('');
    }

    toast(message, color) {
      clearTimeout(this.toastTimeout);
      this.dom.toast.textContent = message;
      this.dom.toast.style.color = color || '#ffe8a3';
      this.dom.toast.classList.add('show');
      this.toastTimeout = setTimeout(() => this.dom.toast.classList.remove('show'), 1900);
    }

    loop(now) {
      requestAnimationFrame(this.loop);
      const dt = Math.min(0.04, Math.max(0, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.time += dt;
      this.hudTimer -= dt;
      this.environment.update(dt, this.time);
      this.themes.update(dt, this.time, this);

      if (this.state === 'playing') {
        this.accumulator = Math.min(this.accumulator + dt, this.fixedStep * 8);
        let steps = 0;
        while (this.accumulator >= this.fixedStep && steps < 8) {
          this.fixedUpdate(this.fixedStep);
          this.accumulator -= this.fixedStep;
          steps++;
        }
      } else {
        this.accumulator = 0;
        this.paddle.update(dt, this.time);
        this.bricks.forEach(brick => brick.update(dt, this.time));
      }

      this.particles.update(dt);
      this.updateAimLine();
      this.updateCamera(dt);
      this.updateHud(false);
      this.renderer.render(this.scene, this.camera);
    }
  }

  PB.Game = Game;
}());
