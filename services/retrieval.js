
const pool = require("../config/db");

async function retrieveChunks(
  queryEmbedding,
  limit = 3,
  threshold = 0.40
) {
  const embedding = `[${queryEmbedding.join(",")}]`;

  const result = await pool.query(
    `SELECT
       content,
       source,
       chunk_index,
       embedding <=> $1::vector AS distance
     FROM document_chunks
     WHERE embedding <=> $1::vector <= $2
     ORDER BY distance ASC
     LIMIT $3`,
    [embedding, threshold, limit]
  );

  return result.rows;
}

module.exports = { retrieveChunks };
