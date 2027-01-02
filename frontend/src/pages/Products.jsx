import { useEffect, useState } from "react";
import { exportUrl, getJson } from "../api.js";
import { Download, Search } from "../Component/icons.jsx";
import Layout from "../Component/Layout.jsx";
import Notice from "../Component/Notice.jsx";
import { count, pounds } from "../format.js";

// One stock code can carry several descriptions, so the code alone is not unique.
const keyOf = (p) => `${p.StockCode}|${p.Description}`;

export default function Products({ header }) {
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      getJson(`/api/products?search=${encodeURIComponent(search)}`, ctrl.signal)
        .then((d) => { setProducts(d); setFailed(false); })
        .catch(() => !ctrl.signal.aborted && setFailed(true));
    }, search ? 250 : 0);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [search, attempt]);

  const top = products?.top_products ?? [];
  const slow = products?.low_performing_watchlist ?? [];
  const most = top[0]?.revenue || 1;

  const below = !failed && slow.length > 0 && (
    <section>
      <h2>Slow movers</h2>
      <p className="below-note">{search ? "The matching products" : "The products"} with the fewest units sold. Consider a discount or a smaller reorder.</p>
      <div className="panel table-scroll" tabIndex={0} role="region" aria-label="Slow movers">
        <table>
          <thead><tr><th>Product</th><th className="code">Code</th><th className="num">Units</th><th className="num">Revenue</th></tr></thead>
          <tbody>
            {slow.map((p) => (
              <tr key={keyOf(p)}>
                <td><span className="product">{p.Description}</span></td>
                <td className="quiet code">{p.StockCode}</td>
                <td className="num">{count(p.quantity)}</td>
                <td className="num">{pounds(p.revenue, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );

  return (
    <Layout header={header} below={below}>
      <div className="page-head">
        <h1>Products</h1>
        <div className="controls">
          <label className="search">
            <Search />
            <span className="sr-only">Search products by name</span>
            <input type="search" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
          <a className="button" href={exportUrl}><Download />Export all as CSV</a>
        </div>
      </div>

      {failed ? (
        <Notice title="Products could not be loaded" onRetry={() => setAttempt((n) => n + 1)}>
          Check that the backend is running, then try again.
        </Notice>
      ) : !products ? (
        <p className="empty" role="status">Loading products</p>
      ) : !top.length ? (
        <p className="empty">No product name contains “{search}”. Try a shorter word.</p>
      ) : (
        <section className="card">
          <div className="card-head"><h2>{search ? "Best matches by revenue" : "Top products by revenue"}</h2></div>
          <div className="table-scroll" tabIndex={0} role="region" aria-label="Top products by revenue">
            <table>
              <thead>
                <tr><th>Product</th><th className="code">Code</th><td className="bar-cell" /><th className="num">Revenue</th><th className="num">Units</th><th className="num orders">Orders</th></tr>
              </thead>
              <tbody>
                {top.map((p) => (
                  <tr key={keyOf(p)}>
                    <td><span className="product">{p.Description}</span></td>
                    <td className="quiet code">{p.StockCode}</td>
                    <td className="bar-cell"><i style={{ "--share": p.revenue / most }} /></td>
                    <td className="num strong">{pounds(p.revenue)}</td>
                    <td className="num">{count(p.quantity)}</td>
                    <td className="num orders">{count(p.orders)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </Layout>
  );
}
