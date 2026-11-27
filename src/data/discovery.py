"""CIC-IDS2017 day-file discovery.

Maps the temporal/day-wise split groups (research/final_data_split_strategy.md) to actual CSV files.
The official CIC-IDS2017 files are named like 'Monday-WorkingHours.pcap_ISCX.csv' and have a leading space in
column headers. We match by day tokens so we do not depend on the exact prefix/suffix.

No file is downloaded. If files are absent, discovery returns an empty mapping (caller halts honestly).
"""
from __future__ import annotations
from pathlib import Path
from typing import Dict, List

# Each split group -> list of filename tokens (all must be present, lowercased, in the filename)
SPLIT_GROUPS: Dict[str, List[str]] = {
    "train": [
        ["monday"],
        ["tuesday"],
        ["wednesday"],
        ["thursday", "morning", "webattack"],
    ],
    "val": [
        ["thursday", "afternoon", "infilt"],
        ["friday", "morning"],
    ],
    "test": [
        ["friday", "afternoon", "portscan"],
        ["friday", "afternoon", "ddos"],
    ],
}

# Logical day labels used in logs / split index metadata
DAY_LABELS = {
    "monday": "Monday",
    "tuesday": "Tuesday",
    "wednesday": "Wednesday",
    "thursday_morning": "Thursday-Morning-WebAttacks",
    "thursday_afternoon": "Thursday-Afternoon-Infiltration",
    "friday_morning": "Friday-Morning",
    "friday_afternoon_portscan": "Friday-Afternoon-PortScan",
    "friday_afternoon_ddos": "Friday-Afternoon-DDoS",
}


def _tokens_match(name: str, tokens: List[str]) -> bool:
    low = name.lower()
    return all(t in low for t in tokens)


def discover_day_files(raw_dir: str) -> Dict[str, Dict[str, str]]:
    """Return {split: {logical_day: filepath}} for files found.

    Files are matched case-insensitively by token groups. Missing files are simply absent
    (not invented).
    """
    raw = Path(raw_dir)
    csvs = [p for p in raw.rglob("*.csv")] if raw.is_dir() else []
    found: Dict[str, Dict[str, str]] = {s: {} for s in SPLIT_GROUPS}

    # Build a pool per split-group signature
    def find(tokens: List[str]) -> str | None:
        for p in csvs:
            if _tokens_match(p.name, tokens):
                return str(p)
        return None

    # Map each logical day to its token group
    logical_map = {
        "monday": ["monday"],
        "tuesday": ["tuesday"],
        "wednesday": ["wednesday"],
        "thursday_morning": ["thursday", "morning", "webattack"],
        "thursday_afternoon": ["thursday", "afternoon", "infilt"],
        "friday_morning": ["friday", "morning"],
        "friday_afternoon_portscan": ["friday", "afternoon", "portscan"],
        "friday_afternoon_ddos": ["friday", "afternoon", "ddos"],
    }
    # Assign each logical day to its split
    split_of = {
        "monday": "train", "tuesday": "train", "wednesday": "train", "thursday_morning": "train",
        "thursday_afternoon": "val", "friday_morning": "val",
        "friday_afternoon_portscan": "test", "friday_afternoon_ddos": "test",
    }
    for logical, tokens in logical_map.items():
        path = find(tokens)
        if path:
            found[split_of[logical]][logical] = path
    return found


def all_expected_present(found: Dict[str, Dict[str, str]]) -> bool:
    return all(len(found[s]) == len(SPLIT_GROUPS[s]) for s in SPLIT_GROUPS)
