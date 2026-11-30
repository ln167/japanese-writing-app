export type Point = { x: number; y: number };

const toleranceLimits = {
  forgiving: { mean: 14, endpoint: 20 },
  strict: { mean: 12, endpoint: 18 },
} as const;
export type StrokeTolerance = keyof typeof toleranceLimits;
export const defaultStrokeTolerance: StrokeTolerance = 'forgiving';

export function isStrokeTolerance(value: unknown): value is StrokeTolerance {
  return typeof value === 'string' && Object.hasOwn(toleranceLimits, value);
}

export const sampleCount = 32;

function distance(first: Point, second: Point): number {
  return Math.hypot(first.x - second.x, first.y - second.y);
}

export function pathLength(points: readonly Point[]): number {
  return points.reduce((length, point, index) => (
    index === 0 ? length : length + distance(points[index - 1], point)
  ), 0);
}

export function resample(points: readonly Point[], count = sampleCount): Point[] {
  const uniquePoints = points.filter((point, index) => (
    index === 0 || distance(point, points[index - 1]) > 0
  ));
  if (uniquePoints.length < 2 || count < 2) return [];

  const length = pathLength(uniquePoints);
  const result = [uniquePoints[0]];
  let segmentEnd = 1;
  let traversed = 0;
  let segmentLength = distance(uniquePoints[0], uniquePoints[1]);

  for (let sample = 1; sample < count - 1; sample++) {
    const target = length * sample / (count - 1);
    while (target > traversed + segmentLength && segmentEnd < uniquePoints.length - 1) {
      traversed += segmentLength;
      segmentEnd++;
      segmentLength = distance(uniquePoints[segmentEnd - 1], uniquePoints[segmentEnd]);
    }
    const start = uniquePoints[segmentEnd - 1];
    const end = uniquePoints[segmentEnd];
    const fraction = (target - traversed) / segmentLength;
    result.push({
      x: start.x + (end.x - start.x) * fraction,
      y: start.y + (end.y - start.y) * fraction,
    });
  }

  result.push(uniquePoints[uniquePoints.length - 1]);
  return result;
}

export function validateStroke(
  drawn: readonly Point[],
  reference: readonly Point[],
  tolerance: StrokeTolerance = defaultStrokeTolerance,
): boolean {
  const drawnLength = pathLength(drawn);
  const referenceLength = pathLength(reference);
  if (drawnLength < 2 || referenceLength < 2) return false;

  const lengthRatio = drawnLength / referenceLength;
  if (lengthRatio < 0.55 || lengthRatio > 1.65) return false;

  const drawnSamples = resample(drawn);
  const expectedSamples = resample(reference);
  const last = sampleCount - 1;
  const startError = distance(drawnSamples[0], expectedSamples[0]);
  const endError = distance(drawnSamples[last], expectedSamples[last]);
  const reversedError = distance(drawnSamples[0], expectedSamples[last])
    + distance(drawnSamples[last], expectedSamples[0]);
  const meanError = drawnSamples.reduce(
    (total, point, index) => total + distance(point, expectedSamples[index]), 0,
  ) / sampleCount;

  const { mean, endpoint } = toleranceLimits[tolerance];
  return meanError <= mean && startError <= endpoint && endError <= endpoint
    && startError + endError < reversedError;
}
