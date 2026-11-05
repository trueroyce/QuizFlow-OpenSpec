#!/usr/bin/env python3
"""Initial-handoff regression only, not a daily-development test gate.
Copies the initial snapshot into temporary synthetic repositories. If Apply,
Archive, ledger progress or joint approval has begun, report SKIP instead.
No official OpenSpec commands or application tests run here.
"""
from pathlib import Path
import csv, hashlib, json, re, shutil, subprocess, sys, tempfile

ROOT = Path(__file__).resolve().parents[1]
results = []

def initial_handoff_reason():
    """Only detect fixture lifecycle changes; never skip ordinary document defects."""
    manifest = json.loads((ROOT/'docs/verification/BASELINE-MANIFEST.json').read_text())
    change = ROOT/'openspec/changes'/manifest['initial_change']
    if not change.is_dir():
        return 'the original change is no longer active (for example, it was archived)'
    task_file = change/'tasks.md'
    if task_file.is_file():
        rows = re.findall(r'^- \[([^\]]*)\]\s+(\d+\.\d+)\b', task_file.read_text(), re.M)
        if any(mark.strip().lower() == 'x' for mark, _ in rows):
            return 'implementation tasks have been completed'
        if any(task_id not in manifest.get('snapshot_tasks', manifest['initial_tasks']) for _, task_id in rows):
            return 'tasks have been added after the initial handoff'
    active = [p for p in (ROOT/'openspec/changes').iterdir() if p.is_dir() and p.name != 'archive' and (p/'proposal.md').is_file()]
    if len(active) > 1:
        return 'additional active changes exist'
    with (ROOT/'docs/evidence/test-results.csv').open(newline='') as f:
        if any(row['status'] != 'NOT_RUN' for row in csv.DictReader(f)):
            return 'the product evidence ledger has progressed'
    if re.search(r'^- 共同限制：APPROVED', (ROOT/'docs/STATUS.md').read_text(), re.M):
        return 'shared limits are no longer the initial proposal'
    return None

reason = initial_handoff_reason()
if reason:
    print('SKIP: initial-handoff regression is not applicable because ' + reason + '.')
    print('No regression tests ran. SKIP is not a PASS. Use tools/validate_documents.py for daily document validation.')
    print('Do not undo real progress to recreate the initial fixture; use the original handoff Git commit in a separate worktree if needed.')
    sys.exit(0)

def invoke(root, label, expected, *args):
    run = subprocess.run([sys.executable, 'tools/validate_documents.py', *args], cwd=root, capture_output=True, text=True)
    ok = run.returncode == expected and 'Traceback' not in run.stdout + run.stderr
    results.append((label, ok, run.returncode))
    print(('PASS' if ok else 'FAIL') + f': {label} (exit {run.returncode}, expected {expected})')
    if not ok:
        print(run.stdout + run.stderr)

def expect_handoff_skip(root, label):
    run = subprocess.run([sys.executable, 'tools/test_document_validation.py'], cwd=root, capture_output=True, text=True)
    ok = run.returncode == 0 and run.stdout.startswith('SKIP:') and 'No regression tests ran.' in run.stdout and 'SUMMARY:' not in run.stdout
    results.append((label, ok, run.returncode))
    print(('PASS' if ok else 'FAIL') + ': ' + label + ' (SKIP is explicitly not PASS)')
    if not ok:
        print(run.stdout + run.stderr)

def fresh(home, name):
    target = home / name
    shutil.copytree(ROOT, target, ignore=shutil.ignore_patterns('.git', '__pycache__', '*.pyc'))
    return target

def tasks(root):
    return root/'openspec/changes/build-quizflow-v1/tasks.md'

def add_capability(change, declared=True):
    spec = change/'specs/synthetic-extra/spec.md'
    spec.parent.mkdir(parents=True)
    spec.write_text('# Synthetic regression fixture\n\n## Purpose\nA temporary capability used only to exercise the document checker.\n\n## ADDED Requirements\n\n### Requirement: Synthetic addition\nThe test system SHALL expose the temporary fixture only during this test.\n\n#### Scenario: Test-only behavior\n- **WHEN** the synthetic test is invoked\n- **THEN** the fixture is observable\n')
    if declared:
        p = change/'proposal.md'; t = p.read_text()
        t = t.replace('### New Capabilities\n', '### New Capabilities\n\n- `synthetic-extra`: Temporary test capability.\n', 1)
        p.write_text(t)

def archive_fixture(root):
    change = root/'openspec/changes/build-quizflow-v1'
    for spec in (change/'specs').rglob('spec.md'):
        out = root/'openspec/specs'/spec.relative_to(change/'specs')
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(spec.read_text().replace('## ADDED Requirements', '## Requirements'))
    p = change/'tasks.md';p.write_text(re.sub(r'^- \[ \]', '- [x]', p.read_text(), flags=re.M))
    archived = root/'openspec/changes/archive/2026-11-05-build-quizflow-v1'
    archived.parent.mkdir(exist_ok=True)
    change.rename(archived)
    return archived

def write_ledger(root, mutate):
    path = root/'docs/evidence/test-results.csv'
    with path.open(newline='') as f: rows = list(csv.DictReader(f))
    mutate(rows[0])
    with path.open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]), lineterminator='\n')
        writer.writeheader();writer.writerows(rows)

def limits_fixture(root, evidence):
    path = root/'docs/STATUS.md'
    path.write_text(path.read_text().replace('- 共同限制：PROPOSED，待兩組核定。', '- 共同限制：APPROVED，僅臨時合成測試資料。'))
    path = root/'common/SHARED-LIMITS.md'
    text = re.sub(r'\*\*狀態：.*?\*\*', '**狀態：APPROVED，僅臨時合成測試資料。**', path.read_text(), count=1)
    if evidence:
        proof = root/'docs/evidence/synthetic-only.md';proof.write_text('Synthetic fixture only, not a real approval.\n')
        text = text.replace('| L-draft-1 | 未指派 | 未指派 | 未確認 | 共同草案，非正式核准 |', '| L-test | Synthetic A | Synthetic B | 2026-11-05T02:00:00+00:00 | [Test fixture](../docs/evidence/synthetic-only.md) |')
    path.write_text(text)
    manifest = root/'docs/verification/BASELINE-MANIFEST.json';m = json.loads(manifest.read_text())
    m['common_files']['common/SHARED-LIMITS.md'] = hashlib.sha256(path.read_bytes()).hexdigest()
    manifest.write_text(json.dumps(m, ensure_ascii=False))

with tempfile.TemporaryDirectory(prefix='quizflow-workflow-regression-') as tmp:
    home = Path(tmp)
    root = fresh(home, 'baseline')
    invoke(root, 'original snapshot default', 0)
    invoke(root, 'original snapshot initial', 0, '--initial')
    p = tasks(root);p.write_text(re.sub(r'^- \[ \]', '- [ X ]', p.read_text(), flags=re.M))
    invoke(root, 'Apply-style completed checkboxes with spaces', 0)
    expect_handoff_skip(root, 'handoff-only suite skips progressed Apply snapshot')
    invoke(root, 'initial mode rejects completed tasks', 1, '--initial')
    p.write_text(p.read_text() + '\n- [ ] 9.1 Synthetic corrective task with verification.\n')
    invoke(root, 'additional unique task allowed', 0)
    p.write_text(p.read_text() + '\n- [ ] 9.1 Duplicate task ID must fail.\n')
    invoke(root, 'duplicate task rejected', 1)
    root = fresh(home, 'added-capability');add_capability(root/'openspec/changes/build-quizflow-v1')
    invoke(root, 'new declared capability, no fixed count', 0)
    root = fresh(home, 'undeclared-capability');add_capability(root/'openspec/changes/build-quizflow-v1', False)
    invoke(root, 'undeclared capability rejected', 1)
    root = fresh(home, 'archived');archive_fixture(root)
    invoke(root, 'Sync/Archive-shaped layout auto-selection', 0)
    expect_handoff_skip(root, 'handoff-only suite skips archived snapshot')
    invoke(root, 'archived change explicit selection', 0, '--change', '2026-11-05-build-quizflow-v1')
    invoke(root, 'initial mode rejects archived completed layout', 1, '--initial')
    new = root/'openspec/changes/synthetic-next-change';new.mkdir()
    (new/'proposal.md').write_text('# Synthetic next change\n### New Capabilities\n\n### Modified Capabilities\n\n無。\n')
    (new/'design.md').write_text('# Synthetic test-only design\n')
    (new/'tasks.md').write_text('# Synthetic next tasks\n- [ ] 1.1 Exercise the test fixture and verify output.\n')
    (new/'.openspec.yaml').write_text('schema: spec-driven\n')
    add_capability(new)
    invoke(root, 'next active change with original FR trace in archive', 0)
    p = new/'tasks.md';saved_tasks = p.read_text()
    p.write_text(saved_tasks+'\n- [ ] 1.2 New change cycle; 依賴：1.2。\n')
    invoke(root, 'selected new change explicit cycle rejected after original Archive', 1)
    p.write_text(saved_tasks)
    other = root/'openspec/changes/synthetic-other-change';shutil.copytree(new, other)
    invoke(root, 'ambiguous active changes request explicit selection', 1)
    invoke(root, 'explicit selection resolves multiple active changes', 0, '--change', 'synthetic-next-change')
    root = fresh(home, 'evidence')
    write_ledger(root, lambda row: row.update(status='PASS'))
    invoke(root, 'PASS without evidence rejected', 1)
    write_ledger(root, lambda row: row.update(repo_commit='synthetic-only', executed_at_timezone='2026-11-05T02:00:00Z', executor='Synthetic test', actual='Synthetic fixture, not product execution', evidence_link='https://example.invalid/synthetic'))
    invoke(root, 'test status may progress with evidence fields', 0)
    root = fresh(home, 'approval-missing');limits_fixture(root, False)
    invoke(root, 'APPROVED without evidence rejected', 1)
    root = fresh(home, 'approval-present');limits_fixture(root, True)
    invoke(root, 'APPROVED with synthetic joint evidence fields', 0)
    invoke(root, 'initial mode retains proposal-only state', 1, '--initial')
    root = fresh(home, 'missing-link');p = root/'README.md';p.write_text(p.read_text()+'\n[Broken fixture link](does-not-exist.md)\n')
    invoke(root, 'broken current local link rejected', 1)
    root = fresh(home, 'missing-original-task');p=tasks(root);p.write_text(re.sub(r'^- \[ \] 1\.1 .*\n', '', p.read_text(), flags=re.M))
    invoke(root, 'original required task cannot silently disappear', 1)

# Additional revision checks are independent temporary copies, not product execution.
with tempfile.TemporaryDirectory(prefix='quizflow-sheets-document-regression-') as tmp:
    home = Path(tmp)
    root = fresh(home, 'missing-gs-ledger')
    path = root/'docs/evidence/test-results.csv'
    with path.open(newline='') as f: rows = list(csv.DictReader(f))
    fields = list(rows[0]);rows = [r for r in rows if r['test_id'] != 'GS-F08']
    with path.open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=fields, lineterminator='\n');writer.writeheader();writer.writerows(rows)
    invoke(root, 'GS-F08 cannot disappear from ledger', 1)
    root = fresh(home, 'p1-spike-dependency');p = tasks(root)
    p.write_text(p.read_text().replace('依賴：3.6、5.1及P0可靠', '依賴：5.1及P0可靠'))
    invoke(root, 'P1 integration cannot drop early spike dependency', 1)
    root = fresh(home, 'spike-prepare-dependency');p = tasks(root)
    p.write_text(p.read_text().replace('依賴：1.4、1.5、3.1、3.2、3.3', '依賴：1.4、3.1、3.2、3.3'))
    invoke(root, 'spike cannot drop preparation dependency', 1)
    root = fresh(home, 'missing-gs-spec')
    p = root/'openspec/changes/build-quizflow-v1/specs/sheets-link-import/spec.md'
    p.write_text(p.read_text().replace('GS-F08', 'TEMP-REMOVED'))
    invoke(root, 'capability retains full product E2E evidence case', 1)

with tempfile.TemporaryDirectory(prefix='quizflow-explicit-dependency-regression-') as tmp:
    home = Path(tmp)
    root = fresh(home, 'sheets-cycle')
    p = tasks(root)
    p.write_text(p.read_text().replace('依賴：1.4、1.5、3.1、3.2、3.3', '依賴：1.4、1.5、3.1、3.2、3.3、7.4'))
    p = root/'docs/verification/BASELINE-MANIFEST.json';m = json.loads(p.read_text())
    m['sheets_task_dependencies']['3.6'].append('7.4');p.write_text(json.dumps(m, ensure_ascii=False))
    invoke(root, 'registered and Markdown cycle 3.6 -> 7.4 -> 3.6 rejected', 1)
    root = fresh(home, 'new-task-self-cycle');p = tasks(root)
    p.write_text(p.read_text() + '\n- [ ] 9.2 Synthetic task; 依賴：9.2。\n')
    invoke(root, 'new task inline self-cycle rejected without manifest registration', 1)
    root = fresh(home, 'new-task-unknown');p = tasks(root)
    p.write_text(p.read_text() + '\n- [ ] 9.2 Synthetic task; 依賴：99.1。\n')
    invoke(root, 'new task unknown explicit dependency rejected', 1)

passed = sum(ok for _, ok, _ in results)
print(f'SUMMARY: {passed}/{len(results)} regression expectations passed.')
print('NOTE: Temporary synthetic layout simulations only; no OpenSpec CLI, product implementation, live approval, Apply, Sync or Archive was performed.')
sys.exit(0 if passed == len(results) else 1)
