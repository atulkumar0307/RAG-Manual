# RAG Document Assistant — Manual Implementation

## 1. Project Overview

RAG Document Assistant is a Retrieval-Augmented Generation (RAG) application built using Node.js, Express.js, PostgreSQL, pgvector and the Google Gemini API.

The project implements a complete RAG pipeline manually, without using frameworks such as LangChain or LlamaIndex.

The primary objective was to understand the internal working of RAG systems by implementing each component independently, using native APIs, custom JavaScript logic and direct database queries.

The system allows users to ask questions about a collection of documents. It retrieves relevant information from those documents and uses an LLM to generate context-aware answers with source references.

### Main Objectives

- Understand the complete RAG architecture.
- Implement document ingestion from scratch.
- Understand text chunking and overlapping.
- Generate embeddings using the Gemini API.
- Store and retrieve embeddings using PostgreSQL and pgvector.
- Implement semantic vector search.
- Implement traditional keyword search.
- Combine retrieval strategies using hybrid search.
- Implement Reciprocal Rank Fusion (RRF).
- Implement LLM-based reranking.
- Generate answers using retrieved context.
- Implement citation mapping and basic validation.
- Understand retrieval and generation failure modes.

---

## 2. Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | Backend runtime |
| Express.js | REST API development |
| JavaScript | Application development |
| Google Gemini API | Embedding generation, reranking and answer generation |
| PostgreSQL 17 | Relational database |
| pgvector | Vector storage and similarity search |
| Docker | Running PostgreSQL with pgvector |
| Postman | API testing |

### Embedding Configuration

| Configuration | Value |
|---|---|
| Embedding model | gemini-embedding-001 |
| Dimensions | 768 |
| Document task type | RETRIEVAL_DOCUMENT |
| Query task type | RETRIEVAL_QUERY |

Gemini API requests were implemented using native JavaScript `fetch`, rather than relying on a framework abstraction.

---

## 3. Original Project Structure

The project initially followed a simple Node.js backend structure.

```text
RAG-Document-Assistant/
│
├── config/
│   └── db.js
│
├── documents/
│   ├── nodejs.txt
│   ├── mongodb.txt
│   └── redis.txt
│
├── services/
│   ├── documentLoader.js
│   ├── embedding.js
│   ├── embeddingPipeline.js
│   ├── vectorStore.js
│   ├── retrieval.js
│   ├── retrievalPipeline.js
│   ├── keywordSearch.js
│   ├── hybridSearch.js
│   ├── reranking.js
│   ├── generation.js
│   └── ragPipeline.js
│
├── utils/
│   └── chunkText.js
│
├── node_modules/
│
├── .env
├── .gitignore
├── package.json
├── package-lock.json
└── server.js
```

### Directory Responsibilities

**config/**

Contains the PostgreSQL connection configuration.

**documents/**

Contains the source text documents used as the knowledge base.

**services/**

Contains the core RAG implementation, including ingestion, embeddings, retrieval, hybrid search, reranking and generation.

**utils/**

Contains reusable utility functions, including the custom text chunking implementation.

**server.js**

Acts as the Express application entry point and exposes the RAG functionality through REST API endpoints.

---

## 4. System Architecture

The application consists of two major workflows:

1. Document ingestion pipeline.
2. Question answering pipeline.

### 4.1 Document Ingestion Pipeline

The ingestion pipeline processes source documents and stores their vector representations in PostgreSQL.

```text
        Source Documents
               |
               v
        Document Loader
               |
               v
          Text Chunking
               |
               v
       Embedding Generation
               |
               v
          Vector Storage
               |
               v
        PostgreSQL + pgvector
```

### Workflow

1. Read source `.txt` documents.
2. Extract their text content.
3. Split the content into smaller chunks.
4. Generate an embedding for each chunk.
5. Attach source metadata and chunk indexes.
6. Store the original text and corresponding embeddings in PostgreSQL.

### 4.2 Question Answering Pipeline

The question answering pipeline retrieves relevant information and generates an answer using Gemini.

```text
             User Question
                   |
                   v
            Hybrid Search
                   |
          +--------+--------+
          |                 |
          v                 v
      Vector Search    Keyword Search
          |                 |
          +--------+--------+
                   |
                   v
          Reciprocal Rank Fusion
                   |
                   v
               Reranking
                   |
                   v
          Relevant Document Chunks
                   |
                   v
           Gemini Generation
                   |
                   v
          Citation ID Validation
                   |
                   v
             Final Answer
```

---

## 5. Detailed Implementation

### 5.1 Document Loading

**File:** `services/documentLoader.js`

Responsible for loading source documents from the `documents/` directory.

Implementation responsibilities:

- Read `.txt` files using Node.js filesystem APIs.
- Extract document content.
- Identify the source filename.
- Pass content to the chunking utility.
- Attach source metadata to each generated chunk.

Each chunk maintains its original document filename so that its source can be identified later.

### 5.2 Text Chunking

**File:** `utils/chunkText.js`

Documents are divided into smaller text segments called chunks.

Current configuration:

| Parameter | Value |
|---|---:|
| Chunk size | 300 characters |
| Overlap | 75 characters |
| Step size | 225 characters |

The chunking utility uses JavaScript string slicing to create chunks.

**Why chunking is necessary**

Passing an entire large document to an LLM for every question can be inefficient and expensive.

Chunking allows the system to retrieve only the relevant portions of a document instead of processing the entire document.

**Why overlap is useful**

Overlap preserves some contextual information between consecutive chunks and reduces the possibility of losing information at chunk boundaries.

Note: The initial sample documents were short enough to fit within a single 300-character chunk. Therefore, the overlap behavior was not meaningfully exercised by those documents.

### 5.3 Embedding Generation

**File:** `services/embedding.js`

Embeddings convert text into numerical vector representations.

The application uses Google's Gemini embedding API.

Configuration:

- Model: `gemini-embedding-001`
- Dimensions: 768

Two task types are used:

**RETRIEVAL_DOCUMENT**

Used when generating embeddings for document chunks during ingestion.

**RETRIEVAL_QUERY**

Used when generating embeddings for user questions during retrieval.

The purpose is to represent documents and queries appropriately for retrieval.

### 5.4 Embedding Pipeline

**File:** `services/embeddingPipeline.js`

Coordinates the complete document ingestion process.

Responsibilities:

1. Load documents.
2. Generate chunks.
3. Generate embeddings for each chunk.
4. Pass the generated chunks and embeddings to the vector store.
5. Save the processed data in PostgreSQL.

The embedding pipeline acts as the coordinator between document loading, embedding generation and vector storage.

### 5.5 Vector Storage

**File:** `services/vectorStore.js`

Stores document chunks and their embeddings in PostgreSQL using pgvector.

Database:

`rag_learning`

Table:

`document_chunks`

The table stores:

| Column | Description |
|---|---|
| id | Unique chunk identifier |
| content | Original document chunk |
| source | Original filename |
| chunk_index | Position of the chunk |
| embedding | 768-dimensional vector |

Both the original content and embedding are stored.

The original content is used for keyword search and context generation, while the embedding is used for semantic retrieval.

### 5.6 Vector Retrieval

**File:** `services/retrieval.js`

Implements semantic similarity search using pgvector.

The system compares a query embedding against stored document embeddings.

It uses the cosine distance operator:

`<=>`

Important concepts:

- Vector similarity
- Cosine distance
- Top-K retrieval
- Similarity threshold

Current configuration:

| Parameter | Value |
|---|---:|
| Top-K | 3 |
| Distance threshold | 0.40 |

Lower cosine distance indicates greater similarity.

The threshold is an experimental starting value and has not been calibrated using a formal evaluation dataset.

### 5.7 Retrieval Pipeline

**File:** `services/retrievalPipeline.js`

Coordinates query embedding generation and vector retrieval.

Workflow:

1. Accept the user's question.
2. Generate a query embedding using `RETRIEVAL_QUERY`.
3. Pass the embedding to the retrieval service.
4. Retrieve the most relevant document chunks.
5. Return the retrieved chunks with similarity information.

### 5.8 Keyword Search

**File:** `services/keywordSearch.js`

Implements traditional keyword-based retrieval using PostgreSQL full-text search.

PostgreSQL functions and operators used:

- `to_tsvector('english', content)`
- `plainto_tsquery('english', $1)`
- `@@`
- `ts_rank()`

Unlike vector retrieval, keyword search operates directly on the original document content.

**Example distinction**

A vector search can identify conceptually related content even when the exact search terms are absent.

Keyword search focuses on matching terms and linguistic representations in the document.

Both approaches provide different retrieval strengths.

### 5.9 Hybrid Search

**File:** `services/hybridSearch.js`

Combines vector search and keyword search into a unified retrieval strategy.

The implementation:

1. Generates an embedding for the user question.
2. Executes vector retrieval.
3. Executes keyword retrieval.
4. Runs both retrieval operations in parallel.
5. Merges the results.
6. Identifies duplicate chunks using source and chunk index.
7. Applies Reciprocal Rank Fusion.
8. Returns the highest-ranked results.

**Why hybrid search?**

Vector search provides semantic understanding, while keyword search can capture exact terminology.

Combining both can improve retrieval coverage compared with relying on only one retrieval strategy.

### 5.10 Reciprocal Rank Fusion (RRF)

Implemented inside:

`services/hybridSearch.js`

RRF combines rankings from multiple retrieval systems.

Formula:

`RRF Score = Σ 1 / (k + rank)`

Where:

- `k` is a ranking constant.
- `rank` represents the position of a document in an individual retrieval result.
- Scores from individual retrieval systems are added together.

Current implementation:

`k = 60`

A chunk appearing in multiple retrieval lists can receive a stronger combined ranking.

### 5.11 Reranking

**File:** `services/reranking.js`

Reranking improves the order of candidate document chunks after retrieval.

The implementation uses Gemini to evaluate the relevance of retrieved chunks against the user's question.

Workflow:

1. Receive the question and hybrid retrieval results.
2. Assign temporary IDs to candidate chunks.
3. Send the question and candidate content to Gemini.
4. Request ranked candidate IDs in JSON format.
5. Validate returned IDs.
6. Map the ranked IDs back to the original chunks.
7. Return the reordered candidates.

**Retrieval vs Reranking**

| Retrieval | Reranking |
|---|---|
| Finds candidate chunks | Reorders candidate chunks |
| Uses vector and keyword search | Uses Gemini relevance assessment |
| Focuses on candidate recall | Focuses on candidate ordering |

The current implementation uses LLM-based reranking as a learning experiment rather than a dedicated cross-encoder reranking model.

### 5.12 Answer Generation

**File:** `services/generation.js`

Generates the final response using Gemini.

The generation process receives:

- User question
- Reranked document chunks
- Temporary source IDs

The model is instructed to generate a JSON response.

Expected response format:

```json
{
  "answer": "Generated answer based on retrieved context.",
  "citations": [1, 2]
}
```

The backend parses the JSON and validates the response structure.

### 5.13 Citation Mapping

Implemented inside:

`services/ragPipeline.js`

The generation model returns temporary citation IDs corresponding to the supplied chunks.

The backend:

1. Checks that citation IDs are integers.
2. Checks that they are within the valid chunk range.
3. Removes duplicate citation IDs.
4. Maps the IDs to the original source filenames and chunk indexes.
5. Returns the mapped sources with the generated answer.

This provides basic citation reference validation.

Important limitation: This validates citation references and their mapping, but does not independently verify whether the cited chunk semantically supports every statement in the answer.

### 5.14 Complete RAG Pipeline

**File:** `services/ragPipeline.js`

Acts as the main orchestrator of the question answering workflow.

Execution sequence:

1. Execute hybrid search.
2. Check whether relevant chunks were found.
3. Execute Gemini-based reranking.
4. Generate the answer using retrieved context.
5. Validate citation IDs.
6. Map citations to source metadata.
7. Return the final response.

If no relevant chunks are retrieved, the pipeline returns a predefined fallback response instead of generating an unsupported answer.

---

## 6. API Development

**File:** `server.js`

Express.js exposes the manual RAG functionality through REST API endpoints.

### Available Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Verify API server status |
| POST | `/api/ingest` | Load documents and generate embeddings |
| POST | `/api/retrieve` | Perform semantic vector retrieval |
| POST | `/api/ask` | Execute the complete RAG pipeline |
| POST | `/api/keyword-search` | Execute keyword-based retrieval |
| POST | `/api/hybrid-search` | Execute hybrid retrieval |
| POST | `/api/rerank` | Rerank retrieved candidates |

### Example 1: Ingestion

```http
POST /api/ingest
```

Processes the source documents and stores their embeddings.

### Example 2: Semantic Retrieval

```http
POST /api/retrieve
Content-Type: application/json
```

Request:

```json
{
  "question": "What is Redis used for?"
}
```

### Example 3: Keyword Search

```http
POST /api/keyword-search
Content-Type: application/json
```

Request:

```json
{
  "question": "Redis caching"
}
```

### Example 4: Hybrid Search

```http
POST /api/hybrid-search
Content-Type: application/json
```

Request:

```json
{
  "question": "What is Redis used for?"
}
```

### Example 5: Reranking

```http
POST /api/rerank
Content-Type: application/json
```

Request:

```json
{
  "question": "What is Redis used for?"
}
```

### Example 6: Complete RAG Question Answering

```http
POST /api/ask
Content-Type: application/json
```

Request:

```json
{
  "question": "What is Redis used for?"
}
```

Example response:

```json
{
  "question": "What is Redis used for?",
  "answer": "Redis is commonly used for caching, session management, rate limiting, and real-time application state.",
  "sources": [
    {
      "source": "redis.txt",
      "chunk_index": 0
    }
  ],
  "retrievedChunks": 3
}
```

---

## 7. Database and Infrastructure

### PostgreSQL

- Database: `rag_learning`
- PostgreSQL version: 17
- Vector extension: pgvector
- Docker container: `rag-postgres`
- Host port: `5433`
- Container port: `5432`
- Persistent Docker volume: `rag_data`

### Database Setup

The database runs using the pgvector Docker image.

```bash
docker run -d \
  --name rag-postgres \
  -e POSTGRES_PASSWORD=ragpassword \
  -e POSTGRES_DB=rag_learning \
  -p 5433:5432 \
  -v rag_data:/var/lib/postgresql/data \
  pgvector/pgvector:pg17
```

Enable the vector extension:

```sql
CREATE EXTENSION vector;
```

The PostgreSQL connection is configured in:

`config/db.js`

The application verifies the database connection during server startup.

---

## 8. Environment Variables

The application uses a root-level `.env` file.

Example:

```env
GEMINI_API_KEY=your_gemini_api_key

DB_HOST=localhost
DB_PORT=5433
DB_NAME=rag_learning
DB_USER=postgres
DB_PASSWORD=your_database_password

PORT=5000
```

Sensitive environment variables are excluded from Git using `.gitignore`.

Never commit API keys or database credentials.

---

## 9. Testing and Verified Functionality

The manual implementation was tested using Postman.

### Verified Components

- Express server startup.
- PostgreSQL database connection.
- Document loading.
- Embedding generation.
- Vector storage.
- Semantic vector retrieval.
- PostgreSQL keyword search.
- Hybrid search.
- Reciprocal Rank Fusion.
- Gemini-based reranking.
- Answer generation.
- Citation ID mapping.
- Handling questions without relevant document context.

### Example: Hybrid Retrieval

For a question about Redis, hybrid retrieval identified relevant chunks from the Redis document and ranked candidates using the combined retrieval results.

### Example: Unanswerable Question

Question:

`Who invented Java?`

The system returned:

```json
{
  "answer": "I could not find relevant information in the provided documents.",
  "sources": [],
  "retrievedChunks": 0
}
```

This demonstrated the no-relevant-context fallback behavior.

---

## 10. Important RAG Concepts Learned

### Embeddings

Numerical vector representations of text used for semantic comparison.

### Chunking

Breaking documents into smaller segments to improve retrieval precision and context management.

### Cosine Distance

A vector distance measure used to compare query and document embeddings.

### Top-K Retrieval

Retrieving a fixed number of the highest-ranked candidates.

### Similarity Threshold

Filtering results based on a configured distance boundary.

### Semantic Search

Retrieving content based on semantic similarity rather than only exact keyword matching.

### Keyword Search

Retrieving content using traditional text matching and full-text search techniques.

### Hybrid Search

Combining semantic and keyword-based retrieval.

### Reciprocal Rank Fusion

Combining multiple ranked retrieval result sets into one ranking.

### Reranking

Reassessing retrieved candidates and improving their relevance ordering.

### Grounded Generation

Generating answers using retrieved document context rather than relying entirely on the model's pre-trained knowledge.

### Citation Mapping

Connecting model-generated citation IDs back to their original document sources.

---

## 11. RAG Evaluation Metrics

The following metrics were studied as ways to evaluate retrieval quality.

| Metric | Meaning |
|---|---|
| Precision@K | Proportion of retrieved chunks that are relevant |
| Recall@K | Proportion of relevant chunks successfully retrieved |
| MRR | Measures the ranking position of the first relevant result |

Evaluation should consider both retrieval and generation.

Retrieval evaluation checks whether the right information is found.

Generation evaluation checks whether the answer is accurate, grounded in retrieved context and supported by appropriate citations.

These metrics were studied conceptually; a complete automated evaluation framework was not yet implemented.

---

## 12. Known Limitations

This implementation is an educational baseline, not a production-ready RAG platform.

Current limitations include:

- Small sample document collection.
- Basic character-based chunking.
- No calibrated similarity threshold.
- No automated retrieval evaluation suite.
- No independent semantic verification of citations.
- LLM-based reranking adds latency and API usage.
- Repeated ingestion can insert duplicate chunks.
- No advanced metadata filtering.
- No production-grade monitoring or tracing.
- No complete automated testing suite.

These limitations provide opportunities for future improvements.

---

## 13. Future Improvements

Potential improvements to the manual implementation include:

- Experiment with different chunk sizes and overlap values.
- Implement idempotent document ingestion.
- Add metadata filtering.
- Evaluate hybrid retrieval performance.
- Compare LLM reranking with cross-encoder reranking.
- Improve citation verification.
- Build an automated evaluation dataset.
- Add structured logging.
- Add request rate limiting.
- Improve error handling and observability.
- Add production deployment configuration.

---

## 14. Implementation Philosophy

The central purpose of this implementation was to understand RAG at the component level rather than immediately relying on framework abstractions.

Every major operation was implemented manually:

- Document loading
- Chunking
- Embedding generation
- Vector storage
- Retrieval
- Keyword search
- Hybrid search
- Ranking fusion
- Reranking
- Generation
- Citation mapping
- Pipeline orchestration

This approach provides a foundation for understanding the internal operations behind modern RAG frameworks.

**The goal was not just to build a working RAG application, but to understand how and why each component works.**

---

## Project Status

**Manual RAG implementation: Completed as an educational baseline.**

The complete manual pipeline is operational, with document ingestion, retrieval, reranking, answer generation and citation mapping.

This implementation represents the original standalone manual RAG phase of the project.