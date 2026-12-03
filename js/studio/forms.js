import * as T from '../three-0.160.0.js';
import { RoundedBoxGeometry } from '../round.js';
export { T };
const shapes = new Map(),
  paints = new Map();
function shape(key, fn) {
  if (!shapes.has(key)) shapes.set(key, fn());
  return shapes.get(key);
}
export function group(p, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  p.add(g);
  g.position.set(x, y, z);
  return g;
}
const grainColors = new Set([0xb1815d, 0xd7ac7d, 0xe3c39e, 0xe7cba8, 0xdfbb96]);
function finish(color) {
  const wood = grainColors.has(color),
    cloth =
      [0x588b80, 0x76a693, 0xa1bfaa, 0xcf8e85, 0xf1d6b6, 0xe8be9f].includes(
        color
      ) || typeof color === 'string';
  return wood ? 1 : cloth ? 2 : 0;
}
function surface(material, batch, kind = 0) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 studioCoord; varying float studioFinish;' +
          (batch ? ' attribute float finishType;' : '')
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nstudioCoord=position; studioFinish=' +
          (batch ? 'finishType' : kind.toFixed(1)) +
          ';'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <opaque_fragment>',
        `float rim = abs(dot(normalize(normal),normalize(vViewPosition)));
   float ink = smoothstep(.11,.19,rim);
   float band=smoothstep(.38,.44,dot(normalize(normal),normalize(vec3(-.35,.75,.57))));
   vec3 paper=diffuseColor.rgb*(.73+.31*band);
   outgoingLight=mix(vec3(.095,.069,.072),mix(paper,outgoingLight,.32),ink);
   #include <opaque_fragment>`
      )
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 studioCoord; varying float studioFinish;'
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
   vec3 p=studioCoord;
   if(studioFinish>1.5){
    float weave=sin(150.0*p.x)*sin(145.0*(p.y+p.z));
    diffuseColor.rgb*=1.0+0.034*weave;
   }else if(studioFinish>.5){
    float rings=sin((p.z+p.y)*75.0+1.1*sin(p.x*3.0)+.55*sin(p.x*7.0));
    diffuseColor.rgb*=1.0+.032*rings+.014*sin(2.0*rings+p.x*12.0);
   }`
      );
  };
  material.customProgramCacheKey = () =>
    batch ? 'studio-batch' : 'studio-' + kind;
  return material;
}
function paint(color) {
  if (!paints.has(color)) {
    const kind = finish(color),
      metal = color === 0xdaae64;
    paints.set(
      color,
      surface(
        new T.MeshStandardMaterial({
          color,
          roughness: metal ? 0.4 : kind === 2 ? 0.98 : kind === 1 ? 0.73 : 0.8,
          metalness: metal ? 0.26 : 0
        }),
        false,
        kind
      )
    );
  }
  return paints.get(color);
}
function mesh(p, geo, c, x, y, z) {
  const m = new T.Mesh(geo, typeof c === 'object' ? c : paint(c));
  m.castShadow = m.receiveShadow = true;
  p.add(m);
  m.position.set(x, y, z);
  return m;
}
export function oval(p, c, x, y, z, a, b, d) {
  const m = mesh(
    p,
    shape(Math.max(a, b, d) >= 0.43 ? 'orb-large' : 'orb-small', () =>
      Math.max(a, b, d) >= 0.43
        ? new T.SphereGeometry(1, 24, 16)
        : new T.SphereGeometry(1, 14, 10)
    ),
    c,
    x,
    y,
    z
  );
  m.scale.set(a, b, d);
  return m;
}
export function box(p, c, x, y, z, w, h, d, r = 0.08) {
  r = Math.min(r, w / 2, h / 2, d / 2);
  return mesh(
    p,
    shape(
      [w, h, d, r].join(),
      () => new RoundedBoxGeometry(w, h, d, r > 0.12 ? 2 : 1, r)
    ),
    c,
    x,
    y,
    z
  );
}
export function lathe(p, c, profile) {
  const key = JSON.stringify(profile);
  return mesh(
    p,
    shape(
      key,
      () =>
        new T.LatheGeometry(
          profile.map(([r, y]) => new T.Vector2(r, y)),
          32
        )
    ),
    c,
    0,
    0,
    0
  );
}
export function tube(p, c, x, y, z, top, base, h, n = 32) {
  return mesh(
    p,
    shape(
      [top, base, h, n, 'c'].join(),
      () => new T.CylinderGeometry(top, base, h, n)
    ),
    c,
    x,
    y,
    z
  );
}
export function loop(p, c, x, y, z, r, t = 0.035) {
  return mesh(
    p,
    shape([r, t, 'r'].join(), () => new T.TorusGeometry(r, t, 6, 32)),
    c,
    x,
    y,
    z
  );
}
export function line(p, c, points, r = 0.025) {
  const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
  return mesh(
    p,
    new T.TubeGeometry(curve, Math.max(6, points.length * 3), r, 7, false),
    c,
    0,
    0,
    0
  );
}
export function shell(
  p,
  c,
  profile,
  depth = 0.82,
  pleats = 0,
  seatedFold = false
) {
  const verts = [],
    idx = [],
    N = 64;
  for (const [y, r] of profile)
    for (let j = 0; j <= N; j++) {
      const t = (2 * Math.PI * j) / N,
        k = r * (1 + pleats * Math.cos(16 * t));
      verts.push(k * Math.sin(t), y, k * Math.cos(t) * depth);
    }
  for (let i = 0; i < profile.length - 1; i++)
    for (let j = 0; j < N; j++) {
      const a = i * (N + 1) + j;
      idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (seatedFold) {
    const fold = verts.slice(),
      hem = profile[0][0];
    for (let i = 0; i < fold.length; i += 3) {
      const weight = Math.max(
        0,
        Math.min(1, (0.012 - fold[i + 1]) / (0.012 - hem))
      );
      const front = Math.max(0, fold[i + 2] / 0.45);
      fold[i + 1] += weight * (0.045 + 0.105 * front);
      fold[i + 2] += weight * 0.1 * front;
      fold[i] *= 1 + 0.044 * weight;
    }
    const folded = new T.BufferGeometry();
    folded.setIndex(idx);
    folded.setAttribute('position', new T.Float32BufferAttribute(fold, 3));
    folded.computeVertexNormals();
    g.morphAttributes.position = [folded.attributes.position];
    g.morphAttributes.normal = [folded.attributes.normal];
  }
  return mesh(p, g, c, 0, 0, 0);
}
export function bow(p, c, x, y, z, s = 1) {
  const g = group(p, x, y, z);
  for (const k of [-1, 1])
    oval(g, c, k * 0.11, 0, 0, 0.14, 0.09, 0.06).rotation.z = k * 0.25;
  oval(g, c, 0, 0, 0.035, 0.063, 0.068, 0.057);
  g.scale.setScalar(s);
  return g;
}
export function bloom(p, c, x, y, z, s = 1) {
  const g = group(p, x, y, z);
  for (let j = 0; j < 5; j++) {
    const a = j * 1.2566;
    oval(g, c, Math.sin(a) * 0.1, Math.cos(a) * 0.1, 0, 0.078, 0.09, 0.035);
  }
  oval(g, 0xfad390, 0, 0, 0.04, 0.07, 0.07, 0.038);
  g.scale.setScalar(s);
  return g;
}
export function release(p) {
  p.traverse((n) => {
    if (n.geometry && ![...shapes.values()].includes(n.geometry))
      n.geometry.dispose();
    if (n.material && ![...paints.values()].includes(n.material)) {
      n.material.map?.dispose();
      n.material.dispose();
    }
  });
}
// Draw the painted architecture as one vertex-coloured mesh. Hinged pieces stay separate.
export function batchFixed(parent) {
  parent.updateWorldMatrix(true, true);
  const pos = [],
    norm = [],
    colors = [],
    types = [],
    indices = [],
    v = new T.Vector3(),
    normalMatrix = new T.Matrix3(),
    rel = new T.Matrix4(),
    inv = parent.matrixWorld.clone().invert();
  const originals = [];
  parent.traverse((m) => {
    if (!m.isMesh || !m.material.color) return;
    for (let n = m; n && n !== parent; n = n.parent) if (n.userData.hit) return;
    const geo = m.geometry,
      p = geo.attributes.position,
      no = geo.attributes.normal;
    if (!no) return;
    rel.multiplyMatrices(inv, m.matrixWorld);
    normalMatrix.getNormalMatrix(rel);
    const offset = pos.length / 3;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(rel);
      pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(no, i).applyNormalMatrix(normalMatrix);
      norm.push(v.x, v.y, v.z);
      const c = m.material.color;
      colors.push(c.r, c.g, c.b);
      types.push(finish(c.getHex()));
    }
    if (geo.index) for (const i of geo.index.array) indices.push(i + offset);
    else for (let i = 0; i < p.count; i++) indices.push(i + offset);
    originals.push(m);
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.setAttribute('finishType', new T.Float32BufferAttribute(types, 1));
  for (const m of originals) {
    m.removeFromParent();
    if (![...shapes.values()].includes(m.geometry)) m.geometry.dispose();
  }
  const m = new T.Mesh(
    geo,
    surface(
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }),
      true
    )
  );
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
}
