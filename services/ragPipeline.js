
const { hybridSearch } = require("./hybridSearch");
const { rerankChunks } = require("./reranking");
const { generateAnswer } = require("./generation");

async function answerQuestion(question) {
  // 1. Hybrid retrieval
  const hybridResults = await hybridSearch(question);

  if (hybridResults.length === 0) {
    return {
      answer: "I could not find relevant information in the provided documents.",
      sources: [],
      retrievedChunks: 0,
    };
  }

  // 2. Reranking
  const rerankedChunks = await rerankChunks(
    question,
    hybridResults
  );

  // 3. Generate structured answer
  const result = await generateAnswer(
    question,
    rerankedChunks
  );

  // 4. Validate citation IDs and map them to real chunks
  const validCitationIds = [
    ...new Set(
      result.citations.filter(
        (id) =>
          Number.isInteger(id) &&
          id >= 1 &&
          id <= rerankedChunks.length
      )
    ),
  ];

  const sources = validCitationIds.map((id) => ({
    source: rerankedChunks[id - 1].source,
    chunk_index: rerankedChunks[id - 1].chunk_index,
  }));

  return {
    answer: result.answer,
    sources,
    retrievedChunks: rerankedChunks.length,
  };
}

module.exports = { answerQuestion };
