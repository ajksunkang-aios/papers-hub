#!/usr/bin/env python3
"""Maintain the Agent memory index. Run with --refresh for new arXiv submissions."""
from __future__ import annotations

import argparse
import json
import re
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from xml.etree import ElementTree as ET

import requests

from crawl_arxiv_history import ATOM_NS, USER_AGENT, fetch_page, parse_entry

ROOT = Path(__file__).resolve().parent
INDEX = ROOT / "public/data/agent-memory.json"
START = date(2023, 1, 1)
UTC8 = timezone(timedelta(hours=8))
AGENT_TITLE = "(ti:agent OR ti:agents OR ti:agentic)"
# The systems layer may only be described in the abstract (e.g. Zeta).
QUERY = (
    f'(((ti:memory OR ti:memories) AND {AGENT_TITLE}) OR '
    'abs:"agent memory" OR abs:"agentic memory" OR abs:"memory for agents" OR abs:"agent memories" OR '
    'abs:"agent microVMs" OR abs:"agent sandboxes" OR abs:"stateful agents" OR '
    f'({AGENT_TITLE} AND (abs:"virtual memory" OR abs:"memory management" OR abs:"copy-on-write" '
    'OR abs:fork OR abs:checkpointing OR abs:checkpoints OR abs:"persistent state" OR abs:"agent state" '
    'OR abs:"memory hierarchy" OR abs:"shared memory" OR abs:"context paging" OR abs:"persistent memory" '
    'OR abs:"memory pressure" OR abs:cgroups OR abs:snapshots OR abs:"page reclaim" OR abs:rollback '
    'OR abs:"memory isolation" OR abs:"memory reclamation" OR abs:MMU)))'
)

# Reviewed title collisions in distributed control, physical memory and GPU capacity.
EXCLUDED = {
    "2301.11977", "2303.14023", "2402.11553", "2406.12359", "2407.00641",
    "2407.16034", "2410.19450", "2411.01455", "2412.07471", "2504.06209",
    "2507.04172", "2509.03399", "2604.20740", "2605.20348", "2607.02388",
    "2607.11960", "2608.07810", "2608.29255", "2609.02454", "2611.03596",
    "2510.15620", "2510.27107", "2601.01298", "2604.26963", "2608.17007",
    "2608.20397", "2608.23152", "2610.03394", "2610.19822", "2611.29901",
    "2612.14381", "2612.31797",
}


UNRELATED = re.compile(
    r"\b(?:gpu memory|memory bandwidth|memory footprint|event-triggered memory control|"
    r"memory-constrained (?:llm )?(?:agent serving|gpus?)|in-memory computing)\b", re.I)


def relevant(paper):
    title = paper["title"].lower()
    if not re.search(r"\bmemor(?:y|ies)\b", title) or UNRELATED.search(title):
        return False
    # The historical system, data and privacy feeds also contain CPU/GPU cache
    # papers. Keep title matches and explicit agent-memory work from their abstracts.
    return bool(re.search(r"\bagent(?:s|ic)?\b", title) or
                re.search(r"\bagent(?:ic|s?) memor(?:y|ies)\b|\bmemor(?:y|ies) (?:for|in|of) (?:\w+ ){0,3}agents?\b",
                          paper.get("abstract", "").lower()))


# Require evidence of a specific mechanism. Secondary patterns distinguish
# checks on live state from training checkpoints and generic memory sharing.
SYSTEM_RULES = [
    ("Page reclaim", 5, r"mglru|page reclaim|memory reclamation|evict\w* (?:\w+ ){0,2}pages?", None),
    ("Copy-on-write", 5, r"copy[- ]on[- ]write", None),
    ("Fork", 5, r"fork(?:able|ing|s)?", r"branch\w*|merge|snapshot\w*|state|process\w*|isolation"),
    ("Virtual memory", 5, r"(?:claw)?mmu|memory management units?|virtual memory|(?:demand|context|memory) paging|page faults?|page tables?", None),
    ("Resource limits", 5, r"cgroups?|memory quotas?|resource isolation", r"memory limits?|reclaim\w*|allocat\w*|enforc\w*|pressure"),
    ("Memory tiers", 4, r"tiered memory|memory hierarchy|memory tiers|memory tiering", r"evict\w*|offload\w*|promot\w*|swap\w*|placement"),
    ("Checkpointing", 4, r"checkpoints?|checkpointing|snapshots?", r"recover\w*|restor\w*|resum\w*|roll[- ]?back|process faults?"),
    ("Log & rollback", 4, r"write[- ]ahead log\w*|append[- ]only|transactional log\w*|savepoints?", r"branches|recover\w*|roll[- ]?back|undo|replay"),
    ("File systems", 4, r"file[- ]?system[- ]backed|memory[- ]mapped files?|memory file[- ]?system", None),
    ("Shared memory", 3, r"shared (?:agent )?memory", r"cost[- ]account\w*|synchroni[sz]\w*|concurrency control|cache coherence|locking"),
    ("Tenant isolation", 2, r"multi[- ]tenant|cross[- ]tenant", r"access control|isolation|confidentiality boundaries"),
    ("Access control", 2, r"persistent authorization|authorization control plane|capability[- ]based access|memory protection keys?|permission revocation", None),
]


def systems_match(paper):
    title = paper["title"]
    text = " ".join((title + " " + paper.get("abstract", "")).split())
    if UNRELATED.search(title) or not re.search(r"\bagent(?:ic|s)?\b", text, re.I):
        return None
    if not (relevant(paper) or re.search(
            r"\bagent(?:ic|s)?[- ](?:memor(?:y|ies)|state|microvms?|sandbox(?:es)?)\b|"
            r"\bmemor(?:y|ies) for (?:\w+ ){0,3}agents?\b|"
            r"\b(?:persistent state|stateful (?:llm )?agents?|durable (?:\w+[- ]){0,3}continuation|context paging)\b",
            text, re.I)):
        return None
    for mechanism, score, primary, secondary in SYSTEM_RULES:
        if mechanism == "Checkpointing" and re.search(r"\b(?:model|training) checkpoints?\b", text, re.I):
            continue
        matches = [re.search(r"\b(?:" + pattern + r")\b", text, re.I)
                   for pattern in (primary, secondary) if pattern]
        if all(matches):
            return dict(mechanism=mechanism, score=score, evidence=[m[0] for m in matches])
    return None


def merge(records, incoming, through, *, backfill=False):
    for paper in incoming:
        if not paper:
            continue
        key = re.sub(r"v\d+$", "", paper["arxiv_id"])
        day = paper["published"][:10]
        if key in EXCLUDED or not re.fullmatch(r"\d{4}\.\d{4,5}", key):
            continue
        submission = date.fromisoformat(day)
        if not START <= submission <= through:
            continue
        # Old local feeds can contain earlier titles or incomplete author lists.
        # Only fill holes in the archive from those feeds.
        historical = backfill and submission < through - timedelta(days=7)
        if historical and key in records:
            continue
        systems = None if historical else systems_match(paper)
        if not systems and not relevant(paper):
            continue
        if systems:
            published = datetime.fromisoformat(paper["published"].replace("Z", "+00:00"))
            if published.tzinfo is None:
                published = published.replace(tzinfo=timezone.utc)
            systems["date"] = published.astimezone(UTC8).date().isoformat()
        elif not paper.get("abstract"):
            systems = records.get(key, {}).get("systems")
        # 'published' is v1 on arXiv. Never bucket a revision by 'updated'.
        title = re.sub(r"\$\^([23])\$", lambda m: {"2": "²", "3": "³"}[m[1]], paper["title"])
        title = title.replace("$Σ$", "Σ").replace(r"$^\star$", "★")
        records[key] = dict(id=key, submitted=day, title=title, authors=paper["authors"])
        if systems:
            records[key]["systems"] = systems


def fetch(start, through):
    query = f"{QUERY} AND submittedDate:[{start:%Y%m%d}0000 TO {through:%Y%m%d}2359]"
    with requests.Session() as session:
        session.headers["User-Agent"] = USER_AGENT
        offset = 0
        while True:
            batch, total = fetch_page(session, query, offset, 250)
            if not batch:
                # fetch_page uses an empty result for exhausted retries as well.
                raise RuntimeError("arXiv returned no entries. Keeping the previous index.")
            yield from batch
            offset += len(batch)
            if offset >= total:
                break


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument("--refresh", action="store_true")
    source.add_argument("--atom", type=Path, nargs="+", help="Import saved arXiv query pages offline")
    parser.add_argument("--through", type=date.fromisoformat, default=datetime.now(UTC8).date())
    args = parser.parse_args()
    existing = json.loads(INDEX.read_text()) if INDEX.exists() else {}
    records = {p["id"]: p for p in existing.get("papers", [])}
    feeds = [ROOT / "public/data/arxiv-recent.json",
             *sorted((ROOT / "data/arxiv-history").glob("agent-memory*.json"))]
    for path in feeds:
        if path.exists():
            merge(records, json.loads(path.read_text())["papers"], args.through, backfill=True)
    if args.refresh:
        # Overlap announcements to accommodate weekends and delayed indexing.
        last = date.fromisoformat(existing["as_of"]) if existing else START
        merge(records, fetch(max(last - timedelta(days=10), START), args.through), args.through)
    else:
        for path in args.atom:
            entries = ET.parse(path).findall("atom:entry", ATOM_NS)
            merge(records, map(parse_entry, entries), args.through)
    for key in EXCLUDED:
        records.pop(key, None)
    if not records:
        raise RuntimeError("Refusing to write an empty index")
    # A line per record keeps daily snapshot diffs readable.
    rows = [json.dumps(records[k], ensure_ascii=False, separators=(",", ":")) for k in sorted(records)]
    out = INDEX.with_suffix(".tmp")
    out.write_text('{"as_of":"' + args.through.isoformat() + '","papers":[\n' + ",\n".join(rows) + "\n]}\n")
    out.replace(INDEX)
    print(f"Agent memory: {len(rows)} indexed records before editorial selections")


if __name__ == "__main__":
    main()
