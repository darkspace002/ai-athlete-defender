# Athlete AI Defender

A predictive clinical dashboard and machine learning pipeline for sports teams to monitor athlete workload and forecast injury risk.

## Architecture

```mermaid
graph TD
    subgraph Frontend [React / Vite]
        UI[Clinical Dashboard]
        Roster[Roster View]
        Profile[Player Profile]
        CheckIn[Check-in App]
        Demo[Demo Console]
        
        UI --> Roster
        UI --> Profile
        UI --> CheckIn
        UI --> Demo
    end

    subgraph Backend [FastAPI]
        API[API Router]
        Auth[JWT Auth]
        JobRunner[Batch Runner]
        
        API --> Auth
    end

    subgraph Core ML [Python / scikit-learn]
        Imputer[RandomForest Imputer]
        Rules[Risk Rules Engine]
        Scaler[Time Series Scaler]
        
        JobRunner --> Imputer
        JobRunner --> Rules
        JobRunner --> Scaler
    end

    subgraph Database [SQLite + SQLAlchemy Async]
        Obj[Objective Sessions]
        Subj[Subjective Entries]
        Dev[Derived Metrics]
        Pred[Predictions]
    end

    Frontend -- REST --> Backend
    Backend --> Database
    Core ML --> Database
```

## Setup & Running

1. **Install Backend Dependencies**
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt
   ```

2. **Initialize Database**
   ```bash
   python -m backend.scripts.init_db
   ```

3. **Install Frontend Dependencies**
   ```bash
   cd frontend
   npm install
   ```

4. **Run Servers (in separate terminals)**
   ```bash
   # Terminal 1: Backend
   source venv/bin/activate
   uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
   
   # Terminal 2: Frontend
   cd frontend
   npm run dev
   ```

## Standard Demo Script

To effectively demonstrate the capabilities of the platform:

1. **Reset State**: Go to `/demo` (as admin) and click **Reset demo data**. This generates 40 days of synthetic fixture data leading up to "today".
2. **Initial State**: Visit the **Roster** and note the current risk score of the top player.
3. **Bad Check-in**: Open an Incognito window, login as the top player (`player1@athleteai.com` / `changeme`), and submit a highly stressful wellness check-in (e.g., 2 hours sleep, 9/10 soreness).
4. **Advance Time**: Return to the **Demo Console** and click **Advance one day** to simulate time passing.
5. **Run Pipeline**: Click **Run 12 AM batch now**. Watch the live logs as the pipeline runs the `IterativeImputer` to fill gaps, calculates derived load metrics, and generates a new prediction.
6. **Review Result**: Return to the **Roster**. Notice the player's risk has spiked significantly. Click into their **Profile** to view the `Contributing Factors` and the SVG `LimbMap` shifts.

## GRAD 2 Requirements Mapping

| Feature | Description | GRAD 2 Reference |
|---------|-------------|------------------|
| **Subjective Form** | Players can log daily wellness, sleep, and RPE via a responsive mobile-first form. | "Data Collection: Subjective Wellness" |
| **Objective Ingestion** | Staff can bulk-upload CSV tracking data or use a manual entry fallback. | "Data Collection: Objective Load" |
| **Derived Metrics** | Nightly calculation of ACWR, ATL (7d), CTL (28d), Monotony, and Strain. | "Feature Engineering: Load Metrics" |
| **Imputation** | `IterativeImputer` with `RandomForestRegressor` handles missing days to maintain a clean 32-day window. | "Data Pipeline: Handling Missingness" |
| **Predictive Pipeline** | Scheduled batch job evaluating players against scoring rules and localization weights. | "Inference Pipeline" |
| **Clinical Dashboard** | Data-dense React frontend displaying interactive charts, limb heatmaps, and actionable insights. | "User Interface: Medical Staff View" |
