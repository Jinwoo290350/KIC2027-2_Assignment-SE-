import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react';
import { baht, plain, short } from '../format';
import type { DcaInput, DcaResult } from '../types';

const HEIGHT = 420;
const MARGIN = { top: 16, bottom: 32, left: 84 };
const LABEL_GAP = 20;

/** Round tick values (1, 2, 2.5 or 5 times a power of ten) that cover 0 to max. */
function ticksUpTo(max: number): number[] {
  const rough = max / 5;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= rough)!;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step);
}

/** The chart draws in real pixels, so text stays the same size at any width. */
function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

export default function GrowthChart({ input, result }: { input: DcaInput; result: DcaResult }) {
  const { ref, width } = useWidth();
  const [active, setActive] = useState<number | null>(null);

  // Every series starts at year 0 with the lump sum.
  const start = input.initial_amount;
  const rows = result.yearly_breakdown;
  const principal = [start, ...rows.map((r) => r.principal)];
  const expected = [start, ...rows.map((r) => r.value)];
  const low = [start, ...result.range.low_values];
  const high = [start, ...result.range.high_values];
  const years = rows.length;

  const roomy = width >= 560; // on a phone the legend and tooltip replace end labels
  const right = width - (roomy ? 112 : 20);
  const bottom = HEIGHT - MARGIN.bottom;
  const ticks = ticksUpTo(high[years]);
  const top = ticks[ticks.length - 1];
  const x = (year: number) => MARGIN.left + (year / years) * (right - MARGIN.left);
  const y = (value: number) => bottom - (value / top) * (bottom - MARGIN.top);

  const points = (values: number[]) => values.map((v, i) => `${x(i)},${y(v)}`);
  const line = (values: number[]) => `M${points(values).join('L')}`;
  const band = (upper: number[], lower: number[]) =>
    `M${[...points(upper), ...points(lower).reverse()].join('L')}Z`;

  const yearStep = [1, 2, 5, 10].find((s) => years / s <= (roomy ? 10 : 5)) ?? 10;
  const yearTicks = Array.from({ length: Math.floor(years / yearStep) + 1 }, (_, i) => i * yearStep);

  // Label the expected value and principal first; skip any other label that would collide.
  const endLabels: { value: number; strong?: boolean }[] = [];
  for (const label of [
    { value: expected[years], strong: true },
    { value: principal[years] },
    { value: high[years] },
    { value: low[years] },
  ]) {
    if (endLabels.every((l) => Math.abs(y(l.value) - y(label.value)) >= LABEL_GAP)) endLabels.push(label);
  }

  function track(event: PointerEvent<HTMLDivElement>) {
    const px = event.clientX - event.currentTarget.getBoundingClientRect().left;
    const year = Math.round(((px - MARGIN.left) / (right - MARGIN.left)) * years);
    setActive(Math.min(years, Math.max(0, year)));
  }

  function step(event: KeyboardEvent) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!move) return;
    event.preventDefault();
    setActive(Math.min(years, Math.max(0, (active ?? years) + move)));
  }

  const { low_return_pct, high_return_pct } = result.range;
  return (
    <figure className="chart">
      <figcaption>
        <span><i className="key value" />มูลค่าที่คาด ({plain(input.annual_return_pct)}% ต่อปี)</span>
        <span><i className="key range" />ถ้าได้ {plain(low_return_pct)}% ถึง {plain(high_return_pct)}%</span>
        <span><i className="key principal" />เงินที่ลงเอง</span>
      </figcaption>
      <div
        ref={ref}
        className="plot"
        style={{ height: HEIGHT }}
        tabIndex={0}
        role="group"
        aria-label="กราฟมูลค่าพอร์ตรายปี กดลูกศรซ้ายขวาเพื่อดูทีละปี หรือดูตารางด้านล่าง"
        onPointerMove={track}
        onPointerDown={track}
        onPointerLeave={() => setActive(null)}
        onKeyDown={step}
        onBlur={() => setActive(null)}
      >
        {width > 0 && (
          <svg width={width} height={HEIGHT} aria-hidden="true">
            {ticks.map((tick) => (
              <g key={tick}>
                <line className={tick === 0 ? 'axis' : 'grid'} x1={MARGIN.left} x2={right} y1={y(tick)} y2={y(tick)} />
                <text x={MARGIN.left - 10} y={y(tick)} dy="0.35em" textAnchor="end">{short(tick)}</text>
              </g>
            ))}
            {yearTicks.map((year) => (
              <text key={year} x={x(year)} y={bottom + 22} textAnchor="middle">
                {year === 0 ? 'วันนี้' : `ปี ${year}`}
              </text>
            ))}

            <path className="principal-area" d={band(principal, principal.map(() => 0))} />
            <path className="range-area" d={band(high, low)} />
            <path className="principal-line" d={line(principal)} />
            <path className="value-line" d={line(expected)} />

            {active !== null && (
              <line className="crosshair" x1={x(active)} x2={x(active)} y1={MARGIN.top} y2={bottom} />
            )}
            <circle className="value-dot" cx={x(active ?? years)} cy={y(expected[active ?? years])} r="5" />
            <circle className="principal-dot" cx={x(active ?? years)} cy={y(principal[active ?? years])} r="5" />

            {roomy && endLabels.map(({ value, strong }) => (
              <text key={value} className={strong ? 'strong' : undefined} x={right + 12} y={y(value)} dy="0.35em">
                {short(value)}
              </text>
            ))}
          </svg>
        )}
        {active !== null && (
          <div
            className="tooltip"
            role="status"
            style={x(active) > width / 2 ? { right: width - x(active) + 14 } : { left: x(active) + 14 }}
          >
            <strong>{active === 0 ? 'วันนี้' : `ปีที่ ${active}`}</strong>
            <span>มูลค่าที่คาด <b>{baht(expected[active])}</b></span>
            <span>เงินที่ลงเอง <b>{baht(principal[active])}</b></span>
            <span>กำไร <b>{baht(expected[active] - principal[active])}</b></span>
            <span>ถ้าได้ {plain(low_return_pct)}% <b>{baht(low[active])}</b></span>
            <span>ถ้าได้ {plain(high_return_pct)}% <b>{baht(high[active])}</b></span>
          </div>
        )}
      </div>
    </figure>
  );
}
