#!/usr/bin/env python3
"""Read-only QuizFlow document checks. This is not OpenSpec CLI or product testing.
Default accepts work progress, added capabilities, and archived changes.
"""
from pathlib import Path
from datetime import datetime
from urllib.parse import urlparse
import argparse, csv, hashlib, json, re, sys

ROOT = Path(__file__).resolve().parents[1]
STATUSES = {'NOT_RUN', 'PASS', 'FAIL', 'BLOCKED'}
checks = []
def check(name, ok, detail=''):
    checks.append(bool(ok))
    print(('PASS' if ok else 'FAIL') + ': ' + name + (' | ' + detail if detail else ''))
def read(path):
    p = path if isinstance(path, Path) else ROOT / path
    if not p.is_file():
        raise ValueError(f'Missing document: {p.relative_to(ROOT)}')
    return p.read_text(encoding='utf-8')
def safe_file(base, target):
    p = (base / target).resolve()
    return p if (p == ROOT or ROOT in p.parents) and p.is_file() else None
def changes():
    home = ROOT / 'openspec/changes'
    active = sorted(p for p in home.iterdir() if p.is_dir() and p.name != 'archive' and (p/'proposal.md').is_file())
    archived = sorted(p for p in (home/'archive').glob('*') if p.is_dir() and (p/'proposal.md').is_file())
    return active, archived

def locate_change(name=None):
    active, archived = changes()
    if name:
        # Names only: do not treat user input as an arbitrary filesystem path.
        if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9._-]*', name):
            raise ValueError('Use a change name, not a path.')
        hits = [p for p in active + archived if p.name == name]
        if not hits:
            hits = [p for p in archived if p.name.endswith('-'+name)]
    else:
        hits = active if active else archived
    if len(hits) != 1:
        names = ', '.join(p.name for p in active + archived) or '(none)'
        raise ValueError('Select one change with --change NAME. Available: ' + names)
    return hits[0]

def task_rows(path):
    # Match OpenSpec's checkbox semantics: only x/X (with optional spaces) is done.
    return [(m.group(2), m.group(1).strip().lower() == 'x') for m in re.finditer(r'^- \[([^\]]*)\]\s+(\d+\.\d+)\b', read(path), re.M)]

def proposal_capabilities(proposal):
    paths = set()
    for section in re.finditer(r'^### (?:New|Modified) Capabilities\s*\n(.*?)(?=^###? |\Z)', proposal, re.M | re.S):
        paths.update(re.findall(r'^-\s+`([a-z0-9][a-z0-9/-]*)`\s*:', section.group(1), re.M))
    return paths

def approval_record(limits):
    if 'APPROVED' not in limits:
        return False
    for line in limits.splitlines():
        if not line.startswith('|'):
            continue
        cells = [x.strip() for x in line.strip('|').split('|')]
        if len(cells) != 5 or any(not x for x in cells):
            continue
        if any(re.search(r'未指派|未確認|待核|未核|草案|^-+$', x) for x in cells[:4]):
            continue
        try:
            stamp = datetime.fromisoformat(cells[3].replace('Z', '+00:00'))
            if stamp.tzinfo is None:
                continue
        except ValueError:
            continue
        for link in re.findall(r'\[[^\]]+\]\(([^)]+)\)', cells[4]):
            u = urlparse(link)
            if u.scheme == 'https' and u.netloc:
                return True
            if not u.scheme and safe_file(ROOT/'common', link.split('#')[0]):
                return True
    return False

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--initial', action='store_true', help='Check the original unimplemented snapshot only; not for ordinary development.')
    parser.add_argument('--peer', type=Path, help='Other repo root for byte-identical common/ snapshot comparison.')
    parser.add_argument('--change', help='Active name or archived name; auto-select only when unambiguous.')
    args = parser.parse_args()
    manifest = json.loads(read('docs/verification/BASELINE-MANIFEST.json'))
    frd = read('common/CURRENT-FRD.md')
    frids = re.findall(r'^- (FR-M\d{2}-\d{2})', frd, re.M)
    qf = set(re.findall(r'QF-(?:M\d{2}-\d{2}|S\d{2}|DEL\d{2})', read('common/ACCEPTANCE.md')))
    counts = manifest['counts']
    check('FR declarations match the versioned baseline count', len(frids) == len(set(frids)) == counts['functional_requirements'])
    check('shared acceptance IDs cover every FR', len(qf) == counts['common_acceptance_cases'] and {'QF-'+x[3:] for x in frids} <= qf)
    decs = set(re.findall(r'\| (DEC-\d{3}) \|', read('common/DECISIONS.md')))
    check('confirmed DEC IDs match baseline', decs == {f'DEC-{n:03}' for n in range(1, counts['decisions']+1)})
    files = manifest['common_files']
    check('common file identities match manifest', set(files) == {str(p.relative_to(ROOT)) for p in (ROOT/'common').glob('*.md')} and all(safe_file(ROOT, path) and hashlib.sha256((ROOT/path).read_bytes()).hexdigest() == sha for path, sha in files.items()))
    if args.peer:
        peer = args.peer.resolve()
        check('peer common files are byte-identical', peer.is_dir() and {p.name for p in (peer/'common').glob('*.md')} == {Path(k).name for k in files} and all((peer/k).is_file() and (peer/k).read_bytes() == (ROOT/k).read_bytes() for k in files))
    selected = locate_change(args.change)
    print('INFO: selected change: ' + str(selected.relative_to(ROOT)))
    check('proposal, design and tasks exist', all((selected/p).is_file() for p in ['proposal.md', 'design.md', 'tasks.md']))
    proposal = read(selected/'proposal.md')
    declared = proposal_capabilities(proposal)
    specs = {str(p.parent.relative_to(selected/'specs')): p for p in (selected/'specs').rglob('spec.md')}
    meta = read(selected/'.openspec.yaml') if (selected/'.openspec.yaml').exists() else ''
    skipped = bool(re.search(r'^skip_specs:\s*true\s*$', meta, re.M))
    check('capabilities come from proposal, not a fixed count', set(specs) == declared and (bool(declared) or skipped), f'{len(specs)} capabilities')
    bad = []
    for capability, path in specs.items():
        text = read(path)
        sections = list(re.finditer(r'^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements\s*\n(.*?)(?=^## |\Z)', text, re.M | re.S))
        if not sections:
            bad.append(capability)
        for section in sections:
            operation, body = section.groups()
            if operation == 'RENAMED':
                if 'FROM:' not in body or 'TO:' not in body:
                    bad.append(capability)
                continue
            blocks = re.split(r'^### Requirement:', body, flags=re.M)[1:]
            if not blocks:
                bad.append(capability)
            for block in blocks:
                if operation == 'REMOVED':
                    if 'Reason' not in block or 'Migration' not in block:
                        bad.append(capability)
                    continue
                scenarios = re.split(r'^#### Scenario:', block, flags=re.M)[1:]
                if not scenarios or any(not re.search(r'\b(?:WHEN|GIVEN)\b', s) or not re.search(r'\bTHEN\b', s) for s in scenarios):
                    bad.append(capability)
    check('behavior requirements have executable scenario structure', not bad, ', '.join(sorted(set(bad))))
    selected_tasks = task_rows(selected/'tasks.md')
    ids = [x[0] for x in selected_tasks]
    check('selected task IDs are unique and checkboxes permit progress', bool(ids) and len(ids) == len(set(ids)))
    with (ROOT/'docs/traceability.csv').open(encoding='utf-8', newline='') as f:
        trace = list(csv.DictReader(f))
    check('one trace row per current FR', len(trace) == len(frids) and {r['FR'] for r in trace} == set(frids))
    trace_errors = []
    owners = {}
    for row in trace:
        owner_name = row['change']
        if owner_name not in owners:
            owners[owner_name] = locate_change(owner_name)
        owner = owners[owner_name]
        main_spec = ROOT/'openspec/specs'/row['capability']/'spec.md'
        target = main_spec if main_spec.exists() else owner/'specs'/row['capability']/'spec.md'
        owner_tasks = {x[0] for x in task_rows(owner/'tasks.md')}
        if not target.is_file() or row['FR'] not in read(target) or row['task'] not in owner_tasks or row['acceptance_test'] not in qf or 'US-' not in row['source']:
            trace_errors.append(row['FR'])
    check('FR/story/spec/test/task trace resolves before and after Archive', not trace_errors, ', '.join(trace_errors))
    original = locate_change(manifest['initial_change'])
    original_tasks = task_rows(original/'tasks.md')
    check('original task IDs retained; additions allowed', set(manifest['initial_tasks']) <= {x[0] for x in original_tasks})
    with (ROOT/'docs/evidence/test-results.csv').open(encoding='utf-8', newline='') as f:
        ledger = list(csv.DictReader(f))
    ledger_ids = [r['test_id'] for r in ledger]
    check('ledger retains shared and risk cases without duplicate IDs', len(ledger_ids) >= counts['planned_test_cases'] and len(set(ledger_ids)) == len(ledger_ids) and qf <= set(ledger_ids) and {f'QF-H{n:02}' for n in range(1,21)} <= set(ledger_ids) and {f'QF-P1-URL{n:02}' for n in range(1,4)} <= set(ledger_ids))
    check('product status vocabulary is valid', all(r['status'] in STATUSES for r in ledger))
    invalid = []
    for row in ledger:
        if row['status'] in {'PASS','FAIL'} and not all(row[k].strip() for k in ['repo_commit','executed_at_timezone','executor','actual','evidence_link']):
            invalid.append(row['test_id'])
        if row['status'] == 'BLOCKED' and not (row['issue'].strip() or row['actual'].strip()):
            invalid.append(row['test_id'])
    check('executed or blocked cases include evidence fields', not invalid, ', '.join(invalid))
    limits = read('common/SHARED-LIMITS.md')
    match = re.search(r'^- 共同限制：(PROPOSED|APPROVED)(?:[，。\s]|$)', read('docs/STATUS.md'), re.M)
    status = match.group(1) if match else None
    check('shared limits have a supported state', status in {'PROPOSED','APPROVED'})
    check('approved limits have joint-review evidence metadata', status != 'APPROVED' or approval_record(limits), 'format check only; humans verify authenticity')
    broken = []
    for path in ROOT.rglob('*.md'):
        if any(x in path.parts for x in ['.git','history']):
            continue
        for target in re.findall(r'\[[^\]]*\]\(([^)]+)\)', read(path)):
            if re.match(r'^(https?://|mailto:|#)', target):
                continue
            if not (path.parent/target.split('#')[0]).exists():
                broken.append(f'{path.relative_to(ROOT)} -> {target}')
    check('current local Markdown links resolve', not broken, '; '.join(broken))
    if args.initial:
        check('initial change is active and has original task set', original.parent == ROOT/'openspec/changes' and {x[0] for x in original_tasks} == set(manifest['initial_tasks']))
        check('initial snapshot tasks are all unfinished', not any(done for _, done in original_tasks))
        check('initial product tests are all NOT_RUN', all(r['status'] == 'NOT_RUN' for r in ledger))
        check('initial shared limits remain proposed', status == 'PROPOSED' and '尚待兩組' in limits)
    print('NOTE: No official OpenSpec CLI, Apply, Sync, Archive, product, DB, workbook, browser or manual acceptance was executed by this script.')
    print(f'SUMMARY: {sum(checks)}/{len(checks)} document checks passed.')
    return 0 if all(checks) else 1

if __name__ == '__main__':
    try:
        sys.exit(main())
    except (ValueError, OSError, KeyError, json.JSONDecodeError) as error:
        print('FAIL: document validation cannot continue | ' + str(error))
        sys.exit(1)
