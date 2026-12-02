#!/usr/bin/env python3
"""Keep vendor permissions and prevent Windows copy metadata entering firmware."""
from pathlib import Path
import json,sys,stat
root=Path(sys.argv[2]);snapshot=Path(sys.argv[3])
if sys.argv[1]=='snapshot':
 snapshot.write_text(json.dumps({str(p.relative_to(root)):stat.S_IMODE(p.stat().st_mode) for p in root.rglob('*') if not p.is_symlink()}))
else:
 modes=json.loads(snapshot.read_text())
 for p in root.rglob('*'):
  if p.is_symlink():continue
  rel=str(p.relative_to(root))
  if rel in modes:p.chmod(modes[rel] if p.is_dir() else modes[rel]&~0o022)
  elif p.is_dir():p.chmod(0o755)
  else:p.chmod(stat.S_IMODE(p.stat().st_mode)&~0o022)
