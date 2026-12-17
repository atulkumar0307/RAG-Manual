
const { generateEmbedding } = require("./embedding");
const { retrieveChunks } = require("./retrieval");

async function retrieveRelevantChunks(question) {
  // Convert user question into an embedding
  const queryEmbedding = await generateEmbedding(
    question,
    "RETRIEVAL_QUERY"
  );

  // Search PostgreSQL using the query embedding
  const chunks = await retrieveChunks(queryEmbedding, 3);

  return chunks;
}

module.exports = { retrieveRelevantChunks };
