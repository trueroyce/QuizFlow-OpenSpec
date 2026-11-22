import tempfile
import unittest
from pathlib import Path
from tools.validate_documents import current_markdown

class DocumentScopeTests(unittest.TestCase):
    def test_dependencies_are_skipped_but_authored_and_archived_specs_remain(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            authored = ['README.md', 'docs/STATUS.md', '.agents/skills/sample/SKILL.md',
                        'openspec/changes/archive/2026-01-01-sample/specs/demo/spec.md']
            generated = ['node_modules/vendor/README.md', 'nested/node_modules/vendor/README.md',
                         'dist/README.md', '.venv/README.md', '.git/README.md', 'docs/history/OLD.md']
            for name in authored + generated:
                path = root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_text('[broken](missing.md)')
            found = {path.relative_to(root).as_posix() for path in current_markdown(root)}
            self.assertEqual(found, set(authored))

if __name__ == '__main__':
    unittest.main()
