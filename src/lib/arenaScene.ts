// The 3D view of 눈싸움 배틀 (three.js): a third-person camera over the
// shoulder, the map from a seed, everyone's character, snowballs and the
// storm wall. It only draws and answers "what is under the crosshair" --
// the rules live in src/utils/snowArena.ts.
import * as THREE from 'three';
import { forwardOf, HALF, heightOf, MAP_SIZE, rightOf } from '../utils/snowArena';
import type { ArenaMap, Ball, Fighter } from '../utils/snowArena';

export interface ArenaView {
  fighters: Fighter[];
  meId: string;
  camYaw: number;
  camPitch: number;
  aiming: boolean;
  balls: Ball[];
  zone: { x: number; z: number; r: number };
  hurt: number; // seconds of red flash on me
  hitFlash: Record<string, number>; // id -> seconds of red flash
  hideMe?: boolean; // the lobby's slow fly-around has no character
}

interface Model {
  group: THREE.Group;
  body: THREE.Group;
  arm: THREE.Mesh;
  coat: THREE.MeshLambertMaterial;
  base: THREE.Color;
  label: THREE.Sprite;
}

function labelSprite(text: string, color: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.font = 'bold 30px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 6;
  g.strokeStyle = 'rgba(0,0,0,0.55)';
  g.strokeText(text, 128, 32);
  g.fillStyle = color;
  g.fillText(text, 128, 32);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
  sprite.scale.set(110, 27, 1);
  sprite.renderOrder = 10;
  return sprite;
}

function makeModel(f: Fighter, showLabel: boolean): Model {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const coat = new THREE.MeshLambertMaterial({ color: f.color });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(17, 30, 4, 12), coat);
  torso.position.y = 36;
  body.add(torso);
  const skin = new THREE.MeshLambertMaterial({ color: '#ffd9b8' });
  const head = new THREE.Mesh(new THREE.SphereGeometry(13, 16, 12), skin);
  head.position.y = 72;
  body.add(head);
  const eyes = new THREE.MeshBasicMaterial({ color: '#1a1a1a' });
  for (const ex of [-5, 5]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(1.8, 6, 6), eyes);
    eye.position.set(ex, 74, -12); // the face looks along -z (yaw 0)
    body.add(eye);
  }
  const hat = new THREE.Mesh(new THREE.ConeGeometry(13, 22, 14), new THREE.MeshLambertMaterial({ color: f.color }));
  hat.position.y = 91;
  body.add(hat);
  const brim = new THREE.Mesh(new THREE.TorusGeometry(12, 3, 8, 16), new THREE.MeshLambertMaterial({ color: '#ffffff' }));
  brim.rotation.x = Math.PI / 2;
  brim.position.y = 81;
  body.add(brim);
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(11, 3.5, 8, 16), new THREE.MeshLambertMaterial({ color: '#ffffff' }));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 60;
  body.add(scarf);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(5, 22, 3, 8), coat);
  arm.geometry.translate(0, -12, 0); // pivot at the shoulder
  arm.position.set(20, 54, 0);
  body.add(arm);
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(20, 18),
    new THREE.MeshBasicMaterial({ color: '#28466e', transparent: true, opacity: 0.2, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.8;
  group.add(shadow);
  const label = labelSprite(f.name, '#ffffff');
  label.position.y = 118;
  label.visible = showLabel;
  group.add(label);
  return { group, body, arm, coat, base: new THREE.Color(f.color), label };
}

export class ArenaScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  private container: HTMLElement;
  private mapGroup = new THREE.Group();
  private solids: THREE.Object3D[] = []; // what the camera and the crosshair can hit
  private ground: THREE.Mesh;
  private models = new Map<string, Model>();
  private balls = new Map<string, THREE.Mesh>();
  private ballGeo = new THREE.SphereGeometry(7, 10, 8);
  private ballMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#556677', emissiveIntensity: 0.2 });
  private zoneWall: THREE.Mesh;
  private snow: THREE.Points;
  private raycaster = new THREE.Raycaster();
  private resize: ResizeObserver;
  private mapSeed = -1;

  constructor(container: HTMLElement) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const el = this.renderer.domElement;
    el.style.display = 'block';
    el.style.width = '100%';
    el.style.height = '100%';
    container.appendChild(el);

    this.scene.background = new THREE.Color('#c9dcee');
    this.scene.fog = new THREE.Fog('#c9dcee', 900, 2600);
    this.camera = new THREE.PerspectiveCamera(65, 16 / 9, 2, 6000);

    this.scene.add(new THREE.HemisphereLight('#ffffff', '#9fb8d0', 1.5));
    const sun = new THREE.DirectionalLight('#fff6e8', 1.3);
    sun.position.set(-500, 900, 300);
    this.scene.add(sun);

    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(MAP_SIZE + 3000, MAP_SIZE + 3000), new THREE.MeshLambertMaterial({ color: '#f2f6fa' }));
    this.ground.rotation.x = -Math.PI / 2;
    this.scene.add(this.ground);
    // The edge of the map: a low fence of snow.
    const edgeMat = new THREE.MeshLambertMaterial({ color: '#dfe9f3' });
    for (const [x, z, w, d] of [
      [0, -HALF - 20, MAP_SIZE + 80, 40],
      [0, HALF + 20, MAP_SIZE + 80, 40],
      [-HALF - 20, 0, 40, MAP_SIZE],
      [HALF + 20, 0, 40, MAP_SIZE],
    ]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 40, d), edgeMat);
      m.position.set(x, 20, z);
      this.scene.add(m);
    }
    this.scene.add(this.mapGroup);

    this.zoneWall = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1, 1, 96, 1, true),
      new THREE.MeshBasicMaterial({ color: '#4f7fe8', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })
    );
    this.scene.add(this.zoneWall);

    const flakes = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      flakes[i * 3] = (Math.random() - 0.5) * 1400;
      flakes[i * 3 + 1] = Math.random() * 600;
      flakes[i * 3 + 2] = (Math.random() - 0.5) * 1400;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(flakes, 3));
    this.snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 3, transparent: true, opacity: 0.85 }));
    this.scene.add(this.snow);

    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(container);
    this.fit();
  }

  private fit() {
    const w = this.container.clientWidth || 800;
    const h = this.container.clientHeight || 450;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Build the obstacles for a map (once per seed). */
  setMap(map: ArenaMap) {
    if (map.seed === this.mapSeed) return;
    this.mapSeed = map.seed;
    this.mapGroup.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    this.mapGroup.clear();
    this.solids = [];

    const snowMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#a9c2dc', emissiveIntensity: 0.12 });
    const woodMat = new THREE.MeshLambertMaterial({ color: '#8a5a33' });
    const darkWood = new THREE.MeshLambertMaterial({ color: '#6b4426' });
    const roofMat = new THREE.MeshLambertMaterial({ color: '#f7fbff' });
    const rockMat = new THREE.MeshLambertMaterial({ color: '#8e98a3', flatShading: true });
    const windowMat = new THREE.MeshLambertMaterial({ color: '#ffd77a', emissive: '#ffb84d', emissiveIntensity: 0.5 });

    const trees = map.obstacles.filter((o) => o.kind === 'tree');
    for (const o of map.obstacles) {
      if (o.shape === 'box') {
        if (o.kind === 'cabin') {
          const house = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, o.d), woodMat);
          house.position.set(o.x, o.h / 2, o.z);
          this.mapGroup.add(house);
          this.solids.push(house);
          // A snowy pitched roof and a lit window on each long side.
          const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(o.w, o.d) / 2 + 12, 60, 4, 1), roofMat);
          roof.rotation.y = Math.PI / 4;
          roof.scale.set(o.w / Math.hypot(o.w, o.d) * 1.42, 1, o.d / Math.hypot(o.w, o.d) * 1.42);
          roof.position.set(o.x, o.h + 30, o.z);
          this.mapGroup.add(roof);
          const door = new THREE.Mesh(new THREE.BoxGeometry(o.w > o.d ? 30 : 4, 60, o.w > o.d ? 4 : 30), darkWood);
          door.position.set(o.x + (o.w > o.d ? 0 : o.w / 2 + 1), 30, o.z + (o.w > o.d ? o.d / 2 + 1 : 0));
          this.mapGroup.add(door);
          const win = new THREE.Mesh(new THREE.BoxGeometry(o.w > o.d ? 26 : 4, 22, o.w > o.d ? 4 : 26), windowMat);
          win.position.set(o.x + (o.w > o.d ? o.w / 4 : -o.w / 2 - 1), 70, o.z + (o.w > o.d ? -o.d / 2 - 1 : o.d / 4));
          this.mapGroup.add(win);
        } else {
          const m = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, o.d), o.kind === 'crate' ? woodMat : snowMat);
          m.position.set(o.x, o.h / 2, o.z);
          this.mapGroup.add(m);
          this.solids.push(m);
          if (o.kind === 'crate') {
            const band = new THREE.Mesh(new THREE.BoxGeometry(o.w + 1, 6, o.d + 1), darkWood);
            band.position.set(o.x, o.h - 8, o.z);
            this.mapGroup.add(band);
            const cap = new THREE.Mesh(new THREE.BoxGeometry(o.w + 2, 5, o.d + 2), roofMat);
            cap.position.set(o.x, o.h + 2, o.z);
            this.mapGroup.add(cap);
          }
        }
      } else if (o.kind === 'rock') {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), rockMat);
        m.scale.set(o.r * 1.05, o.h * 0.62, o.r * 1.05); // top lands near o.h, where it stops snowballs
        m.position.set(o.x, o.h * 0.36, o.z);
        m.rotation.y = (o.x * 13 + o.z * 7) % 6;
        this.mapGroup.add(m);
        this.solids.push(m);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), roofMat);
        cap.scale.set(o.r * 0.7, o.h * 0.2, o.r * 0.7);
        cap.position.set(o.x, o.h * 0.8, o.z);
        this.mapGroup.add(cap);
      }
    }

    // Trees: instanced, there are many.
    const m4 = new THREE.Matrix4();
    const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(9, 13, 60, 8), darkWood, trees.length);
    const green = new THREE.MeshLambertMaterial({ color: '#2f6b4f' });
    const layers = [0, 1, 2].map(() => new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 9), green, trees.length));
    const caps = [0, 1, 2].map(() => new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 9), roofMat, trees.length));
    trees.forEach((t, i) => {
      const s = 0.85 + (((t.x * 7 + t.z * 3) % 100) + 100) % 100 / 250;
      m4.makeScale(s, 1, s).setPosition(t.x, 30, t.z);
      trunks.setMatrixAt(i, m4);
      [0, 1, 2].forEach((k) => {
        const r = (62 - k * 15) * s;
        const h = 80 * s;
        m4.makeScale(r, h, r).setPosition(t.x, 70 * s + k * 45 * s + h / 2, t.z);
        layers[k].setMatrixAt(i, m4);
        m4.makeScale(r * 0.42, h * 0.3, r * 0.42).setPosition(t.x, 70 * s + k * 45 * s + h * 0.9, t.z);
        caps[k].setMatrixAt(i, m4);
      });
    });
    this.mapGroup.add(trunks, ...layers, ...caps);
    this.solids.push(trunks);
    this.solids.push(this.ground);
  }

  private model(f: Fighter, isMe: boolean): Model {
    let m = this.models.get(f.id);
    if (!m) {
      m = makeModel(f, !isMe);
      this.scene.add(m.group);
      this.models.set(f.id, m);
    }
    return m;
  }

  /** The point under the crosshair (or far along it). */
  aimPoint(): THREE.Vector3 {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    this.raycaster.far = 4000;
    const targets = [...this.solids, ...[...this.models.values()].map((m) => m.body)];
    const hit = this.raycaster.intersectObjects(targets, true).find((h) => h.distance > 60);
    return hit ? hit.point : this.raycaster.ray.at(3000, new THREE.Vector3());
  }

  render(v: ArenaView, dt: number) {
    // Characters
    const alive = new Set<string>();
    for (const f of v.fighters) {
      const isMe = f.id === v.meId;
      const m = this.model(f, isMe);
      alive.add(f.id);
      m.group.visible = (f.alive || isMe) && !(isMe && v.hideMe);
      m.group.position.set(f.x, f.y, f.z);
      m.group.rotation.y = -f.yaw;
      m.body.scale.y = heightOf(f) / 82;
      m.body.rotation.x = f.alive ? 0 : -Math.PI / 2; // lying in the snow
      m.arm.rotation.x = f.cooldown > 0.15 ? -2.4 : 0.2;
      const flash = isMe ? v.hurt : v.hitFlash[f.id] ?? 0;
      m.coat.color.copy(m.base).lerp(new THREE.Color('#ff2a2a'), Math.min(1, flash * 3));
      m.label.visible = !isMe && f.alive;
    }
    for (const [id, m] of this.models) {
      if (!alive.has(id)) {
        this.scene.remove(m.group);
        this.models.delete(id);
      }
    }

    // Snowballs
    const seen = new Set<string>();
    for (const b of v.balls) {
      seen.add(b.id);
      let m = this.balls.get(b.id);
      if (!m) {
        m = new THREE.Mesh(this.ballGeo, this.ballMat);
        this.scene.add(m);
        this.balls.set(b.id, m);
      }
      m.position.set(b.x, b.y, b.z);
    }
    for (const [id, m] of this.balls) {
      if (!seen.has(id)) {
        this.scene.remove(m);
        this.balls.delete(id);
      }
    }

    // Storm wall
    this.zoneWall.visible = v.zone.r > 0;
    this.zoneWall.scale.set(Math.max(v.zone.r, 1), 900, Math.max(v.zone.r, 1));
    this.zoneWall.position.set(v.zone.x, 300, v.zone.z);

    // Camera over the right shoulder; pulled in when something is behind.
    const me = v.fighters.find((f) => f.id === v.meId);
    if (me) {
      const fwd = forwardOf(v.camYaw);
      const right = rightOf(v.camYaw);
      const cp = Math.cos(v.camPitch);
      const dir = new THREE.Vector3(fwd.x * cp, Math.sin(v.camPitch), fwd.z * cp);
      const pivot = new THREE.Vector3(me.x + right.x * 30, me.y + heightOf(me) + 4, me.z + right.z * 30);
      let dist = v.aiming ? 95 : 165;
      this.raycaster.set(pivot, dir.clone().negate());
      this.raycaster.far = dist;
      const block = this.raycaster.intersectObjects(this.solids, false)[0];
      if (block) dist = Math.max(30, block.distance - 12);
      this.camera.position.copy(pivot).addScaledVector(dir, -dist);
      this.camera.position.y = Math.max(this.camera.position.y, 12);
      this.camera.lookAt(pivot.clone().addScaledVector(dir, 600));
      const fov = v.aiming ? 42 : 65;
      if (Math.abs(this.camera.fov - fov) > 0.1) {
        this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 12);
        this.camera.updateProjectionMatrix();
      }
      this.snow.position.set(me.x, 0, me.z);
    }
    const flakes = this.snow.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < flakes.count; i++) {
      let y = flakes.getY(i) - 60 * dt;
      if (y < 0) y += 600;
      flakes.setY(i, y);
    }
    flakes.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.resize.disconnect();
    this.scene.traverse((o) => {
      if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Sprite) {
        o.geometry?.dispose();
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach((m) => {
          if ('map' in m && m.map instanceof THREE.Texture) m.map.dispose();
          m.dispose();
        });
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
