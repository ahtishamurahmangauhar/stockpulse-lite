# StockPulse Lite — Small Business Sales Intelligence

An end-to-end Data Science web application built on the **Online Retail II** Kaggle dataset, combining Pandas/NumPy EDA, Scikit-learn Linear Regression forecasting, a LangChain + FAISS RAG assistant, a FastAPI backend, and a React + Recharts interactive dashboard.

## Setup Instructions

### 1. Data & ML Pipeline
1. Download the **Online Retail II** dataset from Kaggle and place `online_retail_II.csv` inside `backend/data/`.
2. Install backend dependencies and run the pipeline:
   ```bash
   cd backend
   pip install -r requirements.txt
   python pipeline.py
   ```
   This cleans the data, generates 10 EDA charts in `backend/eda_plots/`, and trains the Linear Regression model saved in `backend/models/revenue_model.joblib`.

### 2. Backend (FastAPI)
```bash
cp .env.example .env  # Add your OPENAI_API_KEY
uvicorn main:app --reload
```
Runs at `http://localhost:8000`.

### 3. Frontend (React + Recharts)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Runs at `http://localhost:5173`.

## Docker
```bash
docker-compose up --build
```

## Render Deployments
- **Backend**: Deploy `backend/` as a Render Web Service (Docker runtime) with `OPENAI_API_KEY` and `FRONTEND_URL`.
- **Frontend**: Deploy `frontend/` as a Render Static Site (`npm run build`, publish `dist`) with `VITE_API_URL` set to the deployed backend URL.
