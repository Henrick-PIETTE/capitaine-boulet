/* Système de particules GPU léger et anneaux d'onde/éclaboussure. */
(function () {
  'use strict';
  const PB = window.PB;

  class ParticleSystem {
    constructor(scene, capacity) {
      this.scene = scene;
      this.capacity = capacity || 1100;
      this.cursor = 0;
      this.particles = [];
      this.rings = [];
      this.positions = new Float32Array(this.capacity * 3);
      this.colors = new Float32Array(this.capacity * 3);
      this.sizes = new Float32Array(this.capacity);
      this.alphas = new Float32Array(this.capacity);

      for (let i = 0; i < this.capacity; i++) {
        this.particles.push({ life: 0, maxLife: 1, velocity: new THREE.Vector3(), gravity: 0, drag: 0 });
        this.positions[i * 3 + 1] = -1000;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
      geometry.setAttribute('size', new THREE.BufferAttribute(this.sizes, 1));
      geometry.setAttribute('alpha', new THREE.BufferAttribute(this.alphas, 1));

      const material = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexColors: true,
        vertexShader: [
          'attribute float size;',
          'attribute float alpha;',
          'varying vec3 vColor;',
          'varying float vAlpha;',
          'void main(){',
          ' vColor=color; vAlpha=alpha;',
          ' vec4 mv=modelViewMatrix*vec4(position,1.0);',
          ' gl_PointSize=clamp(size*(300.0/max(1.0,-mv.z)),1.0,90.0);',
          ' gl_Position=projectionMatrix*mv;',
          '}'
        ].join('\n'),
        fragmentShader: [
          'varying vec3 vColor;',
          'varying float vAlpha;',
          'void main(){',
          ' float d=length(gl_PointCoord-vec2(.5));',
          ' if(d>.5) discard;',
          ' float soft=smoothstep(.5,.16,d);',
          ' gl_FragColor=vec4(vColor,vAlpha*soft);',
          '}'
        ].join('\n')
      });
      this.points = new THREE.Points(geometry, material);
      this.points.frustumCulled = false;
      this.points.renderOrder = 3;
      scene.add(this.points);
    }

    burst(position, options) {
      const opts = Object.assign({ count: 12, color: 0xffffff, speed: 3, life: 0.7, size: 0.45, gravity: 4, spread: 1, up: 2, drag: 0 }, options || {});
      const baseColor = new THREE.Color(opts.color);
      for (let n = 0; n < opts.count; n++) {
        const index = this.cursor++ % this.capacity;
        const particle = this.particles[index];
        particle.life = particle.maxLife = opts.life * PB.rand(0.65, 1.15);
        particle.gravity = opts.gravity;
        particle.drag = opts.drag;
        const angle = Math.random() * Math.PI * 2;
        const speed = opts.speed * PB.rand(0.25, 1);
        particle.velocity.set(Math.cos(angle) * speed * opts.spread, PB.rand(0.1, opts.up), Math.sin(angle) * speed * opts.spread);
        if (opts.velocity) particle.velocity.add(opts.velocity);
        const i3 = index * 3;
        this.positions[i3] = position.x + PB.rand(-0.08, 0.08);
        this.positions[i3 + 1] = position.y + PB.rand(-0.05, 0.1);
        this.positions[i3 + 2] = position.z + PB.rand(-0.08, 0.08);
        const shade = PB.rand(0.75, 1.15);
        this.colors[i3] = Math.min(1, baseColor.r * shade);
        this.colors[i3 + 1] = Math.min(1, baseColor.g * shade);
        this.colors[i3 + 2] = Math.min(1, baseColor.b * shade);
        this.sizes[index] = opts.size * PB.rand(0.6, 1.35);
        this.alphas[index] = 1;
      }
    }

    smoke(position, fire) {
      this.burst(position, {
        count: 1,
        color: fire ? 0xff8a28 : 0x65747a,
        speed: 0.15,
        life: fire ? 0.35 : 0.75,
        size: fire ? 0.42 : 0.52,
        gravity: fire ? -0.3 : -0.45,
        up: 0.25,
        drag: 1.5
      });
    }

    splash(x, z, large) {
      const position = new THREE.Vector3(x, 0.05, z);
      this.burst(position, { count: large ? 35 : 18, color: 0x9ff5ef, speed: large ? 5 : 3, life: 0.8, size: 0.5, gravity: 7, up: large ? 6 : 4 });
      this.burst(position, { count: 8, color: 0xffffff, speed: 2, life: 0.5, size: 0.65, gravity: 5, up: 3 });
      this.ring(x, z, 0xc2fff3, large ? 4 : 2.2, 0.8);
    }

    ring(x, z, color, maxRadius, duration, y) {
      const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false });
      const mesh = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 5, 48), material);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.set(x, y === undefined ? 0.06 : y, z);
      mesh.scale.setScalar(0.05);
      this.scene.add(mesh);
      const ring = { mesh, x, z, life: duration, maxLife: duration, maxRadius, radius: 0.05, previousRadius: 0 };
      this.rings.push(ring);
      return ring;
    }

    update(dt) {
      for (let i = 0; i < this.capacity; i++) {
        const particle = this.particles[i];
        if (particle.life <= 0) continue;
        particle.life -= dt;
        const i3 = i * 3;
        if (particle.life <= 0) {
          this.alphas[i] = 0;
          this.positions[i3 + 1] = -1000;
          continue;
        }
        const damping = Math.max(0, 1 - particle.drag * dt);
        particle.velocity.multiplyScalar(damping);
        particle.velocity.y -= particle.gravity * dt;
        this.positions[i3] += particle.velocity.x * dt;
        this.positions[i3 + 1] += particle.velocity.y * dt;
        this.positions[i3 + 2] += particle.velocity.z * dt;
        const ratio = particle.life / particle.maxLife;
        this.alphas[i] = Math.min(1, ratio * 2) * 0.9;
      }
      const attributes = this.points.geometry.attributes;
      attributes.position.needsUpdate = true;
      attributes.color.needsUpdate = true;
      attributes.size.needsUpdate = true;
      attributes.alpha.needsUpdate = true;

      for (let i = this.rings.length - 1; i >= 0; i--) {
        const ring = this.rings[i];
        ring.life -= dt;
        ring.previousRadius = ring.radius;
        const progress = 1 - Math.max(0, ring.life) / ring.maxLife;
        ring.radius = Math.max(0.05, progress * ring.maxRadius);
        ring.mesh.scale.setScalar(ring.radius);
        ring.mesh.material.opacity = (1 - progress) * 0.7;
        if (ring.life <= 0) {
          PB.disposeObject(ring.mesh);
          this.rings.splice(i, 1);
        }
      }
    }
  }

  PB.ParticleSystem = ParticleSystem;
}());
