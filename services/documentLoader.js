
const fs = require("fs");
const path = require("path");
const chunkText = require("../utils/chunkText");

function loadDocuments() {
  const documentsPath = path.join(__dirname, "../documents");

  // Get all text files
  const files = fs.readdirSync(documentsPath)
    .filter(file => file.endsWith(".txt"));

  const allChunks = [];

  for (const file of files) {
    // Read document content
    const filePath = path.join(documentsPath, file);
    const content = fs.readFileSync(filePath, "utf-8");

    // Split document into chunks
    const chunks = chunkText(content, 300, 75);

    // Attach source filename to each chunk
    chunks.forEach((chunk, index) => {
      allChunks.push({
        content: chunk,
        source: file,
        chunkIndex: index
      });
    });
  }

  return allChunks;
}

module.exports = loadDocuments;
