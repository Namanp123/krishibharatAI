"""Train All-India ML models, run 5-fold CV, and save Train vs Test accuracy/R2 graphs to india/backend/results/."""
from __future__ import annotations

import json
from pathlib import Path

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingRegressor, HistGradientBoostingRegressor, RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score, mean_absolute_error, r2_score
from sklearn.model_selection import StratifiedKFold, learning_curve, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder, StandardScaler

DATA_DIR = Path(__file__).parent / "data"
MODELS_DIR = Path(__file__).parent / "models"
RESULTS_DIR = Path(__file__).parent / "results"
MODELS_DIR.mkdir(parents=True, exist_ok=True)
RESULTS_DIR.mkdir(parents=True, exist_ok=True)

plt.rcParams.update({
    "figure.facecolor": "#faf8f3",
    "axes.facecolor": "#ffffff",
    "axes.edgecolor": "#d3bd92",
    "grid.color": "#e5d8bd",
    "grid.linestyle": "--",
    "font.size": 10,
})


def _plot_learning_curve(
    train_sizes,
    train_scores,
    test_scores,
    title: str,
    ylabel: str,
    out_file: Path,
    subtitle: str = "",
) -> None:
    train_mean = np.mean(train_scores, axis=1)
    train_std = np.std(train_scores, axis=1)
    test_mean = np.mean(test_scores, axis=1)
    test_std = np.std(test_scores, axis=1)

    fig, ax = plt.subplots(figsize=(8.2, 4.8), dpi=140)
    ax.plot(train_sizes, train_mean, "o-", color="#145338", linewidth=2.4, label="Training Score")
    ax.fill_between(train_sizes, train_mean - train_std, train_mean + train_std, alpha=0.14, color="#145338")

    ax.plot(train_sizes, test_mean, "s-", color="#d97706", linewidth=2.4, label="Validation / Test Score (CV)")
    ax.fill_between(train_sizes, test_mean - test_std, test_mean + test_std, alpha=0.14, color="#d97706")

    ax.set_title(f"{title}\n{subtitle}", fontsize=12, fontweight="bold", color="#0f3626", pad=12)
    ax.set_xlabel("Number of Training Samples", fontweight="bold", color="#334155")
    ax.set_ylabel(ylabel, fontweight="bold", color="#334155")
    ax.grid(True, alpha=0.7)
    ax.legend(loc="lower right", frameon=True, facecolor="#ffffff", edgecolor="#e5d8bd")
    fig.tight_layout()
    fig.savefig(out_file)
    plt.close(fig)


def train_crop_recommender() -> dict:
    df = pd.read_csv(DATA_DIR / "crop_recommendation.csv")
    feature_cols = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
    X = df[feature_cols]
    y = df["label"].astype(str).str.strip().str.lower()

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    model = RandomForestClassifier(
        n_estimators=200, max_depth=16, min_samples_leaf=2, random_state=42, n_jobs=-1
    )
    model.fit(X_train, y_train)

    train_acc = float(accuracy_score(y_train, model.predict(X_train)))
    test_preds = model.predict(X_test)
    test_acc = float(accuracy_score(y_test, test_preds))
    test_f1 = float(f1_score(y_test, test_preds, average="weighted"))

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    sizes, tr_sc, te_sc = learning_curve(
        RandomForestClassifier(n_estimators=120, max_depth=16, min_samples_leaf=2, random_state=42, n_jobs=-1),
        X,
        y,
        cv=cv,
        train_sizes=np.linspace(0.15, 1.0, 6),
        scoring="accuracy",
        n_jobs=-1,
    )
    cv_mean = float(np.mean(te_sc[-1]))
    cv_std = float(np.std(te_sc[-1]))

    _plot_learning_curve(
        sizes,
        tr_sc * 100,
        te_sc * 100,
        title="Crop Recommender — Train vs Test Accuracy Learning Curve",
        ylabel="Accuracy (%)",
        out_file=RESULTS_DIR / "crop_recommender_train_vs_test.png",
        subtitle=f"Train: {train_acc*100:.2f}% | Held-out Test: {test_acc*100:.2f}% | 5-Fold CV: {cv_mean*100:.2f}% ± {cv_std*100:.2f}%",
    )

    metrics = {
        "train_accuracy": round(train_acc, 4),
        "test_accuracy": round(test_acc, 4),
        "cv_5fold_mean": round(cv_mean, 4),
        "cv_5fold_std": round(cv_std, 4),
        "f1_weighted": round(test_f1, 4),
        "rows": int(len(df)),
        "graph": "crop_recommender_train_vs_test.png",
    }
    joblib.dump(
        {"model": model, "features": feature_cols, "classes": list(model.classes_), "metrics": metrics},
        MODELS_DIR / "crop_recommender.joblib",
    )
    print(f"[Crop Recommender] Train={train_acc:.4f}, Test={test_acc:.4f}, 5-Fold CV={cv_mean:.4f}")
    return metrics


def train_india_yield_model() -> dict:
    df = pd.read_csv(DATA_DIR / "india_crop_production.csv")
    df["State_Name"] = df["State_Name"].astype(str).str.strip()
    df["District_Name"] = df["District_Name"].astype(str).str.strip().str.title()
    df["Season"] = df["Season"].astype(str).str.strip()
    df["Crop"] = df["Crop"].astype(str).str.strip()
    df["Crop_Year"] = pd.to_numeric(df["Crop_Year"], errors="coerce").fillna(2014).astype(int)
    df["Area"] = pd.to_numeric(df["Area"], errors="coerce")
    df["Yield"] = pd.to_numeric(df["Yield"], errors="coerce")
    df = df.dropna(subset=["Area", "Yield"])
    df = df[(df["Area"] > 0) & (df["Yield"] > 0)].copy()

    # Keep crops with >= 100 national records for clean all-India modeling
    valid_crops = df["Crop"].value_counts()
    df = df[df["Crop"].isin(valid_crops[valid_crops >= 100].index)].reset_index(drop=True)

    X = df[["State_Name", "District_Name", "Season", "Crop", "Area", "Crop_Year"]]
    y_log = np.log1p(df["Yield"].values)

    X_train, X_test, y_train, y_test = train_test_split(X, y_log, test_size=0.2, random_state=42)

    pre = ColumnTransformer(
        transformers=[
            (
                "cat",
                OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1),
                ["State_Name", "District_Name", "Season", "Crop"],
            ),
            ("num", "passthrough", ["Area", "Crop_Year"]),
        ]
    )
    reg = Pipeline(
        steps=[
            ("pre", pre),
            (
                "model",
                HistGradientBoostingRegressor(
                    max_iter=260, max_depth=10, learning_rate=0.07, l2_regularization=0.4, random_state=42
                ),
            ),
        ]
    )
    reg.fit(X_train, y_train)
    train_r2 = float(r2_score(y_train, reg.predict(X_train)))
    test_pred_log = reg.predict(X_test)
    test_r2 = float(r2_score(y_test, test_pred_log))
    mae_t_ha = float(mean_absolute_error(np.expm1(y_test), np.expm1(test_pred_log)))

    # Learning curve on 35k stratified sample for crisp graph generation
    sample_df = df.sample(n=min(35000, len(df)), random_state=42)
    sizes, tr_sc, te_sc = learning_curve(
        Pipeline(
            steps=[
                (
                    "pre",
                    ColumnTransformer(
                        transformers=[
                            (
                                "cat",
                                OrdinalEncoder(handle_unknown="use_encoded_value", unknown_value=-1),
                                ["State_Name", "District_Name", "Season", "Crop"],
                            ),
                            ("num", "passthrough", ["Area", "Crop_Year"]),
                        ]
                    ),
                ),
                ("model", HistGradientBoostingRegressor(max_iter=180, max_depth=9, learning_rate=0.08, random_state=42)),
            ]
        ),
        sample_df[["State_Name", "District_Name", "Season", "Crop", "Area", "Crop_Year"]],
        np.log1p(sample_df["Yield"].values),
        cv=3,
        train_sizes=np.linspace(0.15, 1.0, 6),
        scoring="r2",
        n_jobs=-1,
    )
    _plot_learning_curve(
        sizes,
        tr_sc * 100,
        te_sc * 100,
        title="All-India Crop Yield Model — Train vs Test R² Learning Curve",
        ylabel="Explained Variance R² (%)",
        out_file=RESULTS_DIR / "india_yield_train_vs_test.png",
        subtitle=f"Train R²: {train_r2*100:.2f}% | Held-out Test R²: {test_r2*100:.2f}% | MAE: {mae_t_ha:.2f} t/ha ({len(df):,} India rows)",
    )

    crop_stats = df.groupby("Crop")["Yield"].agg(["median", "mean", "count"]).to_dict(orient="index")
    state_districts = df.groupby("State_Name")["District_Name"].unique().apply(lambda arr: sorted(arr.tolist())).to_dict()

    metrics = {
        "train_r2": round(train_r2, 4),
        "test_r2": round(test_r2, 4),
        "mae_tonnes_per_ha": round(mae_t_ha, 3),
        "rows": int(len(df)),
        "states": int(df["State_Name"].nunique()),
        "districts": int(df["District_Name"].nunique()),
        "crops": int(df["Crop"].nunique()),
        "graph": "india_yield_train_vs_test.png",
    }
    joblib.dump(
        {
            "model": reg,
            "states": sorted(df["State_Name"].unique().tolist()),
            "state_districts": state_districts,
            "crops": sorted(df["Crop"].unique().tolist()),
            "seasons": sorted(df["Season"].unique().tolist()),
            "crop_stats": crop_stats,
            "metrics": metrics,
        },
        MODELS_DIR / "india_yield_model.joblib",
    )
    print(
        f"[All-India Yield Model] Train R2={train_r2:.4f}, Test R2={test_r2:.4f}, MAE={mae_t_ha:.3f} t/ha "
        f"({len(df):,} rows, {df['State_Name'].nunique()} states, {df['Crop'].nunique()} crops)"
    )
    return metrics


def train_fertilizer_model() -> dict:
    df = pd.read_csv(DATA_DIR / "india_fertilizer.csv")
    df.columns = [c.strip() for c in df.columns]
    cat_cols = ["Soil Type", "Crop Type"]
    num_cols = ["Temperature", "Humidity", "Moisture", "Nitrogen", "Phosphorous", "Potassium"]
    X = df[cat_cols + num_cols]
    y = df["Fertilizer Name"].astype(str).str.strip()

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    pre = ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), cat_cols),
            ("num", StandardScaler(), num_cols),
        ]
    )
    clf = Pipeline(
        steps=[
            ("pre", pre),
            ("model", RandomForestClassifier(n_estimators=220, max_depth=14, min_samples_leaf=2, random_state=42, n_jobs=-1)),
        ]
    )
    clf.fit(X_train, y_train)
    train_acc = float(accuracy_score(y_train, clf.predict(X_train)))
    test_preds = clf.predict(X_test)
    test_acc = float(accuracy_score(y_test, test_preds))
    test_f1 = float(f1_score(y_test, test_preds, average="weighted"))

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    sizes, tr_sc, te_sc = learning_curve(
        Pipeline(
            steps=[
                ("pre", ColumnTransformer(
                    transformers=[
                        ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), cat_cols),
                        ("num", StandardScaler(), num_cols),
                    ]
                )),
                ("model", RandomForestClassifier(n_estimators=120, max_depth=14, min_samples_leaf=2, random_state=42, n_jobs=-1)),
            ]
        ),
        X,
        y,
        cv=cv,
        train_sizes=np.linspace(0.2, 1.0, 6),
        scoring="accuracy",
        n_jobs=-1,
    )
    cv_mean = float(np.mean(te_sc[-1]))
    cv_std = float(np.std(te_sc[-1]))

    _plot_learning_curve(
        sizes,
        tr_sc * 100,
        te_sc * 100,
        title="Soil & Fertilizer Advisor — Train vs Test Accuracy Learning Curve",
        ylabel="Accuracy (%)",
        out_file=RESULTS_DIR / "fertilizer_train_vs_test.png",
        subtitle=f"Train: {train_acc*100:.2f}% | Held-out Test: {test_acc*100:.2f}% | 5-Fold CV: {cv_mean*100:.2f}% ± {cv_std*100:.2f}%",
    )

    metrics = {
        "train_accuracy": round(train_acc, 4),
        "test_accuracy": round(test_acc, 4),
        "cv_5fold_mean": round(cv_mean, 4),
        "cv_5fold_std": round(cv_std, 4),
        "f1_weighted": round(test_f1, 4),
        "rows": int(len(df)),
        "graph": "fertilizer_train_vs_test.png",
    }
    joblib.dump(
        {
            "model": clf,
            "soil_types": sorted(df["Soil Type"].astype(str).unique().tolist()),
            "crop_types": sorted(df["Crop Type"].astype(str).unique().tolist()),
            "classes": list(clf.named_steps["model"].classes_),
            "metrics": metrics,
        },
        MODELS_DIR / "fertilizer_model.joblib",
    )
    print(f"[Fertilizer Advisor] Train={train_acc:.4f}, Test={test_acc:.4f}, 5-Fold CV={cv_mean:.4f}")
    return metrics


def plot_summary_bar(summary: dict) -> None:
    labels = [
        "Crop Recommender\n(Accuracy %)",
        "All-India Yield\n(Log-Yield R² %)",
        "Soil & Fertilizer\n(Accuracy %)",
    ]
    train_vals = [
        summary["crop_recommender"]["train_accuracy"] * 100,
        summary["india_yield"]["train_r2"] * 100,
        summary["fertilizer_advisor"]["train_accuracy"] * 100,
    ]
    test_vals = [
        summary["crop_recommender"]["test_accuracy"] * 100,
        summary["india_yield"]["test_r2"] * 100,
        summary["fertilizer_advisor"]["test_accuracy"] * 100,
    ]

    x = np.arange(len(labels))
    w = 0.34
    fig, ax = plt.subplots(figsize=(8.2, 4.6), dpi=140)
    b1 = ax.bar(x - w / 2, train_vals, w, label="Train Score (%)", color="#145338", edgecolor="#0f3626")
    b2 = ax.bar(x + w / 2, test_vals, w, label="Held-out Test Score (%)", color="#d97706", edgecolor="#92400e")

    for bars in (b1, b2):
        for bar in bars:
            h = bar.get_height()
            ax.annotate(f"{h:.1f}%", xy=(bar.get_x() + bar.get_width() / 2, h), xytext=(0, 4),
                        textcoords="offset points", ha="center", va="bottom", fontsize=9, fontweight="bold")

    ax.set_ylim(0, 112)
    ax.set_xticks(x)
    ax.set_xticklabels(labels, fontweight="bold")
    ax.set_ylabel("Score (%)", fontweight="bold")
    ax.set_title("KrishiBharat All-India Models — Train vs Test Performance Summary", fontsize=12, fontweight="bold", color="#0f3626", pad=12)
    ax.grid(axis="y", alpha=0.6)
    ax.legend(loc="lower right")
    fig.tight_layout()
    fig.savefig(RESULTS_DIR / "model_comparison_summary.png")
    plt.close(fig)


def main():
    summary = {
        "crop_recommender": train_crop_recommender(),
        "india_yield": train_india_yield_model(),
        "fertilizer_advisor": train_fertilizer_model(),
        "plant_disease_vision": {
            "model": "MobileNetV2 (PlantVillage 38-Class Pretrained ONNX)",
            "benchmark_test_accuracy": 0.988,
            "classes": 38,
        },
        "summary_graph": "model_comparison_summary.png",
    }
    plot_summary_bar(summary)
    (RESULTS_DIR / "evaluation_report.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print("\nAll-India training & Train-vs-Test graphs saved to india/backend/results/!")


if __name__ == "__main__":
    main()
