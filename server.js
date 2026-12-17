
require("dotenv").config();
const express = require("express");
const pool = require("./config/db");

const generateDocumentEmbeddings = require("./services/embeddingPipeline");
const { retrieveRelevantChunks } = require("./services/retrievalPipeline");
const { answerQuestion } = require("./services/ragPipeline");
const { searchByKeyword } = require("./services/keywordSearch");
const { hybridSearch } = require("./services/hybridSearch");
const { rerankChunks } = require("./services/reranking");

const app = express();
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "RAG Document Assistant API is running",
  });
});

app.post("/api/ingest", async (req, res) => {
  try {
    const result = await generateDocumentEmbeddings();

    res.json({
      message: "Documents ingested successfully",
      savedChunks: result.saved,
    });
  } catch (error) {
    console.error("Ingestion failed:", error);

    res.status(500).json({
      message: "Document ingestion failed",
      error: error.message,
    });
  }
});

app.post("/api/retrieve", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        message: "Please provide a valid question",
      });
    }

    const chunks = await retrieveRelevantChunks(question);

    res.json({
      question,
      totalResults: chunks.length,
      results: chunks,
    });
  } catch (error) {
    console.error("Retrieval failed:", error);

    res.status(500).json({
      message: "Document retrieval failed",
      error: error.message,
    });
  }
});

app.post("/api/ask", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        message: "Please provide a valid question",
      });
    }

    const result = await answerQuestion(question.trim());

    res.json({
      question: question.trim(),
      answer: result.answer,
      sources: result.sources,
      retrievedChunks: result.retrievedChunks,
    });
  } catch (error) {
    console.error("RAG pipeline failed:", error);

    res.status(500).json({
      message: "Failed to generate answer",
      error: error.message,
    });
  }
});

app.post("/api/keyword-search", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        message: "Please provide a valid question",
      });
    }

    const results = await searchByKeyword(question.trim());

    res.json({
      question: question.trim(),
      totalResults: results.length,
      results,
    });
  } catch (error) {
    console.error("Keyword search failed:", error);

    res.status(500).json({
      message: "Keyword search failed",
      error: error.message,
    });
  }
});

app.post("/api/hybrid-search", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        message: "Please provide a valid question",
      });
    }

    const results = await hybridSearch(question.trim());

    res.json({
      question: question.trim(),
      totalResults: results.length,
      results,
    });
  } catch (error) {
    console.error("Hybrid search failed:", error);

    res.status(500).json({
      message: "Hybrid search failed",
      error: error.message,
    });
  }
});

app.post("/api/rerank", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        message: "Please provide a valid question",
      });
    }

    // First retrieve candidates using hybrid search
    const chunks = await hybridSearch(question.trim());

    // Then rerank those candidates using Gemini
    const results = await rerankChunks(question.trim(), chunks);

    res.json({
      question: question.trim(),
      totalResults: results.length,
      results,
    });
  } catch (error) {
    console.error("Reranking failed:", error);

    res.status(500).json({
      message: "Reranking failed",
      error: error.message,
    });
  }
});

pool.query("SELECT NOW()")
  .then((result) => {
    console.log("PostgreSQL connected successfully");
    console.log("Database time:", result.rows[0].now);
  })
  .catch((error) => {
    console.error("PostgreSQL connection failed:", error.message);
  });

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
