const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

async function request(path, options) {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) throw new Error(`The API answered with status ${res.status}.`);
  return res.json();
}

export const getJson = (path, signal) => request(path, { signal });

export const postJson = (path, body) =>
  request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export const exportUrl = `${API_BASE}/api/products/export`;
