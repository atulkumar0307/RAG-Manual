const loadDocuments = require("./documentLoader");
const { generateEmbedding } = require("./embedding");
const { saveChunks } = require("./vectorStore");

async function generateDocumentEmbeddings() {
  const chunks = loadDocuments();

  const embeddedChunks = [];

  for (const chunk of chunks) {
    const embedding = await generateEmbedding(chunk.content);

    embeddedChunks.push({
      ...chunk,
      embedding,
    });
  }

  const result = await saveChunks(embeddedChunks);

  return result;
}

module.exports = generateDocumentEmbeddings;