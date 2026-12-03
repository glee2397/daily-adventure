import { T, group, oval, box, loop, release } from './forms.js';
import { buildRoom } from './rooms.js';
import { friend, animate, sets, names } from './friends.js';
import {chalkMark, schoolLesson} from './school.js';
import { state, save, unlocked,visibleFriends } from '../state.js';
import { tone } from '../audio.js';
const clamp = T.MathUtils.clamp,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export class Studio {
  constructor(host, update, notice) {
    this.host = host;
    this.update = update;
    this.notice = notice;
    this.render = new T.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true
    });
    host.append(this.render.domElement);
    this.render.toneMapping = T.NeutralToneMapping || T.NoToneMapping;
    this.render.setClearColor(0xcaddca);
    this.render.shadowMap.enabled = true;
    this.render.shadowMap.type = T.PCFSoftShadowMap;
    this.render.shadowMap.autoUpdate = false;
    this.shadowAt = -Infinity;
    this.scene = new T.Scene();
    this.camera = new T.OrthographicCamera(-4, 4, 3, -3, 0.1, 60);
    this.ray = new T.Raycaster();
    this.ndc = new T.Vector2();
    const sky = new T.HemisphereLight(0xfff4da, 0xe3b6a2, 2);
    this.scene.add(sky);
    this.sun = new T.DirectionalLight(0xffede0, 2.15);
    this.sun.position.set(-3, 7, 4);
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, {
      left: -6,
      right: 6,
      top: 6,
      bottom: -6
    });
    this.sun.shadow.mapSize.set(768, 768);
    this.sun.shadow.normalBias = 0.018;
    this.sun.shadow.bias = -0.0003;
    this.scene.add(this.sun);
    const c = this.render.domElement;
    c.setAttribute('aria-label', '손으로 조작하는 3D 인형의 집');
    c.style.touchAction = 'none';
    for (const [name, fn] of Object.entries({
      pointerdown: (e) => this.down(e),
      pointermove: (e) => this.move(e),
      pointerup: (e) => this.up(e),
      pointercancel: () => this.cancel(),
      lostpointercapture: () => {if(this.drag)this.cancel()}
    }))
      c.addEventListener(name, fn);
    addEventListener('blur', () => this.cancel());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.cancel();
    });
    new ResizeObserver(() => this.resize()).observe(host);
    this.running = false;
    this.last = 0;
    this.frames = [];
    this.loop = this.loop.bind(this);
  }
  miniPortrait(id) {
    const stage = new T.Scene();
    const f = friend(stage, id, state.friends[id]);
    const light = new T.DirectionalLight(0xffede0, 2.15);
    light.position.set(-3, 7, 4);
    stage.add(new T.HemisphereLight(0xfff4da, 0xe3b6a2, 2), light);
    const camera = new T.OrthographicCamera(-1.28, 1.28, 1.28, -1.28, 0.1, 30);
    camera.position.set(0.36, 1.63, 5);
    camera.lookAt(0, 1.16, 0);
    const size = 256;
    const target = new T.WebGLRenderTarget(size, size, { colorSpace: T.SRGBColorSpace });
    const renderer = this.render;
    const previous = renderer.getRenderTarget();
    const clear = renderer.getClearColor(new T.Color());
    const alpha = renderer.getClearAlpha();
    const pixels = new Uint8Array(size * size * 4);
    try {
      renderer.setRenderTarget(target);
      renderer.setClearColor(0, 0);
      renderer.render(stage, camera);
      renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels);
    } finally {
      renderer.setRenderTarget(previous);
      renderer.setClearColor(clear, alpha);
      target.dispose();
      release(stage);
    }
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(size, size);
    for (let row = 0; row < size; row++) {
      const offset = row * size * 4;
      image.data.set(pixels.subarray(offset, offset + size * 4), (size - 1 - row) * size * 4);
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }
  show(key) {
    this.cancel();
    if (this.root) {
      release(this.root);
      this.scene.remove(this.root);
    }
    this.root = group(this.scene);
    this.key = key;this.pendingItem=null;this.autoPour=null;
    this.focus = 0;
    this.zoom = false;
    this.shadowAt = -Infinity;
    this.turn = 0;
    this.water = 0;
    this.swing = 0;
    this.light = true;
    this.sun.intensity = 2.15;
    this.effects = [];
    this.frames = [];
    this.room = buildRoom(this.root, key, state.pet);
    this.friends = {};
    const ids =
      key === 'forest'
        ? [state.selected]
        : visibleFriends();
    const spots = {
      cream: [0, 0.63],
      blue: ['living','school'].includes(key) ? [-1.48, 0.84] : [-0.93, -1.5],
      gold: ['living','school'].includes(key) ? [1.23, 0.79] : [0.9, -1.44]
    };
    for (const id of ids) {
      const data = state.friends[id],
        f = friend(this.root, id, data);
      this.friends[id] = f;
      const s = data.spots?.[key];
      const [x, z] = spots[Object.keys(spots)[ids.indexOf(id)]];
      f.root.position.set(s?.x ?? (key === 'forest' ? 0 : x), 0.11, s?.z ?? z);
      f.angle = s?.angle || 0;
      f.root.rotation.y = f.angle;
      if (s?.seat && this.room.seats[s.seat]) this.sit(f, s.seat, false);
      f.shadow = oval(
        this.root,
        0xb79c7f,
        f.root.position.x,
        0.103,
        f.root.position.z,
        0.43,
        0.014,
        0.22
      );
      if (key !== 'forest' && !data.introduced) {
        const dest = f.root.position.clone();
        f.root.position.x += 3;
        f.walk = { dest };
        data.introduced = true;
        this.notice(names[id] + ' 친구가 찾아왔어요');
        save();
      }
    }
    this.indicator = loop(this.root, 0xe6bb66, 0, 0.125, 0, 0.52, 0.018);
    this.indicator.rotation.x = -Math.PI / 2;
    this.indicator.userData.fx = true;
    this.seatRing = loop(this.root, 0xffdb8a, 0, 0, 0, 0.53, 0.027);
    this.seatRing.rotation.x = -Math.PI / 2;
    this.seatRing.userData.fx = true;
    this.seatRing.visible = false;
    this.host.hidden = false;
    this.resize();
    if (!this.running) {
      this.running = true;
      this.last = 0;
      this.raf = requestAnimationFrame(this.loop);
    }
  }
  hide() {
    this.cancel();
    this.host.hidden = true;
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
  resize() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h || !this.root) return;
    this.render.setPixelRatio(
      Math.min(devicePixelRatio, state.settings.quality === 'high' ? 1.65 : 1.0)
    );
    this.render.setSize(w, h, false);
    this.render.domElement.style.width = '100%';
    this.render.domElement.style.height = '100%';
    this.cameraAt();
  }
  cameraAt() {
    const a = this.host.clientWidth / this.host.clientHeight,
      portrait = a < 0.84;
    const span = this.zoom ? 2.75 : portrait ? 6.8 : Math.max(4.37, 7.65 / a),
      cx = this.zoom
        ? this.current()?.root.position.x || 0
        : portrait
          ? this.focus
          : 0,
      cy = this.zoom ? 1.17 : portrait ? 1.21 : 1.16;
    Object.assign(this.camera, {
      left: (-span * a) / 2,
      right: (span * a) / 2,
      top: span / 2,
      bottom: -span / 2
    });
    this.camera.position.set(cx + this.turn * 2, cy + 3.7, 10);
    this.camera.lookAt(cx, cy, 0.05);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }
  project(v) {
    const r = this.host.getBoundingClientRect(),
      q = v.clone().project(this.camera);
    return {
      x: r.left + ((q.x + 1) * r.width) / 2,
      y: r.top + ((1 - q.y) * r.height) / 2
    };
  }
  point(id, local = [0, 0, 0]) {
    const n = this.friends[id]?.root || this.room.nodes[id];
    return n ? this.project(n.localToWorld(V(...local))) : null;
  }
  cast(e) {
    const r = this.host.getBoundingClientRect();
    this.ndc.set(
      ((e.clientX - r.left) / r.width) * 2 - 1,
      1 - ((e.clientY - r.top) / r.height) * 2
    );
    this.ray.setFromCamera(this.ndc, this.camera);
  }
  pick(ignore) {
    const hits = this.ray.intersectObject(this.root, true);
    for (const h of hits) {
      let n = h.object,
        tag = null,
        skip = false;
      while (n) {
        if (!n.visible || n === ignore || n.userData.fx) skip = true;
        if (!tag && n.userData.hit) tag = n;
        n = n.parent;
      }
      if (!skip) return { tag, point: h.point };
    }
    return {};
  }
  serve(kind) {
    const old = this.room.nodes.snack;
    if (old) {
      old.removeFromParent();
      release(old);
    }
    const g = group(this.root, 1.94, 1.14, -0.17);
    g.name = 'snack';
    g.userData.hit = { kind: 'object', id: 'snack' };
    g.userData.home = g.position.clone();
    if (kind === 'fruit') oval(g, 0xda6a66, 0, 0, 0, 0.18, 0.11, 0.15);
    else {
      box(g, 0xdbaf76, 0, 0, 0, 0.4, 0.1, 0.31);
      box(
        g,
        kind === 'cake' ? 0xd88595 : 0x9db582,
        0,
        0.081,
        0,
        0.37,
        0.082,
        0.3
      );
      box(g, 0xeec891, 0, 0.15, 0, 0.4, 0.074, 0.32);
    }
    this.room.nodes.snack = g;
  }
  assist(action) {
    if (!unlocked()) return;
    const f = this.current();
    if (action === 'berry' && this.key === 'kitchen') {
      this.react(f, 'eat');
      this.care(f, 0, 12);
    } else if (action === 'water' && this.key === 'kitchen') {
      this.react(f, 'sip');
      this.care(f, 1, 14);
    } else if (action === 'pet') {
      this.react(f, 'pet');
      this.care(f, 2, 2);
    }
  }
  current() {
    return this.friends[state.selected];
  }
  select(id) {
    if (state.selected !== id) {
      document.querySelector('#quick-look')?.remove();
      state.selected = id;
      save();
      this.update();
    }
  }
  pos(e, plane) {
    this.cast(e);
    return this.ray.ray.intersectPlane(plane, V());
  }
  down(e) {
    if (this.autoPour || this.drag || this.key === 'forest' || !unlocked() || e.button !== 0)
      return;
    this.cast(e);
    const { tag, point } = this.pick();
    const hit = tag?.userData.hit || { kind: 'camera', id: '' };
    if (hit.kind === 'friend' || hit.kind === 'head') this.select(hit.id);
    const f = this.friends[hit.id],
      n = f?.root || tag;
    const base = n?.getWorldPosition(V()) || V();
    const plane = new T.Plane().setFromNormalAndCoplanarPoint(
      this.camera.getWorldDirection(V()),
      point || base
    );
    this.drag = {
      ...hit,
      n,
      f,
      pid: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      base,
      local: n?.position.clone(),
      rot: n?.rotation.clone(),
      parent: n?.parent,
      plane,
      offset: base.clone().sub(point || base),
      pose: f?.pose,
      turn: this.turn,
      focus: this.focus,
      moved: false,
      fill: this.water,
      paint: null
    };
    this.render.domElement.setPointerCapture(e.pointerId);
  }
  near(e, f, local, radius) {
    const p = this.project(f.root.localToWorld(V(...local)));
    const q = this.project(
      f.root.localToWorld(V(local[0] + radius, local[1], local[2]))
    );
    return (
      Math.hypot(e.clientX - p.x, e.clientY - p.y) <
      Math.max(12, Math.abs(q.x - p.x))
    );
  }
  target(e, local, r) {
    const ordered = Object.values(this.friends).sort(
      (a, b) => b.root.position.z - a.root.position.z
    );
    return ordered.find((f) => this.near(e, f, local, r));
  }
  faceNear(e, f, local, radius) {
    const world = f.head.localToWorld(V(...local));
    const forward = V(0, 0, 1).transformDirection(f.head.matrixWorld);
    if (forward.dot(this.camera.getWorldDirection(V()).negate()) < 0.12)
      return false;
    const p = this.project(world),
      unit = this.host.clientHeight / (this.camera.top - this.camera.bottom);
    return Math.hypot(e.clientX - p.x, e.clientY - p.y) < radius * unit;
  }
  mouthAt(e) {
    return Object.values(this.friends).find((f) =>
      this.faceNear(e, f, [0, -0.103, 0.47], 0.175)
    );
  }

  seatAt(e, d) {
    const h = this.pick(d.n).tag?.userData.hit?.id;
    if (this.room.seats[h]) return h;
    for (const [id, v] of Object.entries(this.room.seats)) {
      const p = this.project(v);
      if (
        Math.hypot(e.clientX - p.x, e.clientY - p.y) <
        this.host.clientHeight * 0.09
      )
        return id;
    }
    return '';
  }
  move(e) {
    const d = this.drag;
    if (!d || d.pid !== e.pointerId) return;
    if (
      e.clientX < 0 ||
      e.clientY < 0 ||
      e.clientX >= innerWidth ||
      e.clientY >= innerHeight
    ) {
      this.cancel();
      return;
    }
    const dx = e.clientX - d.sx,
      dy = e.clientY - d.sy;
    d.moved ||= Math.hypot(dx, dy) > 5;
    if (!d.moved) return;
    this.cast(e);
    const { id, n, f } = d;
    if (d.kind === 'camera') {
      if (this.host.clientWidth / this.host.clientHeight < 0.84)
        this.focus = clamp(d.focus - dx / 105, -2.4, 2.4);
      else this.turn = clamp(d.turn - dx / 420, -0.48, 0.48);
      this.cameraAt();
    } else if (d.kind === 'head') {
      if (this.key === 'wardrobe') {
        f.root.rotation.y = f.angle + dx * 0.014;
      } else this.react(f, 'pet');
    } else if (['schoolbell','schoolseat','chalkboard','globe','schoolbook'].includes(id)) {
      if(id==='globe')n.userData.sphere.rotation.y=dx*.022;
    } else if (id === 'door') {
      n.rotation.y = clamp(d.rot.y - Math.max(dx, -dy) * 0.018, -2.35, 0);
      this.room.nodes.berry.visible = n.rotation.y < -0.78;
    } else if (id === 'lid') {
      n.rotation.x = clamp(d.rot.x - dy * 0.023, 0, 1.75);
      this.room.nodes.bear.visible =
        n.rotation.x > 0.55 || !!this.room.nodes.bear.userData.owner;
    } else if (id === 'page') {
      n.rotation.z = clamp(d.rot.z - dx * 0.02, 0, 3.06);
    } else if (id.startsWith('curtain')) {
      n.scale.x = clamp(1 - Math.abs(dx) * 0.012, 0.27, 1);
      this.sun.intensity = 2.15 + (1 - n.scale.x) * 0.5;
    } else if (id === 'swing') this.swing = clamp(dx * 0.012, -0.55, 0.55);
    else if (id === 'tap') {
      n.rotation.y = d.rot.y + dx * 0.025;
      const tub = this.room.nodes.tub;
      tub.children[1].scale.y = clamp(0.14 + Math.abs(dx) * 0.001, 0.14, 0.26);
      const v = n.getWorldPosition(V());
      this.particle(v.add(V(0.22, -0.05, 0.12)), 0xa4d2dc);
    } else if (
      ![
        'chest',
        'fridge',
        'sofa',
        'bed',
        'tub',
        'toilet',
        'board',
        'lamp'
      ].includes(id) &&
      !id.startsWith('plot')
    ) {
      const dest = this.pos(e, d.plane)?.add(d.offset);
      if (!dest) return;
      if (d.kind === 'friend') {
        f.walk = null;
        f.pose = 'lift';
        dest.y = Math.max(0.35, dest.y + 0.17);
        f.root.position.copy(dest);
        d.seat = this.seatAt(e, d);
        this.seatRing.visible = !!d.seat;
        if (d.seat) this.seatRing.position.copy(this.room.seats[d.seat]);
        if (d.seat) f.shadow.position.copy(this.room.seats[d.seat]).y = 0.107;
      } else {
        if (n.parent !== this.root) this.root.attach(n);
        n.position.copy(dest);
        if (id === 'ball') delete n.userData.roll;
        if (id === 'bear' && n.userData.owner) {
          const owner = this.friends[n.userData.owner];
          if (owner) owner.held = null;
        }
        if (id === 'pitcher') {
          n.rotation.z = clamp((d.sx - e.clientX) * 0.015, -0.95, 1.08);
          this.checkPour();
        }
        if (id === 'rouge' || id === 'lip') {
          const target = this.target(e, [0, 1.27, 0.42], 0.63);
          if (target) {
            for (const side of id === 'lip' ? ['lip'] : ['left', 'right']) {
              const x = side === 'lip' ? 0 : side === 'left' ? -0.334 : 0.334,
                y = side === 'lip' ? -0.1 : -0.094;
              if (
                this.faceNear(
                  e,
                  target,
                  [x, y, 0.43],
                  side === 'lip' ? 0.12 : 0.145
                )
              ) {
                d.paint ??= {
                  target,
                  side,
                  level: target.data.look[side] || 0
                };
                if (d.paint.side === side && d.paint.target === target) {
                  d.paint.level = clamp(d.paint.level + 0.05, 0, 1);
                  if (side !== 'lip') {
                    let q = target.cheeks[side === 'left' ? 0 : 1];
                    q.visible = true;
                    q.scale
                      .set(0.081, 0.038, 0.014)
                      .multiplyScalar(0.7 + 0.38 * d.paint.level);
                  }
                }
              }
            }
          }
        }
        if (['soap', 'shower', 'towel', 'dryer', 'brush'].includes(id)) {
          const t = this.target(e, [0, 0.88, 0.18], 0.64);
          if (t && Math.hypot(e.clientX - d.lastX, e.clientY - d.lastY) > 1) {
            const loc = t.root.worldToLocal(this.pos(e, d.plane));
            this.wash(t, id, loc);
            d.washed = t;
          }
        }
        if (
          id === 'wand' &&
          Math.hypot(e.clientX - d.lastX, e.clientY - d.lastY) > 3
        )
          this.particle(n.position, 0xffcf69);
      }
    }
    d.vx = e.clientX - d.lastX;
    d.vy = e.clientY - d.lastY;
    d.lastX = e.clientX;
    d.lastY = e.clientY;
  }
  setCup(fill) {
    const water = this.room.nodes.cup?.userData.water;
    if (!water) return;
    water.visible = fill > 0.02;
    water.position.y = 0.047 + 0.195 * fill;
    water.scale.x = water.scale.z = 0.855 + 0.14 * fill;
  }
  checkPour() {
    const p = this.room.nodes.pitcher,
      c = this.room.nodes.cup;
    if (!p || !c) return false;
    const sp = this.project(p.localToWorld(V(-0.14, 0.46, 0))),
      rim = this.project(c.localToWorld(V(0, 0.27, 0))),
      unit = this.host.clientHeight / (this.camera.top - this.camera.bottom);
    return (
      p.rotation.z > 0.42 &&
      Math.abs(sp.x - rim.x) < unit * 0.17 &&
      rim.y - sp.y > 0 &&
      rim.y - sp.y < unit * 0.96
    );
  }
  wash(f, id, loc) {
    f.dirt ??= [];
    loc.x = clamp(loc.x, -0.4, 0.4);
    loc.y = clamp(loc.y, 0.35, 1.53);
    loc.z = 0.4;
    if (id === 'soap' && f.dirt.length < 22) {
      const n = oval(
        f.body,
        0xfff6de,
        loc.x,
        loc.y,
        loc.z,
        0.058,
        0.058,
        0.052
      );
      f.dirt.push(n);
    }
    if (id === 'shower' || id === 'towel' || id === 'dryer')
      f.dirt = f.dirt.filter((n) => {
        if (n.position.distanceTo(loc) > 0.28) return true;
        f.body.remove(n);
        return false;
      });
    this.react(f, 'pet');
  }
  restoreNode(d) {
    if (!d.n) return;
    if (d.n.parent !== d.parent) d.parent.attach(d.n);
    d.n.position.copy(d.local);
    d.n.rotation.copy(d.rot);
    if (d.n.userData.owner) this.friends[d.n.userData.owner].held = d.n;
  }
  cancel() {
    this.pendingItem=null;if(this.autoPour){const a=this.autoPour;a.pitcher.position.copy(a.origin);a.pitcher.rotation.copy(a.rotation);this.autoPour=null}
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    this.restoreNode(d);
    if (d.f) d.f.pose = d.pose;
    if (d.id === 'pitcher') {
      this.water = d.fill;
      this.setCup(this.water);
    }
    if (d.id === 'lid')
      this.room.nodes.bear.visible =
        d.n.rotation.x > 0.55 || !!this.room.nodes.bear.userData.owner;
    if (d.id === 'door') this.room.nodes.berry.visible = d.n.rotation.y < -0.78;
    if (d.paint) this.rebuild(d.paint.target.id);
    this.free(d);
  }
  free(d) {
    if (this.seatRing) this.seatRing.visible = false;
    const c = this.render.domElement;
    if (c.hasPointerCapture(d.pid)) c.releasePointerCapture(d.pid);
  }
  react(f, a) {
    f.action = a;
    f.until = performance.now() / 1000 + 1.15;
  }
  care(f, index, value) {
    const d = f.data;
    d.stats[index] = Math.min(100, d.stats[index] + value);
    d.bond++;
    this.select(f.id);
    tone((index + Object.keys(names).indexOf(f.id)) % 5);
    save();
    this.update();
  }
  persist(f) {
    f.data.spots ??= {};
    f.data.spots[this.key] = {
      x: f.root.position.x,
      z: f.root.position.z,
      seat: this.room.seats[f.pose] ? f.pose : '',
      angle: f.root.rotation.y
    };
    save();
  }
  sit(f, id, reward = true) {
    const v = this.room.seats[id];
    f.root.position.copy(v);
    f.pose = id;
    f.root.rotation.y = id === 'bed' ? -0.76 : 0;
    if (id === 'bed') f.data.sleep = true;
    if (reward) {
      for (const other of Object.values(this.friends)) {
        if (other === f || other.pose !== id) continue;
        other.pose = 'stand';
        other.root.position.set(
          clamp(v.x + 1.32, -2.9, 2.9),
          0.11,
          Math.min(1.65, v.z + 1.24)
        );
        this.persist(other);
      }
      this.care(f, id === 'bed' ? 4 : id === 'toilet' ? 5 : 2, 5);
      this.persist(f);
    }
  }
  up(e) {
    const d = this.drag;
    if (!d || d.pid !== e.pointerId) return;
    if (!unlocked()) {
      this.cancel();
      return;
    }
    this.drag = null;
    this.free(d);
    this.cast(e);
    const { id, n, f } = d;
    let keep = false;
    const selectedItem=this.pendingItem;
    this.pendingItem=null;
    if (!d.moved && selectedItem && selectedItem.visible){
      if(selectedItem.name==='pitcher' && id==='cup'){
        const pitcher=selectedItem;this.autoPour={pitcher,origin:pitcher.position.clone(),rotation:pitcher.rotation.clone()};
        pitcher.rotation.z=1.06;
        const tip=V(-.14,.46,0).applyQuaternion(pitcher.quaternion);
        pitcher.position.copy(n.position).add(V(0,.66,0)).sub(tip);
        return;
      }
      if(f && ['head','friend'].includes(d.kind)){
        if(['berry','snack','cup'].includes(selectedItem.name) && this.mouthAt(e)!==f){this.notice('입 가까이를 톡 눌러 주세요');this.pendingItem=selectedItem;return}
        this.drag={...d,kind:'object',id:selectedItem.name,n:selectedItem,f:null,moved:true,parent:selectedItem.parent,local:selectedItem.position.clone(),rot:selectedItem.rotation.clone()};
        return this.up(e);
      }
    }
    if (d.kind === 'camera') {
      if (!d.moved) {
        const p = this.pos(e, new T.Plane(V(0, 1, 0), -0.11)),
          f = this.current();
        if (p && p.z > -0.7 && p.z < 2.6) {
          f.pose = 'stand';
          f.walk = { dest: V(clamp(p.x, -3, 3), 0.11, clamp(p.z, -0.7, 1.95)) };
        }
      }
      return;
    }
    if (d.kind === 'head') {
      if (this.key === 'wardrobe') {
        f.angle = f.root.rotation.y;
        this.persist(f);
      } else {
        if (f.pose === 'bed') {
          f.data.sleep = false;
          f.pose = 'stand';
          f.root.position.y = 0.12;
          this.persist(f);
        }
        this.react(f, d.pose === 'bed' ? 'stretch' : 'pet');
        if (d.moved) this.care(f, 2, 2);
      }
      return;
    }
    if (d.kind === 'friend') {
      if (d.moved) {
        const seat = this.seatAt(e, d);
        if (seat) this.sit(f, seat);
        else {
          const p = this.pos(e, new T.Plane(V(0, 1, 0), -0.11));
          f.root.position.set(
            clamp(p.x, -3.1, 3.1),
            0.11,
            clamp(p.z, -1.2, 1.9)
          );
          f.pose = 'stand';
          f.data.sleep = false;
          this.persist(f);
        }
      }
      return;
    }
    if (id === 'page' && d.moved) {
      const reader = this.current();
      this.react(reader, 'pet');
      if (reader.id === 'blue') this.care(reader, 2, 3);
    }
    if (
      (d.moved && ['door', 'lid', 'page', 'tap', 'swing'].includes(id)) ||
      id.startsWith('curtain')
    )
      return;
    const t = this.target(e, [0, 0.83, 0.07], 0.72),
      mouth = this.mouthAt(e);
    if (
      id === 'pond' ||
      id === 'butterfly' ||
      id === 'bubbles' ||
      id === 'flush' ||
      id === 'basin'
    ) {
      const t = this.current();
      if (id === 'basin' && t.pose !== 'basin') {
        this.react(t, 'wash');
        this.care(t, 3, 2);
      }
      if (id === 'flush') this.react(t, 'surprise');
      if (id === 'pond' || id === 'butterfly') {
        t.walk = {
          dest: V(
            clamp(n.position.x - 0.64, -2.8, 2.8),
            0.11,
            n.position.z + 0.56
          )
        };
        this.care(t, 2, 2);
      }
      for (let i = 0; i < 10; i++)
        this.particle(
          n.position
            .clone()
            .add(V(Math.sin(i) * 0.18, 0.5 + i * 0.055, Math.cos(i) * 0.15)),
          id === 'butterfly' ? 0xffcc8b : 0xa4d9df
        );
      return;
    }
    if (['schoolbell', 'schoolseat', 'chalkboard', 'globe', 'schoolbook'].includes(id)) {
      if (id === 'schoolseat') {
        this.sit(this.current(), id);
        return;
      }
      if (id === 'chalkboard') {
        const hit = this.pick();
        if (hit.tag !== n) return;
        chalkMark(n, hit.point, this.current().id === 'moss' ? 'leaf' : 'star');
      }
      if (id === 'globe') n.userData.spin = 2.8;
      if (id === 'schoolbell') n.userData.ring = 1;
      if (id === 'schoolbook') {
        const open = !n.userData.page.visible;
        n.userData.cover.rotation.z = open ? 2.4 : 0;
        n.userData.page.visible = open;
        if (!open) return;
      }
      tone({ chalkboard: 1, globe: 2, schoolbook: 0, schoolbell: 4 }[id]);
      const student = this.current();
      const lesson = schoolLesson(student.data, student.id, id);
      if (lesson) {
        this.react(student, lesson.action);
        if (lesson.earned) {
          this.care(student, 2, 3);
          this.notice(lesson.complete ? `${lesson.message} 활동 별 3개를 모았어요!` : `${lesson.message} 활동 별 ${student.data.schoolStars}/3`);
        } else {
          this.notice(lesson.message);
        }
      } else {
        this.react(student, id === 'schoolbell' ? 'surprise' : 'schoolRead');
      }
      const observers = Object.values(this.friends).filter(friend =>
        friend !== student && friend.pose !== 'bed'
      );
      for (const observer of observers) {
        observer.lookAtProp = { x: n.position.x, until: this.last + 1500 };
        if (lesson?.complete) this.react(observer, lesson.action);
      }
      if (lesson?.complete && observers.length) {
        if (id === 'chalkboard') {
          chalkMark(n, n.localToWorld(V(.98, .28, .134)), 'leaf');
        } else if (id === 'schoolbell') {
          tone(2, .035);
          for (const observer of observers) this.particle(
            observer.root.position.clone().add(V(0, 1.45, .2)), 0xffd283
          );
        }
        this.notice(lesson.shared);
      }
      return;
    }
    if (id === 'lamp') {
      this.light = !this.light;
      this.sun.intensity = this.light ? 2.15 : 0.55;
      tone(1);
      return;
    }
    if (!d.moved) {
      if(id==='lid'){n.rotation.x=n.rotation.x>.55?0:1.58;this.room.nodes.bear.visible=n.rotation.x>.55||!!this.room.nodes.bear.userData.owner;tone(1);return}
      if(id==='door'){n.rotation.y=n.rotation.y<-.78?0:-2.25;this.room.nodes.berry.visible=n.rotation.y<-.78;tone(1);return}
      if(id==='page'){n.rotation.z=n.rotation.z>1?0:2.85;tone(2);return}
      if(this.room.seats[id]){this.sit(this.current(),id);return}
      if(sets[id]){Object.assign(this.current().data.look,sets[id]);this.rebuild(state.selected);save();tone(1);return}
      if (id.startsWith('placed')) {
        const a = state.pet.furniture[this.key][Number(id.slice(6))];
        a.rotation = n.rotation.y += Math.PI / 4;
        save();
        tone(1);
      }
      if(['berry','snack','cup','bear','pitcher','wand'].includes(id)){
        if(id==='cup'&&this.water<.65){this.notice('물병을 누른 뒤 컵을 눌러 주세요');return}
        if(id==='bear'&&n.userData.owner){this.friends[n.userData.owner].held=null;delete n.userData.owner;this.room.moving.attach(n);n.position.copy(n.userData.home);return}
        this.pendingItem=n;tone(0);
        this.notice(id==='pitcher'?'물을 받을 컵을 눌러 주세요':['berry','snack','cup'].includes(id)?'친구의 입을 눌러 주세요':'건네줄 친구를 눌러 주세요');
        return;
      }
      if (id === 'board') this.onCook?.();
      if (id.startsWith('plot')) this.plot(id, 'harvest');
      return;
    }
    if (id === 'bear') {
      if (t) {
        if (n.userData.owner) delete n.userData.owner;
        t.hold.attach(n);
        n.position.set(0, 0.01, 0);
        n.rotation.set(0, 0, 0);
        n.userData.owner = t.id;
        t.held = n;
        this.care(t, 2, t.id === 'cream' ? 9 : 6);
        keep = true;
      } else if (n.userData.owner) {
        delete n.userData.owner;
        this.room.moving.attach(n);
        n.position.copy(n.userData.home);
        keep = true;
      }
    }
    if ((id === 'berry' || id === 'snack') && mouth) {
      this.react(mouth, 'eat');
      this.care(mouth, 0, 12);
      n.visible = false;
      const currentRoom = this.room;
      setTimeout(() => {
        if (this.room === currentRoom && n.parent)
          n.visible =
            id === 'snack' || currentRoom.nodes.door.rotation.y < -0.78;
      }, 1150);
    }
    if (id === 'cup' && mouth && this.water >= 0.65) {
      this.water = 0;
      this.setCup(0);
      this.react(mouth, 'sip');
      this.care(mouth, 1, 14);
    }
    if (sets[id] && t) {
      Object.assign(t.data.look, sets[id]);
      this.select(t.id);
      this.rebuild(t.id);
      save();
      tone(1);
      this.update();
    }
    if (id === 'ribbon') {
      const target = this.target(e, [0, 1.41, 0.29], 0.65) || t;
      if (target && target.data.look.decor.length < 16) {
        const p = this.pos(
          e,
          new T.Plane().setFromNormalAndCoplanarPoint(
            this.camera.getWorldDirection(V()),
            target.head.getWorldPosition(V())
          )
        );
        if (p) {
          target.head.worldToLocal(p);
          target.data.look.decor.push({
            key: 'bow',
            x: clamp(p.x, -0.52, 0.52),
            y: clamp(-(p.y + 0.02), -0.5, 0.07),
            angle: 0,
            size: 0.24
          });
          this.select(target.id);
          this.rebuild(target.id);
          save();
          tone(1);
        }
      }
    }
    if (d.paint) {
      d.paint.target.data.look[d.paint.side] = d.paint.level;
      this.rebuild(d.paint.target.id);
      save();
    }
    if (id === 'plate' && this.pick(n).tag?.name === 'basin') {
      n.children[1].visible = false;
      this.care(this.current(), 3, 3);
    }
    if (d.washed) this.care(d.washed, 3, 2);
    if (id === 'pillow' && this.key === 'bedroom') {
      const v = this.room.seats.bed;
      n.position.copy(v).add(V(-0.64, 0.055, -0.13));
      keep = true;
    }
    if (id === 'quilt' && t?.pose === 'bed') {
      n.position.copy(t.root.position).add(V(0, 0.44, 0.16));
      n.scale.x = 1.58;
      keep = true;
      this.care(t, 4, 6);
    }
    if (id === 'ball') {
      n.userData.roll = {
        vx: clamp((d.vx || e.clientX - d.sx) * 0.065, -2, 2),
        vz: clamp((d.vy || 0) * 0.04, -1, 1),
        t: 0
      };
      n.position.set(
        clamp(n.position.x, -2.5, 2.5),
        0.34,
        clamp(n.position.z, 0.3, 1.7)
      );
      keep = true;
    }
    if (id === 'seed' || id === 'can') {
      const target = this.pick(n).tag?.name;
      if (target?.startsWith('plot')) this.plot(target, id);
    }
    if (id.startsWith('placed')) {
      const floor = this.pos(e, new T.Plane(V(0, 1, 0), -0.09));
      if (floor) n.position.copy(floor);
      const a = state.pet.furniture[this.key][Number(id.slice(6))];
      n.position.set(
        clamp(n.position.x, -2.8, 2.8),
        0.09,
        clamp(n.position.z, 0.45, 1.7)
      );
      Object.assign(a, {
        x: n.position.x / 6 + 0.5,
        y: n.position.z / 3 + 0.4,
        rotation: n.rotation.y
      });
      save();
      keep = true;
    }
    if (id === 'wand' && t) {
      t.hold.attach(n);
      n.position.set(0.39, 0.02, 0.06);
      n.rotation.x = -1.1;
      keep = true;
      this.care(t, 2, 2);
    }
    if (!keep) this.restoreNode(d);
  }
  plot(id, action) {
    const i = id.slice(4),
      g = state.pet.garden,
      p = g[i];
    if (action === 'seed' && !p) g[i] = { water: 0, mature: false };
    else if (action === 'can' && p) {
      p.water++;
      p.mature = p.water >= 3;
    } else if (action === 'harvest' && p?.mature) {
      delete g[i];
      state.pet.flowers++;
    } else return;
    save();
    this.show(this.key);
  }
  rebuild(id) {
    const f = this.friends[id],
      p = f.root.position.clone(),
      rot = f.root.rotation.y;
    if (f.held) this.root.attach(f.held);
    this.root.remove(f.root);
    release(f.root);
    const q = friend(this.root, id, state.friends[id]);
    Object.assign(q, {
      pose: f.pose,
      shadow: f.shadow,
      angle: rot,
      held: f.held
    });
    q.root.position.copy(p);
    q.root.rotation.y = rot;
    if (q.held) {
      q.hold.attach(q.held);
      q.held.position.set(0, 0.01, 0);
    }
    this.friends[id] = q;
  }
  particle(p, c) {
    if (this.effects.length > 25) return;
    const n = oval(this.root, c, p.x, p.y, p.z, 0.033, 0.035, 0.033);
    n.userData.fx = true;
    this.effects.push({ n, age: 0 });
  }
  loop(ms) {
    if (!this.running || this.host.hidden) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.09, (ms - this.last) / 1000 || 0);
    if (this.last) {
      this.frames.push(ms - this.last);
      if (this.frames.length > 180) this.frames.shift();
    }
    this.last = ms;
    for (const f of Object.values(this.friends)) {
      if (f.walk) {
        f.root.position.lerp(f.walk.dest, Math.min(1, dt * 3));
        if (f.root.position.distanceTo(f.walk.dest) < 0.026) f.walk = null;
      }
      if (
        !f.walk &&
        f.pose === 'stand' &&
        this.drag?.id === 'ball' &&
        f.id === 'gold'
      )
        this.react(f, 'bat');
      if (f.pose === 'swing') {
        const a = this.room.nodes.swing.rotation.x;
        f.root.position.z = -0.88 - 1.8 * Math.sin(a);
        f.root.position.y = 0.66 + 1.8 * (1 - Math.cos(a));
      }

      if (!(this.drag?.f === f && this.drag.seat))
        f.shadow.position.set(f.root.position.x, 0.105, f.root.position.z);
      f.shadow.visible = !this.room.seats[f.pose];
      f.gaze =
        this.drag && !this.drag.f
          ? clamp(
              (this.drag.n?.position.x - f.root.position.x) * 0.18,
              -0.34,
              0.34
            )
          : f.lookAtProp?.until > ms
            ? clamp((f.lookAtProp.x - f.root.position.x) * 0.25, -0.5, 0.5)
            : 0;
      animate(f, ms / 1000);
    }
    if ((this.drag?.id === 'pitcher'||this.autoPour) && this.checkPour()) {
      this.water = Math.min(1, this.water + dt * 0.82);
      const c = this.room.nodes.cup;
      this.setCup(this.water);
      const a = this.room.nodes.pitcher.localToWorld(V(-0.16, 0.46, 0)),
        b = c.localToWorld(V(0, 0.27, 0));
      this.particle(a.lerp(b, (ms % 260) / 260), 0x83c4ce);
    }
    if(this.autoPour&&this.water>=1){const {pitcher,origin,rotation}=this.autoPour;pitcher.position.copy(origin);pitcher.rotation.copy(rotation);this.autoPour=null;tone(2)}
    const ball = this.room.nodes.ball,
      r = ball?.userData.roll;
    if (r) {
      r.t += dt;
      ball.position.x += r.vx * dt;
      ball.position.z += r.vz * dt;
      ball.rotation.z -= r.vx * dt * 3;
      if (Math.abs(ball.position.x) > 2.8) {
        r.vx *= -1;
        ball.position.x = clamp(ball.position.x, -2.8, 2.8);
      }
      ball.position.z = clamp(ball.position.z, 0.35, 1.65);
      for (const f of Object.values(this.friends))
        if (
          f.id !== r.last &&
          Math.abs(ball.position.x - f.root.position.x) < 0.38
        ) {
          r.last = f.id;
          r.vx = ball.position.x > 0 ? -1.65 : 1.65;
          this.react(f, 'bat');
        }
      if (r.t > 4.5) delete ball.userData.roll;
    }
    if (this.key === 'bedroom' && this.room.nodes.quilt.scale.x > 1)
      this.room.nodes.quilt.scale.y = 1 + 0.05 * Math.sin(ms * 0.0025);
    const selected = this.current();
    if (selected) {
      this.indicator.visible =
        this.key !== 'forest' && !this.room.seats[selected.pose];
      this.indicator.position.set(
        selected.root.position.x,
        0.122,
        selected.root.position.z
      );
    }
    if (this.room.nodes.butterfly) {
      const b = this.room.nodes.butterfly;
      b.position.y = 1.38 + 0.16 * Math.sin(ms * 0.002);
      b.position.x = 1.43 + 0.32 * Math.sin(ms * 0.0014);
      for (const w of b.children) w.rotation.y = 0.58 * Math.sin(ms * 0.013);
    }
    const {globe,schoolbell}=this.room.nodes;
    if(globe?.userData.spin){globe.userData.sphere.rotation.y+=globe.userData.spin*dt;globe.userData.spin=Math.max(0,globe.userData.spin-dt*1.6)}
    if(schoolbell?.userData.ring){schoolbell.userData.ring=Math.max(0,schoolbell.userData.ring-dt);schoolbell.userData.bell.rotation.z=Math.sin(ms*.025)*.55*schoolbell.userData.ring}
    if (this.room.nodes.swing) {
      this.room.nodes.swing.rotation.x = this.swing * Math.sin(ms / 435);
      this.swing *= Math.exp(-dt * 0.66);
    }
    for (const a of this.effects) {
      a.age += dt;
      a.n.position.y -= dt * 0.34;
      if (a.age > 0.53) this.root.remove(a.n);
    }
    this.effects = this.effects.filter((a) => a.age <= 0.53);
    if (ms - this.shadowAt > (this.drag ? 80 : 140)) {
      this.render.shadowMap.needsUpdate = true;
      this.shadowAt = ms;
    }
    this.render.render(this.scene, this.camera);
  }
}
