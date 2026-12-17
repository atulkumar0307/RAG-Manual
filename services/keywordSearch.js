
const pool = require("../config/db");

async function searchByKeyword(query, limit = 3) {
  const result = await pool.query(
    `SELECT
       content,
       source,
       chunk_index,
       ts_rank(
         to_tsvector('english', content),
         plainto_tsquery('english', $1)
       ) AS keyword_rank
     FROM document_chunks
     WHERE to_tsvector('english', content)
           @@ plainto_tsquery('english', $1)
     ORDER BY keyword_rank DESC
     LIMIT $2`,
    [query, limit]
  );

  return result.rows;
}

module.exports = { searchByKeyword };
