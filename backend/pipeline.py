import os
import joblib
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

DATA_PATH = "data/online_retail_II.csv"
CLEAN_PATH = "data/cleaned_retail.csv"
PLOT_DIR = "eda_plots"
MODEL_DIR = "models"

os.makedirs(PLOT_DIR, exist_ok=True)
os.makedirs(MODEL_DIR, exist_ok=True)
sns.set_theme(style="whitegrid")


def load_and_clean():
    df = pd.read_csv(DATA_PATH, encoding="ISO-8859-1")
    df.columns = [c.strip().replace(" ", "") for c in df.columns]
    if "UnitPrice" in df.columns and "Price" not in df.columns:
        df.rename(columns={"UnitPrice": "Price"}, inplace=True)
    if "CustomerID" not in df.columns and "Customer" in df.columns:
        df.rename(columns={"Customer": "CustomerID"}, inplace=True)

    initial_rows = len(df)
    df.drop_duplicates(inplace=True)
    df["InvoiceDate"] = pd.to_datetime(df["InvoiceDate"], errors="coerce")
    df.dropna(subset=["Invoice", "StockCode", "Description", "InvoiceDate", "Price", "Quantity"], inplace=True)

    df["InvoiceStr"] = df["Invoice"].astype(str)
    df = df[~df["InvoiceStr"].str.startswith("C")]
    df = df[(df["Quantity"] > 0) & (df["Price"] > 0)]

    df["CustomerID"] = df["CustomerID"].fillna(-1).astype(int)
    df["Revenue"] = df["Quantity"] * df["Price"]
    df["YearMonth"] = df["InvoiceDate"].dt.to_period("M").astype(str)
    df["Hour"] = df["InvoiceDate"].dt.hour
    df["DayOfWeek"] = df["InvoiceDate"].dt.day_name()
    df["Month"] = df["InvoiceDate"].dt.month

    df.to_csv(CLEAN_PATH, index=False)
    print(f"Cleaned data: {len(df)} rows kept out of {initial_rows}.")
    return df


def generate_eda_plots(df):
    monthly = df.groupby("YearMonth")["Revenue"].sum().reset_index()
    plt.figure(figsize=(10, 5))
    sns.lineplot(data=monthly, x="YearMonth", y="Revenue", marker="o", color="#2563eb")
    plt.xticks(rotation=45)
    plt.title("1. Monthly Revenue Trend")
    plt.tight_layout()
    plt.savefig(f"{PLOT_DIR}/01_monthly_revenue.png")
    plt.close()

    orders = df.groupby("YearMonth")["Invoice"].nunique().reset_index()
    plt.figure(figsize=(10, 5))
    sns.barplot(data=orders, x="YearMonth", y="Invoice", color="#10b981")
    plt.xticks(rotation=45)
    plt.title("2. Monthly Order Volume")
    plt.tight_layout()
    plt.savefig(f"{PLOT_DIR}/02_monthly_orders.png")
    plt.close()

    top_prod = df.groupby("Description")["Revenue"].sum().nlargest(10).reset_index()
    plt.figure(figsize=(10, 6))
    sns.barplot(data=top_prod, y="Description", x="Revenue", palette="viridis")
    plt.title("3. Top 10 Products by Revenue")
    plt.tight_layout()
    plt.savefig(f"{PLOT_DIR}/03_top_products_revenue.png")
    plt.close()

    intl = df[df["Country"] != "United Kingdom"].groupby("Country")["Revenue"].sum().nlargest(10).reset_index()
    plt.figure(figsize=(10, 5))
    sns.barplot(data=intl, x="Revenue", y="Country", palette="magma")
    plt.title("4. Top 10 International Countries by Revenue (excl. UK)")
    plt.tight_layout()
    plt.savefig(f"{PLOT_DIR}/04_top_countries.png")
    plt.close()

    order_vals = df.groupby("Invoice")["Revenue"].sum()
    p95 = order_vals.quantile(0.95)
    plt.figure(figsize=(8, 5))
    sns.histplot(order_vals[order_vals <= p95], bins=40, kde=True, color="#6366f1")
    plt.title("5. Order Value Distribution (<= 95th Percentile)")
    plt.xlabel("Order Value")
    plt.tight_layout()
    plt.savefig(f"{PLOT_DIR}/05_aov_distribution.png")
    plt.close()

    day_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    by_day = df.groupby("DayOfWeek")["Revenue"].sum().reindex(day_order).fillna(0).reset_index()
    plt.figure(figsize=(9, 5))
    sns.barplot(data=by_day, x="DayOfWeek", y="Revenue", palette="coolwarm")
    plt.title("6. Revenue by Day of Week")
    plt.tight_layout()
    plt.savefig(f"{PLOT_DIR}/06_revenue_by_day.png")
    plt.close()

    pivot = df.pivot_table(index="DayOfWeek", columns="Hour", values="Invoice", aggfunc="nunique").reindex(day_order).fillna(0)
    plt.figure(figsize=(12, 5))
    sns.heatmap(pivot, cmap="YlGnBu")
    plt.title("7. Order Volume Heatmap (Day vs Hour)")
    plt.tight_layout()
    plt.savefig(f"{PLOT_DIR}/07_day_hour_heatmap.png")
    plt.close()

    cust_df = df[df["CustomerID"] != -1]
    cust_orders = cust_df.groupby("CustomerID")["Invoice"].nunique()
    repeat_counts = pd.Series({
        "One-Time Customers": (cust_orders == 1).sum(),
        "Repeat Customers": (cust_orders > 1).sum()
    })
    plt.figure(figsize=(6, 5))
    repeat_counts.plot(kind="pie", autopct="%1.1f%%", colors=["#f59e0b", "#3b82f6"])
    plt.title("8. Repeat vs One-Time Customers")
    plt.ylabel("")
    plt.tight_layout()
    plt.savefig(f"{PLOT_DIR}/08_repeat_customers.png")
    plt.close()

    bottom_prod = df.groupby("Description")["Quantity"].sum().nsmallest(10).reset_index()
    plt.figure(figsize=(10, 5))
    sns.barplot(data=bottom_prod, y="Description", x="Quantity", color="#ef4444")
    plt.title("9. Bottom 10 Slow-Moving Products (by Units Sold)")
    plt.tight_layout()
    plt.savefig(f"{PLOT_DIR}/09_slow_moving_products.png")
    plt.close()

    corr = df[["Quantity", "Price", "Revenue", "Hour", "Month"]].corr()
    plt.figure(figsize=(7, 5))
    sns.heatmap(corr, annot=True, cmap="RdBu", fmt=".2f")
    plt.title("10. Numeric Feature Correlation Heatmap")
    plt.tight_layout()
    plt.savefig(f"{PLOT_DIR}/10_correlation_heatmap.png")
    plt.close()
    print(f"Saved 10 EDA plots to {PLOT_DIR}/")


def train_ml_model(df):
    monthly_prod = df.groupby(["StockCode", "YearMonth"], as_index=False)["Revenue"].sum()
    monthly_prod.sort_values(["StockCode", "YearMonth"], inplace=True)
    monthly_prod["Lag1_Revenue"] = monthly_prod.groupby("StockCode")["Revenue"].shift(1)
    monthly_prod["Rolling2_Revenue"] = (
        monthly_prod.groupby("StockCode")["Revenue"].shift(1).rolling(2).mean().reset_index(level=0, drop=True)
    )
    monthly_prod["MonthNum"] = pd.to_datetime(monthly_prod["YearMonth"]).dt.month
    monthly_prod.dropna(inplace=True)

    unique_months = sorted(monthly_prod["YearMonth"].unique())
    split_months = unique_months[-2:]
    train = monthly_prod[~monthly_prod["YearMonth"].isin(split_months)]
    test = monthly_prod[monthly_prod["YearMonth"].isin(split_months)]

    features = ["Lag1_Revenue", "Rolling2_Revenue", "MonthNum"]
    X_train, y_train = train[features], train["Revenue"]
    X_test, y_test = test[features], test["Revenue"]

    baseline_preds = X_test["Lag1_Revenue"]
    base_mae = mean_absolute_error(y_test, baseline_preds)
    base_rmse = np.sqrt(mean_squared_error(y_test, baseline_preds))
    base_r2 = r2_score(y_test, baseline_preds)

    model = LinearRegression()
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    mae = mean_absolute_error(y_test, preds)
    rmse = np.sqrt(mean_squared_error(y_test, preds))
    r2 = r2_score(y_test, preds)

    metrics = {
        "model": "Linear Regression",
        "test_months": split_months,
        "linear_regression": {"MAE": round(mae, 2), "RMSE": round(rmse, 2), "R2": round(r2, 4)},
        "naive_baseline": {"MAE": round(base_mae, 2), "RMSE": round(base_rmse, 2), "R2": round(base_r2, 4)},
    }
    joblib.dump({"model": model, "features": features, "metrics": metrics}, f"{MODEL_DIR}/revenue_model.joblib")
    print("ML Training Complete:", metrics)


if __name__ == "__main__":
    cleaned_df = load_and_clean()
    generate_eda_plots(cleaned_df)
    train_ml_model(cleaned_df)
