import React, { useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import type { FunctionPlotBlock } from '../../types.js';
import { evaluateRealFunction } from '../../../shared/mathEval.js';
import { MathText } from '../MathText.js';

interface Props {
  block: FunctionPlotBlock;
}

const DEFAULT_COLORS = ['#0284c7', '#e11d48', '#059669', '#d97706', '#475569'];

function formatPiTick(value: number): string {
  if (Math.abs(value) < 1e-9) return '0';
  const mult = value / Math.PI;
  const halves = Math.round(mult * 2);
  if (Math.abs(mult * 2 - halves) < 0.02) {
    if (halves === 2) return 'π';
    if (halves === -2) return '-π';
    if (halves === 1) return 'π/2';
    if (halves === -1) return '-π/2';
    if (halves % 2 === 0) return `${halves / 2}π`;
    return `${halves}π/2`;
  }
  return value.toFixed(2).replace(/\.?0+$/, '');
}

function formatNum(v: number): string {
  if (Math.abs(v) < 1e-9) return '0';
  return Number(v.toFixed(2)).toString();
}

export const FunctionPlotBlockView: React.FC<Props> = ({ block }) => {
  const [hoverX, setHoverX] = useState<number | null>(null);

  const W = 640;
  const H = 300;
  const PAD = { top: 20, right: 24, bottom: 38, left: 48 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const { curves, yMin, yMax, xTicks, yTicks } = useMemo(() => {
    const N = 260;
    const dx = (block.x_max - block.x_min) / N;
    const sampled = block.functions.map((fn, idx) => {
      const pts: Array<{ x: number; y: number }> = [];
      for (let i = 0; i <= N; i++) {
        const x = block.x_min + i * dx;
        const y = evaluateRealFunction(fn.expression, x);
        pts.push({ x, y });
      }
      return {
        ...fn,
        color: fn.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length],
        pts,
      };
    });

    let minY = block.y_min ?? Infinity;
    let maxY = block.y_max ?? -Infinity;
    if (block.y_min === undefined || block.y_max === undefined) {
      const finiteYs: number[] = [];
      for (const c of sampled) {
        for (const p of c.pts) {
          if (Number.isFinite(p.y) && Math.abs(p.y) < 1e6) finiteYs.push(p.y);
        }
      }
      if (finiteYs.length === 0) {
        minY = block.y_min ?? -1;
        maxY = block.y_max ?? 1;
      } else {
        const rawMin = Math.min(...finiteYs);
        const rawMax = Math.max(...finiteYs);
        const span = rawMax - rawMin || 2;
        if (block.y_min === undefined) minY = rawMin - span * 0.12;
        if (block.y_max === undefined) maxY = rawMax + span * 0.12;
      }
    }
    if (minY === maxY) {
      minY -= 1;
      maxY += 1;
    }

    const ticksX: Array<{ val: number; label: string }> = [];
    if (block.x_tick_mode === 'pi') {
      const step = Math.PI / 2;
      const start = Math.ceil(block.x_min / step - 1e-6) * step;
      for (let v = start; v <= block.x_max + 1e-6; v += step) {
        ticksX.push({ val: v, label: formatPiTick(v) });
      }
    } else {
      const count = 6;
      for (let i = 0; i <= count; i++) {
        const v = block.x_min + (i / count) * (block.x_max - block.x_min);
        ticksX.push({ val: v, label: formatNum(v) });
      }
    }

    const ticksY: Array<{ val: number; label: string }> = [];
    for (let i = 0; i <= 4; i++) {
      const v = minY + (i / 4) * (maxY - minY);
      ticksY.push({ val: v, label: formatNum(v) });
    }

    return { curves: sampled, yMin: minY, yMax: maxY, xTicks: ticksX, yTicks: ticksY };
  }, [block]);

  const toSvgX = (x: number) => PAD.left + ((x - block.x_min) / (block.x_max - block.x_min)) * plotW;
  const toSvgY = (y: number) => PAD.top + ((yMax - y) / (yMax - yMin)) * plotH;

  const buildPath = (pts: Array<{ x: number; y: number }>) => {
    const ySpan = yMax - yMin;
    let d = '';
    let penDown = false;
    let prevY = 0;

    for (const p of pts) {
      if (!Number.isFinite(p.y) || p.y < yMin - ySpan * 2 || p.y > yMax + ySpan * 2) {
        penDown = false;
        continue;
      }
      if (penDown && Math.abs(p.y - prevY) > ySpan * 1.4) {
        // Discontinuity / asymptote jump
        penDown = false;
      }
      const sx = toSvgX(p.x).toFixed(1);
      const sy = toSvgY(p.y).toFixed(1);
      d += penDown ? ` L${sx} ${sy}` : ` M${sx} ${sy}`;
      penDown = true;
      prevY = p.y;
    }
    return d.trim();
  };

  const zeroX = block.x_min <= 0 && block.x_max >= 0 ? toSvgX(0) : null;
  const zeroY = yMin <= 0 && yMax >= 0 ? toSvgY(0) : null;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    if (relX < PAD.left || relX > W - PAD.right) {
      setHoverX(null);
      return;
    }
    const xVal = block.x_min + ((relX - PAD.left) / plotW) * (block.x_max - block.x_min);
    setHoverX(xVal);
  };

  return (
    <div className="my-6 border border-slate-200 rounded-xl bg-white shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center space-x-2">
          <TrendingUp className="w-4 h-4 text-sky-600" />
          <span className="font-semibold text-xs sm:text-sm text-slate-800">
            {block.title || 'Function Plot'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          {curves.map((c, idx) => (
            <div key={idx} className="flex items-center space-x-1.5">
              <span
                className="w-3 h-1 rounded-full inline-block"
                style={{ backgroundColor: c.color }}
              />
              <span className="font-mono text-[11px] text-slate-700">
                {c.label || c.expression}
              </span>
            </div>
          ))}
        </div>
      </div>

      {block.description && (
        <div className="px-4 pt-3 text-xs sm:text-sm text-slate-600">
          <MathText text={block.description} />
        </div>
      )}

      <div className="p-3 sm:p-4">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto select-none"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverX(null)}
        >
          <defs>
            <clipPath id={`plot-clip-${block.id}`}>
              <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} />
            </clipPath>
          </defs>

          {/* Gridlines */}
          {xTicks.map((t, i) => {
            const sx = toSvgX(t.val);
            return (
              <g key={`xt-${i}`}>
                <line
                  x1={sx}
                  y1={PAD.top}
                  x2={sx}
                  y2={PAD.top + plotH}
                  className="stroke-slate-200 dark:stroke-slate-700/70"
                  strokeDasharray="3 3"
                />
                <text
                  x={sx}
                  y={PAD.top + plotH + 16}
                  textAnchor="middle"
                  fontSize="11"
                  className="fill-slate-500 dark:fill-slate-400"
                >
                  {t.label}
                </text>
              </g>
            );
          })}

          {yTicks.map((t, i) => {
            const sy = toSvgY(t.val);
            return (
              <g key={`yt-${i}`}>
                <line
                  x1={PAD.left}
                  y1={sy}
                  x2={PAD.left + plotW}
                  y2={sy}
                  className="stroke-slate-200 dark:stroke-slate-700/70"
                  strokeDasharray="3 3"
                />
                <text
                  x={PAD.left - 8}
                  y={sy + 4}
                  textAnchor="end"
                  fontSize="11"
                  className="fill-slate-500 dark:fill-slate-400"
                >
                  {t.label}
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <rect
            x={PAD.left}
            y={PAD.top}
            width={plotW}
            height={plotH}
            fill="none"
            className="stroke-slate-300 dark:stroke-slate-600"
          />
          {zeroX !== null && (
            <line
              x1={zeroX}
              y1={PAD.top}
              x2={zeroX}
              y2={PAD.top + plotH}
              className="stroke-slate-500 dark:stroke-slate-400"
              strokeWidth="1.2"
            />
          )}
          {zeroY !== null && (
            <line
              x1={PAD.left}
              y1={zeroY}
              x2={PAD.left + plotW}
              y2={zeroY}
              className="stroke-slate-500 dark:stroke-slate-400"
              strokeWidth="1.2"
            />
          )}

          {/* Curves */}
          <g clipPath={`url(#plot-clip-${block.id})`}>
            {curves.map((c, idx) => (
              <path
                key={idx}
                d={buildPath(c.pts)}
                fill="none"
                stroke={c.color}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* Axis Labels */}
          <text
            x={PAD.left + plotW / 2}
            y={H - 5}
            textAnchor="middle"
            fontSize="11"
            fill="#475569"
            fontWeight="600"
          >
            {block.x_label}
          </text>
          <text
            x={14}
            y={PAD.top + plotH / 2}
            textAnchor="middle"
            fontSize="11"
            fill="#475569"
            fontWeight="600"
            transform={`rotate(-90 14 ${PAD.top + plotH / 2})`}
          >
            {block.y_label}
          </text>

          {/* Hover Crosshair */}
          {hoverX !== null && (
            <g>
              <line
                x1={toSvgX(hoverX)}
                y1={PAD.top}
                x2={toSvgX(hoverX)}
                y2={PAD.top + plotH}
                stroke="#0f172a"
                strokeWidth="1"
                strokeDasharray="2 2"
                opacity="0.5"
              />
              {curves.map((c, idx) => {
                const y = evaluateRealFunction(c.expression, hoverX);
                if (!Number.isFinite(y) || y < yMin || y > yMax) return null;
                return (
                  <circle
                    key={idx}
                    cx={toSvgX(hoverX)}
                    cy={toSvgY(y)}
                    r="4"
                    fill={c.color}
                    stroke="#fff"
                    strokeWidth="1.5"
                  />
                );
              })}
            </g>
          )}
        </svg>

        {hoverX !== null && (
          <div className="mt-1 flex flex-wrap items-center justify-center gap-4 text-[11px] font-mono text-slate-600">
            <span>
              {block.x_label} = {block.x_tick_mode === 'pi' ? formatPiTick(hoverX) : hoverX.toFixed(3)}
            </span>
            {curves.map((c, idx) => {
              const y = evaluateRealFunction(c.expression, hoverX);
              return (
                <span key={idx} style={{ color: c.color }}>
                  {c.label || `f${idx + 1}`}: {Number.isFinite(y) ? y.toFixed(3) : 'undef'}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {block.caption && (
        <MathText
          text={block.caption}
          as="div"
          className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 text-xs text-slate-500 italic text-center"
        />
      )}
    </div>
  );
};
