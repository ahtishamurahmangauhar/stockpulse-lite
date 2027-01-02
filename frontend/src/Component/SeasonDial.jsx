import { useState } from "react";
import { longMonth, MONTH_SHORT, parseMonth, percent, shortPounds } from "../format.js";

const C = 220;
const INNER = 92;
const OUTER = 184;
const SECTOR = 30;

const point = (angle, r) => {
  const a = ((angle - 90) * Math.PI) / 180;
  return [C + r * Math.cos(a), C + r * Math.sin(a)];
};

/**
 * Revenue arranged by calendar month, so the same month of each year sits together
 * and the shape of the year shows. The bar length is the revenue of that month.
 */
export default function SeasonDial({ monthly, total }) {
  const [hovered, setHovered] = useState(null);
  const best = monthly.reduce((a, m) => (m.revenue > a.revenue ? m : a), monthly[0]);
  const shown = monthly.find((m) => m.YearMonth === hovered) || best;
  const years = [...new Set(monthly.map((m) => parseMonth(m.YearMonth).year))].sort();
  // The newest year always gets the strongest tone.
  const tone = (year) => `var(--year-${Math.max(1, 3 - (years.at(-1) - year))})`;
  const gap = Math.min(8.5, 22 / years.length);
  const width = Math.min(11, gap * 1.45);

  return (
    <figure className="dial">
      <svg
        viewBox="0 0 440 440"
        role="img"
        aria-label={`Revenue by calendar month. The best month is ${longMonth(best.YearMonth)} with ${shortPounds(best.revenue)}.`}
        onPointerLeave={() => setHovered(null)}
      >
        <circle cx={C} cy={C} r="194" fill="var(--card)" />
        {MONTH_SHORT.map((name, m) => {
          const [x, y] = point(m * SECTOR, 208);
          const active = parseMonth(shown.YearMonth).month === m;
          return (
            <text key={name} x={x} y={y} className={active ? "dial-month active" : "dial-month"}
              textAnchor="middle" dominantBaseline="central">{name}</text>
          );
        })}
        {MONTH_SHORT.map((_, m) =>
          years.map((year, i) => {
            const ym = `${year}-${String(m + 1).padStart(2, "0")}`;
            const row = monthly.find((r) => r.YearMonth === ym);
            const angle = m * SECTOR + (i - (years.length - 1) / 2) * gap;
            const [x1, y1] = point(angle, INNER);
            if (!row) return <circle key={ym} cx={x1} cy={y1} r="1.6" fill="var(--haze)" />;
            const [x2, y2] = point(angle, INNER + Math.max(1, (row.revenue / best.revenue) * (OUTER - INNER)));
            const [hx, hy] = point(angle, OUTER);
            return (
              <g key={ym} onPointerEnter={() => setHovered(ym)} className={hovered && hovered !== ym ? "dim" : undefined}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} pathLength="1" className="dial-bar" strokeWidth={width}
                  stroke={row === best ? "var(--marigold)" : tone(year)} />
                <line x1={x1} y1={y1} x2={hx} y2={hy} stroke="transparent" strokeWidth={width + 4} />
              </g>
            );
          })
        )}
        <circle cx={C} cy={C} r="76" fill="var(--frame)" />
        <text x={C} y={C - 27} textAnchor="middle" className="dial-note">{longMonth(shown.YearMonth)}</text>
        <text x={C} y={C + 10} textAnchor="middle" className="dial-value">{shortPounds(shown.revenue)}</text>
        <text x={C} y={C + 34} textAnchor="middle" className="dial-note">{percent(shown.revenue, total)} of sales</text>
      </svg>
      <figcaption className="legend">
        {years.map((y) => <span key={y}><i style={{ background: tone(y) }} />{y}</span>)}
        <span><i style={{ background: "var(--marigold)" }} />Best month</span>
      </figcaption>
    </figure>
  );
}
