import { useState } from "react";
import { postJson } from "../api.js";
import Layout from "../Component/Layout.jsx";
import Notice from "../Component/Notice.jsx";
import Select from "../Component/Select.jsx";
import { MONTH_NAMES, pounds, shortPounds } from "../format.js";

export default function Predictions({ header }) {
  const [input, setInput] = useState({ lag1: "1500", rolling2: "1400", month: 11 });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const set = (key) => (e) => setInput({ ...input, [key]: e.target.value });

  const submit = async (e) => {
    e?.preventDefault();
    setLoading(true);
    setFailed(false);
    const used = { lag1_revenue: Number(input.lag1), rolling2_revenue: Number(input.rolling2), month_num: Number(input.month) };
    try {
      // Keep the inputs with the answer, so editing the form never relabels an old estimate.
      setResult({ ...(await postJson("/api/predict", used)), used });
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout header={header} below={result && !failed && <Accuracy metrics={result.metrics} />}>
      <div className="split">
        <section>
          <h1>Estimate next month’s revenue</h1>
          <p className="lead">Enter the recent sales of one product. The model reads the trend and the season.</p>
          <form className="form" onSubmit={submit}>
            <label>Revenue last month
              <span className="money"><input type="number" min="0" step="any" required value={input.lag1} onChange={set("lag1")} /></span>
            </label>
            <label>Average of the last two months
              <span className="money"><input type="number" min="0" step="any" required value={input.rolling2} onChange={set("rolling2")} /></span>
            </label>
            <div className="field"><span id="month-label">Month to estimate</span>
              <Select
                labelledBy="month-label"
                options={MONTH_NAMES.map((m, i) => [i + 1, m])}
                value={input.month}
                onChange={(month) => setInput({ ...input, month })}
              />
            </div>
            <button type="submit" className="button" disabled={loading}>{loading ? "Estimating…" : "Estimate revenue"}</button>
          </form>
        </section>
        <div aria-live="polite">
          {failed ? (
            <Notice title="The estimate could not be made" onRetry={submit}>Check that the backend is running, then try again.</Notice>
          ) : result ? <Estimate result={result} /> : (
            <div className="estimate blank"><p>Your estimate will appear here, next to the figures you enter.</p></div>
          )}
        </div>
      </div>
    </Layout>
  );
}

function Estimate({ result }) {
  const { used, predicted_revenue: value } = result;
  const columns = [["Two-month average", used.rolling2_revenue], ["Last month", used.lag1_revenue], [MONTH_NAMES[used.month_num - 1], value]];
  const most = Math.max(1, ...columns.map(([, v]) => v));
  return (
    <section className="estimate">
      <div>
        <h2>Estimate for {MONTH_NAMES[used.month_num - 1]}</h2>
        <p className="estimate-figure">{pounds(value)}</p>
      </div>
      <div className="columns">
        {columns.map(([label, v], i) => (
          <div key={label}>
            <strong>{shortPounds(v)}</strong>
            <span className="column"><i className={i === 2 ? "now" : undefined} style={{ "--share": v / most }} /></span>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <p>{result.disclaimer}</p>
    </section>
  );
}

function Accuracy({ metrics }) {
  const { linear_regression: model, naive_baseline: base } = metrics;
  const better = model.MAE < base.MAE;
  return (
    <section>
      <h2>How far to trust it</h2>
      <p className="below-note">
        {better ? "On months it had not seen, the model missed by less than simply repeating last month." : "On months it had not seen, the model did no better than simply repeating last month."}
      </p>
      <div className="panel table-scroll" tabIndex={0} role="region" aria-label="Model accuracy">
        <table>
          <thead><tr><th>Method</th><th className="num">Average miss (MAE)</th><th className="num">Large misses (RMSE)</th><th className="num">Fit (R²)</th></tr></thead>
          <tbody>
            {[["This model", model], ["Repeat last month", base]].map(([name, m]) => (
              <tr key={name}><td>{name}</td><td className="num">{pounds(m.MAE, 2)}</td><td className="num">{pounds(m.RMSE, 2)}</td><td className="num">{m.R2}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
