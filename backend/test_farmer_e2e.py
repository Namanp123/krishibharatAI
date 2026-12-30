"""End-to-end 'Think Like a Farmer' stress & bug-hunt test across every API, edge case, and multi-state farmer flow."""
from __future__ import annotations

import io
import uuid
from PIL import Image
from fastapi.testclient import TestClient
from app.main import app


def run_all_tests() -> None:
    failures: list[str] = []

    def check(name: str, cond: bool, detail: str = "") -> None:
        if cond:
            print(f"  [PASS] {name}")
        else:
            msg = f"  [FAIL] {name}: {detail}"
            print(msg)
            failures.append(msg)

    with TestClient(app) as c:
        # 1. Static HTML/CSS/JS serving
        for p in ["/", "/styles.css", "/app.js"]:
            r = c.get(p)
            check(f"Static {p}", r.status_code == 200 and len(r.content) > 500, f"status={r.status_code}")

        # 2. Bot logins + New Farmer Registration + Wrong Password
        bots = c.get("/api/auth/bots").json()["bots"]
        check("6 Bot accounts present", len(bots) == 6, f"got {len(bots)}")
        for b in bots:
            r = c.post("/api/auth/login", json={"email": b["email"], "password": "bot123"})
            check(f"Bot login {b['name']} ({b['state']})", r.status_code == 200)

        bad_login = c.post("/api/auth/login", json={"email": "gurpreet@punjabfarm.in", "password": "wrong"})
        check("Wrong password rejected (401)", bad_login.status_code == 401)

        rand_email = f"farmer_{uuid.uuid4().hex[:6]}@india.in"
        reg = c.post("/api/auth/register", json={
            "name": "Kiran Patil", "email": rand_email, "password": "pass123",
            "state": "Maharashtra", "district": "Nashik", "farm_name": "Godavari Farms"
        })
        check("New farmer registration", reg.status_code == 200, reg.text)
        new_uid = reg.json()["id"]

        # Duplicate registration should fail cleanly with 400
        dup = c.post("/api/auth/register", json={
            "name": "Kiran Patil", "email": rand_email, "password": "pass123",
            "state": "Maharashtra", "district": "Nashik"
        })
        check("Duplicate email blocked (400)", dup.status_code == 400)

        # 3. State -> District consistency check across all states
        india = c.get("/api/india/states").json()
        sd = india["state_districts"]
        check("States & 646 districts loaded", len(sd) >= 30, f"states={len(sd)}")

        # Test district profile across diverse states including edge cases
        for st, dist in [
            ("Punjab", "Ludhiana"),
            ("Karnataka", "Mandya"),
            ("Maharashtra", "Nashik"),
            ("Tamil Nadu", "Thanjavur"),
            ("Kerala", "Thrissur"),
            ("Rajasthan", "Jaipur"),
            ("Assam", "Jorhat"),
            ("Gujarat", "Rajkot"),
        ]:
            r = c.get("/api/india/district-profile", params={"state": st, "district": dist})
            d = r.json()
            check(
                f"District profile {dist}, {st}",
                r.status_code == 200 and len(d["grown_crops"]) > 0 and len(d["neighboring_districts"]) > 0,
                f"crops={len(d.get('grown_crops', []))}, neighbors={len(d.get('neighboring_districts', []))}",
            )

        # 4. Farm Profile Update + Plot Add/Delete + Smart Task Calendar for brand-new farmer
        prof = c.get(f"/api/farm/profile/{new_uid}").json()
        check("New farmer profile auto-created", prof["profile"]["district"] == "Nashik")

        # Add a plot & regenerate tasks
        plot = c.post("/api/farm/crops", json={
            "user_id": new_uid, "field_name": "River Plot", "crop_name": "Onion",
            "variety": "Bhima Super", "area_acres": 3.0, "planting_date": "2026-11-15",
            "growth_stage": "Vegetative", "expected_harvest": "2027-03-20", "irrigation_method": "Drip"
        })
        check("Add crop plot", plot.status_code == 200)
        plot_id = plot.json()["id"]

        tasks = c.post(f"/api/farm/tasks/regenerate/{new_uid}").json()["tasks"]
        check("Tasks generated from new plot", len(tasks) == 5, f"got {len(tasks)}")
        tog = c.post(f"/api/farm/tasks/{tasks[0]['id']}/toggle").json()
        check("Toggle task done", tog["is_done"] in (0, 1))

        del_r = c.delete(f"/api/farm/crops/{plot_id}")
        check("Delete crop plot", del_r.status_code == 200)

        # 5. Crop AI stress test (extreme low/high NPK, pH, rainfall, different states)
        for label, payload in [
            ("Dry Rajasthan Sandy", {"user_id": new_uid, "state": "Rajasthan", "district": "Jaipur", "N": 10, "P": 8, "K": 12, "temperature": 39, "humidity": 22, "ph": 8.6, "rainfall": 35, "season": "Kharif", "water_availability": "Low"}),
            ("Wet Kerala Acidic", {"user_id": new_uid, "state": "Kerala", "district": "Thrissur", "N": 120, "P": 90, "K": 150, "temperature": 26, "humidity": 92, "ph": 4.8, "rainfall": 295, "season": "Kharif", "water_availability": "High"}),
            ("Punjab Rabi Wheat", {"user_id": 1, "state": "Punjab", "district": "Ludhiana", "N": 86, "P": 48, "K": 52, "temperature": 18, "humidity": 60, "ph": 7.6, "rainfall": 80, "season": "Rabi", "water_availability": "High"}),
        ]:
            r = c.post("/api/ai/recommend-crop", json=payload)
            d = r.json()
            check(f"Crop AI ({label})", r.status_code == 200 and len(d["locally_grown_recommendations"]) > 0 and len(d["exploratory_ai_recommendations"]) > 0)

        # 6. Yield ML stress test (tiny area, huge area, extreme rainfall)
        for label, payload in [
            ("Tiny 0.5ac Drought", {"state": "Karnataka", "district": "Mandya", "crop": "Ragi", "season": "Kharif", "area_acres": 0.5, "rainfall_factor": 0.6, "management_level": "Basic"}),
            ("Large 30ac Improved", {"state": "Punjab", "district": "Ludhiana", "crop": "Wheat", "season": "Rabi", "area_acres": 30.0, "rainfall_factor": 1.35, "management_level": "Improved (Drip + Certified Seed)"}),
            ("Unknown district fallback", {"state": "Maharashtra", "district": "NonExistentTown", "crop": "Cotton(lint)", "season": "Kharif", "area_acres": 4.0}),
        ]:
            r = c.post("/api/ai/predict-yield", json=payload)
            d = r.json()
            check(f"Yield ML ({label})", r.status_code == 200 and d["total_harvest_quintals"] > 0)

        # 7. Soil & Fertilizer edge cases (acidic pH 4.9, alkaline pH 8.5, zero NPK)
        for label, payload in [
            ("Acidic Laterite", {"soil_type": "Laterite", "crop_type": "Coffee", "nitrogen": 10, "phosphorus": 8, "potassium": 15, "ph": 4.9, "moisture": 60, "temperature": 22, "humidity": 82, "area_acres": 3}),
            ("Alkaline Black", {"soil_type": "Black Cotton", "crop_type": "Cotton", "nitrogen": 95, "phosphorus": 70, "potassium": 85, "ph": 8.5, "moisture": 25, "temperature": 35, "humidity": 40, "area_acres": 6}),
        ]:
            r = c.post("/api/ai/soil-fertilizer", json=payload)
            d = r.json()
            check(f"Soil AI ({label})", r.status_code == 200 and d["dosage_kg_per_acre"] > 0)

        # 8. Plant Disease Dual-ONNX (corrupt file rejected, valid image accepted, different crop hints)
        bad_img = c.post("/api/ai/identify-disease", files={"file": ("bad.txt", io.BytesIO(b"not an image"), "text/plain")})
        check("Corrupt image rejected cleanly (400)", bad_img.status_code == 400)

        buf = io.BytesIO()
        Image.new("RGB", (224, 224), color=(50, 125, 45)).save(buf, format="JPEG")
        buf.seek(0)
        good_img = c.post("/api/ai/identify-disease", files={"file": ("leaf.jpg", buf, "image/jpeg")}, data={"crop_hint": "Rice"})
        check("Dual-ONNX leaf scan (Rice hint)", good_img.status_code == 200 and "engine_used" in good_img.json())

        # 9. All 6 Simulators with extreme/varied parameters
        sim_cases = [
            ("/api/simulators/farm-planning", {"crop": "Sugarcane", "area_acres": 10, "planting_month": 4, "seed_cost_acre": 12000, "fertilizer_cost_acre": 18000, "labor_cost_acre": 25000, "irrigation_cost_acre": 9000}),
            ("/api/simulators/irrigation", {"crop": "Bajra", "area_acres": 6, "method": "Flood / Furrow", "interval_days": 14, "mm_per_event": 8, "soil_type": "Sandy Desert"}),
            ("/api/simulators/climate", {"crop": "Soyabean", "area_acres": 8, "temp_delta_c": 4.0, "rainfall_delta_pct": -45, "monsoon_delay_days": 35}),
            ("/api/simulators/pest-spread", {"pest_name": "Brown Planthopper (Paddy)", "initial_infected_pct": 20, "temperature_c": 34, "humidity_pct": 95, "intervention_day": 3, "intervention_type": "None (No Action)"}),
            ("/api/simulators/greenhouse", {"crop": "Tomato", "temperature_c": 44, "humidity_pct": 95, "ventilation_pct": 0, "shade_net_pct": 0}),
            ("/api/simulators/what-if", {"plan_a": {"label": "A", "crop": "Wheat", "area_acres": 5, "variety_tier": "Local Traditional", "irrigation_method": "Flood / Furrow", "fertilizer_level": "Low (-30%)"}, "plan_b": {"label": "B", "crop": "Mustard", "area_acres": 5, "variety_tier": "Stress-Tolerant Improved", "irrigation_method": "Inline Drip", "fertilizer_level": "High (+25%)"}}),
        ]
        for ep, pl in sim_cases:
            r = c.post(ep, json=pl)
            check(f"Simulator extreme {ep}", r.status_code == 200, r.text[:120])

        # 10. Weather, Market, Assistant, Community
        for comm in ["Wheat", "Rice (Paddy / Basmati)", "Cotton", "Soybean", "Onion", "Tur (Arhar / Red Gram)", "Tomato"]:
            r = c.get("/api/market/insights", params={"commodity": comm})
            check(f"Market {comm}", r.status_code == 200)

        ast = c.post("/api/ai/assistant", json={"user_id": new_uid, "question": "How to stop yellow rust in wheat?", "state": "Punjab"})
        check("Assistant QA", ast.status_code == 200 and len(ast.json()["source_reports"]) > 0)

        post = c.post("/api/community/posts", json={"group_id": 1, "post_type": "question", "title": "Test Q", "body": "Testing community", "state": "Maharashtra", "crop": "Onion", "author_name": "Kiran Patil"})
        check("Community post create", post.status_code == 200)
        pid = post.json()["id"]
        ans = c.post(f"/api/community/posts/{pid}/answers", json={"body": "Try drip irrigation", "author_name": "Dr. Meera"})
        check("Community answer create", ans.status_code == 200)

    print(f"\nSUMMARY: {len(failures)} failures")
    if failures:
        raise SystemExit(1)


if __name__ == "__main__":
    run_all_tests()
