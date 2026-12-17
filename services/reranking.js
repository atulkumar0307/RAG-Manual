
const MODEL = "gemini-3.6-flash"; // Reuse the model configured in generation.js

async function rerankChunks(question, chunks) {
  if (!chunks.length) {
    return [];
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  // Give every chunk a temporary ID
  const candidates = chunks.map((chunk, index) => ({
    id: index,
    source: chunk.source,
    content: chunk.content,
  }));

  const prompt = `
    You are a document relevance ranking system.

    Evaluate how relevant each document chunk is to the user's question.

    Question:
    ${question}

    Document chunks:
    ${JSON.stringify(candidates)}

    Return only valid JSON in this exact format:
    {
    "ranked_ids": [2, 0, 1]
    }

    Rules:
    - Order IDs from most relevant to least relevant.
    - Include every provided ID exactly once.
    - Do not invent IDs.
    - Do not modify document content.
    `;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
        },
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(JSON.stringify(data));
  }

  const output = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("");

  if (!output) {
    throw new Error("Gemini returned an empty reranking response");
  }

  const parsed = JSON.parse(output);
  const rankedIds = parsed.ranked_ids;

  // Validate the returned IDs
  const validIds =
    Array.isArray(rankedIds) &&
    rankedIds.length === chunks.length &&
    new Set(rankedIds).size === chunks.length &&
    rankedIds.every(
      (id) => Number.isInteger(id) && id >= 0 && id < chunks.length
    );

  if (!validIds) {
    throw new Error("Gemini returned invalid ranking IDs");
  }

  // Return original chunks in the new order
  return rankedIds.map((id, index) => ({
    ...chunks[id],
    rerank_position: index + 1,
  }));
}

module.exports = { rerankChunks };
