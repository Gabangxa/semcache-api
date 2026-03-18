'use strict';

require('dotenv').config();

const EMBEDDING_DIM = 1536;

/**
 * Deterministic string hash (djb2 variant) to seed a simple PRNG.
 */
function hashString(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
    hash = hash & hash; // Convert to 32-bit integer
  }
  return hash >>> 0; // Unsigned 32-bit
}

/**
 * Mulberry32 pseudo-random number generator.
 * Returns a function that yields floats in [0, 1) from a seed.
 */
function mulberry32(seed) {
  let s = seed >>> 0;
  return function () {
    s += 0x6d2b79f5;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generate a deterministic fake normalized embedding from a string.
 * Same input string → same output vector, always.
 */
function generateFakeEmbedding(text) {
  const seed = hashString(text);
  const rand = mulberry32(seed);

  const vec = new Array(EMBEDDING_DIM);
  for (let i = 0; i < EMBEDDING_DIM; i++) {
    vec[i] = rand() * 2 - 1; // values in [-1, 1]
  }

  // Normalize to unit length
  let norm = 0;
  for (let i = 0; i < EMBEDDING_DIM; i++) {
    norm += vec[i] * vec[i];
  }
  norm = Math.sqrt(norm);

  if (norm === 0) {
    // Edge case: all zeros (essentially impossible but guard it)
    return vec;
  }

  for (let i = 0; i < EMBEDDING_DIM; i++) {
    vec[i] = vec[i] / norm;
  }

  return vec;
}

/**
 * Returns true when running in demo / simulated mode (no real OpenAI calls).
 */
function isSimulatedMode() {
  const demoMode = process.env.DEMO_MODE;
  const apiKey = process.env.OPENAI_API_KEY;

  if (demoMode === 'true') return true;
  if (!apiKey || apiKey === 'your_openai_api_key_here' || apiKey.trim() === '') return true;

  return false;
}

/**
 * Generate an embedding for the given text.
 * In demo/simulated mode: deterministic fake vector.
 * In real mode: calls OpenAI text-embedding-3-small.
 */
async function generateEmbedding(text) {
  if (isSimulatedMode()) {
    return generateFakeEmbedding(text);
  }

  // Real OpenAI call
  const OpenAI = require('openai');
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const response = await client.embeddings.create({
    model: 'text-embedding-3-small',
    input: text,
  });

  return response.data[0].embedding;
}

module.exports = { generateEmbedding, isSimulatedMode };
