import { exportAllPapersJson } from "@/lib/kv";
import type { Paper } from "@/types/paper";
import { DIRECTION_LABELS, TECH_ROUTE_LABELS } from "@/types/paper";
import { JournalBadge } from "@/components/JournalBadge";
import { AddToCollectionButton } from "@/components/UserMenu";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function PaperDetailPage({ params }: Props) {
  const { id } = await params;
  const papers = await exportAllPapersJson();
  const paper =
    (papers as Paper[]).find((p) => p.id === id) ||
    (papers as Paper[]).find((p) => p.arxivId === id) ||
    (papers as Paper[]).find((p) => p.doi === id) ||
    null;

  if (!paper) {
    return (
      <div className="rounded-xl border border-dashed p-10 text-center">
        <h1 className="text-lg font-semibold text-slate-800 mb-2">论文未找到</h1>
        <p className="text-sm text-slate-500">可能尚未收录或 ID 不正确。</p>
        <a href="/" className="text-solar-700 hover:underline text-sm mt-4 inline-block">返回首页</a>
      </div>
    );
  }

  const pubDate = new Date(paper.publishedAt).toISOString().slice(0, 10);

  return (
    <article className="space-y-6">
      <div className="rounded-2xl border bg-white p-6 md:p-8 shadow-sm">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-0">
            <div className="mb-3">
              <JournalBadge journal={paper.journal} existingTier={paper.journalTier} />
            </div>
            <h1 className="text-2xl font-bold text-slate-900 leading-snug">
              {paper.title}
            </h1>
            <div className="mt-3 text-sm text-slate-600">
              {paper.authors.join(", ")}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {paper.journal || paper.source} · 发表于 {pubDate}
              {paper.doi ? ` · DOI: ${paper.doi}` : ""}
              {paper.arxivId ? ` · arXiv: ${paper.arxivId}` : ""}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AddToCollectionButton
              paper={{
                id: paper.id,
                title: paper.title,
                journal: paper.journal,
                summary: paper.summary,
                htmlUrl: paper.htmlUrl || paper.pdfUrl,
              }}
            />
            {paper.pdfUrl && (
              <a
                href={paper.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-solar-600 text-white px-3 py-1.5 text-xs font-medium hover:bg-solar-700"
              >
                PDF 原文
              </a>
            )}
            {paper.htmlUrl && (
              <a
                href={paper.htmlUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg border px-3 py-1.5 text-xs hover:bg-slate-50"
              >
                原文链接
              </a>
            )}
          </div>
        </div>

        {paper.summary && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-slate-700 mb-2">摘要</h2>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {paper.summary}
            </p>
          </div>
        )}

        <div className="mt-6 border-t pt-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-3">分类标签</h2>
          <div className="flex flex-wrap gap-2">
            <div className="text-xs text-slate-500 mr-1">技术路线：</div>
            {paper.tags.techRoutes.map((r) => (
              <a
                key={r}
                href={`/?techRoute=${r}`}
                className="rounded-md bg-solar-100 text-solar-800 px-2 py-0.5 text-xs font-medium hover:bg-solar-200"
              >
                {TECH_ROUTE_LABELS[r]}
              </a>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            <div className="text-xs text-slate-500 mr-1">研究方向：</div>
            {paper.tags.researchDirections.map((d) => (
              <a
                key={d}
                href={`/?direction=${d}`}
                className="rounded-md bg-emerald-100 text-emerald-800 px-2 py-0.5 text-xs font-medium hover:bg-emerald-200"
              >
                {DIRECTION_LABELS[d]}
              </a>
            ))}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          <StatBox label="引用数" value={paper.citationCount ?? "—"} />
          <StatBox label="开放获取" value={paper.isOpenAccess ? "是 · OA" : "否"} />
          <StatBox label="来源" value={paper.source} />
          <StatBox label="学科分类" value={paper.categories.slice(0, 2).join(", ") || paper.primaryCategory || "—"} />
        </div>
      </div>

      <div className="rounded-2xl border bg-gradient-to-br from-solar-50 to-white p-5">
        <div className="text-xs text-slate-600 leading-relaxed">
          <span className="font-semibold text-solar-800">🔬 阅读提示：</span>
          本页面展示自动抓取与分类的论文信息，内容来源为 arXiv 与 Semantic Scholar。请访问原文链接获取完整正式版本。
        </div>
      </div>
    </article>
  );
}

function StatBox({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border bg-slate-50 p-3">
      <div className="text-[11px] uppercase text-slate-500">{label}</div>
      <div className="text-sm font-semibold text-slate-800 mt-1">{String(value)}</div>
    </div>
  );
}
