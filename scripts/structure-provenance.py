"""Generate atlas provenance from local RCSB <ID>.pdb files, without network access.
Run python3 scripts/structure-provenance.py DIRECTORY > src/data/structure-provenance.json
"""
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
import sys

chains = {'7F4D': 'M', '7F4F': 'F', '7F53': 'L', '7F54': 'L', '7PIV': 'P', '8INR': 'L'}


def inspect(path, code, chain):
    raw = path.read_bytes()
    lines = raw.decode('ascii').splitlines()
    if lines[0][62:66] != code or not any(l.startswith('EXPDTA    ELECTRON MICROSCOPY') for l in lines):
        raise ValueError(code)
    revision = next(l[13:22] for l in lines if l.startswith('REVDAT'))
    resolution = next(l.split()[3] for l in lines if l.startswith('REMARK   2 RESOLUTION.'))
    residues = {}
    alternatives = set()
    partial = set()
    for line in lines:
        if line.startswith('ENDMDL'):
            break
        if line.startswith('REMARK 470') and line[19:20] == chain and line[20:24].strip().isdigit():
            partial.add(int(line[20:24]))
        if not line.startswith(('ATOM  ', 'HETATM')) or line[21] != chain:
            continue
        n = int(line[22:26])
        if not 1 <= n <= 13 or float(line[54:60]) <= 0:
            continue
        if line[16] != ' ':
            alternatives.add(n)
        if line[16] in ' A' and line[12:16].strip() == 'CA':
            residues[n] = line[17:20]
    return dict(chain=chain, resolution=resolution,
                revision=datetime.strptime(revision, '%d-%b-%y').date().isoformat(),
                alphaCarbons=dict(sorted(residues.items())), partial=sorted(partial),
                alternate=sorted(alternatives), sha256=sha256(raw).hexdigest())


print(json.dumps({code: inspect(Path(sys.argv[1]) / (code + '.pdb'), code, chain)
                  for code, chain in chains.items()}, indent=2))
