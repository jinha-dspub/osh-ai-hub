"""Make a sems-air release serve under the shared /demo gateway instead of a host root.

The sems-air app (2026-12-15.1) serves its screen at /demo/sems-air/ already, but its browser
code calls /api/... and the stack-type images come from /media/... at the host root. On
osh.ai.kr only /demo/* reaches this server, so this script rewrites those two kinds of URL to
carry the prefix, and drops the local-only "PowerShell에서 scripts\\start.ps1 …" hint from the
session-required notice (on the server, codes come from the admin), and lets
SEMS_AIR_PUBLIC=1 open the real-data API and images without a session (the owner opened the DEMO
to everyone on 2026-12-21; leave the variable unset to bring the one-time codes back). Route
decorators stay unchanged: the gateway (ai-api/app/sems_air.py) maps
/demo/sems-air/{api,auth,media}/... back to the app's own paths.

Only the app bundle is touched. The data bundle (data/) is never changed, because the app
re-checks it against validation.json at start and refuses to serve it otherwise.

    python ai-api/scripts/patch_sems_air.py local_asset/sems-air/releases/<version>

It is idempotent and refuses to run on a tree it does not recognise.
"""

import re
import sys
from pathlib import Path

PREFIX = "/demo/sems-air"
NOTE = "PATCHED-FOR-OSH-HUB.md"
# Browser bundle: every API call is a template literal starting with `/api/.
API_RULE = (re.compile(r"`/api/"), f"`{PREFIX}/api/")
EXPECTED_API_CALLS = 7
CATALOG_OLD = '"stack_types": c.get("stack_types")}'
CATALOG_NEW = '"stack_types": _hub_stack_types(c.get("stack_types"))}'
HELPER_ANCHOR = '@app.get("/api/catalog")'
# The session-required notice tells local users to run start.ps1; on the server only the
# no-sharing warning stays (the message above it already says to ask the admin for an address).
HINT_OLD = (
    "(0,x.jsxs)(`p`,{children:[`PowerShell에서 `,(0,x.jsx)(`code`,{children:"
    "`scripts\\\\start.ps1 -Mode LocalReviewed`}),`를 실행하면 출력되는 1회용 접속 주소로 "
    "여세요. 다른 사람과 주소를 공유하지 마세요.`]})"
)
AUTH_OLD = """    if MODE == "Synthetic":
        return True
    return _session_ok(request.cookies.get(SESSION_COOKIE))"""
AUTH_NEW = """    if MODE == "Synthetic":
        return True
    if os.environ.get("SEMS_AIR_PUBLIC") == "1":  # PATCHED-FOR-OSH-HUB: DEMO open to everyone
        return True
    return _session_ok(request.cookies.get(SESSION_COOKIE))"""
HINT_NEW = "(0,x.jsx)(`p`,{children:`접속 주소는 다른 사람과 공유하지 마세요.`})"
HELPER = """def _hub_stack_types(s):  # PATCHED-FOR-OSH-HUB: images are served under /demo/sems-air/media/
    if isinstance(s, dict) and str(s.get("media_base", "")).startswith("/media/"):
        return {**s, "media_base": "/demo/sems-air" + s["media_base"]}
    return s


"""


def main(root: Path):
    root = root.resolve()
    app = root / "demo/api/app.py"
    bundles = sorted((root / "demo/web/dist/assets").glob("index-*.js"))
    if not app.is_file() or len(bundles) != 1 or not (root / "data/validation.json").is_file():
        raise SystemExit(
            "not a sems-air release with its data bundle (demo/api/app.py, one "
            "demo/web/dist/assets/index-*.js, data/validation.json)"
        )
    js = bundles[0].read_text(encoding="utf-8")
    if f"`{PREFIX}/api/" in js:
        print(f"{bundles[0].name:<28} already")
    else:
        new, count = API_RULE[0].subn(API_RULE[1], js)
        if count != EXPECTED_API_CALLS:
            raise SystemExit(f"{bundles[0].name}: {count} API calls, expected {EXPECTED_API_CALLS}")
        bundles[0].write_text(new, encoding="utf-8")
        print(f"{bundles[0].name:<28} {count:>3} API call(s)")
    js = bundles[0].read_text(encoding="utf-8")
    if HINT_NEW in js:
        print(f"{'session notice':<28} already")
    elif js.count(HINT_OLD) == 1:
        bundles[0].write_text(js.replace(HINT_OLD, HINT_NEW), encoding="utf-8")
        print(f"{'session notice':<28}   1 PowerShell hint removed")
    else:
        raise SystemExit(f"{bundles[0].name}: session-required notice not as expected")
    text = app.read_text(encoding="utf-8")
    if CATALOG_NEW in text:
        print(f"{'demo/api/app.py':<28} already")
    else:
        if text.count(CATALOG_OLD) != 1 or text.count(HELPER_ANCHOR) != 1:
            raise SystemExit("demo/api/app.py: catalog route not as expected")
        text = text.replace(CATALOG_OLD, CATALOG_NEW).replace(HELPER_ANCHOR, HELPER + HELPER_ANCHOR)
        app.write_text(text, encoding="utf-8")
        print(f"{'demo/api/app.py':<28}   1 media_base prefix")
    text = app.read_text(encoding="utf-8")
    if AUTH_NEW in text:
        print(f"{'public switch':<28} already")
    elif text.count(AUTH_OLD) == 1:
        app.write_text(text.replace(AUTH_OLD, AUTH_NEW), encoding="utf-8")
        print(f"{'public switch':<28}   1 SEMS_AIR_PUBLIC check")
    else:
        raise SystemExit("demo/api/app.py: authorized() not as expected")
    (root / NOTE).write_text(
        "# Patched for osh.ai.kr\n\n"
        "ai-api/scripts/patch_sems_air.py rewrote the browser bundle's /api/ calls and the\n"
        "catalog's stack-type media_base to carry /demo/sems-air, and removed the local PowerShell\n"
        "hint from the session-required notice, and added the SEMS_AIR_PUBLIC switch to authorized().\n"
        "SHA256SUMS still lists the\n"
        "files as delivered, so `sha256sum -c` reports those two files as changed. data/ is\n"
        "untouched.\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(Path(sys.argv[1]))
