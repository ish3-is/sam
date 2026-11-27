"""Build the reviewed public research snapshot without copying raw flow data."""
import asyncio
import csv
import json
import math
import sqlite3
import sys
from collections import Counter
from contextlib import closing
from itertools import islice
from pathlib import Path, PureWindowsPath
from statistics import mean, stdev

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from web.backend import main as api


def read(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def pick(row, fields):
    return {field: row[field] for field in fields.split() if field in row}


def dataset_summary():
    log = read("experiments/logs/data_phase_log.json")
    summary = pick(log, "rows_before_cleaning rows_after_cleaning n_nan_inf_removed "
                         "n_duplicates_removed n_nan_label_rows_removed split_counts "
                         "class_distribution_binary class_distribution_multiclass leakage_controls")
    features = (ROOT / "artifacts/features/model_features_final_69.txt").read_text(encoding="utf-8")
    summary["model_features"] = features.splitlines()
    summary["files"] = []
    values = {feature: [] for feature in summary["model_features"]}
    directory = ROOT / "data/raw/cicids2017_generated"
    for metadata in log["files"].values():
        name = PureWindowsPath(metadata["path"]).name
        summary["files"].append({"name": name, **pick(metadata, "logical_day n_rows_raw n_cols sha256")})
        with (directory / name).open(encoding="utf-8-sig", errors="replace", newline="") as stream:
            for row in islice(csv.DictReader(stream), 256):
                for column, raw_value in row.items():
                    feature = column.strip() if column else None
                    if feature in values:
                        try:
                            value = float(raw_value)
                        except (ValueError, TypeError):
                            continue
                        if math.isfinite(value):
                            values[feature].append(value)
    summary["feature_statistics"] = {
        feature: {"n": len(items), "min": min(items), "max": max(items),
                  "mean": mean(items), "std": stdev(items) if len(items) > 1 else None}
        for feature, items in values.items() if items
    }
    return summary


def detection_trend():
    """Join the frozen TEST predictions to capture timestamps in their original row order."""
    import numpy as np
    import pandas as pd
    from src.data.discovery import discover_day_files
    from src.data.validation import validate_group
    from src.preprocessing.clean import clean_dataframe

    files = discover_day_files(str(ROOT / "data/raw/cicids2017_generated"))["test"]
    frames = []
    for capture in validate_group(files):
        frames.append(capture["df"].assign(__logical_day__=capture["logical_day"]))
    frozen = clean_dataframe(pd.concat(frames, ignore_index=True))["df"]
    predictions = api._CACHED["predictions"]
    actual = predictions["y_true"]
    predicted = predictions["y_preds"]
    labels = frozen["Label"].str.strip().str.upper().ne("BENIGN").to_numpy()
    if len(frozen) != predictions["total"] or not np.array_equal(labels, actual):
        raise RuntimeError("Frozen TEST rows and prediction labels are out of alignment")
    minutes = pd.to_datetime(frozen["Timestamp"].str.strip(), format="%m/%d/%Y %H:%M", errors="raise").dt.floor("30min")
    grouped = pd.DataFrame({"capture": minutes, "tp": (predicted == 1) & (actual == 1),
                            "fp": (predicted == 1) & (actual == 0), "tn": (predicted == 0) & (actual == 0),
                            "fn": (predicted == 0) & (actual == 1)}).groupby("capture").sum()
    if grouped.sum().to_dict() != {key: predictions[key] for key in ("tp", "fp", "tn", "fn")}:
        raise RuntimeError("Capture-time bins do not reconcile with the pilot confusion matrix")
    return [{"timestamp": timestamp.isoformat(timespec="minutes"), **counts}
            for timestamp, counts in grouped.to_dict("index").items()]


async def export():
    if not api.CONSISTENCY_OK:
        raise RuntimeError("FINAL_REPAIRED consistency check failed")
    endpoint_aliases = {}

    def endpoint(value):
        return endpoint_aliases.setdefault(value, f"Endpoint {len(endpoint_aliases) + 1:02}") if value else None

    samples = {}
    activity = {}
    incident_cards = []
    hypotheses = {}
    members = {}
    for incident in await api.get_incidents():
        key = incident["incident_id"]
        timeline = next(row for row in api._CACHED["timeline"]["timelines"] if row["incident_id"] == key)
        events = timeline["events"]
        members[key] = [row["evidence_id"] for row in events[:24]]
        activity[key] = [{"timestamp": timestamp, "count": count} for timestamp, count in
                         Counter(row["timestamp"] for row in events).items()]
        incident_cards.append({
            **pick(incident, "incident_id event_count first_timestamp last_timestamp duration_seconds evaluation_status"),
            "attacker_ip": endpoint(incident.get("attacker_ip")),
            "victim_ip": endpoint(incident.get("victim_ip")),
        })
        hypothesis = await api.get_rca(key)
        hypotheses[key] = {
            **pick(hypothesis, "incident_id initial_event_evidence_id inferred_attack_vector vector_inference_reason "
                               "confidence confidence_level uncertainty ground_truth_incident_class ground_truth_label_distribution"),
            "affected_asset": endpoint(hypothesis.get("affected_asset")) if hypothesis.get("affected_asset") != "UNKNOWN" else "UNKNOWN",
            "support_count": len(hypothesis["supporting_evidence_ids"]),
        }
        for row in events[:24]:
            samples[row["evidence_id"]] = key

    xai = api._CACHED["xai"]
    local = {}
    evidence = []
    with closing(sqlite3.connect(f"{api.EVIDENCE_DB.as_uri()}?mode=ro", uri=True)) as conn:
        conn.row_factory = sqlite3.Row
        for name, representative in xai["incident_representatives"].items():
            row = conn.execute("SELECT evidence_id FROM evidence WHERE source_row_id = ?",
                               (representative["sample_index"],)).fetchone()
            if row:
                evidence_id = row["evidence_id"]
                samples[evidence_id] = api.EVIDENCE_EVENTS[evidence_id][0]
                local[evidence_id] = {**representative, "representative": name}
        for evidence_id, incident_id in sorted(samples.items()):
            row = dict(conn.execute("SELECT * FROM evidence WHERE evidence_id = ?", (evidence_id,)).fetchone())
            previous = conn.execute("SELECT evidence_id FROM evidence WHERE evidence_hash = ? ORDER BY evidence_id LIMIT 1",
                                    (row["previous_evidence_hash"],)).fetchone()
            evidence.append({
                **pick(row, "evidence_id source_dataset source_row_id timestamp destination_port protocol "
                            "predicted_class confidence model_version detection_reference evidence_hash previous_evidence_hash"),
                "incident_id": incident_id,
                "source_ip": endpoint(row["source_ip"]),
                "destination_ip": endpoint(row["destination_ip"]),
                "observed_label": row["detected_attack"],
                "previous_evidence_id": previous["evidence_id"] if previous and previous["evidence_id"] in samples else None,
            })

    by_id = {row["evidence_id"]: row for row in evidence}
    timelines = {key: [by_id[evidence_id] for evidence_id in ids] for key, ids in members.items()}
    runs = [
        {"model": run["model"], "seed": run["seed"], "threshold": run["development"]["best_threshold"],
         "epoch": run["development"]["best_epoch"],
         "val": pick(run["final"]["val"], "precision recall f1 mcc fpr roc_auc pr_auc tp fp tn fn"),
         "test": pick(run["final"]["test"], "precision recall f1 mcc fpr roc_auc pr_auc tp fp tn fn")}
        for run in read("experiments/logs/model_phase_results.json")
    ]
    snapshot = {
        "summary": await api.get_summary(), "detection": await api.get_detection(),
        "provenance": await api.get_provenance(), "incidents": incident_cards,
        "evidence": evidence, "timelines": timelines, "activity": activity, "hypotheses": hypotheses,
        "xai": {"global": await api.get_xai_global(), "ddos": xai["ddos"], "benign_fp": xai["benign_fp"],
                "metadata": pick(xai["metadata"], "seed explainer background_samples background_seed"), "local": local},
        "models": runs, "dataset": dataset_summary(), "detection_trend": detection_trend(),
    }
    output = ROOT / "web/frontend/public/research/snapshot.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(snapshot, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Exported {len(evidence)} evidence records, {len(runs)} model runs and {len(incident_cards)} incidents.")


if __name__ == "__main__":
    asyncio.run(export())
