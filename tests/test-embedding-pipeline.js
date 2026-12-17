require("dotenv").config();

const generateDocumentEmbeddings = require("./services/embeddingPipeline");

async function main() {
  const results = await generateDocumentEmbeddings();

  console.log("Total embedded chunks:", results.length);

  results.forEach((item, index) => {
    console.log({
      index,
      source: item.source,
      chunkIndex: item.chunkIndex,
      dimensions: item.embedding.length,
    });
  });
}

main().catch(console.error);