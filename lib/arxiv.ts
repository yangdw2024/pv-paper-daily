import type { Paper } from "@/types/paper";
import { FETCH_CONFIG } from "./config";

interface ArxivEntry {
  id: string;
  title: string;
  summary: string;
  published: string;
  updated: string;
  "arxiv:primary_category"?: { $: { term: string } } | { $: { term: string } }[];
  category?: { $: { term: string } } | { $: { term: string } }[];
  author?: { name: string } | { name: string }[];
  link?: { $: { href: string; title?: string; rel?: string; type?: string } }[];
  "arxiv:doi"?: { _: string };
}

function toArray<T>(x: T | T[] | undefined): T[] {
  if (x === undefined) return [];
  return Array.isArray(x) ? x : [x];
}

function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseArxivId(atomId: string): string {
  const m = atomId.match(/abs\/([\w.\-/]+)/);
  return m ? m[1] : atomId;
}

export async function searchArxiv(
  query: string,
  maxResults: number = FETCH_CONFIG.arxivMaxResults
): Promise<Paper[]> {
  const params = new URLSearchParams({
    search_query: query,
    start: "0",
    max_results: String(maxResults),
    sortBy: "lastUpdatedDate",
    sortOrder: "descending",
  });

  const url = `http://export.arxiv.org/api/query?${params.toString()}`;

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "pv-paper-daily/1.0" },
    });
    if (!res.ok) return [];
    const text = await res.text();
    if (!text.includes("<feed")) return [];
    return parseArxivFeed(text);
  } catch {
    return [];
  }
}

function parseArxivFeed(xml: string): Paper[] {
  const entries = extractTag(xml, "entry");
  const now = new Date().toISOString();
  const papers: Paper[] = [];

  for (const entryXml of entries) {
    const title = cleanText(extractSingle(entryXml, "title"));
    if (!title) continue;
    const summary = cleanText(extractSingle(entryXml, "summary"));
    const id = cleanText(extractSingle(entryXml, "id"));
    const arxivId = parseArxivId(id);
    const published = cleanText(extractSingle(entryXml, "published"));
    const updated = cleanText(extractSingle(entryXml, "updated"));

    const authors = extractTag(entryXml, "author")
      .map((a) => cleanText(extractSingle(a, "name")))
      .filter(Boolean) as string[];

    const primaryCategory = extractAttribute(entryXml, "arxiv:primary_category", "term");
    const categories = extractTag(entryXml, "category")
      .map((c) => c.match(/term="([^"]+)"/)?.[1] || "")
      .filter(Boolean);

    const linkTags = extractTag(entryXml, "link");
    let pdfUrl: string | undefined;
    let htmlUrl: string | undefined;
    for (const link of linkTags) {
      const href = link.match(/href="([^"]+)"/)?.[1];
      const type = link.match(/type="([^"]+)"/)?.[1];
      const title = link.match(/title="([^"]+)"/)?.[1];
      if (!href) continue;
      if (type === "application/pdf" || title === "pdf") pdfUrl = href;
      else if (title === "doi") continue;
      else if (!htmlUrl && type?.includes("html")) htmlUrl = href;
      else if (!htmlUrl) htmlUrl = href;
    }

    const doiMatch = entryXml.match(/<arxiv:doi[^>]*>([^<]+)<\/arxiv:doi>/);
    const doi = doiMatch ? doiMatch[1].trim() : undefined;

    papers.push({
      id: `arxiv:${arxivId}`,
      title,
      summary,
      authors,
      publishedAt: published || now,
      updatedAt: updated,
      source: "arxiv",
      primaryCategory,
      categories,
      doi,
      arxivId,
      pdfUrl,
      htmlUrl: htmlUrl || `https://arxiv.org/abs/${arxivId}`,
      journal: "arXiv",
      journalTier: "preprint",
      tags: { techRoutes: [], researchDirections: [] },
      fetchedAt: now,
      normalizedTitle: normalizeTitle(title),
    });
  }

  return papers;
}

function extractTag(xml: string, tag: string): string[] {
  const regex = new RegExp(`<${tag}[\\s\\S]*?>[\\s\\S]*?</${tag}>`, "gi");
  const matches = xml.match(regex);
  return matches ?? [];
}

function extractSingle(xml: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const m = xml.match(regex);
  return m ? m[1] : "";
}

function extractAttribute(xml: string, tag: string, attr: string): string {
  const regex = new RegExp(`<${tag}[^>]*?${attr}="([^"]+)"`, "i");
  const m = xml.match(regex);
  return m ? m[1] : "";
}

function cleanText(s: string): string {
  return s.replace(/\s+/g, " ").trim();
}
