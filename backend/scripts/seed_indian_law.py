#!/usr/bin/env python3
"""
Seed script — ingest the 169Pi Indian Law corpus into SpecterAI's SQLite database.

Dataset source: https://www.kaggle.com/datasets/alpie/indian-law
HuggingFace:   169Pi/indian_law  (Apache 2.0)

Usage (from /backend):
    python scripts/seed_indian_law.py [--limit N] [--reset]

Options:
    --limit N   Only seed the first N records (default: all 47789)
    --reset     Drop and recreate the tables before seeding
"""
import argparse
import json
import sqlite3
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB_PATH = ROOT / "specterai_dev.db"
DATA_PATH = ROOT / "data" / "Alpie-core_core_indian_dataset.json"


def get_category(prompt: str, response: str) -> str:
    text = (prompt + " " + response).lower()
    if any(k in text for k in ["companies act", "company law", "mca", "board of directors", "memorandum"]):
        return "Corporate Law"
    if any(k in text for k in ["sebi", "lodr", "securities", "insider trading", "pit regulations"]):
        return "Securities Law"
    if any(k in text for k in ["rbi", "reserve bank", "banking", "nbfc", "digital lending", "fldg"]):
        return "Banking & RBI"
    if any(k in text for k in ["contract act", "contract law", "offer and acceptance", "consideration"]):
        return "Contract Law"
    if any(k in text for k in ["gst", "goods and services tax", "income tax", "direct tax", "indirect tax"]):
        return "Tax Law"
    if any(k in text for k in ["ibc", "insolvency", "bankruptcy", "nclt", "liquidation"]):
        return "Insolvency & IBC"
    if any(k in text for k in ["arbitration", "adr", "dispute resolution", "award"]):
        return "Arbitration"
    if any(k in text for k in ["penal code", "ipc", "crpc", "criminal procedure", "offence", "punishment"]):
        return "Criminal Law"
    if any(k in text for k in ["cpc", "civil procedure", "decree", "jurisdiction", "suit"]):
        return "Civil Procedure"
    if any(k in text for k in ["dpdp", "data protection", "privacy", "information technology act", "cyber"]):
        return "Data Privacy & IT"
    if any(k in text for k in ["constitution", "fundamental rights", "directive principles", "article 14"]):
        return "Constitutional Law"
    if any(k in text for k in ["intellectual property", "trademark", "patent", "copyright"]):
        return "Intellectual Property"
    if any(k in text for k in ["environment", "pollution", "ngt", "forest"]):
        return "Environmental Law"
    if any(k in text for k in ["labour", "labor", "employment", "workmen", "industrial dispute"]):
        return "Labour Law"
    if any(k in text for k in ["family", "marriage", "divorce", "hindu", "succession", "adoption"]):
        return "Family Law"
    return "General Indian Law"


def setup_tables(conn: sqlite3.Connection, reset: bool = False) -> None:
    if reset:
        conn.execute("DROP TABLE IF EXISTS indian_law_fts;")
        conn.execute("DROP TABLE IF EXISTS indian_law_corpus;")
        print("  ✓ Dropped existing tables")

    conn.execute("""
        CREATE TABLE IF NOT EXISTS indian_law_corpus (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            category    TEXT NOT NULL DEFAULT 'General Indian Law',
            prompt      TEXT NOT NULL,
            complex_cot TEXT,
            response    TEXT NOT NULL
        );
    """)
    conn.execute("""
        CREATE VIRTUAL TABLE IF NOT EXISTS indian_law_fts USING fts5(
            prompt,
            response,
            category UNINDEXED,
            content='indian_law_corpus',
            content_rowid='id',
            tokenize='porter unicode61'
        );
    """)
    conn.commit()
    print("  ✓ Tables ready")


def seed(limit=None, reset=False):
    if not DATA_PATH.exists():
        sys.exit(
            f"ERROR: Dataset file not found at {DATA_PATH}\n"
            "Run:  curl -L -o backend/data/Alpie-core_core_indian_dataset.json \\\n"
            "      https://huggingface.co/datasets/169Pi/indian_law/resolve/main/Alpie-core_core_indian_dataset.json"
        )

    print(f"\n SpecterAI -- Indian Law Corpus Seed")
    print(f"  DB  : {DB_PATH}")
    print(f"  Data: {DATA_PATH}")

    conn = sqlite3.connect(str(DB_PATH))
    conn.execute("PRAGMA synchronous = NORMAL;")
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA cache_size = -64000;")

    print("\n[1/4] Setting up tables...")
    setup_tables(conn, reset=reset)

    existing = conn.execute("SELECT COUNT(*) FROM indian_law_corpus;").fetchone()[0]
    if existing > 0 and not reset:
        print(f"\n  Already seeded ({existing:,} rows). Use --reset to re-seed.")
        conn.close()
        return

    print("\n[2/4] Loading JSON...")
    t0 = time.time()
    with open(DATA_PATH, encoding="utf-8") as f:
        records = json.load(f)
    print(f"  Loaded {len(records):,} records in {time.time()-t0:.1f}s")

    if limit:
        records = records[:limit]
        print(f"  Using first {limit:,} records (--limit flag)")

    print(f"\n[3/4] Inserting {len(records):,} records...")
    t1 = time.time()

    batch_size = 500
    inserted = 0
    for i in range(0, len(records), batch_size):
        batch = records[i : i + batch_size]
        rows = []
        for r in batch:
            prompt = (r.get("prompt") or "").strip()
            response = (r.get("response") or "").strip()
            cot = (r.get("complex_cot") or "").strip()
            if not prompt or not response:
                continue
            category = get_category(prompt, response)
            rows.append((category, prompt, cot, response))

        if rows:
            conn.executemany(
                "INSERT INTO indian_law_corpus (category, prompt, complex_cot, response) VALUES (?, ?, ?, ?);",
                rows,
            )
            conn.commit()
            inserted += len(rows)

        pct = min(100, (i + batch_size) * 100 // len(records))
        print(f"  {pct:3d}%  {inserted:,} rows", end="\r", flush=True)

    print(f"\n  Inserted {inserted:,} rows in {time.time()-t1:.1f}s")

    print("\n[4/4] Building FTS index...")
    t2 = time.time()
    conn.execute("INSERT INTO indian_law_fts(indian_law_fts) VALUES('rebuild');")
    conn.commit()
    fts_rows = conn.execute("SELECT COUNT(*) FROM indian_law_fts;").fetchone()[0]
    print(f"  FTS index built: {fts_rows:,} rows indexed in {time.time()-t2:.1f}s")

    print("\nCategory breakdown:")
    cats = conn.execute(
        "SELECT category, COUNT(*) as n FROM indian_law_corpus GROUP BY category ORDER BY n DESC;"
    ).fetchall()
    for cat, n in cats:
        print(f"  {cat:<30} {n:>6,}")

    conn.close()
    print(f"\nDone! Total time: {time.time()-t0:.1f}s")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed Indian Law corpus into SpecterAI SQLite DB")
    parser.add_argument("--limit", type=int, default=None)
    parser.add_argument("--reset", action="store_true")
    args = parser.parse_args()
    seed(limit=args.limit, reset=args.reset)
