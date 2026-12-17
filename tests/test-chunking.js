
const fs = require("fs");
const chunkText = require("./utils/chunkText");

// Read our Redis document
const text = fs.readFileSync(
  "./documents/redis.txt",
  "utf-8"
);

// Generate chunks
const chunks = chunkText(text, 100, 20);

// Display results
console.log("Total chunks:", chunks.length);

chunks.forEach((chunk, index) => {
  console.log(`\nChunk ${index + 1}:`);
  console.log(chunk);
  console.log("Length:", chunk.length);
});
