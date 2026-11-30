import { describe, expect, it } from 'vitest';
import { pathLength, resample, validateStroke, type Point } from '../src/strokes';

const reference: Point[] = [{ x: 20, y: 35 }, { x: 50, y: 31 }, { x: 85, y: 29 }];
const shortStroke: Point[] = [{ x: 45, y: 25 }, { x: 55, y: 35 }];

describe('validateStroke', () => {
  it('accepts an exact reference stroke', () => {
    expect(validateStroke(reference, reference)).toBe(true);
  });

  it('accepts slight handwriting variation and repeated points', () => {
    const drawn = [
      { x: 22, y: 36 },
      { x: 22, y: 36 },
      { x: 35, y: 31 },
      { x: 52, y: 34 },
      { x: 68, y: 30 },
      { x: 83, y: 30 },
    ];

    expect(validateStroke(drawn, reference)).toBe(true);
  });

  it('accepts a short stroke drawn in the correct direction', () => {
    const dot = [{ x: 40, y: 38 }, { x: 44, y: 43 }];

    expect(validateStroke(dot, dot)).toBe(true);
  });

  it('rejects a reversed stroke even when both ends are close to the expected ends', () => {
    expect(validateStroke([...shortStroke].reverse(), shortStroke)).toBe(false);
  });

  it('rejects a stroke in the wrong position', () => {
    const drawn = reference.map(({ x, y }) => ({ x, y: y + 25 }));

    expect(validateStroke(drawn, reference)).toBe(false);
  });

  it('accepts a moderate offset by default and rejects it in strict mode', () => {
    const drawn = reference.map(({ x, y }) => ({ x, y: y + 13 }));

    expect(validateStroke(drawn, reference)).toBe(true);
    expect(validateStroke(drawn, reference, 'strict')).toBe(false);
  });

  it('rejects a centered stroke that is much too short', () => {
    const drawn = [{ x: 36, y: 33 }, { x: 69, y: 30 }];

    expect(validateStroke(drawn, reference)).toBe(false);
  });

  it('rejects the wrong shape when the endpoints match', () => {
    const drawn = [{ x: 20, y: 35 }, { x: 52, y: 62 }, { x: 85, y: 29 }];

    expect(validateStroke(drawn, reference)).toBe(false);
  });

  it('rejects a later stroke while the first stroke is expected', () => {
    const laterStroke = [{ x: 49, y: 14 }, { x: 43, y: 49 }, { x: 62, y: 88 }];

    expect(validateStroke(laterStroke, laterStroke)).toBe(true);
    expect(validateStroke(laterStroke, reference)).toBe(false);
  });

  it.each([
    ['an empty stroke', []],
    ['a tap', [{ x: 20, y: 35 }]],
    ['a stationary pointer', [{ x: 20, y: 35 }, { x: 20, y: 35 }]],
  ] as const)('rejects %s', (_description, drawn) => {
    expect(validateStroke(drawn, reference)).toBe(false);
  });
});

describe('stroke resampling', () => {
  const corner = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 0 }, { x: 3, y: 5 }];

  it('measures the length along the path', () => {
    expect(pathLength(corner)).toBe(8);
  });

  it('samples at equal distances along the path and keeps both ends', () => {
    expect(resample(corner, 5)).toEqual([
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 1 },
      { x: 3, y: 3 },
      { x: 3, y: 5 },
    ]);
    expect(resample(corner)).toHaveLength(32);
  });
});
