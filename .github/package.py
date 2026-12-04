"""Stage only reviewed regular files for GitHub Pages."""
from html.parser import HTMLParser
from pathlib import Path
import shutil
import subprocess
import sys

class PagePolicy(HTMLParser):
    def __init__(self):
        super().__init__()
        self.protected = False

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "meta" and attrs.get("http-equiv", "").lower() == "content-security-policy":
            directives = [part.strip() for part in attrs.get("content", "").split(";")]
            self.protected = "default-src 'none'" in directives and "script-src 'self'" in directives
        if tag == "script" and (not self.protected or not attrs.get("src")):
            sys.exit("Public pages require a script policy before every external script and forbid inline scripts")


root = Path(__file__).resolve().parents[1]
public = set((root / ".github/public-files").read_text().splitlines())
maintenance = {".github/public-files", ".github/package.py", ".github/workflows/pages.yml"}
entries = subprocess.check_output(["git", "ls-files", "--stage", "-z"], cwd=root).split(b"\0")
tracked = set()
for entry in filter(None, entries):
    metadata, name = entry.split(b"\t", 1)
    mode, _, stage = metadata.split()
    if mode not in {b"100644", b"100755"} or stage != b"0":
        sys.exit("Only regular tracked files are allowed")
    tracked.add(name.decode())
if tracked != public | maintenance or public & maintenance:
    sys.exit("Tracked files differ from the reviewed public and maintenance lists")
out = Path(sys.argv[1])
out.mkdir(exist_ok=False)
for name in sorted(public):
    src = root / name
    if src.resolve() != src or not src.is_file():
        sys.exit(f"Invalid public file: {name}")
    if src.suffix == ".html":
        page = PagePolicy()
        page.feed(src.read_text())
        page.close()
        if not page.protected:
            sys.exit(f"Missing content security policy: {name}")
    dest = out / name
    dest.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(src, dest)
