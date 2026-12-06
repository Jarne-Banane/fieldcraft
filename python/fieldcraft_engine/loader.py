"""Data loader for Fieldcraft machine-readable JSON code & engineering tables."""
import json
from functools import lru_cache
from pathlib import Path

DATA_ROOT = Path(__file__).resolve().parents[2] / "data"

@lru_cache(maxsize=16)
def load_dataset(rel_path: str) -> dict:
    """Load a JSON dataset relative to the Fieldcraft data/ directory."""
    full_path = DATA_ROOT / rel_path
    if not full_path.exists():
        raise FileNotFoundError(f"Fieldcraft dataset not found: {full_path}")
    return json.loads(full_path.read_text(encoding="utf-8"))
