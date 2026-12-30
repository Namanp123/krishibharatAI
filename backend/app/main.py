"""FastAPI backend for KrishiBharat — All-India AI Farming, Simulators, Model Evaluation Graphs & Farmer Community."""
from __future__ import annotations

import datetime
import json
import urllib.parse
import xml.etree.ElementTree as ET
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

import httpx
import pandas as pd
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .database import get_conn, hash_password, init_db
from .india_data import CROP_VARIETY_CATALOG, INDIA_MARKET_DATA, INDIA_STATES, OFFICIAL_REPORTS
from .ml_service import ml_service
from .simulators import (
    simulate_climate_scenario,
    simulate_farm_planning,
    simulate_greenhouse,
    simulate_irrigation,
    simulate_pest_spread,
    simulate_what_if,
)

RESULTS_DIR = Path(__file__).parent.parent / "results"
DATA_DIR = Path(__file__).parent.parent / "data"

# In-memory cache of RECENT-TREND crops grown per (State, District) from india_crop_production.csv
DISTRICT_CROP_HISTORY: dict[tuple[str, str], list[dict]] = {}
STATE_DISTRICTS_LIST: dict[str, list[str]] = {}


def _current_indian_season() -> str:
    month = datetime.date.today().month
    if 6 <= month <= 10:
        return "Kharif"
    if month >= 11 or month <= 3:
        return "Rabi"
    return "Summer"


def _load_district_crop_history() -> None:
    csv_path = DATA_DIR / "india_crop_production.csv"
    if not csv_path.exists():
        return
    df = pd.read_csv(csv_path, usecols=["State_Name", "District_Name", "Crop_Year", "Season", "Crop", "Area", "Yield"])
    df["State_Name"] = df["State_Name"].astype(str).str.strip()
    df["District_Name"] = df["District_Name"].astype(str).str.strip().str.title()
    df["Season"] = df["Season"].astype(str).str.strip()
    df["Crop"] = df["Crop"].astype(str).str.strip()
    df["Crop_Year"] = pd.to_numeric(df["Crop_Year"], errors="coerce").fillna(2014).astype(int)

    for st, sub_st in df.groupby("State_Name"):
        STATE_DISTRICTS_LIST[st] = sorted(sub_st["District_Name"].unique().tolist())

    # Use MOST RECENT 4 years per district to reflect modern crop shifts rather than 1990s averages,
    # and compare against earlier years to compute Rising / Stable / Declining trend!
    for (st, dist), dsub in df.groupby(["State_Name", "District_Name"]):
        max_yr = int(dsub["Crop_Year"].max())
        recent = dsub[dsub["Crop_Year"] >= max_yr - 3]
        earlier = dsub[dsub["Crop_Year"] < max_yr - 3]
        if len(recent) < 3:
            recent = dsub

        rec_grp = (
            recent.groupby("Crop", as_index=False)
            .agg(
                recent_area=("Area", "sum"),
                avg_yield_t_ha=("Yield", "median"),
                seasons=("Season", lambda s: sorted(set(x for x in s if x))[:3]),
                latest_year=("Crop_Year", "max"),
            )
            .sort_values("recent_area", ascending=False)
        )
        tot_rec = float(rec_grp["recent_area"].sum()) or 1.0

        ear_share: dict[str, float] = {}
        if len(earlier) > 0:
            ear_grp = earlier.groupby("Crop")["Area"].sum()
            tot_ear = float(ear_grp.sum()) or 1.0
            ear_share = {k: float(v) / tot_ear * 100.0 for k, v in ear_grp.items()}

        top_list = []
        for _, row in rec_grp.head(10).iterrows():
            share = round(float(row["recent_area"]) / tot_rec * 100.0, 1)
            prev_s = ear_share.get(row["Crop"], share)
            diff = share - prev_s
            trend = "Rising" if diff >= 1.5 else "Declining" if diff <= -1.5 else "Stable"
            top_list.append({
                "crop": row["Crop"],
                "area_share_pct": share,
                "avg_yield_t_ha": round(float(row["avg_yield_t_ha"]), 2),
                "seasons": row["seasons"],
                "latest_year": int(row["latest_year"]),
                "trend": trend,
            })
        DISTRICT_CROP_HISTORY[(st, dist)] = top_list


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    ml_service.load_all()
    _load_district_crop_history()
    yield


app = FastAPI(
    title="KrishiBharat All-India API",
    version="2.0.0",
    description="All-India AI Farming, Agronomic Simulators, Model Results & Farmer Community Backend",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _log_activity(user_id: int, tool_name: str, summary: str) -> None:
    try:
        conn = get_conn()
        conn.execute(
            "INSERT INTO activity_logs (user_id, tool_name, summary) VALUES (?, ?, ?)",
            (user_id, tool_name, summary),
        )
        conn.commit()
        conn.close()
    except Exception:
        pass


# ---------------- Schemas ----------------
class LoginReq(BaseModel):
    email: str
    password: str


class RegisterReq(BaseModel):
    name: str
    email: str
    password: str
    state: str = "Punjab"
    district: str = "Ludhiana"
    farm_name: str = ""


class ChangePasswordReq(BaseModel):
    user_id: int
    current_password: str
    new_password: str


class ChangeNameReq(BaseModel):
    user_id: int
    name: str


class CustomTaskReq(BaseModel):
    user_id: int
    task_title: str
    field_name: str = "My Field"
    crop_name: str = "General"
    due_date: str = ""
    stage: str = "Custom"


class FarmProfileUpdate(BaseModel):
    user_id: int
    farm_name: str
    state: str
    district: str
    total_acres: float
    soil_type: str
    soil_n: float
    soil_p: float
    soil_k: float
    soil_ph: float
    water_access: str
    primary_goal: str


class CropRecordCreate(BaseModel):
    user_id: int
    field_name: str
    crop_name: str
    variety: str
    area_acres: float
    planting_date: str
    growth_stage: str
    expected_harvest: str
    irrigation_method: str = "Drip"
    notes: str = ""


class CropRecReq(BaseModel):
    user_id: int = 1
    N: float = 70
    P: float = 42
    K: float = 50
    temperature: float = 25.0
    humidity: float = 65.0
    ph: float = 6.9
    rainfall: float = 150.0
    state: str = "Punjab"
    district: str = "Ludhiana"
    season: str = "Kharif"
    water_availability: str = "Medium"
    farmer_goal: str = "Balanced Profit & Water Safety"


class YieldReq(BaseModel):
    user_id: int = 1
    state: str = "Punjab"
    district: str = "Ludhiana"
    crop: str = "Wheat"
    season: str = "Rabi"
    area_acres: float = 5.0
    rainfall_factor: float = 1.0
    management_level: str = "Standard"


class FertilizerReq(BaseModel):
    user_id: int = 1
    soil_type: str = "Alluvial"
    crop_type: str = "Wheat"
    nitrogen: float = 40
    phosphorus: float = 24
    potassium: float = 38
    ph: float = 7.2
    moisture: float = 42
    temperature: float = 24
    humidity: float = 60
    area_acres: float = 4.0


class AssistantReq(BaseModel):
    user_id: int = 1
    question: str
    state: str = "Punjab"
    soil_type: str = "Alluvial"
    crops: list[str] = Field(default_factory=list)


class FarmPlanSimReq(BaseModel):
    crop: str = "rice"
    area_acres: float = 4.0
    planting_month: int = 7
    seed_cost_acre: float = 2500
    fertilizer_cost_acre: float = 6000
    labor_cost_acre: float = 11500
    irrigation_cost_acre: float = 3200
    expected_price_qtl: float | None = None


class IrrigationSimReq(BaseModel):
    crop: str = "rice"
    area_acres: float = 4.0
    method: str = "Inline Drip"
    interval_days: int = 3
    mm_per_event: float = 16.0
    soil_type: str = "Alluvial"


class ClimateSimReq(BaseModel):
    crop: str = "maize"
    area_acres: float = 4.0
    temp_delta_c: float = 1.5
    rainfall_delta_pct: float = -15.0
    monsoon_delay_days: int = 12


class PestSimReq(BaseModel):
    pest_name: str = "Fall Armyworm (Maize)"
    initial_infected_pct: float = 4.0
    temperature_c: float = 28.0
    humidity_pct: float = 76.0
    intervention_day: int = 9
    intervention_type: str = "Integrated IPM + Early Scouting"


class GreenhouseSimReq(BaseModel):
    crop: str = "Tomato (Arka Rakshak)"
    temperature_c: float = 32.0
    humidity_pct: float = 78.0
    ventilation_pct: float = 55.0
    shade_net_pct: float = 50.0


class WhatIfReq(BaseModel):
    plan_a: dict[str, Any]
    plan_b: dict[str, Any]


class PostCreate(BaseModel):
    group_id: int
    post_type: str = "question"
    title: str
    body: str
    state: str = "Punjab"
    crop: str = "Wheat"
    author_name: str = "Gurpreet Singh"
    author_role: str = "farmer"


class AnswerCreate(BaseModel):
    body: str
    author_name: str = "Gurpreet Singh"
    author_role: str = "farmer"


class FlagReq(BaseModel):
    reason: str = "Flagged for moderator review"


class DistrictCropReportReq(BaseModel):
    state: str
    district: str
    crop_name: str
    season: str = ""
    farmer_name: str = "Farmer"


# ---------------- Health & Model Evaluation Results ----------------
@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "models_loaded": {
            "crop_recommender": ml_service.crop_bundle is not None,
            "india_yield": ml_service.yield_bundle is not None,
            "fertilizer_advisor": ml_service.fert_bundle is not None,
            "plant_disease_onnx": ml_service.onnx_session is not None,
            "farming_assistant": ml_service.kb_vectorizer is not None,
        },
        "evaluation": ml_service.eval_report,
    }


@app.get("/api/results/report")
def get_results_report():
    manifest = {}
    if (DATA_DIR / "dataset_manifest.json").exists():
        manifest = json.loads((DATA_DIR / "dataset_manifest.json").read_text(encoding="utf-8"))
    graphs = sorted([p.name for p in RESULTS_DIR.glob("*.png")])
    return {
        "evaluation": ml_service.eval_report,
        "datasets": manifest,
        "graphs": [{"filename": g, "url": f"/api/results/graphs/{g}"} for g in graphs],
        "results_folder": str(RESULTS_DIR),
    }


@app.get("/api/results/graphs/{filename}")
def get_result_graph(filename: str):
    if "/" in filename or "\\" in filename or ".." in filename:
        raise HTTPException(status_code=400, detail="Invalid filename")
    path = RESULTS_DIR / filename
    if not path.exists():
        raise HTTPException(status_code=404, detail="Graph not found")
    return FileResponse(path, media_type="image/png")


@app.get("/api/india/states")
def get_india_states():
    return {
        "states": list(INDIA_STATES.values()),
        "yield_states": ml_service.yield_bundle["states"] if ml_service.yield_bundle else [],
        "state_districts": ml_service.yield_bundle["state_districts"] if ml_service.yield_bundle else {},
        "yield_crops": ml_service.yield_bundle["crops"] if ml_service.yield_bundle else [],
        "yield_seasons": ml_service.yield_bundle["seasons"] if ml_service.yield_bundle else ["Kharif", "Rabi", "Summer", "Whole Year"],
        "crop_catalog": CROP_VARIETY_CATALOG,
    }


# Modern-to-dataset district name aliases (so clicks & inputs always match MoA&FW 646-district records)
DISTRICT_ALIASES: dict[str, str] = {
    "mysuru": "Mysore",
    "tumakuru": "Tumkur",
    "bengaluru rural": "Bangalore Rural",
    "bengaluru urban": "Bengaluru Urban",
    "belagavi": "Belgaum",
    "kalaburagi": "Gulbarga",
    "vijayapura": "Bijapur",
    "ballari": "Bellary",
    "shivamogga": "Shimoga",
    "chikkamagaluru": "Chikmagalur",
    "dakshina kannada": "Dakshin Kannad",
    "chamarajanagar": "Chamrajnagar",
    "chikkaballapura": "Chikballapur",
    "ramanagara": "Ramanagara",
    "gurugram": "Gurgaon",
    "prayagraj": "Allahabad",
    "chhatrapati sambhajinagar": "Aurangabad",
    "palghar": "Thane",
    "morbi": "Rajkot",
    "botad": "Bhavnagar",
    "bapatla": "Guntur",
    "jangaon": "Warangal",
    "mansha": "Mansa",
}


def _resolve_district_name(state: str, district: str) -> str:
    raw = district.strip()
    state_dists = STATE_DISTRICTS_LIST.get(state.strip(), [])
    low = raw.lower()
    # Direct case-insensitive match
    for d in state_dists:
        if d.lower() == low:
            return d
    # Alias match
    alias = DISTRICT_ALIASES.get(low)
    if alias:
        for d in state_dists:
            if d.lower() == alias.lower():
                return d
    return raw.title()


# Curated real border-sharing neighbors for major Indian agricultural districts (with dynamic fallback for all 646 districts)
REAL_DISTRICT_NEIGHBORS: dict[str, list[str]] = {
    "Ludhiana": ["Jalandhar", "Moga", "Sangrur", "Patiala", "Fatehgarh Sahib", "Rupnagar"],
    "Amritsar": ["Tarn Taran", "Gurdaspur", "Kapurthala", "Jalandhar"],
    "Patiala": ["Sangrur", "Fatehgarh Sahib", "Ludhiana", "Rupnagar", "Mansa"],
    "Mandya": ["Mysore", "Tumkur", "Hassan", "Ramanagara", "Chamrajnagar"],
    "Mysore": ["Mandya", "Kodagu", "Hassan", "Chamrajnagar"],
    "Bangalore Rural": ["Kolar", "Tumkur", "Chikballapur", "Ramanagara", "Bengaluru Urban"],
    "Kolar": ["Bangalore Rural", "Chikballapur", "Tumkur"],
    "Belgaum": ["Dharwad", "Bagalkot", "Bijapur", "Uttar Kannad", "Gadag"],
    "Dharwad": ["Belgaum", "Haveri", "Gadag", "Uttar Kannad"],
    "Gulbarga": ["Yadgir", "Bijapur", "Bidar", "Raichur"],
    "Raichur": ["Gulbarga", "Yadgir", "Koppal", "Bellary", "Bagalkot"],
    "Nashik": ["Ahmednagar", "Dhule", "Jalgaon", "Thane", "Aurangabad"],
    "Pune": ["Ahmednagar", "Satara", "Solapur", "Raigad", "Thane"],
    "Nagpur": ["Wardha", "Amravati", "Bhandara", "Chandrapur"],
    "Indore": ["Ujjain", "Dewas", "Dhar", "Khargone"],
    "Rajkot": ["Jamnagar", "Surendranagar", "Amreli", "Junagadh"],
    "Thanjavur": ["Thiruvarur", "Nagapattinam", "Pudukkottai", "Tiruchirappalli", "Ariyalur"],
    "Coimbatore": ["Tiruppur", "Erode", "The Nilgiris", "Dindigul"],
    "Guntur": ["Krishna", "Prakasam", "Nalgonda"],
    "Warangal": ["Karimnagar", "Khammam", "Nalgonda"],
    "Lucknow": ["Barabanki", "Unnao", "Rae Bareli", "Sitapur", "Hardoi"],
    "Karnal": ["Kurukshetra", "Panipat", "Kaithal", "Jind", "Yamunanagar"],
    "Jaipur": ["Alwar", "Sikar", "Ajmer", "Tonk", "Dausa", "Nagaur"],
    "Patna": ["Nalanda", "Vaishali", "Saran", "Bhojpur", "Jehanabad", "Begusarai"],
    "Bardhaman": ["Hooghly", "Bankura", "Birbhum", "Nadia"],
}


def _get_neighboring_districts(state: str, district: str) -> list[dict]:
    dist_clean = _resolve_district_name(state, district)
    state_dists = STATE_DISTRICTS_LIST.get(state, [])
    if dist_clean in REAL_DISTRICT_NEIGHBORS:
        raw_names = REAL_DISTRICT_NEIGHBORS[dist_clean]
        names = []
        for nm in raw_names:
            resolved = _resolve_district_name(state, nm)
            if resolved in state_dists and resolved.lower() != dist_clean.lower() and resolved not in names:
                names.append(resolved)
    else:
        names = []

    # Pad up to 6 real state districts if needed so every district has rich clickable neighbors
    if len(names) < 4:
        others = [d for d in state_dists if d.lower() != dist_clean.lower() and d not in names]
        if others:
            try:
                idx = state_dists.index(dist_clean)
            except ValueError:
                idx = 0
            n = len(others)
            step = max(1, n // 6)
            for i in range(min(6, n)):
                cand = others[(idx + i * step) % n]
                if cand not in names:
                    names.append(cand)
                if len(names) >= 6:
                    break

    result = []
    for nm in names[:6]:
        hist = DISTRICT_CROP_HISTORY.get((state, nm), [])
        top_crop = hist[0]["crop"] if hist else "Mixed Crops"
        result.append({"district": nm, "top_crop": top_crop, "in_dataset": True})
    return result


@app.get("/api/india/district-profile")
async def get_district_profile(state: str, district: str):
    """Returns RECENT-TREND + CURRENT-SEASON crops grown in the district, border-sharing neighbors, & live local crop news."""
    dist_clean = _resolve_district_name(state, district)
    current_season = _current_indian_season()
    grown_crops = DISTRICT_CROP_HISTORY.get((state.strip(), dist_clean), [])
    if not grown_crops:
        for (st, d), vals in DISTRICT_CROP_HISTORY.items():
            if st.lower() == state.strip().lower() and d.lower() == dist_clean.lower():
                grown_crops = vals
                break

    # Fetch live farmer-reported current crops from SQLite for this district
    conn = get_conn()
    live_rows = conn.execute(
        """
        SELECT crop_name, season, COUNT(*) as reports
        FROM district_crop_reports
        WHERE LOWER(state) = LOWER(?) AND LOWER(district) = LOWER(?)
        GROUP BY crop_name, season
        ORDER BY reports DESC
        """,
        (state.strip(), dist_clean),
    ).fetchall()
    conn.close()
    live_reported = [dict(r) for r in live_rows]

    # Filter active-season crops (matching current Indian season OR Whole Year)
    active_season_crops = [
        c for c in grown_crops
        if any(current_season.lower() in s.lower() or "whole" in s.lower() for s in c.get("seasons", []))
    ]
    if not active_season_crops:
        active_season_crops = grown_crops[:5]

    neighbors = _get_neighboring_districts(state.strip(), dist_clean)

    top_crop_names = [c["crop"] for c in active_season_crops[:3]] or [c["crop"] for c in grown_crops[:3]]
    crop_terms = " OR ".join(top_crop_names) if top_crop_names else "agriculture"
    query = f"{dist_clean} {state} {current_season} ({crop_terms}) farming OR crop OR mandi"

    articles = []
    news_source = "Google News India (Live RSS)"
    try:
        rss_url = f"https://news.google.com/rss/search?q={urllib.parse.quote(query)}&hl=en-IN&gl=IN&ceid=IN:en"
        async with httpx.AsyncClient(timeout=6.0, follow_redirects=True) as client:
            r = await client.get(rss_url, headers={"User-Agent": "KrishiBharat-India/2.0"})
            r.raise_for_status()
            root = ET.fromstring(r.text)
            for item in root.findall(".//item")[:5]:
                title = (item.findtext("title") or "").strip()
                link = (item.findtext("link") or "").strip()
                pub = (item.findtext("pubDate") or "")[:16]
                src_el = item.find("source")
                publisher = src_el.text.strip() if (src_el is not None and src_el.text) else "India Agri News"
                if title and link:
                    articles.append({"title": title, "publisher": publisher, "published": pub, "url": link})
    except Exception:
        news_source = "Curated Official India Agri Portals (Offline Fallback)"

    if not articles:
        articles = [
            {"title": f"AGMARKNET Daily Mandi Arrivals & Prices — {dist_clean}, {state}", "publisher": "AGMARKNET (Govt. of India)", "published": "Live Portal", "url": "https://agmarknet.gov.in/"},
            {"title": f"IMD District Agromet Weather Advisory ({current_season}) — {state}", "publisher": "India Meteorological Department", "published": "Weekly Bulletin", "url": "https://mausam.imd.gov.in/"},
            {"title": f"ICAR {current_season} Crop Production Guides ({', '.join(top_crop_names) or 'Regional Crops'})", "publisher": "ICAR / TNAU Agritech", "published": "Reference", "url": "https://icar.org.in/"},
        ]

    return {
        "state": state,
        "district": dist_clean,
        "current_season": current_season,
        "active_season_crops": active_season_crops,
        "grown_crops": grown_crops,
        "live_farmer_reports": live_reported,
        "neighboring_districts": neighbors,
        "data_source": "Recent-Year Ministry of Agriculture Trend + Live Farmer Crop Reports",
        "news_source": news_source,
        "articles": articles,
    }


@app.post("/api/india/district-crop-report")
def add_district_crop_report(req: DistrictCropReportReq):
    season = req.season.strip() or _current_indian_season()
    conn = get_conn()
    conn.execute(
        "INSERT INTO district_crop_reports (state, district, crop_name, season, farmer_name) VALUES (?, ?, ?, ?, ?)",
        (req.state.strip(), req.district.strip().title(), req.crop_name.strip().title(), season, req.farmer_name.strip()),
    )
    conn.commit()
    conn.close()
    return {"status": "saved", "crop_name": req.crop_name.strip().title(), "season": season}


def _generate_tasks_for_user(user_id: int) -> list[dict]:
    conn = get_conn()
    crops = conn.execute("SELECT * FROM crop_records WHERE user_id = ?", (user_id,)).fetchall()
    conn.execute("DELETE FROM crop_tasks WHERE user_id = ?", (user_id,))
    milestones = [
        (0, "Basal Fertilizer & Soil Preparation", "Sowing"),
        (18, "First Weeding & Root-Zone Irrigation Check", "Vegetative"),
        (32, "Top-Dressing Nitrogen & Micronutrient Spray", "Active Growth"),
        (55, "Pest & Disease Scouting (Check Leaf Undersides)", "Flowering / Pest Watch"),
        (105, "Pre-Harvest Drainage & Mandi Price Comparison", "Harvest Prep"),
    ]
    for c in crops:
        try:
            base_dt = datetime.date.fromisoformat(c["planting_date"])
        except Exception:
            base_dt = datetime.date.today()
        for offset, title, stage in milestones:
            due = (base_dt + datetime.timedelta(days=offset)).isoformat()
            is_done = 1 if (base_dt + datetime.timedelta(days=offset)) < datetime.date.today() - datetime.timedelta(days=20) else 0
            conn.execute(
                """
                INSERT INTO crop_tasks (user_id, crop_record_id, field_name, crop_name, task_title, due_date, stage, is_done)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (user_id, c["id"], c["field_name"], c["crop_name"], title, due, stage, is_done),
            )
    conn.commit()
    rows = [dict(r) for r in conn.execute("SELECT * FROM crop_tasks WHERE user_id = ? ORDER BY due_date ASC", (user_id,)).fetchall()]
    conn.close()
    return rows


@app.get("/api/farm/tasks/{user_id}")
def get_farm_tasks(user_id: int):
    conn = get_conn()
    rows = [dict(r) for r in conn.execute("SELECT * FROM crop_tasks WHERE user_id = ? ORDER BY due_date ASC", (user_id,)).fetchall()]
    conn.close()
    if not rows:
        rows = _generate_tasks_for_user(user_id)
    return {"tasks": rows}


@app.post("/api/farm/tasks/{task_id}/toggle")
def toggle_farm_task(task_id: int):
    conn = get_conn()
    row = conn.execute("SELECT is_done FROM crop_tasks WHERE id = ?", (task_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Task not found")
    new_val = 0 if row["is_done"] else 1
    conn.execute("UPDATE crop_tasks SET is_done = ? WHERE id = ?", (new_val, task_id))
    conn.commit()
    conn.close()
    return {"id": task_id, "is_done": new_val}


@app.post("/api/farm/tasks/regenerate/{user_id}")
def regenerate_farm_tasks(user_id: int):
    return {"tasks": _generate_tasks_for_user(user_id)}


@app.post("/api/farm/tasks")
def create_custom_task(req: CustomTaskReq):
    title = req.task_title.strip()
    if not title:
        raise HTTPException(status_code=400, detail="Task title is required")
    due = req.due_date.strip() or datetime.date.today().isoformat()
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO crop_tasks (user_id, crop_record_id, field_name, crop_name, task_title, due_date, stage, is_done)
        VALUES (?, NULL, ?, ?, ?, ?, ?, 0)
        """,
        (req.user_id, req.field_name.strip() or "My Field", req.crop_name.strip() or "General", title, due, req.stage.strip() or "Custom"),
    )
    conn.commit()
    tid = cur.lastrowid
    conn.close()
    return {"id": tid, "ok": True}


# ---------------- Live Weather & Alerts ----------------
@app.get("/api/india/weather/{state}")
async def get_weather_alerts(state: str, crop_stage: str = "Flowering"):
    info = INDIA_STATES.get(state, INDIA_STATES["Punjab"])
    lat, lon = info["lat"], info["lon"]

    forecast = []
    source = "Open-Meteo Live Weather API"
    try:
        url = (
            f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
            "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean,wind_speed_10m_max"
            "&timezone=Asia%2FKolkata&forecast_days=5"
        )
        async with httpx.AsyncClient(timeout=6.0) as client:
            r = await client.get(url)
            r.raise_for_status()
            d = r.json()["daily"]
            for i in range(len(d["time"])):
                forecast.append({
                    "date": d["time"][i],
                    "temp_max": round(d["temperature_2m_max"][i], 1),
                    "temp_min": round(d["temperature_2m_min"][i], 1),
                    "rain_mm": round(d["precipitation_sum"][i], 1),
                    "humidity": round(d["relative_humidity_2m_mean"][i], 0),
                    "wind_kmh": round(d["wind_speed_10m_max"][i], 1),
                })
    except Exception:
        source = "India Agro-Zone Seasonal Baseline (Offline Fallback)"
        base_t, base_h = info["avg_temp"], info["avg_humidity"]
        rain_base = 12.0 if info["annual_rainfall_mm"] > 1400 else 3.2
        for i in range(5):
            forecast.append({
                "date": f"Day +{i + 1}",
                "temp_max": round(base_t + 4.5 + (i % 2), 1),
                "temp_min": round(base_t - 4.0, 1),
                "rain_mm": round(rain_base * (1.8 if i == 2 else 0.5), 1),
                "humidity": int(min(92, base_h + (8 if i == 2 else 0))),
                "wind_kmh": round(11.0 + i * 1.5, 1),
            })

    alerts = []
    max_rain = max(f["rain_mm"] for f in forecast)
    max_temp = max(f["temp_max"] for f in forecast)
    max_rh = max(f["humidity"] for f in forecast)
    max_wind = max(f["wind_kmh"] for f in forecast)

    if max_rain >= 20:
        alerts.append({"severity": "high", "title": "Heavy Rainfall Alert — Delay Spraying & Harvest", "action": f"Up to {max_rain} mm rain expected in {state}. Postpone foliar sprays and clear drainage channels."})
    elif max_rain <= 2.0 and max_temp >= 34:
        alerts.append({"severity": "medium", "title": f"Dry Heat Stress Window ({crop_stage})", "action": f"Peak {max_temp}°C with dry spell. Schedule morning drip/protective irrigation."})
    if max_rh >= 80:
        alerts.append({"severity": "medium", "title": "High Humidity Fungal Blight Risk", "action": f"Humidity reaching {int(max_rh)}%. Scout tomato, potato, grape & paddy plots; avoid evening watering."})
    if max_wind >= 22:
        alerts.append({"severity": "low", "title": "High Wind Spray Drift Caution", "action": f"Winds up to {max_wind} km/h. Spray only before 8:30 AM."})
    if not alerts:
        alerts.append({"severity": "good", "title": "Favorable Field Work Window", "action": f"Calm weather in {state} ({info['capital_hub']}). Ideal for top-dressing, weeding & scouting."})

    return {
        "state": state,
        "hub": info["capital_hub"],
        "agro_zone": info["zone"],
        "source": source,
        "source_reports": [OFFICIAL_REPORTS["imd_agromet"]],
        "forecast": forecast,
        "alerts": alerts,
    }


# ---------------- Auth, Bot Accounts & Farm Profile ----------------
@app.get("/api/auth/bots")
def list_bot_accounts():
    conn = get_conn()
    rows = conn.execute(
        """
        SELECT u.id, u.name, u.email, u.role, u.state, u.district, fp.farm_name, fp.total_acres, fp.soil_type
        FROM users u
        LEFT JOIN farm_profiles fp ON fp.user_id = u.id
        WHERE u.is_bot = 1
        ORDER BY u.id
        """
    ).fetchall()
    conn.close()
    return {"bots": [dict(r) for r in rows], "default_bot_password": "bot123"}


@app.post("/api/auth/login")
def login(req: LoginReq):
    conn = get_conn()
    row = conn.execute(
        "SELECT id, name, email, role, state, district, is_bot FROM users WHERE email = ? AND password_hash = ?",
        (req.email.strip().lower(), hash_password(req.password)),
    ).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return dict(row)


@app.post("/api/auth/change-password")
def change_password(req: ChangePasswordReq):
    if len(req.new_password.strip()) < 4:
        raise HTTPException(status_code=400, detail="New password must be at least 4 characters")
    conn = get_conn()
    row = conn.execute(
        "SELECT id FROM users WHERE id = ? AND password_hash = ?",
        (req.user_id, hash_password(req.current_password)),
    ).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    conn.execute(
        "UPDATE users SET password_hash = ? WHERE id = ?",
        (hash_password(req.new_password.strip()), req.user_id),
    )
    conn.commit()
    conn.close()
    return {"ok": True, "message": "Password updated successfully"}


@app.post("/api/auth/change-name")
def change_name(req: ChangeNameReq):
    clean = req.name.strip()
    if len(clean) < 2:
        raise HTTPException(status_code=400, detail="Name must be at least 2 characters")
    conn = get_conn()
    conn.execute("UPDATE users SET name = ? WHERE id = ?", (clean, req.user_id))
    conn.commit()
    conn.close()
    return {"ok": True, "name": clean}


@app.post("/api/auth/register")
def register(req: RegisterReq):
    conn = get_conn()
    cur = conn.cursor()
    s_info = INDIA_STATES.get(req.state, INDIA_STATES["Punjab"])
    try:
        cur.execute(
            "INSERT INTO users (name, email, password_hash, role, state, district, is_bot) VALUES (?, ?, ?, 'farmer', ?, ?, 0)",
            (req.name.strip(), req.email.strip().lower(), hash_password(req.password), req.state, req.district.strip() or s_info["capital_hub"]),
        )
        uid = cur.lastrowid
        cur.execute(
            """
            INSERT INTO farm_profiles
            (user_id, farm_name, state, district, agro_zone, total_acres, soil_type, soil_n, soil_p, soil_k, soil_ph, water_access, primary_goal)
            VALUES (?, ?, ?, ?, ?, 4.0, ?, ?, ?, ?, ?, 'Borewell + Rainfed', 'Balanced Profit & Water Safety')
            """,
            (
                uid,
                req.farm_name.strip() or f"{req.name.split()[0]}'s Farm",
                req.state,
                req.district.strip() or s_info["capital_hub"],
                s_info["zone"],
                s_info["soil_type"],
                s_info["default_npk"]["N"],
                s_info["default_npk"]["P"],
                s_info["default_npk"]["K"],
                s_info["default_npk"]["ph"],
            ),
        )
        conn.commit()
    except Exception:
        conn.close()
        raise HTTPException(status_code=400, detail="Email is already registered")
    conn.close()
    return {"id": uid, "name": req.name.strip(), "email": req.email.strip().lower(), "role": "farmer", "state": req.state, "district": req.district, "is_bot": 0}


@app.get("/api/farm/profile/{user_id}")
def get_farm_profile(user_id: int):
    conn = get_conn()
    profile = conn.execute("SELECT * FROM farm_profiles WHERE user_id = ?", (user_id,)).fetchone()
    crops = conn.execute("SELECT * FROM crop_records WHERE user_id = ? ORDER BY id DESC", (user_id,)).fetchall()
    logs = conn.execute("SELECT * FROM activity_logs WHERE user_id = ? ORDER BY id DESC LIMIT 6", (user_id,)).fetchall()
    conn.close()
    if not profile:
        raise HTTPException(status_code=404, detail="Farm profile not found")
    return {"profile": dict(profile), "crops": [dict(c) for c in crops], "recent_activity": [dict(l) for l in logs]}


@app.put("/api/farm/profile")
def update_farm_profile(req: FarmProfileUpdate):
    s_info = INDIA_STATES.get(req.state, INDIA_STATES["Punjab"])
    conn = get_conn()
    conn.execute(
        """
        UPDATE farm_profiles
        SET farm_name=?, state=?, district=?, agro_zone=?, total_acres=?, soil_type=?,
            soil_n=?, soil_p=?, soil_k=?, soil_ph=?, water_access=?, primary_goal=?, updated_at=CURRENT_TIMESTAMP
        WHERE user_id=?
        """,
        (
            req.farm_name, req.state, req.district, s_info["zone"], req.total_acres, req.soil_type,
            req.soil_n, req.soil_p, req.soil_k, req.soil_ph, req.water_access, req.primary_goal, req.user_id,
        ),
    )
    conn.execute("UPDATE users SET state=?, district=? WHERE id=?", (req.state, req.district, req.user_id))
    conn.commit()
    updated = conn.execute("SELECT * FROM farm_profiles WHERE user_id = ?", (req.user_id,)).fetchone()
    conn.close()
    return dict(updated)


@app.post("/api/farm/crops")
def add_crop_record(req: CropRecordCreate):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO crop_records
        (user_id, field_name, crop_name, variety, area_acres, planting_date, growth_stage, expected_harvest, irrigation_method, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (req.user_id, req.field_name, req.crop_name, req.variety, req.area_acres, req.planting_date, req.growth_stage, req.expected_harvest, req.irrigation_method, req.notes),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM crop_records WHERE id = ?", (cur.lastrowid,)).fetchone()
    conn.close()
    return dict(row)


@app.delete("/api/farm/crops/{crop_id}")
def delete_crop_record(crop_id: int):
    conn = get_conn()
    conn.execute("DELETE FROM crop_records WHERE id = ?", (crop_id,))
    conn.commit()
    conn.close()
    return {"deleted": crop_id}


# ---------------- AI Endpoints ----------------
@app.post("/api/ai/recommend-crop")
def api_recommend_crop(req: CropRecReq):
    dist_clean = req.district.strip().title()
    grown = DISTRICT_CROP_HISTORY.get((req.state.strip(), dist_clean), [])
    if not grown:
        for (st, d), vals in DISTRICT_CROP_HISTORY.items():
            if st.lower() == req.state.strip().lower() and d.lower() == dist_clean.lower():
                grown = vals
                break
    res = ml_service.recommend_crops(
        n=req.N, p=req.P, k=req.K, temperature=req.temperature, humidity=req.humidity, ph=req.ph, rainfall=req.rainfall,
        state=req.state, district=dist_clean, season=req.season, water_availability=req.water_availability,
        farmer_goal=req.farmer_goal, district_grown_crops=grown,
    )
    top_name = res["recommendations"][0]["crop_name"] if res["recommendations"] else "Crop"
    _log_activity(req.user_id, "Crop AI", f"Top for {dist_clean}, {req.state}: {top_name}")
    return res


@app.post("/api/ai/predict-yield")
def api_predict_yield(req: YieldReq):
    res = ml_service.predict_yield(
        state=req.state, district=req.district, crop=req.crop, season=req.season,
        area_acres=req.area_acres, rainfall_factor=req.rainfall_factor, management_level=req.management_level,
    )
    _log_activity(req.user_id, "Yield ML", f"{req.crop} in {req.district}, {req.state}: {res['total_harvest_quintals']} qtl")
    return res


@app.post("/api/ai/soil-fertilizer")
def api_soil_fertilizer(req: FertilizerReq):
    res = ml_service.recommend_fertilizer(
        soil_type=req.soil_type, crop_type=req.crop_type, nitrogen=req.nitrogen, phosphorus=req.phosphorus,
        potassium=req.potassium, ph=req.ph, moisture=req.moisture, temperature=req.temperature, humidity=req.humidity, area_acres=req.area_acres,
    )
    _log_activity(req.user_id, "Soil AI", f"{req.crop_type}: {res['primary_fertilizer']} ({res['dosage_kg_per_acre']} kg/acre)")
    return res


@app.get("/api/ai/disease-engines")
def api_disease_engines():
    return ml_service.get_disease_engines_status()


@app.post("/api/ai/identify-disease")
async def api_identify_disease(file: UploadFile = File(...), crop_hint: str = Form("Auto-detect")):
    data = await file.read()
    if len(data) < 100:
        raise HTTPException(status_code=400, detail="Please upload a valid leaf image.")
    try:
        return ml_service.identify_disease(data, crop_hint=crop_hint)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not process image: {e}")


@app.post("/api/ai/assistant")
def api_assistant(req: AssistantReq):
    res = ml_service.ask_assistant(req.question, {"state": req.state, "soil_type": req.soil_type, "crops": req.crops})
    _log_activity(req.user_id, "Assistant", req.question[:65])
    return res


@app.get("/api/market/insights")
def api_market_insights(commodity: str | None = None):
    months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]
    key = commodity if (commodity and commodity in INDIA_MARKET_DATA) else next(iter(INDIA_MARKET_DATA.keys()))
    data = INDIA_MARKET_DATA[key]
    return {
        "months": months,
        "commodities": list(INDIA_MARKET_DATA.keys()),
        "selected": key,
        "data": data,
        "source_reports": [OFFICIAL_REPORTS[k] for k in data.get("report_keys", ["agmarknet"]) if k in OFFICIAL_REPORTS],
    }


# ---------------- 6 Simulators ----------------
@app.post("/api/simulators/farm-planning")
def api_sim_farm_planning(req: FarmPlanSimReq):
    return simulate_farm_planning(**req.model_dump())


@app.post("/api/simulators/irrigation")
def api_sim_irrigation(req: IrrigationSimReq):
    return simulate_irrigation(**req.model_dump())


@app.post("/api/simulators/climate")
def api_sim_climate(req: ClimateSimReq):
    return simulate_climate_scenario(**req.model_dump())


@app.post("/api/simulators/pest-spread")
def api_sim_pest(req: PestSimReq):
    return simulate_pest_spread(**req.model_dump())


@app.post("/api/simulators/greenhouse")
def api_sim_greenhouse(req: GreenhouseSimReq):
    return simulate_greenhouse(**req.model_dump())


@app.post("/api/simulators/what-if")
def api_sim_what_if(req: WhatIfReq):
    return simulate_what_if(req.plan_a, req.plan_b)


# ---------------- Farmer Community ----------------
@app.get("/api/community/groups")
def get_community_groups():
    conn = get_conn()
    groups = [dict(r) for r in conn.execute("SELECT * FROM community_groups ORDER BY id").fetchall()]
    conn.close()
    return {"groups": groups}


@app.get("/api/community/posts")
def get_community_posts(group_id: int | None = None, post_type: str | None = None):
    conn = get_conn()
    q, params = "SELECT * FROM community_posts WHERE 1=1", []
    if group_id:
        q += " AND group_id = ?"
        params.append(group_id)
    if post_type:
        q += " AND post_type = ?"
        params.append(post_type)
    q += " ORDER BY id DESC"
    posts = [dict(r) for r in conn.execute(q, params).fetchall()]
    for p in posts:
        p["answers"] = [dict(a) for a in conn.execute("SELECT * FROM community_answers WHERE post_id = ? ORDER BY is_accepted DESC, upvotes DESC", (p["id"],)).fetchall()]
    conn.close()
    return {"posts": posts}


@app.post("/api/community/posts")
def create_community_post(req: PostCreate):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO community_posts (group_id, post_type, title, body, state, crop, author_name, author_role) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (req.group_id, req.post_type, req.title, req.body, req.state, req.crop, req.author_name, req.author_role),
    )
    conn.commit()
    row = dict(conn.execute("SELECT * FROM community_posts WHERE id = ?", (cur.lastrowid,)).fetchone())
    row["answers"] = []
    conn.close()
    return row


@app.post("/api/community/posts/{post_id}/answers")
def add_community_answer(post_id: int, req: AnswerCreate):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("INSERT INTO community_answers (post_id, body, author_name, author_role) VALUES (?, ?, ?, ?)", (post_id, req.body, req.author_name, req.author_role))
    conn.commit()
    row = dict(conn.execute("SELECT * FROM community_answers WHERE id = ?", (cur.lastrowid,)).fetchone())
    conn.close()
    return row


@app.post("/api/community/posts/{post_id}/upvote")
def upvote_post(post_id: int):
    conn = get_conn()
    conn.execute("UPDATE community_posts SET upvotes = upvotes + 1 WHERE id = ?", (post_id,))
    conn.commit()
    row = conn.execute("SELECT upvotes FROM community_posts WHERE id = ?", (post_id,)).fetchone()
    conn.close()
    return {"id": post_id, "upvotes": row["upvotes"] if row else 0}


@app.post("/api/community/posts/{post_id}/flag")
def flag_post(post_id: int, req: FlagReq):
    conn = get_conn()
    conn.execute("UPDATE community_posts SET is_flagged = 1, flag_reason = ? WHERE id = ?", (req.reason, post_id))
    conn.commit()
    conn.close()
    return {"id": post_id, "is_flagged": True}


@app.post("/api/community/answers/{answer_id}/accept")
def accept_answer(answer_id: int):
    conn = get_conn()
    ans = conn.execute("SELECT post_id FROM community_answers WHERE id = ?", (answer_id,)).fetchone()
    if not ans:
        conn.close()
        raise HTTPException(status_code=404, detail="Answer not found")
    conn.execute("UPDATE community_answers SET is_accepted = 0 WHERE post_id = ?", (ans["post_id"],))
    conn.execute("UPDATE community_answers SET is_accepted = 1 WHERE id = ?", (answer_id,))
    conn.commit()
    conn.close()
    return {"answer_id": answer_id, "is_accepted": True}


# ---------------- Serve Pure HTML/CSS/JS Frontend directly on :8000 ----------------
FRONTEND_DIR = Path(__file__).parent.parent.parent / "frontend"
if FRONTEND_DIR.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIR), html=True), name="frontend")
