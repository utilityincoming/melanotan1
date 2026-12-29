"""Run python3 scripts/calcium.py PDB_DIRECTORY > src/data/calcium.json from the repository root."""
import hashlib
import json
import math
from pathlib import Path
import sys


def xyz(line):
    return tuple(float(line[i:i+8]) for i in (30, 38, 46))


def measure(code, record):
    raw = (Path(sys.argv[1]) / (code + '.pdb')).read_bytes()
    if hashlib.sha256(raw).hexdigest() != record['sha256']:
        raise ValueError('Review changed PDB file: ' + code)
    atoms = [line for line in raw.decode('ascii').split('ENDMDL')[0].splitlines()
             if line.startswith(('ATOM  ', 'HETATM')) and line[16] in ' A'
             and float(line[54:60]) > 0]
    # Element and component identify calcium, unlike a protein CA atom name.
    ion, = [a for a in atoms if a.startswith('HETATM') and a[76:78] == 'CA'
            and a[17:20].strip() == 'CA']
    groups = {'R': [], record['chain']: []}
    for a in atoms:
        if a[21] not in groups or a[76:78].strip() != 'O':
            continue
        distance = math.dist(xyz(ion), xyz(a))
        if distance <= 3.5:
            residue = 'D-Phe' if a[17:20] == 'DPN' else a[17:20].title()
            label = residue + a[22:27].strip() + ' ' + a[12:16].strip()
            groups[a[21]].append([label, round(distance, 2)])
    return dict(ion=ion[21] + ion[22:27].strip(), receptor=groups['R'],
                peptide=groups[record['chain']], sha256=record['sha256'])


records = json.loads(Path('src/data/structure-provenance.json').read_text())
print(json.dumps({k: measure(k, r) for k, r in records.items()}, indent=2))
