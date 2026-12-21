"""Make a SEMS analysis server release (sems-server 1.1.0) serve under the /demo gateway.

The 1.1.0 server (server.mjs, Node standard library only) is written for a dedicated domain root
with per-user logins. On osh.ai.kr it lives at /demo/sems-air/, which the gateway maps to the app's
own root (ai-api/app/sems_air.py), so the screens' relative links (../data/…, ../download/…) work
unchanged. This script:

- lets SEMS_PUBLIC=1 serve every page and file without a login (the owner opened SEMS to everyone
  on 2026-12-21; leave it unset to bring the package's accounts back), and logs downloads under
  "public" when there is no session;
- drops the 로그아웃 form from the three pages, whose absolute /logout would leave /demo/sems-air/;
- makes session.js check and redirect with relative paths instead of /demo/… and /login;
- rewrites the assets.json entries of the files it changed, so `node server.mjs verify` and the
  start-time hash check still pass.

    python ai-api/scripts/patch_sems_air.py local_asset/sems-air/releases/<version>

It is idempotent and refuses to run on a tree it does not recognise.
"""

import hashlib
import json
import sys
from pathlib import Path

NOTE = "PATCHED-FOR-OSH-HUB.md"
SERVER = [
    (
        "const ok=session&&session.until>Date.now()&&session.key===accounts.get(session.id);",
        (
            "const ok=process.env.SEMS_PUBLIC==='1'||(session&&session.until>Date.now()&&"
            "session.key===accounts.get(session.id)); // PATCHED-FOR-OSH-HUB"
        ),
    ),
    (
        "audit('download-response',session.id,item.path)",
        "audit('download-response',session?.id??'public',item.path)",
    ),
]
LOGOUT = (
    '<form action="/logout" method="post" style="display:inline"><button class="osh-button '
    'osh-button--secondary">로그아웃</button></form>'
)
PAGES = ("demo/index.html", "demo/report.html", "demo/downloads.html")
SESSION = [
    ("fetch('/demo/session.js',", "fetch('session.js',"),
    ("location.replace('/login')", "location.replace('../login')"),
]


def replace_all(path: Path, pairs, label: str):
    text = path.read_text(encoding="utf-8")
    changed = False
    for old, new in pairs:
        if new and new in text:
            continue
        if text.count(old) != 1:
            raise SystemExit(f"{path}: expected text not found once: {old[:60]!r}")
        text = text.replace(old, new)
        changed = True
    if changed:
        path.write_text(text, encoding="utf-8")
    print(f"{label:<28} {'patched' if changed else 'already'}")
    return changed


def main(root: Path):
    root = root.resolve()
    for required in (
        "server.mjs",
        "assets.json",
        "content/demo/index.html",
        "content/demo/session.js",
    ):
        if not (root / required).is_file():
            raise SystemExit(f"not a sems-server release: missing {required}")
    replace_all(root / "server.mjs", SERVER, "server.mjs")
    touched = []
    for rel in PAGES:
        path = root / "content" / rel
        text = path.read_text(encoding="utf-8")
        if LOGOUT in text:
            if text.count(LOGOUT) != 1:
                raise SystemExit(f"{rel}: logout form found more than once")
            path.write_text(text.replace(LOGOUT, ""), encoding="utf-8")
            touched.append(rel)
            print(f"{rel:<28} patched")
        elif 'action="/logout"' in text:
            raise SystemExit(f"{rel}: logout form not as expected")
        else:
            print(f"{rel:<28} already")
    if replace_all(root / "content/demo/session.js", SESSION, "demo/session.js"):
        touched.append("demo/session.js")
    manifest_path = root / "assets.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    for entry in manifest:
        if entry["path"] in (*PAGES, "demo/session.js"):
            if entry.get("gz"):
                raise SystemExit(f"{entry['path']}: has a .gz copy; patch it too")
            data = (root / "content" / entry["path"]).read_bytes()
            entry["size"] = len(data)
            entry["sha256"] = hashlib.sha256(data).hexdigest()
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False), encoding="utf-8")
    (root / NOTE).write_text(
        "# Patched for osh.ai.kr\n\n"
        "ai-api/scripts/patch_sems_air.py added the SEMS_PUBLIC switch to server.mjs, removed the\n"
        "로그아웃 form from index/report/downloads.html, made session.js use relative paths, and\n"
        "updated those files' assets.json entries. content/data and content/download are untouched.\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))
