"""Command-line runner for Fieldcraft project validation."""
import json
import sys
from pathlib import Path
from .proof_runner import validate_project


def main():
    if len(sys.argv) < 2:
        print("Usage: python3 -m fieldcraft_engine.cli <project.json> [out_proof.json]")
        sys.exit(1)
    proj = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    proof = validate_project(proj)
    out_str = json.dumps(proof, indent=2)
    if len(sys.argv) >= 3:
        Path(sys.argv[2]).write_text(out_str, encoding="utf-8")
        print(f"Wrote proof ({proof['overall_status']}) to {sys.argv[2]}")
    else:
        print(out_str)


if __name__ == "__main__":
    main()
