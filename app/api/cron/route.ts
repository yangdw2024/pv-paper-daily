import { NextResponse } from "next/server";
import { searchArxiv } from "@/lib/arxiv";
import { searchSemanticScholar } from "@/lib/semanticScholar";
import { classifyPaper, getBaseQueries } from "@/lib/classifier";
import {
  appendDedupeIndex,
  getDedupeIndex,
  getStats,
  isDuplicated,
  saveCronStatus,
  savePapers,
  saveStats,
} from "@/lib/kv";
import { FETCH_CONFIG, KEYWORDS, RESEARCH_DIRECTIONS, TECH_ROUTES } from "@/lib/config";
import type { DailyStats, Paper, ResearchDirection, TechRoute } from "@/types/paper";

export const revalidate = 0;
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const expectedBearer = process.env.CRON_SECRET;
  if (expectedBearer && auth !== `Bearer ${expectedBearer}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const start = Date.now();
  const runs: { source: string; query: string; count: number }[] = [];
  let errorMsg: string | undefined;
  let newPapers: Paper[] = [];

  try {
    const queries = buildQueryBatches();
    const index = await getDedupeIndex();
    const seen = new Set(Object.keys(index));

    for (const { source, query } of queries) {
      let fetched: Paper[] = [];
      try {
        fetched =
          source === "arxiv"
            ? await searchArxiv(query, FETCH_CONFIG.arxivMaxResults)
            : await searchSemanticScholar(query, FETCH_CONFIG.ssMaxResults);
      } catch {
        fetched = [];
      }
      runs.push({ source, query, count: fetched.length });

      const classified = fetched.map(classifyPaper);
      const unique: Paper[] = [];
      for (const paper of classified) {
        if (!paper.tags?.techRoutes?.length) continue;
        const keys: string[] = [];
        if (paper.doi) keys.push(`doi:${paper.doi}`);
        if (paper.arxivId) keys.push(`arxiv:${paper.arxivId}`);
        if (paper.normalizedTitle) keys.push(`title:${paper.normalizedTitle}`);
        if (keys.some((k) => seen.has(k))) continue;
        keys.forEach((k) => seen.add(k));
        unique.push(paper);
      }
      newPapers = newPapers.concat(unique);
    }

    if (newPapers.length > 0) {
      await savePapers(newPapers);
      await appendDedupeIndex(
        newPapers.map((p) => ({
          doi: p.doi,
          arxivId: p.arxivId,
          normalizedTitle: p.normalizedTitle,
        }))
      );
    }

    const prev = (await getStats()) ?? {
      date: new Date().toISOString().slice(0, 10),
      totalCount: 0,
      newCount: 0,
      byTechRoute: initRecord<TechRoute>(TECH_ROUTES),
      byDirection: initRecord<ResearchDirection>(RESEARCH_DIRECTIONS),
    };
    const stats: DailyStats = {
      date: new Date().toISOString().slice(0, 10),
      totalCount: prev.totalCount + newPapers.length,
      newCount: newPapers.length,
      byTechRoute: accumulate(prev.byTechRoute, newPapers, "techRoutes"),
      byDirection: accumulate(prev.byDirection, newPapers, "researchDirections"),
    };
    await saveStats(stats);
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : String(err);
  }

  const duration = Date.now() - start;
  await saveCronStatus({
    lastRunAt: new Date().toISOString(),
    lastRunSuccess: !errorMsg,
    lastRunDurationMs: duration,
    lastRunNewCount: newPapers.length,
    lastRunFetchedCount: runs.reduce((s, r) => s + r.count, 0),
    lastRunError: errorMsg,
  });

  return NextResponse.json({
    ok: !errorMsg,
    durationMs: duration,
    newCount: newPapers.length,
    runs,
    error: errorMsg,
  });
}

function initRecord<K extends string>(keys: K[]): Record<K, number> {
  const obj = {} as Record<K, number>;
  for (const k of keys) obj[k] = 0;
  return obj;
}

function accumulate<K extends string>(
  prev: Record<K, number>,
  papers: Paper[],
  key: "techRoutes" | "researchDirections"
): Record<K, number> {
  const next = { ...prev } as Record<K, number>;
  for (const p of papers) {
    const tags = (key === "techRoutes" ? p.tags.techRoutes : p.tags.researchDirections) as K[];
    for (const t of tags) {
      next[t] = (next[t] ?? 0) + 1;
    }
  }
  return next;
}

function buildQueryBatches(): { source: "arxiv" | "semantic_scholar"; query: string }[] {
  const out: { source: "arxiv" | "semantic_scholar"; query: string }[] = [];
  for (const term of KEYWORDS.base.slice(0, FETCH_CONFIG.maxBatchesPerRun)) {
    out.push({ source: "arxiv", query: `all:"${term}"` });
    out.push({ source: "semantic_scholar", query: term });
  }
  return out;
}
