"""Build the local search release behind /demo/osh-precedents/ (app/precedents.py).

    .venv/bin/python scripts/build_precedents_search.py <local_asset> <out>

Copies the tables the screen reads: the section edition of the 169 judgments, the 1.0.0
package's cards, holdings, sentences and chunk vectors, the article texts, and the controlled
vocabulary. Prints the digest to pin in app/precedents.py. Nothing is recomputed.
"""

import csv
import hashlib
import io
import shutil
import sys
import zipfile
from pathlib import Path

PACKAGE = "osh-precedents-upload/osh-precedents-1.0.0-full.zip"
SECTIONED = "sectioned-v2"
VOCAB = "kosha-guide-search-2.0.0/data/runtime/storage/통제어휘.db"
# The free-text sentencing reason is left out: it is not shown and can carry a judge's name.
SENTENCE = ["case_number", "defendant", "defendant_type", "charges", "sentence_text"]


def main(assets: Path, out: Path):
    if out.exists():
        raise SystemExit(f"{out} already exists")
    out.mkdir(parents=True)
    for name in ("cases", "sections", "chunks", "case_article_links", "case_case_links"):
        shutil.copyfile(assets / SECTIONED / f"osh-precedents/{name}.csv", out / f"{name}.csv")
    shutil.copyfile(assets / SECTIONED / "common/articles.csv", out / "articles.csv")
    shutil.copyfile(
        assets / SECTIONED / "kosha-guide-940/article_bridge.csv", out / "article_bridge.csv"
    )
    shutil.copyfile(assets / VOCAB, out / "vocab.db")
    with zipfile.ZipFile(assets / PACKAGE) as z:
        for source, target in {
            "data/incident_cards.csv": "incident_cards.csv",
            "data/judgment_units.csv": "judgment_units.csv",
            "indexes/doc_vectors.f32.npy": "doc_vectors.f32.npy",
            "indexes/doc_vector_index.csv": "doc_vector_index.csv",
        }.items():
            (out / target).write_bytes(z.read(f"osh-precedents/{source}"))
        text = z.read("osh-precedents/data/sentence_units.csv").decode("utf-8-sig")
    with open(out / "sentence_units.csv", "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, SENTENCE, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(csv.DictReader(io.StringIO(text, newline="")))
    lines = [f"{p.name}\t{hashlib.sha256(p.read_bytes()).hexdigest()}" for p in out.iterdir()]
    print(hashlib.sha256("\n".join(sorted(lines)).encode()).hexdigest())


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
