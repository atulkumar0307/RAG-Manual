
const { generateEmbedding } = require("./embedding");
const { retrieveChunks } = require("./retrieval");
const { searchByKeyword } = require("./keywordSearch");

async function hybridSearch(question, limit = 3) {
  // 1. Generate embedding for the user's question
  const queryEmbedding = await generateEmbedding(
    question,
    "RETRIEVAL_QUERY"
  );

  // 2. Run both retrieval methods
  const [vectorResults, keywordResults] = await Promise.all([
    retrieveChunks(queryEmbedding, 3),
    searchByKeyword(question, 3),
  ]);

  // 3. Store unique chunks
  const combinedResults = new Map();

  function addResults(results, searchType) {
    results.forEach((chunk, index) => {
      const key = `${chunk.source}:${chunk.chunk_index}`;

      if (!combinedResults.has(key)) {
        combinedResults.set(key, {
          ...chunk,
          vector_rank: null,
          keyword_rank: null,
          rrf_score: 0,
        });
      }

      const item = combinedResults.get(key);
      const rank = index + 1;

      // 4. Add RRF contribution
      item.rrf_score += 1 / (60 + rank);

      if (searchType === "vector") {
        item.vector_rank = rank;
      } else {
        item.keyword_rank = rank;
      }
    });
  }

  addResults(vectorResults, "vector");
  addResults(keywordResults, "keyword");

  // 5. Sort by combined RRF score
  return [...combinedResults.values()]
    .sort((a, b) => b.rrf_score - a.rrf_score)
    .slice(0, limit);
}

module.exports = { hybridSearch };
