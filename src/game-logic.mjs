// BreathSwitch core logic — pure functions, no SDK / no DOM, unit-testable.
export function smooth(prev, next, alpha = 0.18) {
  if (!Number.isFinite(next)) return prev;
  if (!Number.isFinite(prev)) return next;
  return prev + alpha * (next - prev);
}
export function normalizeTrace(value, window) {
  if (!Number.isFinite(value) || !window) return 0.5;
  const { min, max } = window;
  if (!Number.isFinite(min) || !Number.isFinite(max) || max - min < 1e-6) return 0.5;
  const t = (value - min) / (max - min);
  return Math.min(1, Math.max(0, t));
}
export function updateWindow(window, value, decay = 0.002) {
  if (!Number.isFinite(value)) return window ?? { min: 0, max: 0 };
  if (!window) return { min: value, max: value };
  const min = Math.min(window.min + (value - window.min) * decay, value);
  const max = Math.max(window.max + (value - window.max) * decay, value);
  return { min, max };
}
export function isCatch(lantern, starLane, tolerance = 0.14) {
  return Math.abs(lantern - starLane) <= tolerance;
}
export function scoreRound(catches, misses) {
  const total = catches + misses;
  if (total === 0) return { catches, misses, accuracy: 0 };
  return { catches, misses, accuracy: Math.round((catches / total) * 100) };
}
export function selectedIndex(position01, count) {
  if (count <= 0) return -1;
  const idx = Math.floor(Math.min(0.999999, Math.max(0, position01)) * count);
  return idx;
}
