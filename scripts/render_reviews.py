"""Generate a six-view contact sheet plus a numeric report per published model."""
from pathlib import Path
import subprocess
import sys
import json

root=Path(__file__).resolve().parents[1]
target=Path(sys.argv[1] if len(sys.argv)>1 else 'qa_artifacts')
expected=json.loads((root/'public/model-review.json').read_text())
for file in sorted((root/'public').glob('*/*/model.glb')):
    slug=file.parent.name
    folder=target/slug
    result=subprocess.run([sys.executable,str(root/'qa_gate.py'),str(file),'--out-dir',str(folder)])
    report=json.loads((folder/'qa_report.json').read_text())
    if result.returncode != int(not report['overall_pass']) or report['checks']!=expected[slug]['checks'] or not (folder/'model_contact_sheet.png').exists():
        sys.exit(f"Review output mismatch for {slug}")
