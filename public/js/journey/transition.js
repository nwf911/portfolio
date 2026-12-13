import { add, sub, scale, mix, unit, clamp, smooth, ease, turn } from './scene-math.js';

// Which state the scene is in at page position y: [from, to, how far between them].
export function locate(holds, y) {
  for (let k = 0; k < holds.length; k++) {
    if (y <= holds[k][1]) {
      if (y >= holds[k][0] || k === 0) return [k, k, 0];
      return [k - 1, k, clamp((y - holds[k - 1][1]) / (holds[k][0] - holds[k - 1][1]))];
    }
  }
  return [holds.length - 1, holds.length - 1, 0];
}

// The camera between two ends of a stretch. An end that is a snapshot (see `route`) starts or
// finishes the path where the camera actually was, moving along its own line of sight.
export function camera(poses, distance, from, to, travel, snapA, snapB) {
  const a = poses[from], b = poses[to];
  if (from === to) return [a.eye, a.centre];
  const side = to % 2 ? 1 : -1, t = ease(travel);
  const along = snap => add(snap.eye, scale(unit(sub(snap.target, snap.eye)), distance * 0.6));
  // leave by pushing on through the picture just held; arrive from one side of the next
  const startEye = snapA ? snapA.eye : a.eye, endEye = snapB ? snapB.eye : b.eye;
  const leave = snapA ? along(snapA) : add(a.eye, add(scale(a.forward, distance * (from ? 0.8 : 0.2)), add(scale(a.right, side * 1.3), scale(a.up, 0.35))));
  const arrive = snapB ? along(snapB) : add(sub(b.centre, scale(turn(b.forward, side * 34), distance * 1.2)), scale(b.up, 0.55));
  const s = 1 - t;
  const eye = add(add(scale(startEye, s * s * s), scale(leave, 3 * s * s * t)), add(scale(arrive, 3 * s * t * t), scale(endEye, t * t * t)));
  return [eye, mix(snapA ? snapA.target : a.centre, snapB ? snapB.target : b.centre, smooth(0.06, 0.72, travel))];
}

const PACE = 1.8, BRAKE = 5;

export function advance(shown, speed, goal, dt) {
  const gap = goal - shown, far = Math.abs(gap);
  const wanted = Math.sign(gap) * Math.min(PACE * Math.max(1, far / 1.7), Math.sqrt(2 * BRAKE * far) + 0.02);
  speed += (wanted - speed) * Math.min(1, dt * 16);
  shown = far < 0.002 || (gap > 0) !== (goal - (shown + speed * dt) > 0) ? goal : shown + speed * dt;
  if (shown === goal) speed = 0;
  return [shown, speed];
}
