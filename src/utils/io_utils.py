"""Shared IO / hashing utilities for the data phase.

Implements only: file hashing (SHA-256), directory creation, JSON/YAML logging.
No model code, no dataset download. RESEARCH_RULES compliant (no fabrication).
"""
from __future__ import annotations
import hashlib
import json
import os
from pathlib import Path


def sha256_file(path: str) -> str:
    """Return SHA-256 hex digest of a file's bytes. Returns 'MISSING' if absent."""
    p = Path(path)
    if not p.is_file():
        return "MISSING"
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def ensure_dir(path: str) -> str:
    os.makedirs(path, exist_ok=True)
    return path


def write_json(path: str, obj) -> None:
    ensure_dir(os.path.dirname(path))
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=2, default=str)


def write_text(path: str, text: str) -> None:
    ensure_dir(os.path.dirname(path))
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
