import type { Paper } from "@/types/paper";
import { DIRECTION_LABELS, TECH_ROUTE_LABELS } from "@/types/paper";
import { JournalBadge } from "./JournalBadge";
import { AddToCollectionButton } from "./UserMenu";

export function PaperCard({ paper }: { paper: Paper }) {
  const pubDate = new Date(paper.publishedAt).toISOString().slice(0, 10);

  return (
    <article className="rounded-xl border bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="mb-2">
            <JournalBadge journal={paper.journal} existingTier={paper.journalTier} compact />
          </div>
          <h3 className="text-base font-semibold text-slate-900 leading-snug">
            <a
              href={`/papers/by/${encodeURIComponent(paper.id)}`}
              className="hover:text-solar-700"
            >
              {paper.title}
            </a>
          </h3>
          <div className="mt-1 text-xs text-slate-500">
            {paper.authors.slice(0, 4).join(", ")}
            {paper.authors.length > 4 ? " et al." : ""} · {paper.journal || paper.source} · {pubDate}
          </div>
        </div>
        <AddToCollectionButton
          paper={{
            id: paper.id,
            title: paper.title,
            journal: paper.journal,
            summary: paper.summary,
            htmlUrl: paper.htmlUrl || paper.pdfUrl,
          }}
        />
      </div>

      {paper.summary && (
        <p className="mt-3 text-sm text-slate-600 leading-relaxed line-clamp-3">
          {paper.summary}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {paper.tags.techRoutes.map((r) => (
          <span
            key={r}
            className="rounded-md bg-solar-100 text-solar-800 px-2 py-0.5 text-xs font-medium"
          >
            {TECH_ROUTE_LABELS[r]}
          </span>
        ))}
        {paper.tags.researchDirections.map((d) => (
          <span
            key={d}
            className="rounded-md bg-emerald-100 text-emerald-800 px-2 py-0.5 text-xs font-medium"
          >
            {DIRECTION_LABELS[d]}
          </span>
        ))}
        <span className="ml-auto flex items-center gap-2 text-xs text-slate-500">
          {typeof paper.citationCount === "number" && paper.citationCount > 0 && (
            <span>引用 {paper.citationCount}</span>
          )}
          {paper.isOpenAccess && <span className="text-emerald-700 font-medium">OA</span>}
          {paper.pdfUrl && (
            <a
              href={paper.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-solar-700"
            >
              PDF
            </a>
          )}
        </span>
      </div>
    </article>
  );
}
