"""Join tracker exports with their raw samples. No network or dependencies."""
import json
from collections import defaultdict, deque
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def snapshot(path):
    data = json.loads(path.read_text(encoding="utf8"))
    stamp = path.stem.removeprefix("trend-")
    candidates = sorted(p for p in (ROOT / "archive/repos").glob("created_*_*.jsonl")
                        if p.stem[-15:-7] == stamp[:8] and p.stem[-15:] <= stamp)
    raw = candidates[-1]
    rows = [json.loads(line) for line in raw.read_text(encoding="utf8").split("\n") if line.strip()]
    mapped = defaultdict(deque)
    for repo in data["repositories"]:
        mapped[repo["full_name"]].append(repo)
    groups = data["categories"]
    ids = [c["category_id"] for c in groups]
    repos = []
    for row in rows:
        name = row["full_name"]
        matches = mapped[name]
        entry = matches.popleft() if matches else None
        if entry and entry["stargazers_count"] != row["stargazers_count"]:
            raise ValueError(f"Star mismatch in {path} for {name}")
        repos.append(dict(name=name, stars=row["stargazers_count"], lang=row["language"] or "Unknown",
                          desc=(row.get("description") or "")[:300], created=row["created_at"][:10],
                          tags=row.get("topics") or [],
                          group=ids.index(entry["category_id"]) if entry else -1,
                          xy=[entry["x"], entry["y"]] if entry else None))
    if any(mapped.values()) or len(rows) != data["total_repositories_scanned"]:
        raise ValueError(f"Inconsistent sample in {path}")
    for i, group in enumerate(groups):
        members = [r for r in repos if r["group"] == i]
        if len(members) != group["repo_count"] or sum(r["stars"] for r in members) != group["aggregate_stars"]:
            raise ValueError(f"Inconsistent group in {path}")
    return dict(time=data["generated_at"], file=path.name, start=raw.name[8:18].replace("_", "-"),
                groups=groups, repos=repos)


if __name__ == "__main__":
    reports = sorted(map(snapshot, (ROOT / "trends").glob("trend-*.json")), key=lambda d: d["time"])
    if not reports:
        raise ValueError("No trend reports")
    output = ROOT / "dashboard/data.js"
    output.write_text("const reports=" + json.dumps(reports, separators=(",", ":"), allow_nan=False) + ";",
                      encoding="utf8")
    print(f"Validated {len(reports)} reports through {reports[-1]['time']}")
