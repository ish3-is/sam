"""Cleaning stage (Steps 3-5).

- Replace +/- Inf with NaN.
- Drop rows containing any NaN *in the model-feature / flow columns* (NOT counting the
  target Label as a "feature NaN" here — NaN Label rows are counted and removed separately
  by the feature/target step so they can be reported as "unlabeled rows" explicitly).
- Drop exact duplicate rows (all columns equal) BEFORE split (final_data_split_strategy.md §4).
- Record counts removed. No fabrication: counts come from the data.

IMPORTANT: `Label` NaN is NOT treated as a feature-missing value to drop here. It is kept
through cleaning so the feature stage can count unlabeled rows explicitly and then drop only
those rows from target construction. That keeps the "unlabeled rows removed" count separate
from "NaN/Inf feature rows removed".
"""
from __future__ import annotations

import numpy as np
import pandas as pd


def clean_dataframe(df: pd.DataFrame) -> dict:
    """Clean a concatenated CIC-IDS2017 frame.

    Returns:
        {
          'df': cleaned pd.DataFrame (with Label NaN rows still present),
          'n_before': int,
          'n_nan_inf_removed': int,   # rows dropped for ANY-NaN/Inf in non-Label columns, or Inf in any col
          'n_duplicates_removed': int,
          'n_after': int,             # rows remaining (Label NaN rows still in df)
        }
    """
    n_before = len(df)

    # Identify the Label column (normalized "Label").
    label_col = None
    for c in df.columns:
        if str(c).strip() == "Label":
            label_col = c
            break

    # Work on a copy.
    df = df.copy()

    # 0. Save Label NaN mask BEFORE any replacement, so we can count unlabeled rows
    #    even if Label itself later becomes NaN after inf->NaN (Label should not contain Inf,
    #    but do this robustly).
    if label_col is not None:
        label_nan_before = df[label_col].isna()
    else:
        label_nan_before = pd.Series(False, index=df.index)

    # 1. inf -> NaN (in ALL columns, including Label if it somehow had Inf)
    df = df.replace([np.inf, -np.inf], np.nan)

    # 2. Drop rows where ANY non-Label column is NaN/Inf.
    #    Keep rows that only have NaN in the Label column (those are "unlabeled", counted later).
    if label_col is not None:
        feature_cols = [c for c in df.columns if c != label_col]
        feature_nan_mask = df[feature_cols].isna().any(axis=1)
        drop_mask = feature_nan_mask
    else:
        # No Label column at all -> drop any-NaN rows as usual.
        drop_mask = df.isna().any(axis=1)

    df_no_nan = df.loc[~drop_mask].reset_index(drop=True)
    n_nan_inf_removed = int(n_before - len(df_no_nan))

    # 3. Exact duplicate rows (all columns) — keep first.
    df_dedup = df_no_nan.drop_duplicates(keep="first").reset_index(drop=True)
    n_duplicates_removed = int(len(df_no_nan) - len(df_dedup))

    # Recompute Label NaN count on the cleaned (deduped) frame for reporting.
    if label_col is not None:
        label_nan_after = df_dedup[label_col].isna().sum()
    else:
        label_nan_after = 0

    return {
        "df": df_dedup,
        "n_before": int(n_before),
        "n_nan_inf_removed": n_nan_inf_removed,
        "n_duplicates_removed": n_duplicates_removed,
        "n_after": int(len(df_dedup)),
        "n_label_nan_rows": int(label_nan_after),
    }
