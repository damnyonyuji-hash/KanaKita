import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Eye, EyeOff, RotateCcw, Volume2 } from 'lucide-react';
import { playTapSound, speakJapanese } from '../utils/audio';

export interface StrokePoint {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export interface TraceResult {
  score: number; // 0..100
  passed: boolean;
  coverage: number;
  precision: number;
}

interface KanaTracingPadProps {
  char: string;
  romaji?: string;
  initialShowGuide?: boolean;
  allowToggleGuide?: boolean;
  soundEnabled: boolean;
  disabled?: boolean;
  resultStatus?: 'none' | 'correct' | 'wrong';
  resultScore?: number | null;
  submitLabel?: string;
  onSubmit: (result: TraceResult) => void;
  onClear?: () => void;
  compact?: boolean;
}

const LOGICAL_SIZE = 280; // reference coordinate space for drawing & scoring

function getFontSpec(char: string, size: number): string {
  // Two-char yōon glyphs like きゃ need slightly smaller font so both fit cleanly in the square
  const ratio = char.length >= 2 ? 0.5 : 0.68;
  return `400 ${Math.round(size * ratio)}px "Klee One", "Noto Sans JP", serif`;
}

function drawStrokesOnContext(
  ctx: CanvasRenderingContext2D,
  strokes: StrokePoint[][],
  size: number,
  color: string,
  lineWidth: number
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const stroke of strokes) {
    if (stroke.length === 0) continue;
    if (stroke.length === 1) {
      ctx.beginPath();
      ctx.arc(stroke[0].x * size, stroke[0].y * size, lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(stroke[0].x * size, stroke[0].y * size);
    for (let i = 1; i < stroke.length - 1; i++) {
      const midX = ((stroke[i].x + stroke[i + 1].x) / 2) * size;
      const midY = ((stroke[i].y + stroke[i + 1].y) / 2) * size;
      ctx.quadraticCurveTo(stroke[i].x * size, stroke[i].y * size, midX, midY);
    }
    const last = stroke[stroke.length - 1];
    ctx.lineTo(last.x * size, last.y * size);
    ctx.stroke();
  }
  ctx.restore();
}

function evaluateTrace(
  char: string,
  strokes: StrokePoint[][],
  isMemoryMode: boolean
): TraceResult {
  const size = 140;

  const makeCanvas = () => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    return c;
  };

  // 1. Exact template glyph mask
  const tplCanvas = makeCanvas();
  const tplCtx = tplCanvas.getContext('2d')!;
  tplCtx.font = getFontSpec(char, size);
  tplCtx.textAlign = 'center';
  tplCtx.textBaseline = 'middle';
  tplCtx.fillStyle = '#000';
  tplCtx.fillText(char, size / 2, size / 2 + size * 0.03);

  // 2. Dilated tolerance template (generous halo around glyph for precision)
  const tolCanvas = makeCanvas();
  const tolCtx = tolCanvas.getContext('2d')!;
  tolCtx.font = getFontSpec(char, size);
  tolCtx.textAlign = 'center';
  tolCtx.textBaseline = 'middle';
  tolCtx.fillStyle = '#000';
  tolCtx.strokeStyle = '#000';
  tolCtx.lineJoin = 'round';
  tolCtx.lineWidth = isMemoryMode ? 24 : 16;
  tolCtx.strokeText(char, size / 2, size / 2 + size * 0.03);
  tolCtx.fillText(char, size / 2, size / 2 + size * 0.03);

  // 3. Exact user ink mask
  const usrCanvas = makeCanvas();
  const usrCtx = usrCanvas.getContext('2d')!;
  drawStrokesOnContext(usrCtx, strokes, size, '#000', 8);

  // 4. Dilated user coverage mask (allows slight hand offset when tracing over Klee One)
  const usrCovCanvas = makeCanvas();
  const usrCovCtx = usrCovCanvas.getContext('2d')!;
  drawStrokesOnContext(usrCovCtx, strokes, size, '#000', isMemoryMode ? 24 : 18);

  const tplData = tplCtx.getImageData(0, 0, size, size).data;
  const tolData = tolCtx.getImageData(0, 0, size, size).data;
  const usrData = usrCtx.getImageData(0, 0, size, size).data;
  const usrCovData = usrCovCtx.getImageData(0, 0, size, size).data;

  let tplTotal = 0;
  let tplHit = 0;
  let usrTotal = 0;
  let usrInTol = 0;

  // Sample every 2nd pixel for blazing <1ms evaluation
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const aIdx = (y * size + x) * 4 + 3;
      const isTpl = tplData[aIdx] > 40;
      const isTol = tolData[aIdx] > 30;
      const isUsr = usrData[aIdx] > 40;
      const isUsrCov = usrCovData[aIdx] > 40;

      if (isTpl) {
        tplTotal++;
        if (isUsrCov) tplHit++;
      }
      if (isUsr) {
        usrTotal++;
        if (isTol) usrInTol++;
      }
    }
  }

  // Prevent accidental single dot from passing
  if (tplTotal === 0 || usrTotal < 16) {
    return { score: 0, passed: false, coverage: 0, precision: 0 };
  }

  const coverage = tplHit / tplTotal;
  const precision = usrInTol / usrTotal;
  const rawScore = 0.58 * coverage + 0.42 * precision;
  const score = Math.min(100, Math.round(rawScore * 100));
  const threshold = isMemoryMode ? 52 : 58;

  return {
    score,
    passed: score >= threshold,
    coverage: Math.round(coverage * 100),
    precision: Math.round(precision * 100),
  };
}

export function KanaTracingPad({
  char,
  romaji,
  initialShowGuide = true,
  allowToggleGuide = true,
  soundEnabled,
  disabled = false,
  resultStatus = 'none',
  resultScore = null,
  submitLabel = 'Selesai',
  onSubmit,
  onClear,
  compact = false,
}: KanaTracingPadProps) {
  const [strokes, setStrokes] = useState<StrokePoint[][]>([]);
  const [showGuide, setShowGuide] = useState(initialShowGuide);
  const [isDrawing, setIsDrawing] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<StrokePoint[] | null>(null);

  // Reset strokes whenever target character or initial guide preference changes
  useEffect(() => {
    setStrokes([]);
    activeStrokeRef.current = null;
    setIsDrawing(false);
    setShowGuide(initialShowGuide);
  }, [char, initialShowGuide]);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const cssSize = Math.max(120, Math.round(rect.width || LOGICAL_SIZE));

    if (canvas.width !== cssSize * dpr || canvas.height !== cssSize * dpr) {
      canvas.width = cssSize * dpr;
      canvas.height = cssSize * dpr;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssSize, cssSize);

    // 1. Subtle 4-quadrant guide crosshair (matching attached screenshot!)
    ctx.save();
    ctx.strokeStyle = '#EFECE4';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cssSize / 2, 0);
    ctx.lineTo(cssSize / 2, cssSize);
    ctx.moveTo(0, cssSize / 2);
    ctx.lineTo(cssSize, cssSize / 2);
    ctx.stroke();
    ctx.restore();

    // 2. Faint model letter in Klee One (always revealed after grading so learner compares!)
    if (showGuide || resultStatus !== 'none') {
      ctx.save();
      ctx.font = getFontSpec(char, cssSize);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = resultStatus === 'none' ? '#CFD3CE' : '#D5DDD7';
      ctx.fillText(char, cssSize / 2, cssSize / 2 + cssSize * 0.03);
      ctx.restore();
    }

    // 3. User's drawn ink strokes
    const strokeColor =
      resultStatus === 'correct'
        ? '#0B733E'
        : resultStatus === 'wrong'
        ? '#D1382D'
        : '#1D231F';

    const widthScale = cssSize / LOGICAL_SIZE;
    drawStrokesOnContext(
      ctx,
      strokes,
      cssSize,
      strokeColor,
      Math.max(10, 14 * widthScale)
    );
  }, [char, showGuide, resultStatus, strokes]);

  useEffect(() => {
    redraw();
    // Redraw once Google Fonts (Klee One) finishes loading so guide glyph is crisp
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => redraw()).catch(() => {});
    }
  }, [redraw]);

  useEffect(() => {
    const onResize = () => redraw();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [redraw]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled || resultStatus !== 'none') return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormalizedPoint(e);
    const nextStroke = [pt];
    activeStrokeRef.current = nextStroke;
    setIsDrawing(true);
    setStrokes((prev) => [...prev, nextStroke]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || disabled || resultStatus !== 'none') return;
    e.preventDefault();
    const pt = getNormalizedPoint(e);
    const current = activeStrokeRef.current;
    if (!current) return;
    const prevPt = current[current.length - 1];
    // Skip ultra-tiny jitter points for cleaner strokes
    if (prevPt && Math.hypot(pt.x - prevPt.x, pt.y - prevPt.y) < 0.008) {
      return;
    }
    const updated = [...current, pt];
    activeStrokeRef.current = updated;
    setStrokes((prev) => {
      if (!prev.length) return [updated];
      const copy = [...prev];
      copy[copy.length - 1] = updated;
      return copy;
    });
  };

  const handlePointerUp = () => {
    activeStrokeRef.current = null;
    setIsDrawing(false);
  };

  const handleStartOver = () => {
    playTapSound(soundEnabled);
    setStrokes([]);
    activeStrokeRef.current = null;
    setIsDrawing(false);
    onClear?.();
  };

  const handleSubmit = () => {
    if (!strokes.length || disabled) return;
    const result = evaluateTrace(char, strokes, !initialShowGuide && !showGuide);
    onSubmit(result);
  };

  const hasInk = strokes.length > 0;

  return (
    <div className="flex w-full flex-col items-center">
      {/* Tracing Square Canvas */}
      <div
        className={`relative aspect-square w-full overflow-hidden rounded-[26px] border-2 bg-white transition-colors ${
          compact ? 'max-w-[230px] sm:max-w-[250px]' : 'max-w-[260px] sm:max-w-[290px]'
        } ${
          resultStatus === 'correct'
            ? 'border-[#0B733E]'
            : resultStatus === 'wrong'
            ? 'border-[#D1382D]'
            : 'border-[#EAE5DA]'
        }`}
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label={`Area menulis huruf ${char}`}
          className={`h-full w-full touch-none select-none ${
            disabled || resultStatus !== 'none' ? 'cursor-default' : 'cursor-crosshair'
          }`}
        />

        {/* Compact result badge tucked in top-left corner after grading */}
        {resultStatus !== 'none' && resultScore !== null && (
          <span
            className={`animate-pop absolute left-3 top-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold text-white ${
              resultStatus === 'correct' ? 'bg-[#0B733E]' : 'bg-[#D1382D]'
            }`}
          >
            {resultStatus === 'correct' && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
            {resultScore}% mirip
          </span>
        )}

        {/* Quick audio play button in top-right */}
        <button
          type="button"
          onClick={() => speakJapanese(char, { enabled: soundEnabled })}
          aria-label="Dengar pelafalan huruf"
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#FAF8F3] text-[#0B733E] transition-colors hover:bg-[#E8F5ED]"
        >
          <Volume2 className="h-4 w-4" />
        </button>

        {/* Subtle romaji cue inside bottom-left when guide is hidden (memory test!) */}
        {!showGuide && romaji && resultStatus === 'none' && (
          <span className="pointer-events-none absolute bottom-2.5 left-3 text-[11px] font-semibold text-[#8C928B]">
            {romaji}
          </span>
        )}
      </div>

      {/* Action row matching Screenshot: Start over | Done */}
      {resultStatus === 'none' && (
        <div
          className={`mt-4 flex w-full items-center justify-between gap-4 ${
            compact ? 'max-w-[230px] sm:max-w-[250px]' : 'max-w-[260px] sm:max-w-[290px]'
          }`}
        >
          <button
            type="button"
            onClick={handleStartOver}
            disabled={!hasInk}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5D665F] underline decoration-[#CFC7B7] underline-offset-4 transition-colors hover:text-[#1D231F] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Ulangi
          </button>

          <button
            type="button"
            disabled={!hasInk || disabled}
            onClick={handleSubmit}
            className={`min-w-[116px] rounded-2xl px-6 py-3 text-sm font-bold text-white transition-all sm:text-base ${
              hasInk && !disabled
                ? 'btn-primary-tactile bg-[#0B733E]'
                : 'cursor-not-allowed bg-[#87B89F]'
            }`}
          >
            {submitLabel}
          </button>
        </div>
      )}

      {/* Subtle footer credit + optional guide toggle matching Screenshot */}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-[11px] text-[#7A827C]">
        <span className="font-medium">Model huruf: Klee One</span>
        {allowToggleGuide && resultStatus === 'none' && (
          <>
            <span aria-hidden="true" className="text-[#CFC7B7]">
              ·
            </span>
            <button
              type="button"
              onClick={() => {
                playTapSound(soundEnabled);
                setShowGuide((prev) => !prev);
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#0B733E] hover:underline"
            >
              {showGuide ? (
                <>
                  <EyeOff className="h-3 w-3" />
                  Sembunyikan panduan
                </>
              ) : (
                <>
                  <Eye className="h-3 w-3" />
                  Tampilkan panduan
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
