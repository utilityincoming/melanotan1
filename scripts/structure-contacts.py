"""Run with a directory containing the six RCSB <ID>.pdb files. Writes JSON to stdout."""
import json
import math
import sys
from pathlib import Path

chains = {'7F4D': 'M', '7F4F': 'F', '7F53': 'L', '7F54': 'L', '7PIV': 'P', '8INR': 'L'}


def contacts(pdb, chain):
    receptor = []
    peptide = {4: [], 7: []}
    with (Path(sys.argv[1]) / (pdb + '.pdb')).open() as source:
        for line in source:
            if line.startswith('ENDMDL'):
                break
            if not line.startswith(('ATOM  ', 'HETATM')) or line[16] not in ' A':
                continue
            if line[76:78].strip() in ('H', 'D') or float(line[54:60]) <= 0:
                continue
            number = int(line[22:26])
            name = line[17:20].strip()
            point = tuple(float(line[i:i+8]) for i in (30, 38, 46))
            if line[21] == 'R' and line.startswith('ATOM  '):
                receptor.append((name.title() + line[22:27].strip(), point))
            if line[21] == chain and number in peptide and name in ('MET', 'NLE', 'PHE', 'DPN'):
                peptide[number].append(point)
    if not receptor or not all(peptide.values()):
        raise ValueError('Missing chain or residue in ' + pdb)
    result = {}
    for position, atoms in peptide.items():
        nearest = {}
        for label, point in receptor:
            distance = min(math.dist(atom, point) for atom in atoms)
            if distance <= 4:
                nearest[label] = min(nearest.get(label, 4), distance)
        result[position] = [key for key in sorted(nearest, key=nearest.get)]
    return result


print(json.dumps({pdb: contacts(pdb, chain) for pdb, chain in chains.items()}, indent=2))
