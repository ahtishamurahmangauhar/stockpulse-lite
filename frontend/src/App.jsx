import { useEffect, useState } from "react";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer
} from "recharts";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function App() {
  const [tab, setTab] = useState("overview");
  const [filters, setFilters] = useState({ countries: ["All"], months: [] });
  const [country, setCountry] = useState("All");
  const [kpis, setKpis] = useState(null);
  const [sales, setSales] = useState({ monthly: [], top_countries: [] });
  const [products, setProducts] = useState({ top_products: [], low_performing_watchlist: [] });
  const [search, setSearch] = useState("");
  const [predInput, setPredInput] = useState({ lag1_revenue: 1500, rolling2_revenue: 1400, month_num: 11 });
  const [predResult, setPredResult] = useState(null);
  const [question, setQuestion] = useState("");
  const [chatHistory, setChatHistory] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/api/filters`).then(r => r.json()).then(setFilters);
  }, []);

  useEffect(() => {
    const q = country !== "All" ? `?country=${encodeURIComponent(country)}` : "";
    fetch(`${API_BASE}/api/kpis${q}`).then(r => r.json()).then(setKpis);
    fetch(`${API_BASE}/api/sales${q}`).then(r => r.json()).then(setSales);
  }, [country]);

  useEffect(() => {
    fetch(`${API_BASE}/api/products?search=${encodeURIComponent(search)}`).then(r => r.json()).then(setProducts);
  }, [search]);

  const handlePredict = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/api/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(predInput),
    });
    setPredResult(await res.json());
  };

  const handleChat = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    const data = await res.json();
    setChatHistory([...chatHistory, { q: question, ...data }]);
    setQuestion("");
  };

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 1150, margin: "0 auto", padding: 24 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0 }}>StockPulse Lite</h1>
          <p style={{ margin: 0, color: "#64748b" }}>Small Business Sales Intelligence</p>
        </div>
        <select value={country} onChange={e => setCountry(e.target.value)} style={{ padding: 8 }}>
          {filters.countries.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </header>

      <nav style={{ display: "flex", gap: 10, marginBottom: 24 }}>
        {["overview", "products", "predictions", "assistant"].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: "8px 16px", cursor: "pointer", borderRadius: 6, border: "1px solid #cbd5e1",
              background: tab === t ? "#2563eb" : "#fff", color: tab === t ? "#fff" : "#0f172a"
            }}
          >
            {t.toUpperCase()}
          </button>
        ))}
      </nav>

      {tab === "overview" && kpis && (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 12, marginBottom: 24 }}>
            {[
              ["Total Revenue", `£${kpis.total_revenue.toLocaleString()}`],
              ["Orders", kpis.total_orders.toLocaleString()],
              ["Units Sold", kpis.units_sold.toLocaleString()],
              ["Avg Order Value", `£${kpis.aov.toLocaleString()}`],
              ["Active Customers", kpis.active_customers.toLocaleString()],
            ].map(([label, val]) => (
              <div key={label} style={{ padding: 16, border: "1px solid #e2e8f0", borderRadius: 8, background: "#fff" }}>
                <div style={{ fontSize: 12, color: "#64748b" }}>{label}</div>
                <div style={{ fontSize: 20, fontWeight: 700 }}>{val}</div>
              </div>
            ))}
          </div>

          <h3>Monthly Revenue Trend</h3>
          <div style={{ width: "100%", height: 300, background: "#fff", padding: 12, borderRadius: 8 }}>
            <ResponsiveContainer>
              <LineChart data={sales.monthly}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="YearMonth" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <h3 style={{ marginTop: 24 }}>Top Countries by Revenue</h3>
          <div style={{ width: "100%", height: 300, background: "#fff", padding: 12, borderRadius: 8 }}>
            <ResponsiveContainer>
              <BarChart data={sales.top_countries}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="Country" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="Revenue" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p style={{ fontSize: 12, color: "#64748b" }}>Note: {kpis.profit_note}</p>
        </div>
      )}

      {tab === "products" && (
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
            <input
              placeholder="Search products..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ padding: 8, width: 300 }}
            />
            <a href={`${API_BASE}/api/products/export`} style={{ padding: "8px 14px", background: "#0f172a", color: "#fff", borderRadius: 6, textDecoration: "none" }}>
              Export CSV
            </a>
          </div>
          <h3>Top Products</h3>
          <table width="100%" border="1" cellPadding="8" style={{ borderCollapse: "collapse", marginBottom: 24, background: "#fff" }}>
            <thead><tr><th>Code</th><th>Description</th><th>Revenue (£)</th><th>Qty</th><th>Orders</th></tr></thead>
            <tbody>
              {products.top_products.map(p => (
                <tr key={p.StockCode}>
                  <td>{p.StockCode}</td><td>{p.Description}</td>
                  <td>{p.revenue.toFixed(2)}</td><td>{p.quantity}</td><td>{p.orders}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <h3>Low-Performing Watchlist</h3>
          <table width="100%" border="1" cellPadding="8" style={{ borderCollapse: "collapse", background: "#fff" }}>
            <thead><tr><th>Code</th><th>Description</th><th>Qty Sold</th><th>Revenue (£)</th></tr></thead>
            <tbody>
              {products.low_performing_watchlist.map(p => (
                <tr key={p.StockCode}>
                  <td>{p.StockCode}</td><td>{p.Description}</td><td>{p.quantity}</td><td>{p.revenue.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "predictions" && (
        <div>
          <h3>Future Product Revenue Estimation (Linear Regression)</h3>
          <form onSubmit={handlePredict} style={{ display: "grid", gap: 10, maxWidth: 400, marginBottom: 20 }}>
            <label>Prior Month Revenue (£):
              <input type="number" value={predInput.lag1_revenue} onChange={e => setPredInput({ ...predInput, lag1_revenue: +e.target.value })} />
            </label>
            <label>2-Month Rolling Avg (£):
              <input type="number" value={predInput.rolling2_revenue} onChange={e => setPredInput({ ...predInput, rolling2_revenue: +e.target.value })} />
            </label>
            <label>Target Month (1–12):
              <input type="number" min="1" max="12" value={predInput.month_num} onChange={e => setPredInput({ ...predInput, month_num: +e.target.value })} />
            </label>
            <button type="submit" style={{ padding: 10, background: "#2563eb", color: "#fff", border: "none", borderRadius: 6 }}>
              Estimate Revenue
            </button>
          </form>
          {predResult && (
            <div style={{ padding: 16, border: "1px solid #cbd5e1", borderRadius: 8, background: "#fff" }}>
              <h2>Estimated Revenue: £{predResult.predicted_revenue.toLocaleString()}</h2>
              <p><strong>Linear Regression Metrics:</strong> MAE {predResult.metrics.linear_regression.MAE} | RMSE {predResult.metrics.linear_regression.RMSE} | R² {predResult.metrics.linear_regression.R2}</p>
              <p><strong>Naive Baseline:</strong> MAE {predResult.metrics.naive_baseline.MAE} | RMSE {predResult.metrics.naive_baseline.RMSE} | R² {predResult.metrics.naive_baseline.R2}</p>
              <p style={{ fontSize: 12, color: "#64748b" }}>{predResult.disclaimer}</p>
            </div>
          )}
        </div>
      )}

      {tab === "assistant" && (
        <div>
          <h3>AI Retail Operations Assistant (RAG + Analytics)</h3>
          <form onSubmit={handleChat} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
            <input
              placeholder="Ask about KPIs, inventory, or top products..."
              value={question}
              onChange={e => setQuestion(e.target.value)}
              style={{ flex: 1, padding: 10 }}
            />
            <button type="submit" style={{ padding: "10px 18px", background: "#2563eb", color: "#fff", border: "none", borderRadius: 6 }}>
              Ask
            </button>
          </form>
          {chatHistory.map((item, idx) => (
            <div key={idx} style={{ padding: 14, border: "1px solid #e2e8f0", borderRadius: 8, marginBottom: 12, background: "#fff" }}>
              <p><strong>You:</strong> {item.q}</p>
              <p><strong>Assistant:</strong> {item.answer}</p>
              {item.sources?.length > 0 && (
                <div style={{ fontSize: 12, color: "#475569" }}>
                  <strong>Sources:</strong> {item.sources.map((s, i) => <span key={i}>{s.title} </span>)}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
