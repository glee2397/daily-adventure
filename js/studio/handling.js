import { T } from './forms.js';

const clamp = T.MathUtils.clamp;
export const ground = .105;
export const doorOpen = -2.03;

export function fridgeDrag(start, dx, dy) {
  const travel = Math.abs(dx) >= Math.abs(dy) * .85 ? dx : dy;
  return clamp(start + travel * .018, doorOpen, 0);
}

export function fridgeTarget(start, end, moved) {
  if (!moved) return start < doorOpen / 2 ? 0 : doorOpen;
  if (Math.abs(end - start) < .09) return start;
  return end < start ? doorOpen : 0;
}

export function itemSupport(root, node, position, lift = 0) {
  root.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(node);
  const origin = node.getWorldPosition(new T.Vector3());
  const clearance = bounds.isEmpty() ? 0 : origin.y - bounds.min.y;
  position.y = Math.max(position.y, ground + clearance + lift);
  return position;
}

export function floorSpot(position, moving, friends, obstacles = []) {
  const allowed = (x, z) => (
    !friends.some(f => f !== moving && Math.hypot(f.root.position.x - x, f.root.position.z - z) < .92) &&
    !obstacles.some(a => Math.abs(x - a.x) < a.w / 2 + .32 && Math.abs(z - a.z) < a.d / 2 + .25)
  );
  const x = clamp(position.x, -3.0, 3.0);
  const z = clamp(position.z, -1.25, 1.95);
  for (let ring = 0; ring <= 6; ring++) {
    for (let i = 0; i < (ring ? 12 : 1); i++) {
      const a = i * Math.PI / 6;
      const nx = clamp(x + Math.cos(a) * ring * .25, -3.0, 3.0);
      const nz = clamp(z + Math.sin(a) * ring * .25, -1.25, 1.95);
      if (allowed(nx, nz)) return new T.Vector3(nx, ground, nz);
    }
  }
  return null;
}
