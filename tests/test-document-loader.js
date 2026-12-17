
const loadDocuments = require("./services/documentLoader");

const chunks = loadDocuments();

console.log("Total chunks:", chunks.length);
console.log(JSON.stringify(chunks, null, 2));
