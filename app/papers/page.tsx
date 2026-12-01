import { exportAllPapersJson, getStats } from "@/lib/kv";
import { PaperCard } from "@/components/PaperCard";
import { TagFilterServer } from "@/components/TagFilterServer";
import { computeJournalBadge } from "@/lib/journals";
import type { Paper } from "@/types/paper";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    q?: string;
    techRoute?: string;
    direction?: string;
    tier?: string;
    minCitations?: string;
    onlyOpen?: string;
    onlyHighTier?: string;
    sort?: string;
    page?: string;
  }>;
}

const TIER_RANK: Record<string, number> = {
  Q1: 6, Q2: 5, Q3: 4, Q4: 3, preprint: 2, unknown: 1,
};

function paperTierScore(p: Paper): number {
  const j = computeJournalBadge(p.journal, p.journalTier);
  const tierScore = j ? { Q1: 4, Q2: 3, Q3: 2, Q4: 1, preprint: 0.5, unknown: 0 }[j.tier] : 0;
  const citScore = typeof p.citationCount === "number" ? Math.min(p.citationCount, 500) / 500 : 0;
  const oaScore = p.isOpenAccess ? 1 : 0;
  return tierScore + citScore + oaScore * 0.5;
}

function parseCsv(s?: string): string[] {
  if (!s) return [];
  return s.split(",").map((x) => x.trim()).filter(Boolean);
}

function filterAndSort(papers: Paper[], params: {
  q?: string;
  techRoute?: string;
  direction?: string;
  tier?: string;
  minCitations?: string;
  onlyOpen?: boolean;
  onlyHighTier?: boolean;
  sort?: string;
}): Paper[] {
  const q = (params.q || "").toLowerCase().trim();
  const techSet = new Set(parseCsv(params.techRoute));
  const dirSet = new Set(parseCsv(params.direction));
  const tierSet = new Set(parseCsv(params.tier));
  const minCit = parseInt(params.minCitations || "0") || 0;

  const result = papers.filter((p) => {
    if (techSet.size > 0 && !p.tags?.techRoutes?.some((r) => techSet.has(r))) return false;
    if (dirSet.size > 0 && !p.tags?.researchDirections?.some((d) => dirSet.has(d))) return false;
    if (tierSet.size > 0) {
      const j = computeJournalBadge(p.journal, p.journalTier);
      if (!j || !tierSet.has(j.tier)) return false;
    }
    if (minCit > 0 && !(typeof p.citationCount === "number" && p.citationCount >= minCit)) return false;
    if (params.onlyOpen && !p.isOpenAccess) return false;
    if (params.onlyHighTier) {
      const j = computeJournalBadge(p.journal, p.journalTier);
      if (!j || (j.tier !== "Q1" && j.tier !== "Q2")) return false;
    }
    if (q) {
      const hay = `${p.title ?? ""} ${p.summary ?? ""} ${(p.authors ?? []).join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sort = params.sort || "recent";
  if (sort === "citations") {
    result.sort((a, b) => (b.citationCount || 0) - (a.citationCount || 0));
  } else if (sort === "tier") {
    result.sort((a, b) => {
      const ja = computeJournalBadge(a.journal, a.journalTier);
      const jb = computeJournalBadge(b.journal, b.journalTier);
      return (TIER_RANK[jb?.tier || "unknown"] || 0) - (TIER_RANK[ja?.tier || "unknown"] || 0);
    });
  } else if (sort === "relevance") {
    result.sort((a, b) => paperTierScore(b) - paperTierScore(a));
  } else {
    result.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  }

  return result;
}

function buildQueryString(params: Record<string, string | undefined>, overrides: Record<string, string | undefined> = {}): string {
  const merged = { ...params, ...overrides };
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(merged)) {
    if (v !== undefined && v !== "") out[k] = v;
  }
  const qs = new URLSearchParams(out).toString();
  return qs ? `?${qs}` : "";
}

export default async function PapersPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const q = params.q;
  const techRoute = params.techRoute;
  const direction = params.direction;
  const tier = params.tier;
  const minCitations = params.minCitations;
  const onlyOpen = params.onlyOpen === "1";
  const onlyHighTier = params.onlyHighTier === "1";
  const sort = params.sort || "recent";
  const page = Math.max(1, parseInt(params.page ?? "1") || 1);
  const pageSize = 20;

  const all = await exportAllPapersJson();
  const stats = await getStats();

  const filtered = filterAndSort(all, {
    q, techRoute, direction, tier, minCitations, onlyOpen, onlyHighTier, sort,
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const start = (page - 1) * pageSize;
  const shown = filtered.slice(start, start + pageSize);

  const sortLabel = { recent: "最新发表", citations: "引用量", tier: "期刊分区", relevance: "相关性" }[sort] || "最新发表";

  const queryBase: Record<string, string> = {};
  if (q) queryBase.q = q;
  if (techRoute) queryBase.techRoute = techRoute;
  if (direction) queryBase.direction = direction;
  if (tier) queryBase.tier = tier;
  if (minCitations) queryBase.minCitations = minCitations;
  if (onlyOpen) queryBase.onlyOpen = "1";
  if (onlyHighTier) queryBase.onlyHighTier = "1";
  if (sort && sort !== "recent") queryBase.sort = sort;

  return (
    <div className="space-y-6">
      <header className="rounded-2xl bg-gradient-to-br from-slate-50 to-solar-50 p-6 border">
        <h1 className="text-2xl font-bold text-slate-900">论文库</h1>
        <p className="mt-1 text-sm text-slate-600">
          共收录 {all.length} 篇论文 · 本页筛选 {filtered.length} 篇
          {stats?.byTechRoute && (
            <> · 覆盖 {Object.keys(stats.byTechRoute).length} 个技术路线</>
          )}
        </p>
      </header>

      <TagFilterServer
        q={q}
        techRoute={techRoute}
        direction={direction}
        tier={tier}
        minCitations={minCitations}
        onlyOpen={onlyOpen}
        onlyHighTier={onlyHighTier}
        sort={sort}
        actionPath="/papers"
        showSearch={true}
      />

      <div className="flex items-center justify-between text-sm flex-wrap gap-2">
        <div className="text-slate-500">
          显示 {filtered.length > 0 ? start + 1 : 0} – {Math.min(start + pageSize, filtered.length)} 篇
          · 共 {totalPages} 页
          · 按 {sortLabel} 排序
        </div>
        <div className="flex items-center gap-1.5">
          <a
            href={`/papers${buildQueryString(queryBase, { page: page > 2 ? String(page - 1) : undefined })}`}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
              page <= 1 ? "pointer-events-none opacity-40 text-slate-500" : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            ← 上一页
          </a>
          <span className="px-2 text-xs text-slate-600 font-medium">
            {page} / {totalPages}
          </span>
          <a
            href={`/papers${buildQueryString(queryBase, { page: page < totalPages ? String(page + 1) : undefined })}`}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
              page >= totalPages ? "pointer-events-none opacity-40 text-slate-500" : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            下一页 →
          </a>
        </div>
      </div>

      <div className="space-y-3">
        {shown.length === 0 ? (
          <div className="rounded-xl border border-dashed bg-white p-12 text-center text-sm text-slate-500">
            <div className="text-3xl mb-3">🔍</div>
            <div>暂无匹配论文</div>
            <div className="mt-1 text-xs">尝试调整筛选条件</div>
            <a href="/papers" className="mt-4 inline-block rounded-md bg-solar-600 text-white px-4 py-2 text-xs font-medium hover:bg-solar-700">
              清除所有筛选
            </a>
          </div>
        ) : (
          shown.map((p) => <PaperCard key={p.id} paper={p} />)
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-2">
          <a
            href={`/papers${buildQueryString(queryBase, { page: page > 2 ? String(page - 1) : undefined })}`}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
              page <= 1 ? "pointer-events-none opacity-40 text-slate-500" : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            ← 上一页
          </a>
          {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
            let pageNum: number;
            if (totalPages <= 7) {
              pageNum = i + 1;
            } else if (page <= 4) {
              pageNum = i + 1;
            } else if (page >= totalPages - 3) {
              pageNum = totalPages - 6 + i;
            } else {
              pageNum = page - 3 + i;
            }
            return (
              <a
                key={pageNum}
                href={`/papers${buildQueryString(queryBase, { page: pageNum > 1 ? String(pageNum) : undefined })}`}
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                  page === pageNum
                    ? "bg-solar-600 text-white shadow-sm"
                    : "border text-slate-700 hover:bg-slate-50"
                }`}
              >
                {pageNum}
              </a>
            );
          })}
          <a
            href={`/papers${buildQueryString(queryBase, { page: page < totalPages ? String(page + 1) : undefined })}`}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
              page >= totalPages ? "pointer-events-none opacity-40 text-slate-500" : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            下一页 →
          </a>
        </div>
      )}
    </div>
  );
}
