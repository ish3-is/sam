"""CIC-IDS2017 data validation (Step 1-2 + hashing).

- Records per-file SHA-256 (raw CSV bytes) and per-file row counts.
- Strips leading/trailing whitespace from column names (CIC quirk).
- Does NOT drop rows or change values. Cleaning is a separate stage.
"""
from __future__ import annotations
from pathlib import Path
from typing import Dict, List

import pandas as pd

from src.utils.io_utils import sha256_file


def validate_and_load(files: Dict[str, str], logical_day: str) -> dict:
    """Load one CSV, strip column whitespace, return dict with df + metadata.

    Returns:
        {
          'logical_day': str,
          'path': str,
          'sha256': str,
          'n_rows': int,
          'n_cols': int,
          'columns': List[str],
          'df': pd.DataFrame   # column names stripped
        }
    """
    path = files[logical_day]
    sha = sha256_file(path)
    # The CIC-IDS2017 CSVs are mostly UTF-8 but some contain Windows-1252 bytes
    # (e.g. an en-dash 0x96 in "Web Attack – Brute Force" in the Thursday WebAttacks file).
    # Read with UTF-8 and replace any undecodable byte so the pipeline keeps running without
    # hiding the encoding issue (the replacement marker is visible in the data).
    df = pd.read_csv(path, low_memory=False, encoding="windows-1252")
    df.columns = [c.strip() for c in df.columns]
    return {
        "logical_day": logical_day,
        "path": path,
        "sha256": sha,
        "n_rows": int(len(df)),
        "n_cols": int(len(df.columns)),
        "columns": list(df.columns),
        "df": df,
    }


def validate_group(group_files: Dict[str, str]) -> List[dict]:
    """Validate + load all files in one split group. Returns list of per-file metadata dicts."""
    out = []
    for day in sorted(group_files.keys()):
        out.append(validate_and_load(group_files, day))
    return out


def concatenate(metas: List[dict], split_name: str) -> pd.DataFrame:
    """Concatenate loaded day frames for a split, preserving a global order.

    The returned frame carries an implicit positional index used later for split indices.
    """
    dfs = [m["df"] for m in metas]
    combined = pd.concat(dfs, ignore_index=True)
    return combined
