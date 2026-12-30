"""Six creative, transparent All-India agronomic simulators with plain-English takeaways and visual snapshots."""
from __future__ import annotations

import math
from typing import Any

from .india_data import CROP_VARIETY_CATALOG, OFFICIAL_REPORTS


EXTRA_INDIA_CROPS: dict[str, dict] = {
    "wheat": {"display_name": "Wheat", "cost_per_acre_inr": 19500, "avg_price_per_quintal": 2450, "typical_yield_qtl_acre": 20.5, "duration_days": 140, "water_need": "Medium"},
    "sugarcane": {"display_name": "Sugarcane", "cost_per_acre_inr": 54000, "avg_price_per_quintal": 340, "typical_yield_qtl_acre": 410.0, "duration_days": 340, "water_need": "High"},
    "ragi": {"display_name": "Ragi", "cost_per_acre_inr": 12500, "avg_price_per_quintal": 4290, "typical_yield_qtl_acre": 9.5, "duration_days": 110, "water_need": "Low"},
    "soyabean": {"display_name": "Soybean", "cost_per_acre_inr": 16000, "avg_price_per_quintal": 5050, "typical_yield_qtl_acre": 8.5, "duration_days": 100, "water_need": "Medium"},
    "soybean": {"display_name": "Soybean", "cost_per_acre_inr": 16000, "avg_price_per_quintal": 5050, "typical_yield_qtl_acre": 8.5, "duration_days": 100, "water_need": "Medium"},
    "groundnut": {"display_name": "Groundnut", "cost_per_acre_inr": 21000, "avg_price_per_quintal": 6780, "typical_yield_qtl_acre": 8.8, "duration_days": 115, "water_need": "Low"},
    "bajra": {"display_name": "Bajra", "cost_per_acre_inr": 10500, "avg_price_per_quintal": 2625, "typical_yield_qtl_acre": 10.5, "duration_days": 85, "water_need": "Low"},
    "jowar": {"display_name": "Jowar", "cost_per_acre_inr": 11500, "avg_price_per_quintal": 3371, "typical_yield_qtl_acre": 9.0, "duration_days": 110, "water_need": "Low"},
    "onion": {"display_name": "Onion", "cost_per_acre_inr": 38000, "avg_price_per_quintal": 2600, "typical_yield_qtl_acre": 95.0, "duration_days": 120, "water_need": "Medium"},
    "potato": {"display_name": "Potato", "cost_per_acre_inr": 42000, "avg_price_per_quintal": 1550, "typical_yield_qtl_acre": 105.0, "duration_days": 100, "water_need": "Medium"},
    "tomato": {"display_name": "Tomato", "cost_per_acre_inr": 44000, "avg_price_per_quintal": 2400, "typical_yield_qtl_acre": 110.0, "duration_days": 110, "water_need": "Medium"},
    "rapeseed": {"display_name": "Mustard / Rapeseed", "cost_per_acre_inr": 13500, "avg_price_per_quintal": 5950, "typical_yield_qtl_acre": 7.5, "duration_days": 130, "water_need": "Low"},
    "mustard": {"display_name": "Mustard", "cost_per_acre_inr": 13500, "avg_price_per_quintal": 5950, "typical_yield_qtl_acre": 7.5, "duration_days": 130, "water_need": "Low"},
    "gram": {"display_name": "Gram (Chickpea)", "cost_per_acre_inr": 13500, "avg_price_per_quintal": 5850, "typical_yield_qtl_acre": 6.8, "duration_days": 105, "water_need": "Low"},
    "arhar": {"display_name": "Arhar / Tur", "cost_per_acre_inr": 14800, "avg_price_per_quintal": 9500, "typical_yield_qtl_acre": 6.2, "duration_days": 155, "water_need": "Low"},
    "arecanut": {"display_name": "Arecanut", "cost_per_acre_inr": 65000, "avg_price_per_quintal": 48500, "typical_yield_qtl_acre": 9.5, "duration_days": 365, "water_need": "High"},
    "horse-gram": {"display_name": "Horse-gram", "cost_per_acre_inr": 8500, "avg_price_per_quintal": 5400, "typical_yield_qtl_acre": 4.2, "duration_days": 90, "water_need": "Low"},
    "moong": {"display_name": "Green Gram (Moong)", "cost_per_acre_inr": 11000, "avg_price_per_quintal": 8600, "typical_yield_qtl_acre": 4.6, "duration_days": 70, "water_need": "Low"},
    "urad": {"display_name": "Black Gram (Urad)", "cost_per_acre_inr": 11500, "avg_price_per_quintal": 8300, "typical_yield_qtl_acre": 4.9, "duration_days": 80, "water_need": "Low"},
}


def _meta(crop_key: str) -> dict:
    k = crop_key.lower().strip()
    if k in CROP_VARIETY_CATALOG:
        return CROP_VARIETY_CATALOG[k]
    for ek, ev in EXTRA_INDIA_CROPS.items():
        if ek in k:
            return ev
    for ck, v in CROP_VARIETY_CATALOG.items():
        if ck in k or k in v["display_name"].lower():
            return v
    return {
        "display_name": crop_key.title(),
        "cost_per_acre_inr": 20000,
        "avg_price_per_quintal": 3200,
        "typical_yield_qtl_acre": 16.0,
        "duration_days": 120,
        "water_need": "Medium",
    }


def simulate_farm_planning(
    crop: str,
    area_acres: float,
    planting_month: int,
    seed_cost_acre: float,
    fertilizer_cost_acre: float,
    labor_cost_acre: float,
    irrigation_cost_acre: float,
    expected_price_qtl: float | None = None,
) -> dict[str, Any]:
    m = _meta(crop)
    price = expected_price_qtl or m["avg_price_per_quintal"]
    base_y = m["typical_yield_qtl_acre"]

    if planting_month in (6, 7, 8, 10, 11):
        win_mult, win_label = 1.05, "Prime Indian Kharif/Rabi Sowing Window (+5%)"
    elif planting_month in (1, 2, 9):
        win_mult, win_label = 0.96, "Moderate Window — Assured Irrigation Needed (-4%)"
    else:
        win_mult, win_label = 0.85, "Off-Season Stress Window (-15%)"

    cost_acre = seed_cost_acre + fertilizer_cost_acre + labor_cost_acre + irrigation_cost_acre
    mgmt_mult = max(0.76, min(1.18, 0.82 + 0.22 * math.sqrt(cost_acre / max(1.0, m["cost_per_acre_inr"]))))
    total_qtl = base_y * win_mult * mgmt_mult * area_acres
    total_exp = cost_acre * area_acres
    total_rev = total_qtl * price
    net_profit = total_rev - total_exp
    roi = (net_profit / max(1.0, total_exp)) * 100.0
    breakeven = total_exp / max(0.1, total_qtl)

    months = max(3, min(12, round(m["duration_days"] / 30)))
    timeline, cum = [], 0.0
    for idx in range(1, months + 1):
        if idx == 1:
            out = (seed_cost_acre + labor_cost_acre * 0.4 + fertilizer_cost_acre * 0.5) * area_acres
            inc = 0.0
        elif idx < months:
            out = ((fertilizer_cost_acre * 0.5 + labor_cost_acre * 0.35 + irrigation_cost_acre) / max(1, months - 2)) * area_acres
            inc = 0.0
        else:
            out = labor_cost_acre * 0.25 * area_acres
            inc = total_rev
        cum += inc - out
        timeline.append({"month": f"M{idx}", "expense": round(out), "revenue": round(inc), "cumulative_cashflow": round(cum)})

    verdict = (
        f"Strong Plan: For {area_acres} acres of {m['display_name']}, you earn ~₹{round(net_profit):,} net profit ({round(roi, 1)}% ROI). "
        f"You break even if mandi price stays above ₹{round(breakeven):,}/quintal."
        if net_profit > 0
        else f"Caution: Expenses exceed expected revenue by ₹{abs(round(net_profit)):,}. Reduce input costs or switch to a prime sowing month."
    )

    return {
        "plain_english_verdict": verdict,
        "window_label": win_label,
        "summary": {
            "total_expense_inr": round(total_exp),
            "estimated_harvest_qtl": round(total_qtl, 1),
            "estimated_revenue_inr": round(total_rev),
            "estimated_profit_inr": round(net_profit),
            "roi_pct": round(roi, 1),
            "breakeven_price_qtl": round(breakeven, 1),
        },
        "cost_breakdown": [
            {"name": "Seeds", "value": round(seed_cost_acre * area_acres)},
            {"name": "Fertilizer", "value": round(fertilizer_cost_acre * area_acres)},
            {"name": "Labor", "value": round(labor_cost_acre * area_acres)},
            {"name": "Irrigation", "value": round(irrigation_cost_acre * area_acres)},
        ],
        "cashflow_timeline": timeline,
        "source_reports": [OFFICIAL_REPORTS["cacp_msp"], OFFICIAL_REPORTS["agmarknet"]],
        "assumptions": [
            win_label,
            f"Assumes ₹{price:,.0f}/qtl selling price and {base_y} qtl/acre baseline yield.",
        ],
    }


def simulate_irrigation(
    crop: str,
    area_acres: float,
    method: str,
    interval_days: int,
    mm_per_event: float,
    soil_type: str = "Alluvial",
) -> dict[str, Any]:
    eff = {"Flood / Furrow": 0.55, "AWD (Alternate Wetting & Drying)": 0.76, "Sprinkler": 0.78, "Inline Drip": 0.92}.get(method, 0.75)
    ret = {"Black Cotton": 1.15, "Clay Loam": 1.10, "Alluvial": 1.04, "Red Loam": 1.0, "Laterite": 0.92, "Sandy Desert": 0.80}.get(soil_type, 1.0)
    m = _meta(crop)
    target_wk = {"High": 48.0, "Medium": 32.0, "Low": 20.0}.get(m.get("water_need", "Medium"), 32.0)

    applied_wk = (7.0 / max(1, interval_days)) * mm_per_event
    eff_wk = applied_wk * eff * ret
    ratio = eff_wk / target_wk

    if ratio < 0.6:
        growth, status, moisture_pct = 62 + ratio * 35, "Dry Root Zone — Increase Frequency", round(ratio * 65)
    elif ratio <= 1.2:
        growth, status, moisture_pct = 98 - abs(ratio - 1.0) * 16, "Ideal Root-Zone Moisture", round(min(92, 55 + ratio * 28))
    else:
        growth, status, moisture_pct = max(70, 96 - (ratio - 1.2) * 28), "Waterlogging / Leaching Risk", 98

    weeks = max(8, round(m.get("duration_days", 120) / 7))
    total_kl = (applied_wk * weeks * area_acres * 4046.86) / 1000.0
    flood_kl = ((target_wk / 0.55) * weeks * area_acres * 4046.86) / 1000.0
    saved_pct = ((flood_kl - total_kl) / max(1.0, flood_kl)) * 100.0
    tankers_saved = max(0, round((flood_kl - total_kl) / 10.0))

    comparison = [
        {"method": name.split(" (")[0], "water_kl": round(((target_wk / e) * weeks * area_acres * 4046.86) / 1000.0), "efficiency_pct": int(e * 100)}
        for name, e in [("Flood / Furrow", 0.55), ("AWD", 0.76), ("Sprinkler", 0.78), ("Inline Drip", 0.92)]
    ]

    verdict = (
        f"Using {method} every {interval_days} days delivers {round(growth, 1)}% growth efficiency ({status}) "
        f"and saves ~{round(max(0, saved_pct), 1)}% water (about {tankers_saved:,} water tankers of 10,000 L each) vs Flood irrigation."
    )

    return {
        "plain_english_verdict": verdict,
        "summary": {
            "growth_index_pct": round(growth, 1),
            "stress_status": status,
            "root_moisture_pct": moisture_pct,
            "total_water_kl": round(total_kl),
            "water_saved_vs_flood_pct": round(saved_pct, 1),
            "tankers_saved_10kl": tankers_saved,
            "application_efficiency_pct": int(eff * 100),
        },
        "method_comparison": comparison,
        "source_reports": [OFFICIAL_REPORTS["fao_irrigation"], OFFICIAL_REPORTS["nrri_rice"]],
        "assumptions": [
            f"FAO-56 crop water demand ({target_wk} mm/wk) for {m['display_name']} in {soil_type} soil ({ret:.2f}x retention).",
            "1 mm over 1 acre = 4,047 liters.",
        ],
    }


def simulate_climate_scenario(
    crop: str,
    area_acres: float,
    temp_delta_c: float,
    rainfall_delta_pct: float,
    monsoon_delay_days: int,
) -> dict[str, Any]:
    m = _meta(crop)
    base_y = m["typical_yield_qtl_acre"] * area_acres
    base_p = (m["typical_yield_qtl_acre"] * m["avg_price_per_quintal"] - m["cost_per_acre_inr"]) * area_acres

    heat_loss = max(0.0, (temp_delta_c - 0.5) * 0.065) if temp_delta_c > 0 else abs(temp_delta_c) * 0.02
    rain_loss = abs(rainfall_delta_pct) * (0.0045 if rainfall_delta_pct < 0 else 0.0028)
    delay_loss = max(0, monsoon_delay_days) * 0.0045
    impact = max(-55.0, min(12.0, -(heat_loss + rain_loss + delay_loss) * 100.0 + (4.0 if -5 <= rainfall_delta_pct <= 15 and temp_delta_c <= 0.5 else 0.0)))

    adj_y = base_y * (1.0 + impact / 100.0)
    adj_p = adj_y * m["avg_price_per_quintal"] - m["cost_per_acre_inr"] * area_acres
    risk = "Low" if impact > -8 else "Moderate" if impact > -20 else "High"

    adaptations = []
    if temp_delta_c >= 1.5:
        adaptations.append("Adopt ICAR heat-tolerant varieties & straw mulching to lower root temperature by 2–3°C.")
    if rainfall_delta_pct <= -15:
        adaptations.append("Switch to drought-resilient pulses/millets intercropping and farm-pond protective drip.")
    if rainfall_delta_pct >= 20:
        adaptations.append("Use Broad-Bed Furrow (BBF) drainage to prevent root rot and fungal blight.")
    if monsoon_delay_days >= 12:
        adaptations.append("Follow ICAR contingency plan with short-duration (85–100 day) hybrids.")
    if not adaptations:
        adaptations.append("Weather stays within safe historical India normals; proceed with standard calendar.")

    verdict = f"Under {temp_delta_c:+.1f}°C warming and {rainfall_delta_pct:+.0f}% monsoon shift, {m['display_name']} faces {risk} climate risk ({impact:+.1f}% yield change)."

    return {
        "plain_english_verdict": verdict,
        "summary": {
            "yield_change_pct": round(impact, 1),
            "projected_yield_qtl": round(adj_y, 1),
            "projected_profit_inr": round(adj_p),
            "risk_level": risk,
        },
        "scenario_comparison": [
            {"scenario": "Normal Year", "yield_qtl": round(base_y, 1), "profit_inr": round(base_p)},
            {"scenario": "Your Scenario", "yield_qtl": round(adj_y, 1), "profit_inr": round(adj_p)},
            {"scenario": "El Niño Drought", "yield_qtl": round(base_y * 0.72, 1), "profit_inr": round(base_y * 0.72 * m["avg_price_per_quintal"] - m["cost_per_acre_inr"] * area_acres)},
            {"scenario": "Excess Monsoon", "yield_qtl": round(base_y * 0.87, 1), "profit_inr": round(base_y * 0.87 * m["avg_price_per_quintal"] - m["cost_per_acre_inr"] * area_acres)},
        ],
        "adaptations": adaptations,
        "source_reports": [OFFICIAL_REPORTS["imd_agromet"], OFFICIAL_REPORTS["icar_crops"]],
        "assumptions": [
            f"Scenario: {temp_delta_c:+.1f}°C, {rainfall_delta_pct:+.0f}% rain, {monsoon_delay_days}-day monsoon delay.",
        ],
    }


def simulate_pest_spread(
    pest_name: str,
    initial_infected_pct: float,
    temperature_c: float,
    humidity_pct: float,
    intervention_day: int,
    intervention_type: str,
) -> dict[str, Any]:
    base_r = {
        "Fall Armyworm (Maize)": 0.24,
        "Brown Planthopper (Paddy)": 0.27,
        "Pink Bollworm (Cotton)": 0.21,
        "Yellow Rust / Aphids (Wheat)": 0.23,
        "Tomato Leaf Miner / Whitefly": 0.26,
    }.get(pest_name, 0.22)

    weather_mult = 1.0 + max(-0.25, min(0.35, ((humidity_pct - 65) / 100.0) + ((temperature_c - 26) / 40.0)))
    r = base_r * weather_mult
    eff = {
        "None (No Action)": 0.0,
        "Neem / Bio-IPM + Pheromone Traps": 0.62,
        "Targeted ETL Spray": 0.86,
        "Integrated IPM + Early Scouting": 0.93,
    }.get(intervention_type, 0.7)

    no_act, with_act = initial_infected_pct, initial_infected_pct
    timeline = []
    center = (3.5, 3.5)
    ordered_cells = sorted([(x, y, math.hypot(x - center[0], y - center[1])) for y in range(8) for x in range(8)], key=lambda t: t[2])

    def _grid(pct: float) -> list[list[int]]:
        n_inf = int(round((min(100.0, pct) / 100.0) * 64))
        inf_set = {(x, y) for x, y, _ in ordered_cells[:n_inf]}
        return [[1 if (x, y) in inf_set else 0 for x in range(8)] for y in range(8)]

    for day in range(0, 31, 3):
        timeline.append({
            "day": f"Day {day}",
            "day_num": day,
            "no_action_pct": round(min(98.0, no_act), 1),
            "with_intervention_pct": round(min(98.0, with_act), 1),
            "grid_with_action": _grid(with_act),
            "grid_no_action": _grid(no_act),
        })
        no_act = no_act + r * 3.0 * no_act * (1.0 - no_act / 100.0)
        if day >= intervention_day and eff > 0:
            with_act = max(0.5, with_act + r * (1.0 - eff * 1.15) * 3.0 * with_act * (1.0 - with_act / 100.0))
        else:
            with_act = with_act + r * 3.0 * with_act * (1.0 - with_act / 100.0)

    saved = max(0.0, round(timeline[-1]["no_action_pct"] - timeline[-1]["with_intervention_pct"], 1))
    verdict = (
        f"Acting on Day {intervention_day} with {intervention_type} protects {saved}% of your field canopy "
        f"(keeping Day-30 damage at {timeline[-1]['with_intervention_pct']}% vs {timeline[-1]['no_action_pct']}% if untreated)."
    )

    return {
        "plain_english_verdict": verdict,
        "summary": {
            "day30_no_action_pct": timeline[-1]["no_action_pct"],
            "day30_with_intervention_pct": timeline[-1]["with_intervention_pct"],
            "canopy_saved_pct": saved,
            "est_yield_loss_prevented_pct": round(saved * 0.55, 1),
        },
        "timeline": timeline,
        "source_reports": [OFFICIAL_REPORTS["tnau_portal"], OFFICIAL_REPORTS["icar_crops"]],
        "assumptions": [
            f"Logistic spread model for {pest_name} at {temperature_c}°C & {humidity_pct}% RH.",
            f"{intervention_type} begins Day {intervention_day} ({int(eff * 100)}% suppression).",
        ],
    }


def simulate_greenhouse(
    crop: str,
    temperature_c: float,
    humidity_pct: float,
    ventilation_pct: float,
    shade_net_pct: float,
) -> dict[str, Any]:
    eff_t = temperature_c - (shade_net_pct * 0.06) - (ventilation_pct * 0.035)
    eff_rh = max(25.0, min(98.0, humidity_pct - (ventilation_pct * 0.18) + (shade_net_pct * 0.05)))
    svp = 0.6108 * math.exp((17.27 * eff_t) / (eff_t + 237.3))
    vpd = svp * (1.0 - eff_rh / 100.0)

    t_sc = max(0.0, 100.0 - abs(eff_t - 24.5) * 6.5)
    v_sc = max(0.0, 100.0 - abs(vpd - 1.0) * 55.0)
    r_sc = max(0.0, 100.0 - abs(eff_rh - 65.0) * 2.0)
    comfort = round(0.4 * t_sc + 0.4 * v_sc + 0.2 * r_sc, 1)

    disease_risk = "High (Fungal Blight)" if eff_rh > 82 else "Moderate" if eff_rh > 72 else "Low"
    transp = "Too Slow (Low VPD)" if vpd < 0.55 else "Ideal Transpiration" if vpd <= 1.35 else "Heat Stress (High VPD)"
    advice = []
    if eff_t > 29:
        advice.append("Increase shade net to 50% and run pad-fan / fogger cooling between 11 AM – 3 PM.")
    if eff_rh > 80:
        advice.append("Open roof & side vents above 70% to flush out humid air and prevent Botrytis/blight.")
    if vpd > 1.45:
        advice.append("Trigger 2-minute misting cycles to bring VPD back into 0.8–1.2 kPa.")
    if not advice:
        advice.append("Polyhouse microclimate is inside the ideal growth zone.")

    verdict = f"Inside climate is {round(eff_t, 1)}°C / {round(eff_rh, 1)}% RH (VPD {round(vpd, 2)} kPa) — Comfort Score {comfort}/100 ({transp})."
    return {
        "plain_english_verdict": verdict,
        "summary": {
            "effective_temp_c": round(eff_t, 1),
            "effective_humidity_pct": round(eff_rh, 1),
            "vpd_kpa": round(vpd, 2),
            "comfort_score": comfort,
            "disease_risk": disease_risk,
            "transpiration_status": transp,
        },
        "advice": advice,
        "source_reports": [OFFICIAL_REPORTS["iihr_horti"], OFFICIAL_REPORTS["fao_irrigation"]],
        "assumptions": [
            f"Calibrated for Indian naturally ventilated polyhouse growing {crop}.",
            "Ideal VPD band: 0.8–1.2 kPa (Tetens psychrometric equation).",
        ],
    }


def simulate_what_if(plan_a: dict, plan_b: dict) -> dict[str, Any]:
    def _eval(p: dict) -> dict:
        m = _meta(p.get("crop", "rice"))
        area = float(p.get("area_acres", 2.5))
        vm = {"Local Traditional": 0.90, "Certified Hybrid": 1.05, "Stress-Tolerant Improved": 1.12}.get(p.get("variety_tier"), 1.0)
        fm = {"Low (-30%)": 0.86, "Recommended": 1.02, "High (+25%)": 1.08}.get(p.get("fertilizer_level"), 1.0)
        fc = {"Low (-30%)": 0.75, "Recommended": 1.0, "High (+25%)": 1.25}.get(p.get("fertilizer_level"), 1.0)
        im = {"Flood / Furrow": 0.95, "AWD": 1.02, "Sprinkler": 1.04, "Inline Drip": 1.12}.get(p.get("irrigation_method"), 1.0)
        iw = {"Flood / Furrow": 1.0, "AWD": 0.74, "Sprinkler": 0.70, "Inline Drip": 0.56}.get(p.get("irrigation_method"), 1.0)
        y = m["typical_yield_qtl_acre"] * area * vm * fm * im
        cost = m["cost_per_acre_inr"] * area * fc * (1.08 if p.get("variety_tier") != "Local Traditional" else 0.94)
        rev = y * m["avg_price_per_quintal"]
        prof = rev - cost
        return {
            "label": p.get("label", "Plan"),
            "crop": m["display_name"],
            "estimated_yield_qtl": round(y, 1),
            "estimated_cost_inr": round(cost),
            "estimated_revenue_inr": round(rev),
            "estimated_profit_inr": round(prof),
            "roi_pct": round((prof / max(1.0, cost)) * 100.0, 1),
            "water_use_kl": round(1400 * area * iw),
        }

    ra, rb = _eval(plan_a), _eval(plan_b)
    winner = ra["label"] if ra["estimated_profit_inr"] >= rb["estimated_profit_inr"] else rb["label"]
    diff = abs(ra["estimated_profit_inr"] - rb["estimated_profit_inr"])
    wdiff = ra["water_use_kl"] - rb["water_use_kl"]

    return {
        "plan_a": ra,
        "plan_b": rb,
        "winner": winner,
        "recommendation": f"{winner} delivers ₹{diff:,} higher estimated net profit.",
        "water_note": f"{rb['label']} saves {wdiff:,} kL water vs {ra['label']}." if wdiff > 0 else f"{ra['label']} saves {abs(wdiff):,} kL water vs {rb['label']}." if wdiff < 0 else "Both plans use similar water.",
        "source_reports": [OFFICIAL_REPORTS["icar_crops"], OFFICIAL_REPORTS["fao_irrigation"]],
        "assumptions": ["Side-by-side comparison assuming identical soil fertility and normal monsoon."],
    }
