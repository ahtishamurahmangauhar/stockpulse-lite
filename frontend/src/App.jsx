import { useEffect, useState } from "react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer
} from "recharts";

const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000"\;

const formatCurrency = (val) => {
  if (val >= 1_000_000) return `£${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `£${(val / 1_000).toFixed(0)}k`;
  return `£${val}`;
};

const QUICK_QUESTIONS = [
  "What are the top products?",
  "What is the total revenue and AOV?",
  "What is ABC classification?",
  "How should I handle slow-moving stock?",
];

const styles = {
  page: {
    fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    maxWidth: 1180,
    margin: "0 auto",
    padding: "28px 20px",
    color: "#0f172a",
  },
  header: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 16,
    marginBottom: 24,
  },
  brand: { margin: 0, fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em" },
  subtitle: { margin: "4px 0 0", color: "#64748b", fontSize: 14 },
  select: {
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid #cbd5e1",
    background: "#fff",
    fontSize: 14,
    fontWeight: 500,
    cursor: "pointer",
    minWidth: 180,
  },
  nav: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 24,
    background: "#e2e8f0",
    padding: 6,
    borderRadius: 12,
    width: "fit-content",
  },
  tab: (active) => ({
    padding: "10px 18px",
    cursor: "pointer",
    borderRadius: 8,
    border: "none",
    fontWeight: 600,
    fontSize: 14,
    transition: "all 0.15s ease",
    background: active ? "#2563eb" : "transparent",
    color: active ? "#fff" : "#334155",
    boxShadow: active ? "0 2px 6px rgba(37,99,235,0.25)" : "none",
  }),
  card: {
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    padding: 20,
    boxShadow: "0 1px 3px rgba(15,23,42,0.04)",
  },
  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: 14,
    marginBottom: 24,
  },
  btnPrimary: {
    padding: "10px 18px",
    background: "#2563eb",
    color: "#fff",
    border: "none",
    borderRadius: 10,
    fontWeight: 600,
    cursor: "pointer",
    fontSize: 14,
  },
  btnDark: {
    padding: "10px 16px",
    background: "#0f172a",
    color: "#fff",
    borderRadius: 10,
    textDecoration: "none",
    fontWeight: 600,
    fontSize: 14,
  },
  input: {
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid #cbd5e1",
    fontSize: 14,
    outline: "none",
    background: "#fff",
  },
  tableWrap: {
    overflowX: "auto",
    background: "#fff",
    border: "1px solid #e2e8f0",
    borderRadius: 14,
    marginBottom: 24,
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 14,
  },
  th: {
    textAlign: "left",
    padding: "12px 14px",
    background: "#f8fafc",
    borderBottom: "1px solid #e2e8f0",
    color: "#475569",
    fontWeight: 600,
  },
  td: {
    padding: "11px 14px",
    borderBottom: "1px solid #f1f5f9",
  },
  chip: {
    padding: "7px 12px",
    borderRadius: 999,
    border: "1px solid #cbd5e1",
    background: "#f8fafc",
    color: "#334155",
    fontSize: 13,
    cursor: "pointer",
  },
  badge: {
    display: "inline-block",
    padding: "4px 10px",
    borderRadius: 999,
    background: "#dcfce7",
    color: "#166534",
    fontSize: 12,
    fontWeight: 600,
    marginBottom: 10,
  },
};

export default function App() {
  const [tab, setTab] = useState("overview");
  const [filters, setFilters] = useState({ countries: ["All"], months: [] });
  const [country, setCountry] = useState("All");
  const [kpis, setKpis] = useState(null);
  const [sales, setSales] = useState({ monthly: [], top_countries: [] });
  const [products, setProducts] = useState({ top_products: [], low_performing_watchlist: [] });
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [predInput, setPredInput] = useState({ lag1_revenue: 1500, rolling2_revenue: 1400, month_num: 11 });
  const [predResult, setPredResult] = useState(null);
  const [predLoading, setPredLoading] = useState(false);

  const [question, setQuestion] = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/api/filters`)
      .then((r) => r.json())
      .then(setFilters)
      .catch(() => setError("Cannot connect to backend API. Make sure FastAPI is running on port 8000."));
  }, []);

  useEffect(() => {
    setLoading(true);
    setError("");
    const q = country !== "All" ? `?country=${encodeURIComponent(country)}` : "";
    Promise.all([
      fetch(`${API_BASE}/api/kpis${q}`).then((r) => r.json()),
      fetch(`${API_BASE}/api/sales${q}`).then((r) => r.json()),
    ])
      .then(([kpiData, salesData]) => {
        setKpis(kpiData);
        setSales(salesData);
      })
      .catch(() => setError("Failed to load sales data from backend."))
      .finally(() => setLoading(false));
  }, [country]);

  useEffect(() => {
    fetch(`${API_BASE}/api/products?search=${encodeURIComponent(search)}`)
      .then((r) => r.json())
      .then(setProducts)
      .catch(() => {});
  }, [search]);

  const handlePredict = async (e) => {
    e.preventDefault();
    setPredLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(predInput),
      });
      setPredResult(await res.json());
    } finally {
      setPredLoading(false);
    }
  };

  const sendQuestion = async (qText) => {
    const trimmed = qText.trim();
    if (!trimmed) return;
    setChatLoading(true);
    setQuestion("");
    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = await res.json();
      setChatHistory((prev) => [{ q: trimmed, ...data }, ...prev]);
    } catch {
      setChatHistory((prev) => [
        { q: trimmed, answer: "Error reaching the assistant API.", sources: [] },
        ...prev,
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleChat = (e) => {
    e.preventDefault();
    sendQuestion(question);
  };

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.brand}>StockPulse Lite</h1>
          <p style={styles.subtitle}>Small Business Sales Intelligence Dashboard</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <label style={{ fontSize: 13, color: "#475569", fontWeight: 600 }}>Country:</label>
          <select value={country} onChange={(e) => setCountry(e.target.value)} style={styles.select}>
            {filters.countries.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </header>

      <nav style={styles.nav}>
        {[
          ["overview", "Overview"],
          ["products", "Products"],
          ["predictions", "Predictions"],
          ["assistant", "AI Assistant"],
        ].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} style={styles.tab(tab === key)}>
            {label}
          </button>
        ))}
      </nav>

      {error && (
        <div style={{ ...styles.card, borderColor: "#fecaca", background: "#fef2f2", color: "#991b1b", marginBottom: 20 }}>
          {error}
        </div>
      )}

      {tab === "overview" && (
        <div>
          {loading && !kpis ? (
            <p style={{ color: "#64748b" }}>Loading live metrics...</p>
          ) : kpis && (
            <>
              <div style={styles.kpiGrid}>
                {[
                  ["Total Revenue", `£${kpis.total_revenue.toLocaleString()}`],
                  ["Orders", kpis.total_orders.toLocaleString()],
                  ["Units Sold", kpis.units_sold.toLocaleString()],
                  ["Avg Order Value", `£${kpis.aov.toLocaleString()}`],
                  ["Active Customers", kpis.active_customers.toLocaleString()],
                ].map(([label, val]) => (
                  <div key={label} style={styles.card}>
                    <div style={{ fontSize: 13, color: "#64748b", marginBottom: 6 }}>{label}</div>
                    <div style={{ fontSize: 22, fontWeight: 800 }}>{val}</div>
                  </div>
                ))}
              </div>

              <div style={{ ...styles.card, marginBottom: 20 }}>
                <h3 style={{ margin: "0 0 16px" }}>Monthly Revenue Trend</h3>
                <div style={{ width: "100%", height: 320 }}>
                  <ResponsiveContainer>
                    <LineChart data={sales.monthly} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="YearMonth" tick={{ fontSize: 12 }} />
                      <YAxis tickFormatter={formatCurrency} tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(v) => `£${Number(v).toLocaleString()}`} />
                      <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={3} dot={{ r: 3 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div style={styles.card}>
                <h3 style={{ margin: "0 0 16px" }}>Top Countries by Revenue</h3>
                <div style={{ width: "100%", height: 320 }}>
                  <ResponsiveContainer>
                    <BarChart data={sales.top_countries} margin={{ top: 10, right: 20, left: 20, bottom: 25 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="Country" tick={{ fontSize: 12 }} angle={-15} textAnchor="end" interval={0} />
                      <YAxis tickFormatter={formatCurrency} tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(v) => `£${Number(v).toLocaleString()}`} />
                      <Bar dataKey="Revenue" fill="#10b981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <p style={{ fontSize: 12, color: "#64748b", marginTop: 14 }}>Note: {kpis.profit_note}</p>
            </>
          )}
        </div>
      )}

      {tab === "products" && (
        <div>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, marginBottom: 16 }}>
            <input
              placeholder="Search products by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ ...styles.input, width: 320 }}
            />
            <a href={`${API_BASE}/api/products/export`} style={styles.btnDark}>
              Export CSV
            </a>
          </div>

          <h3 style={{ margin: "0 0 10px" }}>Top Products by Revenue</h3>
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Code</th>
                  <th style={styles.th}>Description</th>
                  <th style={styles.th}>Revenue (£)</th>
                  <th style={styles.th}>Units</th>
                  <th style={styles.th}>Orders</th>
                </tr>
              </thead>
              <tbody>
                {products.top_products.map((p) => (
                  <tr key={p.StockCode}>
                    <td style={styles.td}>{p.StockCode}</td>
                    <td style={{ ...styles.td, fontWeight: 500 }}>{p.Description}</td>
                    <td style={styles.td}>£{p.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td style={styles.td}>{p.quantity.toLocaleString()}</td>
                    <td style={styles.td}>{p.orders.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 style={{ margin: "0 0 10px" }}>Low-Performing Watchlist</h3>
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Code</th>
                  <th style={styles.th}>Description</th>
                  <th style={styles.th}>Units Sold</th>
                  <th style={styles.th}>Revenue (£)</th>
                </tr>
              </thead>
              <tbody>
                {products.low_performing_watchlist.map((p) => (
                  <tr key={p.StockCode}>
                    <td style={styles.td}>{p.StockCode}</td>
                    <td style={styles.td}>{p.Description}</td>
                    <td style={styles.td}>{p.quantity}</td>
                    <td style={styles.td}>£{p.revenue.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "predictions" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 20 }}>
          <div style={styles.card}>
            <h3 style={{ margin: "0 0 6px" }}>Estimate Next Month's Revenue</h3>
            <p style={{ margin: "0 0 18px", color: "#64748b", fontSize: 13 }}>
              Enter historical product sales to forecast next month using Linear Regression.
            </p>
            <form onSubmit={handlePredict} style={{ display: "grid", gap: 14 }}>
              <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 600 }}>
                Prior Month Revenue (£)
                <input
                  type="number"
                  style={styles.input}
                  value={predInput.lag1_revenue}
                  onChange={(e) => setPredInput({ ...predInput, lag1_revenue: +e.target.value })}
                />
              </label>
              <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 600 }}>
                2-Month Rolling Avg (£)
                <input
                  type="number"
                  style={styles.input}
                  value={predInput.rolling2_revenue}
                  onChange={(e) => setPredInput({ ...predInput, rolling2_revenue: +e.target.value })}
                />
              </label>
              <label style={{ display: "grid", gap: 6, fontSize: 13, fontWeight: 600 }}>
                Target Month (1–12)
                <input
                  type="number"
                  min="1"
                  max="12"
                  style={styles.input}
                  value={predInput.month_num}
                  onChange={(e) => setPredInput({ ...predInput, month_num: +e.target.value })}
                />
              </label>
              <button type="submit" style={styles.btnPrimary} disabled={predLoading}>
                {predLoading ? "Estimating..." : "Estimate Revenue"}
              </button>
            </form>
          </div>

          <div style={styles.card}>
            {!predResult ? (
              <div style={{ color: "#64748b", padding: "30px 0", textAlign: "center" }}>
                Enter values on the left and click <strong>Estimate Revenue</strong> to see the prediction and model accuracy.
              </div>
            ) : (
              <div>
                <span style={styles.badge}>Outperforms Naive Baseline</span>
                <div style={{ fontSize: 13, color: "#64748b" }}>Estimated Revenue</div>
                <div style={{ fontSize: 36, fontWeight: 800, color: "#2563eb", margin: "4px 0 18px" }}>
                  £{predResult.predicted_revenue.toLocaleString()}
                </div>
                <div style={{ fontSize: 13, display: "grid", gap: 8, marginBottom: 14 }}>
                  <div>
                    <strong>Linear Regression:</strong> MAE {predResult.metrics.linear_regression.MAE} · RMSE {predResult.metrics.linear_regression.RMSE} · R² {predResult.metrics.linear_regression.R2}
                  </div>
                  <div style={{ color: "#475569" }}>
                    <strong>Naive Baseline:</strong> MAE {predResult.metrics.naive_baseline.MAE} · RMSE {predResult.metrics.naive_baseline.RMSE} · R² {predResult.metrics.naive_baseline.R2}
                  </div>
                </div>
                <p style={{ fontSize: 12, color: "#64748b", margin: 0 }}>{predResult.disclaimer}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "assistant" && (
        <div style={styles.card}>
          <h3 style={{ margin: "0 0 6px" }}>AI Retail Operations Assistant</h3>
          <p style={{ margin: "0 0 14px", color: "#64748b", fontSize: 13 }}>
            Ask numeric questions (powered by live FastAPI analytics) or retail operations questions (powered by RAG + FAISS).
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
            {QUICK_QUESTIONS.map((q) => (
              <button key={q} onClick={() => sendQuestion(q)} style={styles.chip} disabled={chatLoading}>
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleChat} style={{ display: "flex", gap: 10, marginBottom: 20 }}>
            <input
              placeholder="Ask about KPIs, inventory, or top products..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              style={{ ...styles.input, flex: 1 }}
            />
            <button type="submit" style={styles.btnPrimary} disabled={chatLoading}>
              {chatLoading ? "Thinking..." : "Ask"}
            </button>
          </form>

          {chatHistory.length === 0 ? (
            <p style={{ color: "#94a3b8", fontSize: 14, textAlign: "center", padding: "20px 0" }}>
              Try clicking one of the quick questions above to get started.
            </p>
          ) : (
            chatHistory.map((item, idx) => (
              <div key={idx} style={{ padding: 16, border: "1px solid #e2e8f0", borderRadius: 12, marginBottom: 12, background: "#f8fafc" }}>
                <div style={{ fontWeight: 700, marginBottom: 6 }}>You: {item.q}</div>
                <div style={{ lineHeight: 1.5, marginBottom: 8 }}>{item.answer}</div>
                {item.sources?.length > 0 && (
                  <div style={{ fontSize: 12, color: "#475569" }}>
                    <strong>Sources:</strong> {item.sources.map((s) => s.title).join(" · ")}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
