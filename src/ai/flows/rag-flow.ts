
'use server';

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase-admin';
import { Document } from '@/lib/types';
import { embed } from 'genkit/ai';

const RagInputSchema = z.object({
  hoaId: z.string(),
  query: z.string(),
});

export async function askQuestionAboutDocsFlow(input: z.infer<typeof RagInputSchema>): Promise<string> {
    const { hoaId, query: userQuery } = input;

    // 1. Fetch relevant documents from Firestore
    // Note: This is a simplified search. A real app would use a vector database
    // or a more sophisticated search service like Algolia.
    const docsRef = collection(db, 'documents');
    const q = query(
      docsRef,
      where('hoaId', '==', hoaId),
      // We can only query for documents visible to residents or public
      where('visibility', 'in', ['residents', 'public']),
      limit(10) // Limit to 10 documents to avoid excessive reads
    );
    const docSnapshots = await getDocs(q);
    const documents = docSnapshots.docs.map(doc => doc.data() as Document);

    if (documents.length === 0) {
        return "I couldn't find any relevant documents to answer your question. Please check if any documents have been uploaded.";
    }

    // 2. For simplicity, we'll just concatenate the document titles and paths.
    // A real RAG implementation would chunk the document *content*.
    const context = documents.map(d => `Document Title: ${d.title} (Path: ${d.filePath})`).join('\n');

    // 3. Define and run the prompt
    const ragPrompt = ai.definePrompt({
        name: 'ragPrompt',
        input: { schema: z.object({ query: z.string(), context: z.string() }) },
        prompt: `You are an AI assistant for a Homeowners Association (HOA).
        Your role is to answer resident questions based ONLY on the official documents provided.
        
        CONTEXT from document list:
        ---
        {{context}}
        ---
        
        QUESTION: "{{query}}"
        
        Based on the context provided, please answer the user's question.
        If the documents do not contain the answer, state that you cannot find the information in the provided documents.
        Do not make up information. Be helpful and concise.
        `,
    });

    const llmResponse = await ragPrompt({ query: userQuery, context });
    
    return llmResponse.text;
}
