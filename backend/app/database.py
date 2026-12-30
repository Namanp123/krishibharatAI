"""SQLite database for KrishiBharat India — Farmer accounts, 6 test bot accounts, farm profiles, crop plots, AI logs & community."""
from __future__ import annotations

import hashlib
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).parent.parent / "krishibharat.db"


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def hash_password(password: str) -> str:
    return hashlib.sha256(f"krishibharat_in_{password}".encode("utf-8")).hexdigest()


# Pre-seeded Bot Accounts across India for immediate testing & multi-farmer demos
BOT_ACCOUNTS = [
    {
        "name": "Gurpreet Singh",
        "email": "gurpreet@punjabfarm.in",
        "password": "bot123",
        "role": "farmer",
        "state": "Punjab",
        "district": "Ludhiana",
        "is_bot": 1,
        "farm_name": "Sutlej Golden Fields",
        "agro_zone": "Trans-Gangetic Plains",
        "total_acres": 12.0,
        "soil_type": "Alluvial",
        "soil_n": 86, "soil_p": 48, "soil_k": 52, "soil_ph": 7.6,
        "water_access": "Tubewell + Canal",
        "primary_goal": "Maximize Yield & Cut Groundwater Use",
        "crops": [
            ("North Tubewell Plot", "Wheat", "DBW-187 (Karan Vandana)", 7.0, "2026-11-08", "CRI / Tillering", "2027-04-12", "Sprinkler", "Zero-till sown with Happy Seeder."),
            ("South Canal Block", "Rice", "Pusa Basmati 1121", 5.0, "2026-06-22", "Grain Filling", "2026-10-28", "AWD", "AWD water tube installed; saved 4 irrigations."),
        ],
    },
    {
        "name": "Ramesh Gowda",
        "email": "ramesh@karnatakafarm.in",
        "password": "bot123",
        "role": "farmer",
        "state": "Karnataka",
        "district": "Mandya",
        "is_bot": 1,
        "farm_name": "Cauvery Green Acres",
        "agro_zone": "Southern Plateau & Hills",
        "total_acres": 6.5,
        "soil_type": "Red Loam",
        "soil_n": 62, "soil_p": 38, "soil_k": 52, "soil_ph": 6.8,
        "water_access": "Canal + Inline Drip",
        "primary_goal": "Balanced Profit & Water Safety",
        "crops": [
            ("VC Canal Plot", "Rice", "Sona Masoori (BPT-5204)", 3.0, "2026-07-18", "Panicle Initiation", "2026-11-22", "AWD", "Zinc sulphate applied."),
            ("South Drip Block", "Sugarcane", "Co-86032", 3.5, "2026-02-12", "Grand Growth", "2027-01-25", "Inline Drip", "Paired-row with trash mulching."),
        ],
    },
    {
        "name": "Sunita Deshmukh",
        "email": "sunita@mahafarm.in",
        "password": "bot123",
        "role": "farmer",
        "state": "Maharashtra",
        "district": "Nashik",
        "is_bot": 1,
        "farm_name": "Sahyadri Vine & Onion Farm",
        "agro_zone": "Western Plateau & Hills",
        "total_acres": 8.0,
        "soil_type": "Black Cotton",
        "soil_n": 54, "soil_p": 38, "soil_k": 66, "soil_ph": 7.6,
        "water_access": "Farm Pond + Drip",
        "primary_goal": "High Profit Horticulture",
        "crops": [
            ("East Vineyard", "Grapes", "Thompson Seedless", 4.0, "2026-10-05", "Berry Setting", "2027-03-10", "Inline Drip", "Export quality canopy management."),
            ("West Black Plot", "Onion", "Bhima Super (Rabi)", 4.0, "2026-11-01", "Vegetative", "2027-03-15", "Inline Drip", "Stored for Aug-Oct Lasalgaon price peak."),
        ],
    },
    {
        "name": "Arjun Patel",
        "email": "arjun@gujaratfarm.in",
        "password": "bot123",
        "role": "farmer",
        "state": "Gujarat",
        "district": "Rajkot",
        "is_bot": 1,
        "farm_name": "Saurashtra Cotton & Peanut",
        "agro_zone": "Gujarat Plains & Hills",
        "total_acres": 10.0,
        "soil_type": "Black Cotton",
        "soil_n": 52, "soil_p": 38, "soil_k": 62, "soil_ph": 7.7,
        "water_access": "Solar Borewell + Drip",
        "primary_goal": "Low Water Drought Safety",
        "crops": [
            ("Main Black Field", "Cotton", "BG-II Hybrid (RCH-659)", 6.0, "2026-06-25", "Boll Development", "2026-12-10", "Inline Drip", "5 pheromone traps/acre installed."),
            ("Saurashtra Plot B", "Groundnut", "GG-20", 4.0, "2026-06-28", "Pod Filling", "2026-10-25", "Sprinkler", "Gypsum applied at flowering."),
        ],
    },
    {
        "name": "Lakshmi Narayanan",
        "email": "lakshmi@tnfarm.in",
        "password": "bot123",
        "role": "farmer",
        "state": "Tamil Nadu",
        "district": "Thanjavur",
        "is_bot": 1,
        "farm_name": "Kaveri Delta Organics",
        "agro_zone": "East Coast Plains & Hills",
        "total_acres": 5.5,
        "soil_type": "Red Loam",
        "soil_n": 62, "soil_p": 36, "soil_k": 54, "soil_ph": 6.9,
        "water_access": "Delta Canal + Borewell",
        "primary_goal": "Organic Soil Health & Stable Income",
        "crops": [
            ("Delta Samba Plot", "Rice", "ADT-45 / BPT-5204", 3.5, "2026-08-10", "Flowering", "2026-12-18", "AWD", "Cono-weeder used; Trichoderma applied."),
            ("Orchard Strip", "Banana", "Grand Naine (G-9)", 2.0, "2026-03-15", "Bunch Emergence", "2027-02-01", "Inline Drip", "Tissue-culture saplings."),
        ],
    },
    {
        "name": "Dr. Meera Iyer (ICAR-KVK)",
        "email": "meera.kvk@icar.in",
        "password": "bot123",
        "role": "kvk_expert",
        "state": "Madhya Pradesh",
        "district": "Indore",
        "is_bot": 1,
        "farm_name": "ICAR-KVK Demonstration Farm",
        "agro_zone": "Central Plateau & Hills",
        "total_acres": 15.0,
        "soil_type": "Black Cotton",
        "soil_n": 64, "soil_p": 42, "soil_k": 60, "soil_ph": 7.3,
        "water_access": "Micro-Irrigation Demo",
        "primary_goal": "Agronomic Research & Farmer Advisory",
        "crops": [
            ("BBF Trial Block", "Soybean", "NRC-138", 8.0, "2026-07-01", "Pod Maturity", "2026-10-18", "Sprinkler", "Broad-Bed Furrow climate-resilience trial."),
            ("Rabi Wheat Block", "Wheat", "HI-1636 (Pusa Bakula)", 7.0, "2026-11-10", "Emergence", "2027-03-28", "Sprinkler", "Bio-fortified zinc-rich variety."),
        ],
    },
]


def init_db() -> None:
    conn = get_conn()
    cur = conn.cursor()

    cur.executescript(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'farmer',
            state TEXT NOT NULL DEFAULT 'Punjab',
            district TEXT NOT NULL DEFAULT 'Ludhiana',
            is_bot INTEGER NOT NULL DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS farm_profiles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER UNIQUE NOT NULL,
            farm_name TEXT NOT NULL,
            state TEXT NOT NULL,
            district TEXT NOT NULL,
            agro_zone TEXT NOT NULL,
            total_acres REAL NOT NULL DEFAULT 5.0,
            soil_type TEXT NOT NULL DEFAULT 'Alluvial',
            soil_n REAL NOT NULL DEFAULT 65,
            soil_p REAL NOT NULL DEFAULT 40,
            soil_k REAL NOT NULL DEFAULT 52,
            soil_ph REAL NOT NULL DEFAULT 7.0,
            water_access TEXT NOT NULL DEFAULT 'Borewell + Drip',
            primary_goal TEXT NOT NULL DEFAULT 'Balanced Profit & Water Safety',
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS crop_records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            field_name TEXT NOT NULL,
            crop_name TEXT NOT NULL,
            variety TEXT NOT NULL,
            area_acres REAL NOT NULL,
            planting_date TEXT NOT NULL,
            growth_stage TEXT NOT NULL,
            expected_harvest TEXT NOT NULL,
            irrigation_method TEXT NOT NULL DEFAULT 'Drip',
            notes TEXT DEFAULT '',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS activity_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            tool_name TEXT NOT NULL,
            summary TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS crop_tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            crop_record_id INTEGER,
            field_name TEXT NOT NULL,
            crop_name TEXT NOT NULL,
            task_title TEXT NOT NULL,
            due_date TEXT NOT NULL,
            stage TEXT NOT NULL,
            is_done INTEGER NOT NULL DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS district_crop_reports (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            state TEXT NOT NULL,
            district TEXT NOT NULL,
            crop_name TEXT NOT NULL,
            season TEXT NOT NULL,
            farmer_name TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS community_groups (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            region TEXT NOT NULL,
            description TEXT NOT NULL,
            member_count INTEGER NOT NULL DEFAULT 250
        );

        CREATE TABLE IF NOT EXISTS community_posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            group_id INTEGER NOT NULL,
            post_type TEXT NOT NULL DEFAULT 'question',
            title TEXT NOT NULL,
            body TEXT NOT NULL,
            state TEXT NOT NULL,
            crop TEXT NOT NULL,
            author_name TEXT NOT NULL,
            author_role TEXT NOT NULL DEFAULT 'farmer',
            upvotes INTEGER NOT NULL DEFAULT 0,
            is_flagged INTEGER NOT NULL DEFAULT 0,
            flag_reason TEXT DEFAULT '',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (group_id) REFERENCES community_groups(id)
        );

        CREATE TABLE IF NOT EXISTS community_answers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            post_id INTEGER NOT NULL,
            body TEXT NOT NULL,
            author_name TEXT NOT NULL,
            author_role TEXT NOT NULL DEFAULT 'farmer',
            upvotes INTEGER NOT NULL DEFAULT 0,
            is_accepted INTEGER NOT NULL DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (post_id) REFERENCES community_posts(id)
        );
        """
    )

    if cur.execute("SELECT COUNT(*) FROM users").fetchone()[0] == 0:
        for bot in BOT_ACCOUNTS:
            cur.execute(
                """
                INSERT INTO users (name, email, password_hash, role, state, district, is_bot)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (bot["name"], bot["email"], hash_password(bot["password"]), bot["role"], bot["state"], bot["district"], bot["is_bot"]),
            )
            uid = cur.lastrowid
            cur.execute(
                """
                INSERT INTO farm_profiles
                (user_id, farm_name, state, district, agro_zone, total_acres, soil_type, soil_n, soil_p, soil_k, soil_ph, water_access, primary_goal)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    uid, bot["farm_name"], bot["state"], bot["district"], bot["agro_zone"],
                    bot["total_acres"], bot["soil_type"], bot["soil_n"], bot["soil_p"], bot["soil_k"], bot["soil_ph"],
                    bot["water_access"], bot["primary_goal"],
                ),
            )
            for c in bot["crops"]:
                cur.execute(
                    """
                    INSERT INTO crop_records
                    (user_id, field_name, crop_name, variety, area_acres, planting_date, growth_stage, expected_harvest, irrigation_method, notes)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (uid, *c),
                )

    if cur.execute("SELECT COUNT(*) FROM community_groups").fetchone()[0] == 0:
        cur.executemany(
            "INSERT INTO community_groups (name, category, region, description, member_count) VALUES (?, ?, ?, ?, ?)",
            [
                ("Indo-Gangetic Wheat & Basmati Network", "Region", "Punjab, Haryana & UP", "Zero-tillage Happy Seeder tips, CRI irrigation, and yellow rust scouting.", 2140),
                ("Deccan Cotton, Onion & Vineyard Hub", "Region", "Maharashtra, Gujarat & Telangana", "Pink Bollworm traps, Lasalgaon onion storage, and drip fertigation.", 1890),
                ("South India Paddy, Millets & Spices", "Region", "Karnataka, Tamil Nadu, AP & Kerala", "AWD water-saving paddy, Arka Rakshak tomato IPM, and plantation care.", 1650),
                ("Central India Soybean & Pulses", "Crop", "Madhya Pradesh, Rajasthan & Chhattisgarh", "Broad-Bed Furrow sowing, wilt-resistant Tur/Chana, and MSP procurement.", 1420),
                ("All-India Soil Health & Organic Farming", "Topic", "Pan-India", "Soil Health Card decoding, Jeevamrutha, Trichoderma & bio-fertilizers.", 2780),
            ],
        )

    if cur.execute("SELECT COUNT(*) FROM community_posts").fetchone()[0] == 0:
        cur.executemany(
            """
            INSERT INTO community_posts
            (group_id, post_type, title, body, state, crop, author_name, author_role, upvotes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [
                (1, "tip", "Happy Seeder zero-till wheat saved ₹2,800/acre and retained soil moisture in Ludhiana",
                 "Sowed DBW-187 directly into paddy stubble without burning. Zero lodging during March winds and saved 1 irrigation.",
                 "Punjab", "Wheat", "Gurpreet Singh", "farmer", 41),
                (2, "question", "Best drip fertigation split for Thompson Seedless grapes during berry setting?",
                 "In Nashik black soil (pH 7.6), should I shift to higher potassium sulphate ratio 45 days after October forward pruning?",
                 "Maharashtra", "Grapes", "Sunita Deshmukh", "farmer", 27),
                (3, "question", "Stopping AWD before paddy flowering in Cauvery/Kaveri delta — exact timing?",
                 "Using a 30 cm perforated PVC water tube in Sona Masoori. Should I keep 2-3 cm standing water from 7 days before heading?",
                 "Karnataka", "Rice", "Ramesh Gowda", "farmer", 33),
                (4, "discussion", "Broad-Bed Furrow (BBF) soybean survived 4-day heavy Indore rain with zero root rot",
                 "Sharing results from our ICAR-KVK trial: BBF raised beds drained excess rain fast and yielded 22% higher than flat sowing.",
                 "Madhya Pradesh", "Soybean", "Dr. Meera Iyer (ICAR-KVK)", "kvk_expert", 52),
            ],
        )
        cur.executemany(
            """
            INSERT INTO community_answers (post_id, body, author_name, author_role, upvotes, is_accepted)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            [
                (2, "Yes — from berry setting to veraison (45–85 days post-pruning), taper nitrogen and raise potassium (0:0:50 SOP) with chelated micronutrients to boost berry size and Brix sweetness without cracking.",
                 "Dr. Meera Iyer (ICAR-KVK)", "kvk_expert", 29, 1),
                (3, "Maintain 2–3 cm shallow standing water from 1 week before heading through flowering to milk stage, then resume AWD until 10 days before harvest. Saves ~25% water with zero spikelet sterility.",
                 "Dr. Meera Iyer (ICAR-KVK)", "kvk_expert", 31, 1),
                (3, "Worked great in my Thanjavur plot too! Cut diesel pump hours by almost one-third.",
                 "Lakshmi Narayanan", "farmer", 14, 0),
            ],
        )

    conn.commit()
    conn.close()
