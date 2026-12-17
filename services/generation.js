
const MODEL = "gemini-3.6-flash";

async function generateAnswer(question, chunks) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing");
  }

  // Assign temporary IDs to retrieved chunks
  const context = chunks
    .map((chunk, index) => {
    return `
        [Source ID: ${index + 1}]
        File: ${chunk.source}
        Chunk: ${chunk.chunk_index}
        Content: ${chunk.content}
        `;
    })
    .join("\n");

  const prompt = `
        You are a document question-answering assistant.

        Answer the user's question using only the provided context.

        If the context does not contain the answer:
        - Say: "I could not find the answer in the provided documents."
        - Return an empty citations array.

        Citation rules:
        - Cite only sources that directly support your answer.
        - Use the Source ID provided in the context.
        - Do not invent source IDs.
        - Return valid JSON only.

        Context:
        ${context}

        Question:
        ${question}

        Return your response in this exact JSON format:
        {
        "answer": "Your answer here",
        "citations": [1, 2]
        }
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
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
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
    .join("")
    .trim();

  if (!output) {
    throw new Error("Gemini returned an empty response");
  }

  const parsed = JSON.parse(output);

  if (
    typeof parsed.answer !== "string" ||
    !Array.isArray(parsed.citations)
  ) {
    throw new Error("Gemini returned an invalid answer structure");
  }

  return parsed;
}

module.exports = { generateAnswer };
