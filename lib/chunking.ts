import {RecursiveCharacterTextSplitter} from '@langchain/textsplitters';

// Improved chunking with better separators and larger context window
export const textSplitter = new RecursiveCharacterTextSplitter({
    chunkSize: 900,        // Increased for more context per chunk
    chunkOverlap: 250,     // Larger overlap to maintain continuity
    separators: [
        "\n\n",            // Paragraph breaks (highest priority)
        "\n● ",            // Bullet lists
        "\n• ",            // Bullet lists (alt)
        "\n- ",            // Dash lists
        "\n",              // Line breaks
        ". ",              // Sentence endings
        "! ",              // Exclamation sentences
        "? ",              // Question sentences
        "; ",              // Semi-colons
        ", ",              // Commas
        " ",               // Words
        ""                 // Characters (last resort)
    ]
})

export async function chunkContent(content:string){
    const chunks = await textSplitter.splitText(content.trim());
    console.log(`[Chunking] Created ${chunks.length} chunks from ${content.length} characters`);
    return chunks;
}