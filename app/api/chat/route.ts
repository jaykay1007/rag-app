// src/app/api/chat/route.ts
import {
  streamText,
  UIMessage,
  convertToModelMessages,
  tool,
  InferUITools,
  UIDataTypes,
  stepCountIs,
} from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import { hybridSearch } from "@/lib/hybrid-search";
import { rerankResults } from "@/lib/rerank";

const tools = {
  searchKnowledgeBase: tool({
    description: "Search the knowledge base for relevant information from uploaded documents. You should ALWAYS use this tool before answering any question.",
    inputSchema: z.object({
      query: z.string().describe("A clear, specific search query based on the user's question. Use natural language."),
    }),
    execute: async ({ query }) => {
      try {
        console.log(`[Tool Called] searchKnowledgeBase with query: "${query}"`);
        
        // Hybrid search to capture both semantic similarity and exact keyword matches
        const rawResults = await hybridSearch(query, 50, 0.1);

        if (rawResults.length === 0) {
          console.log(`[Tool Result] No results found for: "${query}"`);
          return "No relevant information found in the knowledge base.";
        }

        // Log all results for debugging
        console.log(`[Tool Result] Found ${rawResults.length} results:`);
        rawResults.slice(0, 3).forEach((r, i) => {
          console.log(`  [${i + 1}] Score: ${r.similarity.toFixed(3)} | Preview: ${r.content.substring(0, 100)}...`);
        });

        // Re-rank results based on query relevance
        const rerankedResults = rerankResults(query, rawResults);
        const results = rerankedResults.slice(0, 5); // Take top 5 after reranking

        console.log(`[Reranking] Top 3 after reranking:`);
        results.slice(0, 3).forEach((r, i) => {
          console.log(`  [${i + 1}] Original: ${r.originalSimilarity.toFixed(3)} -> Reranked: ${r.rerankedScore.toFixed(3)} | Preview: ${r.content.substring(0, 80)}...`);
        });
        
        // Format results for the AI with reranked scores
        const formattedResults = results
          .map((r, i) => `[Document ${i + 1}] (Relevance: ${(r.rerankedScore * 100).toFixed(1)}%)\n${r.content}`)
          .join("\n\n");

        return formattedResults;
      } catch (error) {
        console.error("Search error:", error);
        return "Error searching the knowledge base.";
      }
    },
  }),
};

export type ChatTools = InferUITools<typeof tools>;
export type ChatMessage = UIMessage<never, UIDataTypes, ChatTools>;

export async function POST(req: Request) {
  try {
    console.log("============================================");
    console.log("[API /chat] Request received");
    const { messages }: { messages: ChatMessage[] } = await req.json();
    console.log(`[API /chat] Messages count: ${messages.length}`);
    const modelMessages = await convertToModelMessages(messages);

    const result = streamText({
      model: openai("gpt-4o-mini"),
      messages: modelMessages,
      tools,
      system: `You are a helpful assistant with access to a knowledge base through the searchKnowledgeBase tool.

CRITICAL: You MUST use the searchKnowledgeBase tool for EVERY user question. The knowledge base contains uploaded documents with various types of information.

When you receive search results:
- ALWAYS prioritize the knowledge base information over your general knowledge
- If results are found, base your answer ONLY on those results
- Cite the document numbers when referencing information
- If no results are found, THEN you may provide general information but clearly state: "I couldn't find this information in the uploaded documents."

Answer style:
- Be concise and direct
- Focus on answering the specific question
- Only reference information that's actually in the search results`,
      stopWhen: stepCountIs(7)
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("Error streaming chat completion:", error);
    return new Response("Failed to stream chat completion", { status: 500 });
  }
}