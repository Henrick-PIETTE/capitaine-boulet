/* Capitaine Boulet — constantes et petites fabriques de géométrie partagées. */
(function () {
  'use strict';
  const PB = window.PB = window.PB || {};

  PB.C = Object.freeze({
    WIDTH: 1920,
    HEIGHT: 1080,
    LEFT: -11.5,
    RIGHT: 11.5,
    TOP: -13,
    BOTTOM: 13.2,
    PADDLE_Z: 10.5,
    BALL_Y: 0.68,
    BALL_RADIUS: 0.36,
    MAX_LEVEL: 10
  });

  PB.clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  PB.lerp = (a, b, t) => a + (b - a) * t;
  PB.damp = (a, b, lambda, dt) => PB.lerp(a, b, 1 - Math.exp(-lambda * dt));
  PB.rand = (min, max) => min + Math.random() * (max - min);
  PB.randInt = (min, max) => Math.floor(PB.rand(min, max + 1));
  PB.pick = array => array[Math.floor(Math.random() * array.length)];
  PB.chance = probability => Math.random() < probability;
  PB.remove = object => object && object.parent && object.parent.remove(object);

  PB.material = function (color, options) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color,
      roughness: 0.78,
      metalness: 0.03,
      flatShading: true
    }, options || {}));
  };

  PB.mesh = function (geometry, color, options) {
    const mesh = new THREE.Mesh(geometry, PB.material(color, options));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  PB.box = (w, h, d, color, options) => PB.mesh(new THREE.BoxGeometry(w, h, d), color, options);
  PB.sphere = (radius, color, detail, options) => PB.mesh(new THREE.IcosahedronGeometry(radius, detail === undefined ? 1 : detail), color, options);
  PB.cylinder = (top, bottom, height, color, segments, options) => PB.mesh(new THREE.CylinderGeometry(top, bottom, height, segments || 8), color, options);

  PB.rodBetween = function (start, end, radius, color) {
    const delta = new THREE.Vector3().subVectors(end, start);
    const rod = PB.cylinder(radius, radius, delta.length(), color, 6);
    rod.position.copy(start).add(end).multiplyScalar(0.5);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    return rod;
  };

  PB.circleCollision = function (ax, az, ar, bx, bz, br) {
    const dx = ax - bx;
    const dz = az - bz;
    const radius = ar + br;
    return dx * dx + dz * dz < radius * radius;
  };

  PB.formatScore = score => Math.max(0, Math.floor(score)).toString().padStart(6, '0');

  // Nettoie les ressources propres à une entité lors des changements de niveau.
  PB.disposeObject = function (object) {
    if (!object) return;
    object.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach(material => material.dispose());
      }
    });
    PB.remove(object);
  };
}());
