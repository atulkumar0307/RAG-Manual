
const pool = require("../config/db");

async function saveChunks(chunks) {
  for (const chunk of chunks) {
    const embedding = `[${chunk.embedding.join(",")}]`;

    await pool.query(
      `INSERT INTO document_chunks
       (content, source, chunk_index, embedding)
       VALUES ($1, $2, $3, $4::vector)`,
      [
        chunk.content,
        chunk.source,
        chunk.chunkIndex,
        embedding,
      ]
    );
  }

  return {
    saved: chunks.length,
  };
}

module.exports = { saveChunks };
