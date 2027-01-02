import { useEffect, useState } from "react";
import { getJson } from "../api.js";
import Layout from "../Component/Layout.jsx";
import Notice from "../Component/Notice.jsx";
import SeasonDial from "../Component/SeasonDial.jsx";
import Segmented from "../Component/Segmented.jsx";
import Select from "../Component/Select.jsx";
import TrendChart from "../Component/TrendChart.jsx";
import { count, longMonth, percent, pounds, shortPounds } from "../format.js";

const RANGES = [["all", "All time"], ["12", "12 months"], ["6", "6 months"]];

export default function Overview({ header }) {
  const [filters, setFilters] = useState({ countries: ["All"], months: [] });
  const [country, setCountry] = useState("All");
  const [range, setRange] = useState("all");
  const [metric, setMetric] = useState("revenue");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    getJson("/api/filters", ctrl.signal).then(setFilters).catch(() => {});
    return () => ctrl.abort();
  }, [attempt]);

  const start = range === "all" ? "" : filters.months.at(-Number(range)) ?? filters.months[0] ?? "";

  useEffect(() => {
    const ctrl = new AbortController();
    const query = new URLSearchParams();
    if (country !== "All") query.set("country", country);
    if (start) query.set("start_month", start);
    setLoading(true);
    setFailed(false);
    Promise.all([
      getJson(`/api/kpis?${query}`, ctrl.signal),
      getJson(`/api/sales?${query}`, ctrl.signal),
    ])
      .then(([kpis, sales]) => setData({ kpis, sales, country }))
      .catch(() => !ctrl.signal.aborted && setFailed(true))
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [country, start, attempt]);

  const monthly = data?.sales.monthly ?? [];
  const kpis = data?.kpis;
  const ranked = [...monthly].sort((a, b) => b.revenue - a.revenue);
  const best = ranked[0];

  const controls = (
    <div className="controls">
      <Select
        label="Country"
        options={filters.countries.map((c) => [c, c === "All" ? "All countries" : c])}
        value={country}
        onChange={setCountry}
      />
      <Segmented label="Period" options={RANGES} value={range} onChange={setRange} />
    </div>
  );

  let content;
  if (failed) {
    content = (
      <>
        <section className="hero-text">{controls}<h1>Sales data is out of reach</h1></section>
        <Notice title="The StockPulse API did not answer" onRetry={() => setAttempt((n) => n + 1)}>
          Check that the backend is running and that its sales data has been prepared, then try again.
        </Notice>
      </>
    );
  } else if (!data) {
    content = <section className="hero-text">{controls}<h1 className="waiting" role="status">Loading your sales</h1></section>;
  } else if (!best) {
    content = (
      <section className="hero-text">
        {controls}
        <h1>No sales in this period</h1>
        <p className="lead">Choose a longer period or another country.</p>
      </section>
    );
  } else {
    content = (
      <div className={loading ? "stale" : undefined} aria-busy={loading}>
        <div className="hero">
          <section className="hero-text">
            {controls}
            <h1>{monthly.length === 1 ? `All sales came in ${longMonth(best.YearMonth)}` : `${longMonth(best.YearMonth)} was your best month`}</h1>
            <p className="lead">
              It brought in {pounds(best.revenue)} from {count(best.orders)} orders
              {monthly.length > 1 && `, ${percent(best.revenue, kpis.total_revenue)} of everything sold between ${longMonth(monthly[0].YearMonth)} and ${longMonth(monthly.at(-1).YearMonth)}`}.
            </p>
          </section>
          <SeasonDial monthly={monthly} total={kpis.total_revenue} />
        </div>

        <dl className="figures">
          <div className="main-figure"><dt>Total revenue</dt><dd>{pounds(kpis.total_revenue)}</dd></div>
          <div><dt>Orders</dt><dd>{count(kpis.total_orders)}</dd></div>
          <div><dt>Average order</dt><dd>{pounds(kpis.aov, 2)}</dd></div>
          <div><dt>Units sold</dt><dd>{count(kpis.units_sold)}</dd></div>
          <div><dt>Customers</dt><dd>{count(kpis.active_customers)}</dd></div>
        </dl>

        <section className="card">
          <div className="card-head">
            <h2>Month by month</h2>
            <Segmented label="Show" options={[["revenue", "Revenue"], ["orders", "Orders"]]} value={metric} onChange={setMetric} />
          </div>
          <TrendChart data={monthly} metric={metric} />
        </section>
      </div>
    );
  }

  return (
    <Layout header={header} below={best && !failed && <Below {...data} ranked={ranked} />}>
      {content}
    </Layout>
  );
}

function Below({ kpis, sales, ranked }) {
  const [lead, ...rest] = sales.top_countries;
  const share = (lead.Revenue / kpis.total_revenue) * 100;
  const top = ranked.slice(0, 6);

  return (
    <>
      <div className={rest.length ? "below-grid" : "below-grid single"}>
        {rest.length > 0 && (
          <>
            <section>
              <h2>Largest market</h2>
              <div className="panel">
                <p className="panel-figure">{percent(lead.Revenue, kpis.total_revenue)}</p>
                <p>of revenue comes from {lead.Country}</p>
                <div className="dots" aria-hidden="true">
                  {Array.from({ length: 100 }, (_, i) => <i key={i} className={i < Math.round(share) ? "on" : undefined} />)}
                </div>
              </div>
            </section>
            <section>
              <h2>Next {rest.length === 1 ? "market" : `${rest.length} markets`}</h2>
              <div className="panel">
                <Bars rows={rest.map((c) => [c.Country, c.Revenue])} />
              </div>
            </section>
          </>
        )}
        <section>
          <h2>Strongest months</h2>
          <div className="panel"><Bars rows={top.map((m) => [longMonth(m.YearMonth), m.revenue])} /></div>
        </section>
      </div>
      <p className="footnote">{kpis.profit_note}</p>
    </>
  );
}

function Bars({ rows }) {
  const most = rows[0][1];
  return (
    <ul className="bars">
      {rows.map(([name, value]) => (
        <li key={name}>
          <span>{name}</span><strong>{shortPounds(value)}</strong>
          <i style={{ "--share": value / most }} />
        </li>
      ))}
    </ul>
  );
}
