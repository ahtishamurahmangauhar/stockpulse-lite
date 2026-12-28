import os
import io
import joblib
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from rag_engine import answer_query

app = FastAPI(title="StockPulse Lite API")

allowed_origin = os.getenv("FRONTEND_URL", "*")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

df = pd.read_csv("data/cleaned_retail.csv")
model_bundle = joblib.load("models/revenue_model.joblib")


def filter_df(country: str | None = None, start_month: str | None = None, end_month: str | None = None):
    filtered = df.copy()
    if country and country != "All":
        filtered = filtered[filtered["Country"] == country]
    if start_month:
        filtered = filtered[filtered["YearMonth"] >= start_month]
    if end_month:
        filtered = filtered[filtered["YearMonth"] <= end_month]
    return filtered


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/filters")
def get_filters():
    return {
        "countries": ["All"] + sorted(df["Country"].unique().tolist()),
        "months": sorted(df["YearMonth"].unique().tolist()),
    }


@app.get("/api/kpis")
def get_kpis(country: str | None = None, start_month: str | None = None, end_month: str | None = None):
    sub = filter_df(country, start_month, end_month)
    total_revenue = float(sub["Revenue"].sum())
    total_orders = int(sub["Invoice"].nunique())
    units_sold = int(sub["Quantity"].sum())
    aov = total_revenue / total_orders if total_orders > 0 else 0.0
    active_customers = int(sub[sub["CustomerID"] != -1]["CustomerID"].nunique())
    return {
        "total_revenue": round(total_revenue, 2),
        "total_orders": total_orders,
        "units_sold": units_sold,
        "aov": round(aov, 2),
        "active_customers": active_customers,
        "profit_note": "Dataset lacks cost/stock-on-hand fields; profit is intentionally not calculated."
    }


@app.get("/api/sales")
def get_sales(country: str | None = None, start_month: str | None = None, end_month: str | None = None):
    sub = filter_df(country, start_month, end_month)
    monthly = (
        sub.groupby("YearMonth", as_index=False)
        .agg(revenue=("Revenue", "sum"), orders=("Invoice", "nunique"))
        .sort_values("YearMonth")
    )
    countries = (
        sub.groupby("Country", as_index=False)["Revenue"]
        .sum()
        .sort_values("Revenue", ascending=False)
        .head(10)
    )
    return {
        "monthly": monthly.to_dict(orient="records"),
        "top_countries": countries.to_dict(orient="records"),
    }


@app.get("/api/products")
def get_products(search: str = "", limit: int = 20):
    prod = (
        df.groupby(["StockCode", "Description"], as_index=False)
        .agg(revenue=("Revenue", "sum"), quantity=("Quantity", "sum"), orders=("Invoice", "nunique"))
    )
    if search:
        prod = prod[prod["Description"].str.contains(search, case=False, na=False)]
    top = prod.sort_values("revenue", ascending=False).head(limit)
    watchlist = prod.sort_values("quantity", ascending=True).head(10)
    return {
        "top_products": top.to_dict(orient="records"),
        "low_performing_watchlist": watchlist.to_dict(orient="records"),
    }


@app.get("/api/products/export")
def export_products_csv():
    prod = df.groupby(["StockCode", "Description"], as_index=False).agg(
        revenue=("Revenue", "sum"), quantity=("Quantity", "sum"), orders=("Invoice", "nunique")
    )
    stream = io.StringIO()
    prod.to_csv(stream, index=False)
    stream.seek(0)
    return StreamingResponse(
        iter([stream.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=stockpulse_products.csv"},
    )


class PredictRequest(BaseModel):
    lag1_revenue: float
    rolling2_revenue: float
    month_num: int


@app.post("/api/predict")
def predict_revenue(req: PredictRequest):
    X = pd.DataFrame([{
        "Lag1_Revenue": req.lag1_revenue,
        "Rolling2_Revenue": req.rolling2_revenue,
        "MonthNum": req.month_num,
    }])
    pred = max(0.0, float(model_bundle["model"].predict(X)[0]))
    return {
        "predicted_revenue": round(pred, 2),
        "metrics": model_bundle["metrics"],
        "disclaimer": "Estimate based on historical Linear Regression; does not guarantee future sales."
    }


class ChatRequest(BaseModel):
    question: str


@app.post("/api/chat")
def chat_assistant(req: ChatRequest):
    top_row = df.groupby("Description")["Revenue"].sum().sort_values(ascending=False)
    summary = {
        "total_revenue": float(df["Revenue"].sum()),
        "total_orders": int(df["Invoice"].nunique()),
        "aov": float(df["Revenue"].sum() / df["Invoice"].nunique()),
        "top_product": top_row.index[0],
        "top_product_revenue": float(top_row.iloc[0]),
    }
    return answer_query(req.question, summary)
