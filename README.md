# KrishiBharat — All-India AI Farming Platform (HTML/CSS/JS + Python ML Backend)

## Architecture

- **Frontend (`india/frontend/`):** Pure **HTML, CSS, Vanilla JS** (`index.html`, `styles.css`, `app.js` — zero React, zero Node.js, zero `package.json`, zero frontend JSON files).
- **Backend (`india/backend/`):** Python **FastAPI** serving both the ML/DL models, SQLite database (`krishibharat.db`), live weather/news APIs, AND the HTML/CSS/JS website directly on **`http://127.0.0.1:8010/`**.

## How to Run in VS Code (Just 1 Terminal!)

1. Open the `india` folder in VS Code.
2. Press **`Ctrl + Shift + B`** — OR open a terminal (`Ctrl + ~`) at the project root and run:
   ```powershell
   Set-Location -LiteralPath ".\backend"
   & .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8010
   ```
3. Open **http://127.0.0.1:8010/** in your browser!
   _(Bonus: Because `app.js` auto-points to `http://127.0.0.1:8010/api`, opening `frontend/index.html` with VS Code **Live Server** also works as long as the Python backend is running on `:8010`!)_
