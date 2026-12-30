"""All-India ML inference service with clickable official report/article citations on every AI suggestion."""
from __future__ import annotations

import base64
import io
import json
import os
from pathlib import Path
from typing import Any

import httpx
import joblib
import numpy as np
import onnxruntime as ort
import pandas as pd
from dotenv import load_dotenv
from PIL import Image
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

load_dotenv(Path(__file__).parent.parent / ".env")

from .india_data import (
    CROP_VARIETY_CATALOG,
    DISEASE_GUIDANCE,
    INDIA_KNOWLEDGE_BASE,
    INDIA_STATES,
    OFFICIAL_REPORTS,
)

MODELS_DIR = Path(__file__).parent.parent / "models"
RESULTS_DIR = Path(__file__).parent.parent / "results"
ONNX_DIR = MODELS_DIR / "plant_disease_onnx"
CLIP_DIR = MODELS_DIR / "clip_pathology"


def _softmax(x: np.ndarray) -> np.ndarray:
    e = np.exp(x - np.max(x))
    return e / e.sum()


def _resolve_reports(keys: list[str]) -> list[dict]:
    out = []
    seen = set()
    for k in keys:
        if k in OFFICIAL_REPORTS and k not in seen:
            seen.add(k)
            out.append(OFFICIAL_REPORTS[k])
    return out


class MLService:
    def __init__(self) -> None:
        self.crop_bundle: dict | None = None
        self.yield_bundle: dict | None = None
        self.fert_bundle: dict | None = None
        self.onnx_session: ort.InferenceSession | None = None
        self.onnx_id2label: dict[int, str] = {}
        self.onnx_input_name: str = "pixel_values"
        self.clip_vision_session: ort.InferenceSession | None = None
        self.clip_input_name: str = "pixel_values"
        self.clip_embeddings: np.ndarray | None = None
        self.clip_catalog: list[dict] = []
        self.kb_vectorizer: TfidfVectorizer | None = None
        self.kb_matrix = None
        self.eval_report: dict = {}

    def load_all(self) -> None:
        if (MODELS_DIR / "crop_recommender.joblib").exists():
            self.crop_bundle = joblib.load(MODELS_DIR / "crop_recommender.joblib")
        if (MODELS_DIR / "india_yield_model.joblib").exists():
            self.yield_bundle = joblib.load(MODELS_DIR / "india_yield_model.joblib")
        if (MODELS_DIR / "fertilizer_model.joblib").exists():
            self.fert_bundle = joblib.load(MODELS_DIR / "fertilizer_model.joblib")
        if (RESULTS_DIR / "evaluation_report.json").exists():
            self.eval_report = json.loads((RESULTS_DIR / "evaluation_report.json").read_text(encoding="utf-8"))

        onnx_path = next(
            (p for p in [ONNX_DIR / "onnx" / "model.onnx", ONNX_DIR / "model.onnx"] if p.exists()),
            None,
        )
        cfg_path = ONNX_DIR / "config.json"
        if onnx_path and cfg_path.exists():
            self.onnx_session = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
            self.onnx_input_name = self.onnx_session.get_inputs()[0].name
            cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
            self.onnx_id2label = {int(k): v for k, v in cfg.get("id2label", {}).items()}

        # Load Local CLIP ViT-B/32 Multi-Crop Pathology ONNX Engine (Zero API Key)
        clip_vis_path = CLIP_DIR / "onnx" / "vision_model_quantized.onnx"
        clip_emb_path = CLIP_DIR / "disease_embeddings.npz"
        clip_cat_path = CLIP_DIR / "disease_catalog.json"
        if clip_vis_path.exists() and clip_emb_path.exists() and clip_cat_path.exists():
            self.clip_vision_session = ort.InferenceSession(str(clip_vis_path), providers=["CPUExecutionProvider"])
            self.clip_input_name = self.clip_vision_session.get_inputs()[0].name
            self.clip_embeddings = np.load(clip_emb_path)["embeddings"]
            self.clip_catalog = json.loads(clip_cat_path.read_text(encoding="utf-8"))

        corpus = [f"{d['topic']} {d['region']} {d['content']}" for d in INDIA_KNOWLEDGE_BASE]
        self.kb_vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        self.kb_matrix = self.kb_vectorizer.fit_transform(corpus)

    @staticmethod
    def _normalize_season(season: str) -> tuple[list[str], str]:
        s = (season or "Monsoon").strip().lower()
        if "monsoon" in s or "rain" in s or "kharif" in s:
            return ["Kharif", "Autumn"], "Kharif"
        if "winter" in s or "rabi" in s:
            return ["Rabi"], "Rabi"
        if "summer" in s or "zaid" in s:
            return ["Summer", "Zaid"], "Summer"
        if "autumn" in s:
            return ["Autumn", "Kharif"], "Autumn"
        if "spring" in s:
            return ["Rabi", "Summer"], "Rabi"
        if "whole" in s or "all" in s or "perennial" in s:
            return ["Whole Year", "Perennial", "Kharif", "Rabi", "Summer"], "Whole Year"
        return ["Kharif", "Rabi", "Summer"], "Kharif"

    # 1. All-India Crop & Variety Recommender (2 Sections: Locally Grown in District + Exploratory Pure ML)
    def recommend_crops(
        self,
        n: float,
        p: float,
        k: float,
        temperature: float,
        humidity: float,
        ph: float,
        rainfall: float,
        state: str = "Punjab",
        district: str = "Ludhiana",
        season: str = "Kharif",
        water_availability: str = "Medium",
        farmer_goal: str = "Balanced Profit & Water Safety",
        district_grown_crops: list[dict] | None = None,
    ) -> dict[str, Any]:
        if not self.crop_bundle:
            raise RuntimeError("Crop recommender model not loaded.")

        model = self.crop_bundle["model"]
        X = pd.DataFrame([{"N": n, "P": p, "K": k, "temperature": temperature, "humidity": humidity, "ph": ph, "rainfall": rainfall}])
        probs = model.predict_proba(X)[0]
        state_info = INDIA_STATES.get(state, INDIA_STATES["Punjab"])
        zone = state_info["zone"]

        # Helper to map a MoA&FW crop name to our variety catalog
        def _catalog_lookup(crop_label: str) -> dict:
            low = crop_label.lower().strip()
            alias_map = {
                "arhar/tur": "pigeonpeas",
                "tur": "pigeonpeas",
                "gram": "chickpea",
                "moong(green gram)": "mungbean",
                "urad": "blackgram",
                "masoor": "lentil",
                "cotton(lint)": "cotton",
                "horse-gram": "mothbeans",
                "moth": "mothbeans",
            }
            key = alias_map.get(low, low)
            if key in CROP_VARIETY_CATALOG:
                return CROP_VARIETY_CATALOG[key]
            for ck, meta in CROP_VARIETY_CATALOG.items():
                if ck in low or low in meta["display_name"].lower():
                    return meta
            # Built-in realistic Indian fallback for Wheat, Sugarcane, Bajra, Soybean, Ragi, Groundnut, etc.
            extra = {
                "wheat": {"display_name": "Wheat", "local_name": "गेहूँ", "varieties": ["DBW-187 (Karan Vandana)", "HD-3226", "PBW-826", "HI-1636"], "seasons": ["Rabi"], "water_need": "Medium", "duration_days": 140, "cost_per_acre_inr": 19500, "avg_price_per_quintal": 2450, "typical_yield_qtl_acre": 20.5},
                "sugarcane": {"display_name": "Sugarcane", "local_name": "गन्ना / Kabbu", "varieties": ["Co-0238", "Co-86032", "CoM-0265"], "seasons": ["Whole Year", "Kharif"], "water_need": "High", "duration_days": 340, "cost_per_acre_inr": 54000, "avg_price_per_quintal": 340, "typical_yield_qtl_acre": 410.0},
                "ragi": {"display_name": "Ragi (Finger Millet)", "local_name": "रागी / ರಾಗಿ", "varieties": ["GPU-28", "MR-1", "KMR-301"], "seasons": ["Kharif"], "water_need": "Low", "duration_days": 110, "cost_per_acre_inr": 12500, "avg_price_per_quintal": 4290, "typical_yield_qtl_acre": 9.5},
                "soyabean": {"display_name": "Soybean", "local_name": "सोयाबीन", "varieties": ["JS-20-34", "NRC-138", "MACS-1188"], "seasons": ["Kharif"], "water_need": "Medium", "duration_days": 100, "cost_per_acre_inr": 16000, "avg_price_per_quintal": 5050, "typical_yield_qtl_acre": 8.5},
                "groundnut": {"display_name": "Groundnut", "local_name": "मूंगफली", "varieties": ["GG-20", "TMV-2", "Kadiri-6"], "seasons": ["Kharif", "Rabi"], "water_need": "Low", "duration_days": 115, "cost_per_acre_inr": 21000, "avg_price_per_quintal": 6780, "typical_yield_qtl_acre": 8.8},
                "bajra": {"display_name": "Bajra (Pearl Millet)", "local_name": "बाजरा", "varieties": ["HHB-67 Improved", "GHB-558", "ICTP-8203"], "seasons": ["Kharif"], "water_need": "Low", "duration_days": 85, "cost_per_acre_inr": 10500, "avg_price_per_quintal": 2625, "typical_yield_qtl_acre": 10.5},
                "jowar": {"display_name": "Jowar (Sorghum)", "local_name": "ज्वार", "varieties": ["M-35-1 (Maldandi)", "CSH-16", "CSV-22"], "seasons": ["Kharif", "Rabi"], "water_need": "Low", "duration_days": 110, "cost_per_acre_inr": 11500, "avg_price_per_quintal": 3371, "typical_yield_qtl_acre": 9.0},
                "onion": {"display_name": "Onion", "local_name": "प्याज", "varieties": ["Bhima Super", "Arka Kalyan", "N-53"], "seasons": ["Rabi", "Kharif"], "water_need": "Medium", "duration_days": 120, "cost_per_acre_inr": 38000, "avg_price_per_quintal": 2600, "typical_yield_qtl_acre": 95.0},
                "potato": {"display_name": "Potato", "local_name": "आलू", "varieties": ["Kufri Jyoti", "Kufri Pukhraj", "Kufri Bahar"], "seasons": ["Rabi"], "water_need": "Medium", "duration_days": 100, "cost_per_acre_inr": 42000, "avg_price_per_quintal": 1550, "typical_yield_qtl_acre": 105.0},
                "rapeseed &mustard": {"display_name": "Mustard / Rapeseed", "local_name": "सरसों", "varieties": ["Pusa Mustard-28", "RH-749", "Giriraj"], "seasons": ["Rabi"], "water_need": "Low", "duration_days": 130, "cost_per_acre_inr": 13500, "avg_price_per_quintal": 5950, "typical_yield_qtl_acre": 7.5},
                "arecanut": {"display_name": "Arecanut", "local_name": "सुपारी / Adike", "varieties": ["Mangala", "Sumangala", "Mohitnagar"], "seasons": ["Whole Year"], "water_need": "High", "duration_days": 365, "cost_per_acre_inr": 65000, "avg_price_per_quintal": 48500, "typical_yield_qtl_acre": 9.5},
            }
            for ek, em in extra.items():
                if ek in low:
                    return em
            return {
                "display_name": crop_label,
                "local_name": crop_label,
                "varieties": [f"ICAR Recommended {crop_label} Variety"],
                "seasons": ["Kharif", "Rabi"],
                "water_need": "Medium",
                "duration_days": 115,
                "cost_per_acre_inr": 18000,
                "avg_price_per_quintal": 3500,
                "typical_yield_qtl_acre": 12.0,
            }

        # Section 1: Grounded in what farmers ACTUALLY grow in {district}, {state}
        target_seasons, _ = self._normalize_season(season)
        locally_grown = []
        for g in (district_grown_crops or [])[:8]:
            meta = _catalog_lookup(g["crop"])
            crop_seasons = g.get("seasons") or meta.get("seasons", ["Kharif"])
            season_match = any(
                ts.lower() in cs.lower() or "whole" in cs.lower() or "perennial" in cs.lower()
                for ts in target_seasons for cs in crop_seasons
            )
            water_match = (
                water_availability == "High"
                or (water_availability == "Medium" and meta["water_need"] in ("Low", "Medium"))
                or (water_availability == "Low" and meta["water_need"] == "Low")
            )
            est_profit = int(meta["typical_yield_qtl_acre"] * meta["avg_price_per_quintal"] - meta["cost_per_acre_inr"])
            # Score based on actual district adoption + strong season/water/goal match
            fit_score = min(
                98.0,
                62.0
                + min(18.0, g.get("area_share_pct", 5.0) * 0.5)
                + (14.0 if season_match else -18.0)
                + (8.0 if water_match else -12.0)
                + (4.0 if ("water" in farmer_goal.lower() and meta["water_need"] == "Low") else 0.0),
            )
            locally_grown.append({
                "crop_key": g["crop"],
                "crop_name": meta["display_name"],
                "local_name": meta["local_name"],
                "area_share_pct": g.get("area_share_pct", 0),
                "historical_yield_t_ha": g.get("avg_yield_t_ha", 0),
                "seasons": crop_seasons,
                "india_suitability_score": round(max(35.0, fit_score), 1),
                "recommended_varieties": meta["varieties"],
                "water_need": meta["water_need"],
                "duration_days": meta["duration_days"],
                "est_cost_per_acre_inr": meta["cost_per_acre_inr"],
                "est_profit_per_acre_inr": est_profit,
                "season_fit": season_match,
                "water_fit": water_match,
            })
        locally_grown.sort(key=lambda r: r["india_suitability_score"], reverse=True)

        # Section 2: Pure ML Exploratory Suggestions (Random Forest on Soil NPK/pH/Climate)
        ranked = []
        report_keys = ["icar_crops", "soil_health", "agristat"]
        for cls, prob in zip(model.classes_, probs):
            meta = CROP_VARIETY_CATALOG.get(cls, _catalog_lookup(cls))
            zone_match = zone in meta.get("best_zones", [])
            crop_seasons = meta.get("seasons", [])
            season_match = any(
                ts.lower() in cs.lower() or "perennial" in cs.lower() or "whole" in cs.lower()
                for ts in target_seasons for cs in crop_seasons
            )
            water_match = (
                water_availability == "High"
                or (water_availability == "Medium" and meta["water_need"] in ("Low", "Medium"))
                or (water_availability == "Low" and meta["water_need"] == "Low")
            )
            bonus = (10.0 if zone_match else 0.0) + (16.0 if season_match else -15.0) + (8.0 if water_match else -14.0)
            est_profit = meta["typical_yield_qtl_acre"] * meta["avg_price_per_quintal"] - meta["cost_per_acre_inr"]
            suitability = max(5.0, min(99.0, float(prob) * 72.0 + bonus + 15.0))
            ranked.append({
                "crop_key": cls,
                "crop_name": meta["display_name"],
                "local_name": meta["local_name"],
                "ml_probability_pct": round(float(prob) * 100.0, 1),
                "india_suitability_score": round(suitability, 1),
                "recommended_varieties": meta["varieties"],
                "water_need": meta["water_need"],
                "duration_days": meta["duration_days"],
                "est_cost_per_acre_inr": meta["cost_per_acre_inr"],
                "est_profit_per_acre_inr": int(est_profit),
                "zone_fit": zone_match,
                "season_fit": season_match,
                "water_fit": water_match,
                "report_keys": meta.get("report_keys", ["icar_crops"]),
            })

        ranked.sort(key=lambda r: (r["ml_probability_pct"] * 0.7 + r["india_suitability_score"] * 0.3), reverse=True)
        exploratory_top = ranked[:5]
        for r in exploratory_top[:3]:
            report_keys.extend(r.pop("report_keys", []))
        for r in exploratory_top[3:]:
            r.pop("report_keys", None)

        return {
            "state": state,
            "district": district,
            "agro_zone": zone,
            "locally_grown_recommendations": locally_grown,
            "exploratory_ai_recommendations": exploratory_top,
            "recommendations": locally_grown if locally_grown else exploratory_top,
            "model_info": {
                "algorithm": "District Historical Ground-Truth + RandomForest Soil/Climate Classifier",
                "train_accuracy": self.crop_bundle["metrics"]["train_accuracy"],
                "test_accuracy": self.crop_bundle["metrics"]["test_accuracy"],
                "cv_5fold": self.crop_bundle["metrics"]["cv_5fold_mean"],
            },
            "source_reports": _resolve_reports(report_keys),
            "assumptions": [
                f"Section 1 ranks crops actually cultivated in {district}, {state} (Ministry of Agriculture historical district data).",
                f"Section 2 shows pure ML soil/climate matches (N={n}, P={p}, K={k}, pH={ph}, {temperature}°C, {rainfall} mm) for crop diversification.",
            ],
        }

    # 2. All-India Yield Estimator
    def predict_yield(
        self,
        state: str,
        district: str,
        crop: str,
        season: str,
        area_acres: float,
        rainfall_factor: float = 1.0,
        management_level: str = "Standard",
    ) -> dict[str, Any]:
        if not self.yield_bundle:
            raise RuntimeError("All-India yield model not loaded.")

        model = self.yield_bundle["model"]
        _, model_season = self._normalize_season(season)
        area_ha = max(0.1, area_acres * 0.404686)
        X = pd.DataFrame([{
            "State_Name": state,
            "District_Name": district.title(),
            "Season": model_season,
            "Crop": crop,
            "Area": area_ha,
            "Crop_Year": 2024,
        }])
        pred_log = float(model.predict(X)[0])
        base_t_ha = max(0.15, float(np.expm1(pred_log)))

        mgmt_mult = {"Basic": 0.88, "Standard": 1.0, "Improved (Drip + Certified Seed)": 1.16}.get(management_level, 1.0)
        rain_mult = max(0.65, min(1.12, 1.0 - 0.45 * abs(rainfall_factor - 1.0) + (0.05 if 0.95 <= rainfall_factor <= 1.15 else 0.0)))

        exp_t_ha = base_t_ha * mgmt_mult * rain_mult
        exp_qtl_acre = exp_t_ha * 4.04686
        total_tonnes = exp_t_ha * area_ha
        total_qtl = total_tonnes * 10.0

        stats = self.yield_bundle["crop_stats"].get(crop, {"median": exp_t_ha})
        unc = 0.16 if management_level == "Standard" else 0.19

        return {
            "state": state,
            "district": district,
            "crop": crop,
            "season": season,
            "area_acres": area_acres,
            "expected_yield_t_ha": round(exp_t_ha, 2),
            "expected_yield_qtl_acre": round(exp_qtl_acre, 2),
            "total_harvest_tonnes": round(total_tonnes, 2),
            "total_harvest_quintals": round(total_qtl, 1),
            "confidence_band_quintals": {
                "low": round(total_qtl * (1.0 - unc), 1),
                "expected": round(total_qtl, 1),
                "high": round(total_qtl * (1.0 + unc), 1),
            },
            "india_historical_median_t_ha": round(float(stats.get("median", exp_t_ha)), 2),
            "model_info": {
                "algorithm": "HistGradientBoostingRegressor (Ministry of Agriculture All-India Data)",
                "train_r2": self.yield_bundle["metrics"]["train_r2"],
                "test_r2": self.yield_bundle["metrics"]["test_r2"],
                "training_rows": self.yield_bundle["metrics"]["rows"],
            },
            "source_reports": _resolve_reports(["agristat", "icar_crops", "imd_agromet"]),
            "assumptions": [
                f"Trained on {self.yield_bundle['metrics']['rows']:,} historical All-India district-crop records across {self.yield_bundle['metrics']['states']} states/UTs.",
                f"Management modifier: {management_level} ({mgmt_mult:.2f}x); Monsoon factor: {int(rainfall_factor*100)}% ({rain_mult:.2f}x).",
                "Assumes no severe unmitigated hailstorm, flood, or pest outbreak.",
            ],
        }

    # 3. Soil & Fertilizer Guidance
    def recommend_fertilizer(
        self,
        soil_type: str,
        crop_type: str,
        nitrogen: float,
        phosphorus: float,
        potassium: float,
        ph: float,
        moisture: float,
        temperature: float,
        humidity: float,
        area_acres: float = 2.0,
    ) -> dict[str, Any]:
        if not self.fert_bundle:
            raise RuntimeError("Fertilizer model not loaded.")

        clf = self.fert_bundle["model"]
        X = pd.DataFrame([{
            "Soil Type": soil_type,
            "Crop Type": crop_type,
            "Temperature": temperature,
            "Humidity": humidity,
            "Moisture": moisture,
            "Nitrogen": nitrogen,
            "Phosphorous": phosphorus,
            "Potassium": potassium,
        }])
        probs = clf.predict_proba(X)[0]
        classes = clf.named_steps["model"].classes_
        idx = int(np.argmax(probs))
        primary_fert = str(classes[idx])
        confidence = round(float(probs[idx]) * 100.0, 1)

        def _lvl(v, lo, hi):
            return "Low" if v < lo else "High" if v > hi else "Medium"

        n_s, p_s, k_s = _lvl(nitrogen, 35, 70), _lvl(phosphorus, 25, 55), _lvl(potassium, 30, 65)
        ph_advice = "Optimal soil pH (6.0–7.5) for balanced macro & micronutrient availability."
        if ph < 5.8:
            ph_advice = f"Acidic soil (pH {ph}). Apply 250–350 kg/acre agricultural lime 3 weeks pre-sowing (common in Kerala, Assam, Odisha & hills)."
        elif ph > 7.9:
            ph_advice = f"Alkaline/sodic soil (pH {ph}). Apply 200 kg/acre gypsum + Dhaincha green manure + Zinc Sulphate 10 kg/acre."

        dosage = 45 if "Urea" in primary_fert else 50 if "DAP" in primary_fert else 30 if "MOP" in primary_fert else 55

        return {
            "primary_fertilizer": primary_fert,
            "confidence_pct": confidence,
            "dosage_kg_per_acre": dosage,
            "total_kg_for_field": round(dosage * area_acres, 1),
            "nutrient_status": {"nitrogen": n_s, "phosphorus": p_s, "potassium": k_s},
            "ph_guidance": ph_advice,
            "application_schedule": [
                f"Basal (at sowing): Apply 100% P & K + 50% N ({round(dosage * 0.6, 1)} kg/acre) with 2 tonnes/acre FYM/Vermicompost.",
                f"Top Dressing (25–30 DAS): Apply remaining N ({round(dosage * 0.4, 1)} kg/acre) after light irrigation.",
                "Micronutrients: Foliar 0.5% Zinc Sulphate + 0.2% Boron if interveinal chlorosis appears.",
            ],
            "organic_alternatives": [
                "Enriched Vermicompost (1.5–2.0 tonnes/acre) + Azospirillum / PSB bio-fertilizer (2 kg/acre).",
                "Green manuring (Dhaincha / Sunnhemp) before Kharif sowing to fix 25–35 kg natural N/acre.",
            ],
            "model_info": {
                "algorithm": "RandomForestClassifier (ICAR Soil Health Card Thresholds)",
                "train_accuracy": self.fert_bundle["metrics"]["train_accuracy"],
                "test_accuracy": self.fert_bundle["metrics"]["test_accuracy"],
            },
            "source_reports": _resolve_reports(["soil_health", "icar_crops", "tnau_portal"]),
            "assumptions": [
                f"Calculated for {soil_type} soil growing {crop_type} across {area_acres} acres.",
                "Cross-check final dosage against your official Government Soil Health Card.",
            ],
        }

    # 4. 100% Local Dual-Model Deep Learning Plant Disease Ensemble (Zero API Keys Needed!)
    #    Model 1: Local PlantVillage MobileNetV2 ONNX (38 supervised classes)
    #    Model 2: Local CLIP ViT-B/32 Multi-Crop Pathology ONNX (42 Indian & global field crop diseases)
    def get_disease_engines_status(self) -> dict[str, Any]:
        return {
            "local_plantvillage": {
                "name": "PlantVillage MobileNetV2 (38-Class Local CNN)",
                "connected": self.onnx_session is not None,
            },
            "local_clip_multicrop": {
                "name": f"CLIP ViT-B/32 Indian Multi-Crop Engine ({len(self.clip_catalog)} Field Classes)",
                "connected": self.clip_vision_session is not None,
            },
        }

    def _run_local_clip_pathology(self, img_rgb: Image.Image, crop_hint: str = "Auto-detect") -> dict[str, Any] | None:
        if self.clip_vision_session is None or self.clip_embeddings is None or not self.clip_catalog:
            return None
        leaf = img_rgb.resize((224, 224), Image.Resampling.BICUBIC)
        arr = np.asarray(leaf, dtype=np.float32) / 255.0
        mean = np.array([0.48145466, 0.4578275, 0.40821073], dtype=np.float32)
        std = np.array([0.26862954, 0.26130258, 0.27577711], dtype=np.float32)
        arr = (arr - mean) / std
        arr = np.transpose(arr, (2, 0, 1))[None, :, :, :]

        vis_emb = self.clip_vision_session.run(None, {self.clip_input_name: arr})[0][0].astype(np.float32)
        vis_emb = vis_emb / (np.linalg.norm(vis_emb) + 1e-8)

        sims = (self.clip_embeddings @ vis_emb).copy()
        hint_low = (crop_hint or "").lower().strip()
        if hint_low and hint_low not in ("auto-detect", "other"):
            for i, entry in enumerate(self.clip_catalog):
                if hint_low in entry["crop"].lower():
                    sims[i] += 0.045  # mild crop-prior boost when farmer specifies their crop

        # OpenAI CLIP calibrated logit scale (~65 for balanced multi-class top-3 probabilities)
        probs = _softmax(sims * 65.0)
        top_idx = np.argsort(probs)[::-1][:3]
        top_item = self.clip_catalog[int(top_idx[0])]
        top_conf = round(float(probs[top_idx[0]]) * 100.0, 1)

        preds = [
            {
                "raw_label": f"{self.clip_catalog[int(i)]['crop']}___{self.clip_catalog[int(i)]['disease']}",
                "label": f"{self.clip_catalog[int(i)]['crop']} — {self.clip_catalog[int(i)]['disease']}",
                "confidence_pct": round(float(probs[i]) * 100.0, 1),
            }
            for i in top_idx
        ]

        is_non_plant = top_item["crop"] == "Not a Plant"
        return {
            "engine_used": "Local CLIP ViT-B/32 Indian Multi-Crop Pathology Engine (Offline ONNX)",
            "engine_type": "local_clip",
            "is_uncertain": is_non_plant,
            "top_prediction": preds[0],
            "alternatives": preds[1:],
            "confidence_note": (
                "Non-plant image detected — please upload a clear close-up of a crop leaf."
                if is_non_plant
                else "Diagnosed 100% locally using CLIP ViT-B/32 ONNX covering Indian field crops (Soybean, Rice, Wheat, Cotton, Sugarcane, Banana, Mango, Groundnut, Coffee, Arecanut, etc.) in natural field backgrounds."
            ),
            "severity": top_item["severity"],
            "summary": (
                f"Local multi-crop vision model matched this leaf to {preds[0]['label']} "
                f"(visual cosine similarity {float(sims[top_idx[0]]):.2f}). Inspect 5–10 neighboring plants to confirm spread."
            ),
            "organic_next_steps": top_item["organic"],
            "chemical_next_steps": top_item["chemical"],
            "prevention": top_item["prevention"],
            "source_reports": _resolve_reports(["icar_crops", "tnau_portal", "plantvillage", "iihr_horti"]),
        }

    def identify_disease(self, image_bytes: bytes, crop_hint: str = "Auto-detect") -> dict[str, Any]:
        if not self.onnx_session:
            raise RuntimeError("PlantVillage ONNX model not loaded.")

        img_rgb = Image.open(io.BytesIO(image_bytes)).convert("RGB")

        # Model 1: Local PlantVillage MobileNetV2 ONNX (38 supervised classes)
        img_pv = img_rgb.resize((224, 224), Image.Resampling.BILINEAR)
        arr = (np.asarray(img_pv, dtype=np.float32) / 255.0 - 0.5) / 0.5
        arr = np.transpose(arr, (2, 0, 1))[None, :, :, :]

        logits = self.onnx_session.run(None, {self.onnx_input_name: arr})[0][0]
        probs = _softmax(logits)
        top_idx = np.argsort(probs)[::-1][:3]

        preds = [
            {
                "raw_label": self.onnx_id2label.get(int(i), f"Class_{i}"),
                "label": self.onnx_id2label.get(int(i), f"Class_{i}").replace("___", " — ").replace("_", " ").strip(),
                "confidence_pct": round(float(probs[i]) * 100.0, 2),
            }
            for i in top_idx
        ]
        local_top = preds[0]
        indian_field_crops = {"soybean", "rice", "wheat", "cotton", "sugarcane", "arecanut", "coffee", "banana", "mango", "groundnut", "onion", "mustard", "chilli / pepper"}
        use_clip = local_top["confidence_pct"] < 75.0 or (crop_hint or "").lower().strip() in indian_field_crops

        routing_trace = [
            f"Model 1 (PlantVillage MobileNetV2 ONNX): '{local_top['label']}' ({local_top['confidence_pct']}%)."
        ]

        # Model 2: Local CLIP ViT-B/32 Multi-Crop Pathology ONNX (Zero API Key!)
        if use_clip and self.clip_vision_session is not None:
            clip_res = self._run_local_clip_pathology(img_rgb, crop_hint=crop_hint)
            if clip_res:
                reason = (
                    f"crop '{crop_hint}' is an Indian field crop"
                    if (crop_hint or "").lower().strip() in indian_field_crops
                    else f"PlantVillage confidence {local_top['confidence_pct']}% < 75% (natural field photo / outside 38 classes)"
                )
                routing_trace.append(f"Switched locally ({reason}) → Model 2 (CLIP ViT-B/32 Multi-Crop ONNX): '{clip_res['top_prediction']['label']}'.")
                clip_res["routing_trace"] = routing_trace
                clip_res["local_onnx_reference"] = local_top
                clip_res["engines_status"] = self.get_disease_engines_status()
                clip_res["assumptions"] = [
                    "100% offline local dual-model ensemble (PlantVillage MobileNetV2 + CLIP ViT-B/32 Multi-Crop Pathology ONNX).",
                    "Visual screening estimate — confirm severe outbreaks with your local ICAR-KVK.",
                ]
                return clip_res

        # High-confidence PlantVillage MobileNetV2 match (>= 75%)
        lower = local_top["raw_label"].lower()
        guidance = next(
            (g for g in DISEASE_GUIDANCE if g["match"] in lower),
            {
                "severity": "Moderate",
                "summary": f"Visual leaf pattern matches {local_top['label']}. Inspect neighboring plants to confirm spread.",
                "organic_steps": ["Prune heavily infected leaves and avoid evening overhead watering.", "Apply Neem oil (3 ml/L) or Trichoderma/Pseudomonas bio-protectant."],
                "chemical_steps": ["Verify with nearest ICAR-KVK before targeted fungicide/insecticide application."],
                "prevention": "Use disease-free seedlings, balanced nutrition, and crop rotation.",
                "report_keys": ["plantvillage", "icar_crops", "tnau_portal"],
            },
        )
        routing_trace.append("High supervised confidence (≥ 75%) — answered directly by PlantVillage MobileNetV2 ONNX.")
        return {
            "engine_used": "Local PlantVillage MobileNetV2 (38-Class ONNX CNN)",
            "engine_type": "local_onnx",
            "is_uncertain": False,
            "top_prediction": local_top,
            "alternatives": preds[1:],
            "local_onnx_reference": local_top,
            "routing_trace": routing_trace,
            "engines_status": self.get_disease_engines_status(),
            "confidence_note": "High confidence match from local PlantVillage 38-class supervised CNN.",
            "severity": guidance["severity"],
            "summary": guidance["summary"],
            "organic_next_steps": guidance["organic_steps"],
            "chemical_next_steps": guidance["chemical_steps"],
            "prevention": guidance["prevention"],
            "source_reports": _resolve_reports(guidance.get("report_keys", ["plantvillage", "icar_crops"])),
            "assumptions": [
                "Answered 100% locally offline by PlantVillage MobileNetV2 ONNX; confirm severe outbreaks at your district KVK.",
            ],
        }

    # 5. All-India Farming Assistant
    def ask_assistant(self, question: str, farm_context: dict | None = None) -> dict[str, Any]:
        state = (farm_context or {}).get("state", "Punjab")
        soil = (farm_context or {}).get("soil_type", "Alluvial")
        crops = (farm_context or {}).get("crops", [])
        s_info = INDIA_STATES.get(state, INDIA_STATES["Punjab"])

        q_vec = self.kb_vectorizer.transform([f"{question} {state} {' '.join(crops)}"])
        sims = cosine_similarity(q_vec, self.kb_matrix).flatten()
        top_idx = np.argsort(sims)[::-1][:3]
        docs = [{**INDIA_KNOWLEDGE_BASE[int(i)], "relevance": round(float(sims[i]), 3)} for i in top_idx if sims[i] > 0.03]
        if not docs:
            docs = [{**INDIA_KNOWLEDGE_BASE[3], "relevance": 0.1}]

        primary = docs[0]
        answer = (
            f"Tailored for **{state}** ({s_info['zone']}, {soil} soil; local center: **{s_info['kvk_center']}**).\n\n"
            f"**{primary['topic']}**\n{primary['content']}"
        )
        return {
            "answer": answer,
            "source_reports": [{"title": d["topic"], "org": d["source"], "url": d["url"]} for d in docs],
            "assumptions": [
                f"Retrieved from curated ICAR / TNAU / MoA&FW All-India extension guides.",
                f"Contextualized using your active state ({state}) and soil profile ({soil}).",
            ],
        }


ml_service = MLService()
