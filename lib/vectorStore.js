'use strict';

/** @type {Array<{id: string, embedding: number[], metadata: object}>} */
const store = [];

/**
 * Compute cosine similarity between two equal-length vectors.
 */
function cosineSimilarity(a, b) {
  if (a.length !== b.length) {
    throw new Error(`Vector dimension mismatch: ${a.length} vs ${b.length}`);
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  normA = Math.sqrt(normA);
  normB = Math.sqrt(normB);

  if (normA === 0 || normB === 0) return 0;

  return dot / (normA * normB);
}

/**
 * Add an entry to the vector store.
 */
function add(id, embedding, metadata) {
  store.push({ id, embedding, metadata });
}

/**
 * Brute-force cosine similarity search.
 * Returns top-K results sorted by descending score.
 */
function search(queryEmbedding, topK = 1) {
  if (store.length === 0) return [];

  const results = store.map((entry) => ({
    id: entry.id,
    score: cosineSimilarity(queryEmbedding, entry.embedding),
    metadata: entry.metadata,
  }));

  results.sort((a, b) => b.score - a.score);

  return results.slice(0, topK);
}

/**
 * Clear all entries. Returns count removed.
 */
function deleteAll() {
  const count = store.length;
  store.length = 0;
  return count;
}

/**
 * Returns the number of stored entries.
 */
function size() {
  return store.length;
}

module.exports = { add, search, delete: deleteAll, size, cosineSimilarity };
