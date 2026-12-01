import { NextResponse } from "next/server";
import { exportAllPapersJson, getHotPapers } from "@/lib/kv";
import type { Paper, ResearchDirection, TechRoute } from "@/types/paper";
import { EXCLUDE_KEYWORDS } from "@/lib/config";

export const revalidate = 0;
export const dynamic = "force-dynamic";

interface QueryParams {
  q?: string;
  techRoute?: string;
  direction?: string;
  exclude?: string;
  onlyOpen?: string;
  onlyHighTier?: string;
  page?: string;
  pageSize?: string;
  scope?: string;
  rss?: string;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const params: QueryParams = Object.fromEntries(url.searchParams);

  const page = Math.max(1, parseInt(params.page ?? "1"));
  const pageSize = Math.min(100, Math.max(5, parseInt(params.pageSize ?? "20")));

  const papers =
    params.scope === "all" ? await exportAllPapersJson() : await getHotPapers(200);

  const q = params.q?.toLowerCase().trim();
  const techRoute = params.techRoute as TechRoute | undefined;
  const direction = params.direction as ResearchDirection | undefined;
  const excludes = (params.exclude ?? "")
    .split(",")
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
  const onlyOpen = params.onlyOpen === "1";
  const onlyHighTier = params.onlyHighTier === "1";
  const allExcludes = [...excludes, ...EXCLUDE_KEYWORDS.map((x) => x.toLowerCase())];

  let filtered = papers.filter((p) => {
    if (techRoute && !p.tags.techRoutes.includes(techRoute)) return false;
    if (direction && !p.tags.researchDirections.includes(direction)) return false;
    if (onlyOpen && !p.isOpenAccess) return false;
    if (onlyHighTier && !(p.journalTier === "Q1" || p.journalTier === "Q2")) return false;

    const haystack = `${p.title} ${p.summary} ${p.authors.join(" ")}`.toLowerCase();
    if (q && !haystack.includes(q)) return false;
    if (allExcludes.some((x) => x && haystack.includes(x))) return false;

    return true;
  });

  filtered = filtered.sort((a, b) => {
    const aTier = scoreTier(a.journalTier);
    const bTier = scoreTier(b.journalTier);
    if (aTier !== bTier) return bTier - aTier;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });

  if (params.rss) {
    return rssResponse(filtered.slice(0, 50));
  }

  const start = (page - 1) * pageSize;
  const items = filtered.slice(start, start + pageSize);

  return NextResponse.json({
    totalCount: filtered.length,
    page,
    pageSize,
    items,
  });
}

function scoreTier(tier?: string): number {
  if (tier === "Q1") return 4;
  if (tier === "Q2") return 3;
  if (tier === "unknown") return 1;
  return 2;
}

function rssResponse(papers: Paper[]) {
  const items = papers
    .map((p) => {
      const link = p.htmlUrl ?? p.pdfUrl ?? "#";
      const desc = escapeXml(p.summary?.slice(0, 600) ?? "");
      const techs = p.tags.techRoutes.join(",");
      const dirs = p.tags.researchDirections.join(",");
      const pubDate = new Date(p.publishedAt).toUTCString();
      return `    <item>
      <title>${escapeXml(p.title)}</title>
      <link>${link}</link>
      <description>${desc}</description>
      <pubDate>${pubDate}</pubDate>
      <category>${techs} | ${dirs}</category>
      <guid isPermaLink="false">${p.id}</guid>
    </item>`;
    })
    .join("\n");

  const body = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0">
  <channel>
    <title>光伏论文日报</title>
    <link>https://example.com</link>
    <description>Daily photovoltaic research papers</description>
    <language>en-us</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "s-maxage=3600, stale-while-revalidate",
    },
  });
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
