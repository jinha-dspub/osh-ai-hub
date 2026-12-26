"""Build 산업안전 판례 데이터 1.0.1: 1.0.0 without the judges' names left in two tables.

    .venv/bin/python scripts/redact_precedents.py <osh-precedents-1.0.0-full.zip> <out>

The judgment texts were already redacted, but the signature block ("판사 …(재판장) …") survived in
judgment_units.source_excerpt and sentence_units.sentencing_reason. Names are found by comparing
each cell with the redacted judgment, so this file lists none. Any other word that is missing
from the judgment stops the build. Vectors do not cover these columns and stay as they are.
"""

import csv
import hashlib
import io
import json
import re
import sys
import zipfile
from pathlib import Path

OLD, NEW, DATE = "1.0.0", "1.0.1", "2026-12-26"
COLUMNS = {"judgment_units": "source_excerpt", "sentence_units": "sentencing_reason"}
NAME = r"[가-힣]{2,4}(?:\((?:재판장|주심)\))?"
SIGNATURE = re.compile(rf"(대법관|판사)(\s+)({NAME}(?:\s+{NAME})*)")
ROLE = {"대법관": "대법관", "판사": "재판부"}
csv.field_size_limit(10**9)


def read(path: Path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        return reader.fieldnames, list(reader)


def write_like(path: Path, header, rows):
    raw = path.read_bytes()
    out = io.StringIO(newline="")
    writer = csv.DictWriter(out, header, lineterminator="\r\n" if b"\r\n" in raw[:4000] else "\n")
    writer.writeheader()
    writer.writerows(rows)
    bom = b"\xef\xbb\xbf" if raw.startswith(b"\xef\xbb\xbf") else b""
    path.write_bytes(bom + out.getvalue().encode())


def squash(text: str):
    return re.sub(r"\s+", "", text)


def redact(cell: str, judgment: str):
    """Replace signature blocks none of whose names occur in the redacted judgment."""

    def swap(m):
        names = re.findall(r"[가-힣]{2,4}", re.sub(r"\((?:재판장|주심)\)", "", m[3]))
        if any(n in judgment for n in names):
            return m[0]
        return f"{m[1]}{m[2]}[삭제: {ROLE[m[1]]} 이름]"

    return SIGNATURE.sub(swap, cell)


def leftovers(cell: str, judgment: str):
    cell = re.sub(r"\[삭제: [^\]]*\]", " ", cell)
    return [w for w in re.findall(r"[가-힣]{2,}", cell) if w not in judgment]


def digest(path: Path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def replace(path: Path, *pairs):
    text = path.read_text(encoding="utf-8")
    for old, new in pairs:
        if text.count(old) != 1:
            raise SystemExit(f"{path.name}: expected once: {old}")
        text = text.replace(old, new)
    path.write_text(text, encoding="utf-8")


def main(package: Path, out: Path):
    if out.exists():
        raise SystemExit(f"{out} already exists")
    with zipfile.ZipFile(package) as z:
        for info in z.infolist():
            rel = Path(info.filename)
            if info.is_dir():
                continue
            if rel.is_absolute() or ".." in rel.parts or rel.parts[0] != "osh-precedents":
                raise SystemExit(f"unexpected path {rel}")
            target = out.joinpath(*rel.parts[1:])
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(z.read(info))
    judgments = {
        c["case_number"]: squash((out / c["source_path"]).read_text(encoding="utf-8-sig"))
        for c in read(out / "data/cases.csv")[1]
    }
    changed = {}
    for name, column in COLUMNS.items():
        header, rows = read(out / f"data/{name}.csv")
        for row in rows:
            judgment = judgments[row["case_number"]]
            new = redact(row[column], judgment)
            changed[name] = changed.get(name, 0) + (new != row[column])
            row[column] = new
            if left := leftovers(new, judgment):
                raise SystemExit(f"{name} {row['case_number']}: {len(left)} unknown words left")
        write_like(out / f"data/{name}.csv", header, rows)
    print("cells changed", changed)

    note = (
        f"{NEW} / {DATE}: 조문별 판단 표의 source_excerpt {changed['judgment_units']}칸과 선고형 표의 "
        f"sentencing_reason {changed['sentence_units']}칸에 남아 있던 재판부 서명(판사·대법관 이름)을 지웠다. "
        "그 밖의 값, 판결문, 벡터는 1.0.0과 같다."
    )
    (out / f"CHANGES-{NEW}.md").write_text(f"# {NEW} ({DATE})\n\n{note}\n", encoding="utf-8")
    release = f"release/osh-precedents-{NEW}.zip"
    meta = json.loads((out / "dataset.json").read_text(encoding="utf-8"))
    meta["version"] = NEW
    meta["downloads"] = [release if d.startswith("release/") else d for d in meta["downloads"]]
    for key, value in meta.items():
        if (
            isinstance(value, list)
            and value
            and isinstance(value[0], dict)
            and "version" in value[0]
        ):
            value.append(
                {
                    "version": NEW,
                    "date": DATE,
                    **{k: note for k in value[0] if k not in ("version", "date")},
                }
            )
            print("history in", key)
    (out / "dataset.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    replace(
        out / "README.md",
        (f"`osh-precedents` / {OLD} |", f"`osh-precedents` / {NEW} |"),
        (
            f"「산업안전 판례 데이터」 {OLD}, 연세대학교 산업보건연구소, 2026-10-06.",
            f"「산업안전 판례 데이터」 {NEW}, 연세대학교 산업보건연구소, {DATE}.",
        ),
        (f"- {OLD} / 2026-10-06:", f"- {note}\n- {OLD} / 2026-10-06:"),
    )
    old_zip = out / f"release/osh-precedents-{OLD}.zip"
    with (
        zipfile.ZipFile(old_zip) as z,
        zipfile.ZipFile(out / release, "w", zipfile.ZIP_DEFLATED) as new_zip,
    ):
        for info in z.infolist():
            if not info.is_dir():
                rel = info.filename.split("/", 1)[1]
                new_zip.write(out / rel, f"osh-precedents-{NEW}/{rel}")
    old_zip.unlink()

    header, rows = read(out / "files.csv")
    for row in rows:
        if row["file_id"] == "release-zip":
            row["path"] = release
        path = out / row["path"]
        row["bytes"], row["sha256"] = str(path.stat().st_size), digest(path)
    if not any(r["path"] == f"CHANGES-{NEW}.md" for r in rows):
        path = out / f"CHANGES-{NEW}.md"
        rows.append(
            {
                **dict.fromkeys(header, ""),
                "file_id": "doc-changes-1.0.1",
                "path": path.name,
                "kind": "doc",
                "format": "md",
                "bytes": str(path.stat().st_size),
                "sha256": digest(path),
                "access": "public",
                "description": "변경 기록",
            }
        )
    write_like(out / "files.csv", header, rows)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
