/**
 * Passi fissi da eseguire in questo fotogramma. Oltre `maxSteps` il tempo in eccesso si scarta:
 * meglio rallentare che saltare, e il fotogramma dopo non deve recuperarlo.
 */
export function advanceClock(
  acc: number,
  elapsed: number,
  dt: number,
  maxSteps: number,
): { steps: number; acc: number } {
  let left = acc + elapsed;
  let steps = 0;
  while (left >= dt && steps < maxSteps) {
    left -= dt;
    steps++;
  }
  return { steps, acc: steps === maxSteps ? Math.min(left, dt) : left };
}
