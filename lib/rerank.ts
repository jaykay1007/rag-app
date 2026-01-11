/**
 * Re-rank search results based on query relevance
 * This post-processes search results to improve ordering
 */
export function rerankResults(
  query: string,
  results: Array<{ id: number; content: string; similarity: number }>
) {
  const queryLower = query.toLowerCase();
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

  const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const queryTerms = queryLower
    .split(/[^a-z0-9]+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 2 && !stopwords.has(w));

  return results.map(result => {
    let score = result.similarity;
    const contentLower = result.content.toLowerCase();

     // Lexical match ratio: prefer chunks that contain more of the meaningful query terms
     const termHits = queryTerms.reduce((count, term) => {
       const re = new RegExp(`\\b${escapeRegex(term)}\\b`, "i");
       return count + (re.test(contentLower) ? 1 : 0);
     }, 0);

     const matchRatio = queryTerms.length > 0 ? termHits / queryTerms.length : 0;
     score += matchRatio * 0.45;

    // Boost score for exact query match
    if (contentLower.includes(queryLower)) {
      score += 0.2;
    }

    // Boost for each query term found
    queryTerms.forEach(term => {
      const re = new RegExp(`\\b${escapeRegex(term)}\\b`, "i");
      if (re.test(contentLower)) {
        score += 0.05;
      }
    });

    // Boost for term frequency
    const termFrequency = queryTerms.reduce((count, term) => {
      const matches = contentLower.match(new RegExp(`\\b${escapeRegex(term)}\\b`, 'gi'));
      return count + (matches ? matches.length : 0);
    }, 0);
    score += termFrequency * 0.02;

    // Boost for terms at the beginning of content
    if (queryTerms.some(term => contentLower.startsWith(term))) {
      score += 0.1;
    }

    return {
      ...result,
      originalSimilarity: result.similarity,
      rerankedScore: Math.min(score, 1.0), // Cap at 1.0
    };
  }).sort((a, b) => b.rerankedScore - a.rerankedScore);
}
