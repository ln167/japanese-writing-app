import { createContext, useContext, useEffect, useRef, useState, type PointerEvent } from 'react';
import type { Character } from './kana';
import { defaultStrokeTolerance, sampleCount, validateStroke, type Point } from './strokes';

export const StrokeToleranceContext = createContext(defaultStrokeTolerance);

export type WritingMode = 'learn' | 'practice' | 'recall';

type DrawingPadProps = {
  character: Character;
  mode: WritingMode;
  onComplete?: (assisted: boolean) => void;
  onCompletionChange?: (complete: boolean) => void;
};

function pointInSurface(event: PointerEvent<SVGSVGElement>): Point | undefined {
  const transform = event.currentTarget.getScreenCTM();
  if (!transform) return undefined;
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(transform.inverse());
}

function samplePath(path: SVGPathElement): Point[] {
  const length = path.getTotalLength();
  return Array.from({ length: sampleCount }, (_, index) => path.getPointAtLength(length * index / (sampleCount - 1)));
}

function line(points: Point[]): string {
  return points.map(({ x, y }) => `${x},${y}`).join(' ');
}

export default function DrawingPad(props: DrawingPadProps) {
  return <StrokeAttempt key={`${props.character.id}-${props.mode}`} {...props} />;
}

function StrokeAttempt({ character, mode, onComplete, onCompletionChange }: DrawingPadProps) {
  const tolerance = useContext(StrokeToleranceContext);
  const [accepted, setAccepted] = useState<(Point[] | null)[]>([]);
  const [current, setCurrent] = useState<Point[]>([]);
  const [rejected, setRejected] = useState<Point[]>([]);
  const [failures, setFailures] = useState(0);
  const [assisted, setAssisted] = useState(false);
  const [start, setStart] = useState<Point>();
  const [demonstration, setDemonstration] = useState<{ paths: string[]; replay: number }>();
  const [feedback, setFeedback] = useState('');
  const drawing = useRef<{ pointer: number; points: Point[] } | null>(null);
  const expectedPath = useRef<SVGPathElement>(null);
  const animationLayer = useRef<SVGGElement>(null);

  const strokeIndex = accepted.length;
  const strokeCount = character.strokes.length;
  const complete = strokeIndex === strokeCount;
  const showStart = mode === 'learn';
  const referenceOpacity = { learn: 0.3, practice: 0.15, recall: 0 }[mode];

  useEffect(() => {
    if (showStart && expectedPath.current) {
      setStart(expectedPath.current.getPointAtLength(0));
    }
  }, [showStart, strokeIndex]);

  useEffect(() => {
    if (rejected.length === 0) return;
    const timeout = window.setTimeout(() => setRejected([]), 460);
    return () => window.clearTimeout(timeout);
  }, [rejected]);

  useEffect(() => {
    animationLayer.current?.querySelectorAll('animate').forEach((animation, index) => {
      animation.beginElementAt(index * 0.75);
    });
  }, [demonstration]);

  function acceptStroke(points: Point[] | null) {
    setAccepted([...accepted, points]);
    setFailures(0);
    const completesCharacter = strokeIndex + 1 === strokeCount;
    setFeedback(completesCharacter ? 'Character complete.' : 'Good stroke.');
    if (completesCharacter) onCompletionChange?.(true);
  }

  function beginStroke(event: PointerEvent<SVGSVGElement>) {
    if (complete || drawing.current || event.button !== 0) return;
    const point = pointInSurface(event);
    if (!point) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawing.current = { pointer: event.pointerId, points: [point] };
    setDemonstration(undefined);
    setRejected([]);
    setCurrent([point]);
  }

  function moveStroke(event: PointerEvent<SVGSVGElement>) {
    if (drawing.current?.pointer !== event.pointerId) return;
    const point = pointInSurface(event);
    if (!point) return;
    drawing.current.points.push(point);
    setCurrent([...drawing.current.points]);
  }

  function cancelStroke(event: PointerEvent<SVGSVGElement>) {
    if (drawing.current?.pointer !== event.pointerId) return;
    drawing.current = null;
    setCurrent([]);
  }

  function finishStroke(event: PointerEvent<SVGSVGElement>) {
    if (drawing.current?.pointer !== event.pointerId) return;
    const points = drawing.current.points;
    const endpoint = pointInSurface(event);
    if (endpoint) points.push(endpoint);
    cancelStroke(event);
    const reference = expectedPath.current;
    if (reference && validateStroke(points, samplePath(reference), tolerance)) {
      acceptStroke(points);
      return;
    }
    setRejected(points);
    setFailures(failures + 1);
    setFeedback('Try that stroke again.');
  }

  function demonstrate(paths: string[]) {
    setDemonstration(previous => ({ paths, replay: (previous?.replay ?? 0) + 1 }));
  }

  function showHint() {
    setAssisted(true);
    demonstrate([character.strokes[strokeIndex]]);
  }

  function skipStroke() {
    setAssisted(true);
    setDemonstration(undefined);
    acceptStroke(null);
  }

  function clearDrawing() {
    drawing.current = null;
    setAccepted([]);
    setCurrent([]);
    setRejected([]);
    setFailures(0);
    setDemonstration(undefined);
    setFeedback('Drawing cleared.');
    onCompletionChange?.(false);
  }

  return (
    <div className="drawing-pad">
      <svg
        className="drawing-surface"
        viewBox="0 0 109 109"
        role="img"
        aria-label={`Drawing area. ${complete ? 'Character complete.' : `Draw stroke ${strokeIndex + 1} of ${strokeCount}.`}`}
        style={{
          display: 'block',
          width: '100%',
          maxWidth: 420,
          aspectRatio: '1',
          marginInline: 'auto',
          borderRadius: 12,
          border: '1px solid var(--line, #b9b3aa)',
          background: 'var(--paper, #faf7ef)',
          touchAction: 'none',
          userSelect: 'none',
        }}
        onPointerDown={beginStroke}
        onPointerMove={moveStroke}
        onPointerUp={finishStroke}
        onPointerCancel={cancelStroke}
        onLostPointerCapture={cancelStroke}
      >
        <path d="M0 54.5H109M54.5 0V109" stroke="var(--line, #9b9387)" strokeOpacity=".55" strokeWidth=".55" strokeDasharray="2 3" />
        <g fill="none" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round">
          {character.strokes.map((path, index) => (
            <path
              key={index}
              ref={index === strokeIndex ? expectedPath : undefined}
              d={path}
              stroke={showStart && index === strokeIndex ? 'var(--accent, #a43421)' : 'currentColor'}
              opacity={referenceOpacity}
            />
          ))}
          {showStart && start && !complete && (
            <circle cx={start.x} cy={start.y} r="2.4" fill="var(--accent, #a43421)" />
          )}
          {accepted.map((points, index) => points ? (
            <polyline key={index} points={line(points)} stroke="var(--ink, #312722)" />
          ) : (
            <path key={index} d={character.strokes[index]} stroke="var(--accent, #a43421)" strokeDasharray="1 3" />
          ))}
          {rejected.length > 0 && <polyline points={line(rejected)} stroke="#d14940" opacity=".72" />}
          {current.length > 0 && <polyline points={line(current)} stroke="var(--ink, #312722)" />}
          {demonstration && (
            <g key={demonstration.replay} ref={animationLayer}>
              {demonstration.paths.map((path, index) => (
                <path
                  key={index}
                  d={path}
                  pathLength="1"
                  stroke="var(--accent, #a43421)"
                  strokeDasharray="1"
                  strokeDashoffset="1"
                >
                  <animate
                    attributeName="stroke-dashoffset"
                    from="1"
                    to="0"
                    dur=".65s"
                    begin="indefinite"
                    fill="freeze"
                  />
                </path>
              ))}
            </g>
          )}
        </g>
      </svg>
      <p className="drawing-feedback" aria-live="polite">
        {complete ? feedback : `Stroke ${strokeIndex + 1} of ${strokeCount}.${feedback ? ` ${feedback}` : ''}`}
      </p>
      <div className="drawing-controls">
        {complete ? (
          onComplete && <button type="button" className="primary" onClick={() => onComplete(assisted)}>Continue</button>
        ) : (
          <>
            {mode === 'learn' && (
              <button type="button" onClick={() => demonstrate(character.strokes)}>Watch stroke order</button>
            )}
            {failures >= 2 && (
              <button type="button" onClick={showHint}>{mode === 'recall' ? 'Show hint' : 'Show this stroke'}</button>
            )}
            {failures >= 3 && <button type="button" onClick={skipStroke}>Use guide stroke</button>}
          </>
        )}
        <button type="button" onClick={clearDrawing}>Clear</button>
      </div>
    </div>
  );
}
