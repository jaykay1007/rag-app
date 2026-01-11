import { desc, sql } from "drizzle-orm";
import { db } from "./db-config";
import { documents } from "./db-schema";
import { searchDocuments } from "./search";

/**
 * Hybrid search: Combines semantic (vector) search with keyword (BM25-like) search
 * This catches both conceptually similar content AND exact keyword matches
 */
export async function hybridSearch(
  query: string,
  limit: number = 5,
  semanticThreshold: number = 0.3
) {
  // Run semantic search
  const semanticResults: Array<{ id: number; content: string; similarity: number }> =
    await searchDocuments(query, limit, semanticThreshold);
  
  // Run keyword search (case-insensitive text matching)
  const stopwords = new Set([
    "a",
    "an",
    "and",
    "are",
    "as",
    "at",
    "be",
    "but",
    "by",
    "for",
    "from",
    "how",
    "i",
    "in",
    "is",
    "it",
    "of",
    "on",
    "or",
    "our",
    "that",
    "the",
    "this",
    "to",
    "was",
    "we",
    "what",
    "whats",
    "when",
    "where",
    "who",
    "why",
    "with",
    "you",
    "your",
  ]);

  const keywords = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 2 && !stopwords.has(w));

  const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  let keywordResults: Array<{ id: number; content: string; similarity: number }> = [];

  if (keywords.length > 0) {
    const keywordConditions = keywords.map((keyword) => {
      const escaped = escapeRegex(keyword);
      const pattern = `\\m${escaped}\\M`;
      return sql`${documents.content} ~* ${pattern}`;
    });

    const minMatches = Math.min(2, keywords.length);

    const matchCount = sql<number>`(
      ${sql.join(
        keywordConditions.map((cond) => sql`CASE WHEN ${cond} THEN 1 ELSE 0 END`),
        sql` + `
      )}
    )`;

    const keywordRows = await db
      .select({
        id: documents.id,
        content: documents.content,
        matchCount,
      })
      .from(documents)
      .where(sql`${matchCount} >= ${minMatches}`)
      .orderBy(desc(matchCount))
      .limit(Math.max(limit * 10, limit));

    keywordResults = keywordRows
      .map((r) => {
        const contentLower = r.content.toLowerCase();
        let hits = 0;
        for (const k of keywords) {
          const kEscaped = escapeRegex(k);
          const re = new RegExp(`\\b${kEscaped}\\b`, "i");
          if (re.test(contentLower)) {
            hits += 1;
          }
        }

        const matchRatio = hits / keywords.length;
        const similarity = Math.min(0.4 + 0.55 * matchRatio, 0.95);

        return {
          id: r.id,
          content: r.content,
          similarity,
        };
      })
      .filter((r) => r.similarity > 0.45);
  }

  // Merge and deduplicate results
  const resultMap = new Map<
    number,
    { id: number; content: string; similarity: number; source: "semantic" | "keyword" | "hybrid" }
  >();
  
  // Add semantic results
  semanticResults.forEach(r => {
    resultMap.set(r.id, { ...r, source: 'semantic' });
  });
  
  // Add keyword results (prefer if higher score)
  keywordResults.forEach(r => {
    const existing = resultMap.get(r.id);
    if (!existing) {
      resultMap.set(r.id, { ...r, source: "keyword" });
      return;
    }

    if (r.similarity > existing.similarity) {
      resultMap.set(r.id, { ...r, source: "hybrid" });
    } else {
      resultMap.set(r.id, { ...existing, source: "hybrid" });
    }
  });

  // Sort by similarity and return top results
  const mergedResults = Array.from(resultMap.values())
    .sort((a, b) => (b.similarity as number) - (a.similarity as number))
    .slice(0, limit);

  console.log(`[Hybrid Search] Semantic: ${semanticResults.length}, Keyword: ${keywordResults.length}, Merged: ${mergedResults.length}`);
  
  return mergedResults;
}
