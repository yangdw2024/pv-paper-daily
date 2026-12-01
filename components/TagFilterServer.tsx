import { TECH_ROUTE_LABELS, DIRECTION_LABELS } from "@/types/paper";
import { RESEARCH_DIRECTIONS, TECH_ROUTES } from "@/lib/config";
import type { TechRoute, ResearchDirection } from "@/types/paper";

interface Props {
  techRoute?: string;
  direction?: string;
  tier?: string;
  minCitations?: string;
  sort?: string;
  q?: string;
  onlyOpen?: boolean;
  onlyHighTier?: boolean;
  actionPath?: string;
  showSearch?: boolean;
  showSort?: boolean;
}

const TIER_OPTIONS: { value: string; label: string; color: string }[] = [
  { value: "Q1", label: "Q1", color: "bg-rose-500 text-white" },
  { value: "Q2", label: "Q2", color: "bg-orange-500 text-white" },
  { value: "Q3", label: "Q3", color: "bg-amber-500 text-white" },
  { value: "Q4", label: "Q4", color: "bg-slate-500 text-white" },
  { value: "preprint", label: "预印本", color: "bg-sky-500 text-white" },
  { value: "unknown", label: "未识别", color: "bg-slate-300 text-slate-800" },
];

const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: "recent", label: "最新发表" },
  { value: "citations", label: "引用量" },
  { value: "tier", label: "期刊分区" },
  { value: "relevance", label: "相关性" },
];

function parseCsv(s?: string): Set<string> {
  if (!s) return new Set();
  return new Set(s.split(",").map((x) => x.trim()).filter(Boolean));
}

export function TagFilterServer({
  techRoute,
  direction,
  tier,
  minCitations,
  sort,
  q,
  onlyOpen,
  onlyHighTier,
  actionPath = "/",
  showSearch = false,
  showSort = true,
}: Props) {
  const selectedTech = parseCsv(techRoute);
  const selectedDir = parseCsv(direction);
  const selectedTier = parseCsv(tier);
  const hasAnyFilter =
    selectedTech.size > 0 ||
    selectedDir.size > 0 ||
    selectedTier.size > 0 ||
    (minCitations && parseInt(minCitations) > 0) ||
    onlyOpen ||
    onlyHighTier ||
    !!q;

  const makeLink = (params: {
    techRoute?: string;
    direction?: string;
    tier?: string;
    minCitations?: string;
    onlyOpen?: string;
    onlyHighTier?: string;
    sort?: string;
    q?: string;
  }) => {
    const out: Record<string, string> = {};
    if (params.techRoute !== undefined) {
      if (params.techRoute) out.techRoute = params.techRoute;
    } else if (techRoute) out.techRoute = techRoute;
    if (params.direction !== undefined) {
      if (params.direction) out.direction = params.direction;
    } else if (direction) out.direction = direction;
    if (params.tier !== undefined) {
      if (params.tier) out.tier = params.tier;
    } else if (tier) out.tier = tier;
    if (params.minCitations !== undefined) {
      if (params.minCitations && parseInt(params.minCitations) > 0)
        out.minCitations = params.minCitations;
    } else if (minCitations && parseInt(minCitations) > 0) out.minCitations = minCitations;
    if (params.onlyOpen !== undefined) {
      if (params.onlyOpen) out.onlyOpen = params.onlyOpen;
    } else if (onlyOpen) out.onlyOpen = "1";
    if (params.onlyHighTier !== undefined) {
      if (params.onlyHighTier) out.onlyHighTier = params.onlyHighTier;
    } else if (onlyHighTier) out.onlyHighTier = "1";
    if (params.sort !== undefined) {
      if (params.sort && params.sort !== "recent") out.sort = params.sort;
    } else if (sort && sort !== "recent") out.sort = sort;
    if (params.q !== undefined) {
      if (params.q) out.q = params.q;
    } else if (q) out.q = q;
    return `${actionPath}?${new URLSearchParams(out).toString()}`;
  };

  const toggleCsv = (current: string, value: string): string => {
    const set = parseCsv(current);
    if (set.has(value)) set.delete(value);
    else set.add(value);
    return Array.from(set).join(",");
  };

  return (
    <div className="rounded-2xl border bg-white p-5 space-y-5 shadow-sm">
      {showSearch && (
        <div className="pb-4 border-b">
          <form action={actionPath} className="flex items-stretch gap-2">
            <input
              name="q"
              defaultValue={q || ""}
              placeholder="搜索标题、摘要、作者…"
              className="flex-1 rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-solar-400"
            />
            {techRoute && <input type="hidden" name="techRoute" value={techRoute} />}
            {direction && <input type="hidden" name="direction" value={direction} />}
            {tier && <input type="hidden" name="tier" value={tier} />}
            {minCitations && <input type="hidden" name="minCitations" value={minCitations} />}
            {onlyOpen && <input type="hidden" name="onlyOpen" value="1" />}
            {onlyHighTier && <input type="hidden" name="onlyHighTier" value="1" />}
            {sort && <input type="hidden" name="sort" value={sort} />}
            <button
              type="submit"
              className="rounded-lg bg-solar-600 text-white px-4 py-2 text-sm font-medium hover:bg-solar-700"
            >
              搜索
            </button>
          </form>
        </div>
      )}

      <Section title="🔬 技术路线" hint="可多选（或关系）">
        <a
          href={makeLink({ techRoute: "" })}
          className={`rounded-md px-3 py-1.5 text-xs font-medium ${
            selectedTech.size === 0
              ? "bg-slate-800 text-white shadow-sm"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          全部
        </a>
        {TECH_ROUTES.map((r) => (
          <a
            key={r}
            href={makeLink({ techRoute: toggleCsv(techRoute || "", r) })}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              selectedTech.has(r)
                ? "bg-solar-600 text-white shadow-sm"
                : "bg-solar-50 text-solar-800 hover:bg-solar-100"
            }`}
          >
            {TECH_ROUTE_LABELS[r as TechRoute]}
          </a>
        ))}
      </Section>

      <Section title="📊 研究方向" hint="可多选（或关系）">
        <a
          href={makeLink({ direction: "" })}
          className={`rounded-md px-3 py-1.5 text-xs font-medium ${
            selectedDir.size === 0
              ? "bg-slate-800 text-white shadow-sm"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          全部
        </a>
        {RESEARCH_DIRECTIONS.map((d) => (
          <a
            key={d}
            href={makeLink({ direction: toggleCsv(direction || "", d) })}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              selectedDir.has(d)
                ? "bg-emerald-700 text-white shadow-sm"
                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            {DIRECTION_LABELS[d as ResearchDirection]}
          </a>
        ))}
      </Section>

      <Section title="📰 期刊分区" hint="可多选">
        {selectedTier.size === 0 ? (
          <span className="rounded-md px-3 py-1.5 text-xs font-medium bg-slate-800 text-white shadow-sm">
            全部
          </span>
        ) : (
          <a
            href={makeLink({ tier: "" })}
            className="rounded-md px-3 py-1.5 text-xs font-medium bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            全部
          </a>
        )}
        {TIER_OPTIONS.map((t) => (
          <a
            key={t.value}
            href={makeLink({ tier: toggleCsv(tier || "", t.value) })}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              selectedTier.has(t.value) ? t.color + " shadow-sm" : "bg-slate-50 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {t.label}
          </a>
        ))}
      </Section>

      {showSort && (
        <Section title="↕️ 排序方式">
          {SORT_OPTIONS.map((opt) => {
            const active = (sort === opt.value) || (!sort && opt.value === "recent");
            return (
              <a
                key={opt.value}
                href={makeLink({ sort: opt.value === "recent" ? "" : opt.value })}
                className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {opt.label}
              </a>
            );
          })}
        </Section>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t text-xs">
        <a
          href={makeLink({ onlyOpen: onlyOpen ? undefined : "1" })}
          className={`rounded-md px-3 py-1.5 font-medium ${
            onlyOpen ? "bg-emerald-700 text-white shadow-sm" : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
          }`}
        >
          📖 仅开放获取
        </a>
        <a
          href={makeLink({ onlyHighTier: onlyHighTier ? undefined : "1" })}
          className={`rounded-md px-3 py-1.5 font-medium ${
            onlyHighTier ? "bg-rose-600 text-white shadow-sm" : "bg-rose-50 text-rose-800 hover:bg-rose-100"
          }`}
        >
          ⭐ 仅 Q1/Q2 顶刊
        </a>
        <div className="flex items-center gap-1 ml-auto">
          <span className="text-slate-500">最小引用量</span>
          {[0, 5, 10, 50, 100].map((v) => (
            <a
              key={v}
              href={makeLink({ minCitations: v > 0 ? String(v) : "" })}
              className={`rounded px-2 py-1 font-medium ${
                (parseInt(minCitations || "0") || 0) === v
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {v === 0 ? "不限" : `≥${v}`}
            </a>
          ))}
        </div>
      </div>

      {hasAnyFilter && (
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-500">已应用筛选条件</span>
          <a
            href={actionPath}
            className="rounded-md border px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            ✕ 清除全部筛选
          </a>
        </div>
      )}
    </div>
  );
}

function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-2.5">
        <span className="text-sm font-semibold text-slate-700">{title}</span>
        {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
      </div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}
