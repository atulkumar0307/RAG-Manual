
require("dotenv").config();

const { generateEmbedding } = require("./services/embedding");

async function main() {
  const text = "Redis is an in-memory data store.";

  const embedding = await generateEmbedding(text);

  console.log("Vector dimensions:", embedding.length);
  console.log("First 5 values:", embedding.slice(0, 5));
}

main().catch(console.error);
