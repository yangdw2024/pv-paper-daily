import json
import os
from datetime import date

project_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
input_path = os.path.join(project_root, ".pv-storage", "pv-papers-all.json")
output_path = os.path.join(project_root, "lib", "seed-data.ts")

with open(input_path, "r", encoding="utf-8") as f:
    all_papers = json.load(f)

top300 = all_papers[:300]


def normalize_paper(p):
    pdf_url_val = p.get("pdfUrl")
    if isinstance(pdf_url_val, str):
        pdf_url = pdf_url_val
    elif isinstance(pdf_url_val, dict):
        pdf_url = pdf_url_val.get("url", "") or ""
    else:
        pdf_url = ""

    result = {
        "id": p["id"],
        "title": p["title"],
        "summary": p.get("summary", "") or "",
        "authors": p.get("authors", []) or [],
        "publishedAt": p["publishedAt"],
    }
    if p.get("updatedAt"):
        result["updatedAt"] = p["updatedAt"]
    result["source"] = p["source"]
    if p.get("primaryCategory"):
        result["primaryCategory"] = p["primaryCategory"]
    result["categories"] = p.get("categories", []) or []
    if p.get("doi"):
        result["doi"] = p["doi"]
    if p.get("arxivId"):
        result["arxivId"] = p["arxivId"]
    if pdf_url:
        result["pdfUrl"] = pdf_url
    if p.get("htmlUrl"):
        result["htmlUrl"] = p["htmlUrl"]
    if p.get("journal"):
        result["journal"] = p["journal"]
    if p.get("journalTier"):
        result["journalTier"] = p["journalTier"]
    if isinstance(p.get("citationCount"), (int, float)):
        result["citationCount"] = p["citationCount"]
    if isinstance(p.get("isOpenAccess"), bool):
        result["isOpenAccess"] = p["isOpenAccess"]
    tags = p.get("tags", {}) or {}
    result["tags"] = {
        "techRoutes": tags.get("techRoutes", []) or [],
        "researchDirections": tags.get("researchDirections", []) or [],
    }
    result["fetchedAt"] = p["fetchedAt"]
    result["normalizedTitle"] = p["normalizedTitle"]
    return result


seed_papers = [normalize_paper(p) for p in top300]

by_tech_route = {
    "crystalline_silicon": 0,
    "perovskite": 0,
    "organic_pv": 0,
    "dye_sensitized": 0,
    "quantum_dot": 0,
    "tandem": 0,
    "thin_film": 0,
    "concentrator_pv": 0,
}
by_direction = {
    "material_design": 0,
    "device_process": 0,
    "characterization": 0,
    "stability": 0,
    "loss_mechanism": 0,
    "computational_simulation": 0,
    "commercialization": 0,
}

for paper in seed_papers:
    for tr in paper["tags"]["techRoutes"]:
        if tr in by_tech_route:
            by_tech_route[tr] += 1
    for rd in paper["tags"]["researchDirections"]:
        if rd in by_direction:
            by_direction[rd] += 1

seed_stats = {
    "date": date.today().isoformat(),
    "totalCount": len(seed_papers),
    "newCount": len(seed_papers),
    "byTechRoute": by_tech_route,
    "byDirection": by_direction,
}

seed_cron_status = {
    "lastRunAt": date.today().isoformat() + "T00:00:00.000Z",
    "lastRunSuccess": True,
    "lastRunDurationMs": 0,
    "lastRunNewCount": len(seed_papers),
    "lastRunFetchedCount": len(seed_papers),
}


def to_ts_literal(value, indent=0):
    pad = "  " * indent
    pad_inner = "  " * (indent + 1)
    if value is None:
        return "null"
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, list):
        if not value:
            return "[]"
        items = "\n".join(f"{pad_inner}{to_ts_literal(v, indent + 1)}," for v in value)
        return f"[\n{items}\n{pad}]"
    if isinstance(value, dict):
        if not value:
            return "{}"
        items = "\n".join(
            f"{pad_inner}{k}: {to_ts_literal(v, indent + 1)}," for k, v in value.items()
        )
        return f"{{\n{items}\n{pad}}}"
    return "null"


ts_content = f"""import type {{ Paper, DailyStats, CronStatus }} from "@/types/paper";

export const SEED_PAPERS: Paper[] = {to_ts_literal(seed_papers, 1)};

export const SEED_STATS: DailyStats = {to_ts_literal(seed_stats, 1)};

export const SEED_CRON_STATUS: CronStatus = {to_ts_literal(seed_cron_status, 1)};
"""

with open(output_path, "w", encoding="utf-8") as f:
    f.write(ts_content)

print(f"生成种子数据: {len(seed_papers)} 篇论文 -> {output_path}")
