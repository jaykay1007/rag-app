import { cosineDistance, desc, gt, sql } from "drizzle-orm";
import { db } from "./db-config";
import { documents } from "./db-schema";
import { generateEmbedding } from "./embeddings";

export async function searchDocuments(
  query: string,
  limit: number = 5,
  threshold: number = 0.3
) {
  const embedding = await generateEmbedding(query);
  const similarity = sql<number>`1 - (${cosineDistance(
    documents.embedding,
    embedding
  )})`;

  const similarDocuments = await db
    .select({
      id: documents.id,
      content: documents.content,
      similarity,
    })
    .from(documents)
    .where(gt(similarity, threshold))
    .orderBy(desc(similarity))
    .limit(limit);

  console.log(`[RAG Search] Query: "${query}"`);
  console.log(`[RAG Search] Threshold: ${threshold}, Limit: ${limit}`);
  console.log(`[RAG Search] Found ${similarDocuments.length} results above threshold`);
  if (similarDocuments.length > 0) {
    console.log(`[RAG Search] Top 3 scores: ${similarDocuments.slice(0, 3).map(d => d.similarity.toFixed(3)).join(', ')}`);
  } else {
    // If no results, try to see what the highest score was
    const allDocs = await db
      .select({
        id: documents.id,
        content: documents.content,
        similarity,
      })
      .from(documents)
      .orderBy(desc(similarity))
      .limit(3);
    
    if (allDocs.length > 0) {
      console.log(`[RAG Search] ⚠️ No results above ${threshold}. Highest scores: ${allDocs.map(d => d.similarity.toFixed(3)).join(', ')}`);
      console.log(`[RAG Search] Consider lowering threshold. Top match preview: "${allDocs[0].content.substring(0, 100)}..."`);
    }
  }

  return similarDocuments;
}
