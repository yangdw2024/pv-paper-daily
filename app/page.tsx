import { exportAllPapersJson, getCronStatus, getStats } from "@/lib/kv";
import { PaperCard } from "@/components/PaperCard";
import { TagFilterServer } from "@/components/TagFilterServer";
import { StatsOverview } from "@/components/StatsOverview";
import { TECH_ROUTE_LABELS } from "@/types/paper";
import { TECH_ROUTES } from "@/lib/config";
import { computeJournalBadge } from "@/lib/journals";
import type { Paper, TechRoute, ResearchDirection } from "@/types/paper";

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

export default async function Home({ searchParams }: PageProps) {
  const params = await searchParams;
  const q = params.q;
  const techRoute = params.techRoute;
  const direction = params.direction;
  const tier = params.tier;
  const minCitations = params.minCitations;
  const onlyOpen = params.onlyOpen === "1";
  const onlyHighTier = params.onlyHighTier === "1";
  const sort = params.sort || "recent";

  const all = await exportAllPapersJson();
  const stats = await getStats();
  const cron = await getCronStatus();

  const filtered = filterAndSort(all, {
    q, techRoute, direction, tier, minCitations, onlyOpen, onlyHighTier, sort,
  });

  const shown = filtered.slice(0, 30);

  const picksByRoute: Array<{ route: TechRoute; paper: Paper | null }> = TECH_ROUTES.map((route) => {
    const candidates = (all as Paper[]).filter((p) => p.tags?.techRoutes?.includes?.(route));
    const sorted = candidates.sort((a, b) => paperTierScore(b) - paperTierScore(a));
    return { route, paper: sorted[0] || null };
  });
  const totalPickable = picksByRoute.filter((x) => x.paper).length;

  const today = new Date().toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  const sortLabel = { recent: "最新发表", citations: "引用量", tier: "期刊分区", relevance: "相关性" }[sort] || "最新发表";

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-br from-solar-50 via-white to-emerald-50 p-6 md:p-8 border">
        <div className="text-[11px] uppercase tracking-widest text-solar-700 font-semibold mb-2">
          {today}
        </div>
        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 leading-tight">
          光伏论文聚合 · 每日精选
        </h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">
          自动抓取 arXiv 与 Semantic Scholar 收录的光伏领域论文，按 8 大技术路线 × 7 个研究方向智能分类，显示期刊分区（中科院 / JCR）与影响因子。
        </p>
        <form action="/" className="mt-4 flex items-stretch gap-2 max-w-2xl">
          <input
            name="q"
            defaultValue={q || ""}
            placeholder="搜索标题、摘要、作者…"
            className="flex-1 rounded-lg border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-solar-400 bg-white/90"
          />
          {techRoute && <input type="hidden" name="techRoute" value={techRoute} />}
          {direction && <input type="hidden" name="direction" value={direction} />}
          {tier && <input type="hidden" name="tier" value={tier} />}
          {minCitations && <input type="hidden" name="minCitations" value={minCitations} />}
          {onlyOpen && <input type="hidden" name="onlyOpen" value="1" />}
          {onlyHighTier && <input type="hidden" name="onlyHighTier" value="1" />}
          {sort && sort !== "recent" && <input type="hidden" name="sort" value={sort} />}
          <button
            type="submit"
            className="rounded-lg bg-solar-600 text-white px-5 py-2.5 text-sm font-medium hover:bg-solar-700 shadow-sm"
          >
            搜索
          </button>
        </form>
      </section>

      <StatsOverview stats={stats} totalCount={all.length} lastRunAt={cron?.lastRunAt} />

      {totalPickable > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-lg font-bold text-slate-800">🔥 各技术路线 · 今日精选</h2>
            <div className="text-xs text-slate-500">基于 JCR 分区 / 引用量 / OA 自动评分</div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {picksByRoute.map(({ route, paper }) =>
              paper ? (
                <article
                  key={route}
                  className="rounded-xl border bg-white p-4 shadow-sm hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-block text-[11px] font-semibold bg-solar-600 text-white rounded px-2 py-0.5">
                      {TECH_ROUTE_LABELS[route]}
                    </span>
                    <JournalInline journal={paper.journal} existingTier={paper.journalTier} compact />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                    <a href={`/papers/by/${encodeURIComponent(paper.id)}`} className="hover:text-solar-700">
                      {paper.title}
                    </a>
                  </h3>
                  {paper.summary && (
                    <p className="mt-2 text-xs text-slate-600 leading-relaxed line-clamp-2">
                      {paper.summary}
                    </p>
                  )}
                  <div className="mt-2 text-[11px] text-slate-500">
                    {paper.authors.slice(0, 3).join(", ")} · {paper.journal || paper.source}
                  </div>
                </article>
              ) : null
            )}
          </div>
        </section>
      )}

      <TagFilterServer
        q={q}
        techRoute={techRoute}
        direction={direction}
        tier={tier}
        minCitations={minCitations}
        onlyOpen={onlyOpen}
        onlyHighTier={onlyHighTier}
        sort={sort}
        actionPath="/"
      />

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-800">
            {filtered.length === all.length ? "最近论文" : "筛选结果"}
          </h2>
          <div className="text-sm text-slate-500 flex items-center gap-3">
            <span>
              匹配 <span className="font-semibold text-slate-800">{filtered.length}</span> 篇
              {q && <span> · 关键词「{q}」</span>}
              · 按 {sortLabel} 排序
            </span>
            {filtered.length > 30 && (
              <a href={`/papers?${new URLSearchParams({
                ...(q ? { q } : {}),
                ...(techRoute ? { techRoute } : {}),
                ...(direction ? { direction } : {}),
                ...(tier ? { tier } : {}),
                ...(minCitations ? { minCitations } : {}),
                ...(onlyOpen ? { onlyOpen: "1" } : {}),
                ...(onlyHighTier ? { onlyHighTier: "1" } : {}),
                ...(sort && sort !== "recent" ? { sort } : {}),
              }).toString()}`} className="text-solar-700 hover:underline font-medium">
                查看更多 →
              </a>
            )}
          </div>
        </div>

        <div className="space-y-3">
          {shown.length === 0 ? (
            <div className="rounded-xl border border-dashed bg-white p-12 text-center text-sm text-slate-500">
              <div className="text-3xl mb-3">🔍</div>
              <div>暂无匹配论文</div>
              <div className="mt-1 text-xs">尝试调整筛选条件或清除筛选</div>
              <a href="/" className="mt-4 inline-block rounded-md bg-solar-600 text-white px-4 py-2 text-xs font-medium hover:bg-solar-700">
                清除所有筛选
              </a>
            </div>
          ) : (
            shown.map((p) => <PaperCard key={p.id} paper={p} />)
          )}
        </div>
      </section>
    </div>
  );
}

function JournalInline({ journal, existingTier, compact }: { journal?: string; existingTier?: string; compact?: boolean }) {
  const info = computeJournalBadge(journal, existingTier);
  if (!info) {
    return <span className="text-[11px] text-slate-500">{journal || "未识别"}</span>;
  }
  const bgClass = {
    Q1: "bg-rose-500", Q2: "bg-orange-500", Q3: "bg-amber-500", Q4: "bg-slate-500",
    preprint: "bg-sky-500", unknown: "bg-slate-300 text-slate-800",
  }[info.tier];
  return (
    <span className={`inline-flex items-center text-[10px] font-bold text-white rounded px-1.5 py-0.5 ${bgClass}`} title={`${info.name} · IF ${info.if2024 ?? "—"}`}>
      {info.tier === "preprint" ? "预印本" : info.tier}
      {compact && info.if2024 ? `·${info.if2024.toFixed(1)}` : ""}
    </span>
  );
}
