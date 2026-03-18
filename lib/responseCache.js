'use strict';

/** @type {Map<string, {response: object, meta: object}>} */
const cache = new Map();

const stats = {
  totalCalls: 0,
  cacheHits: 0,
  cacheMisses: 0,
  estimatedSavedUSD: 0,
  startTime: Date.now(),
};

// Approximate cost per call in USD (based on gpt-4o-mini average)
const COST_PER_CALL_USD = 0.000540;

/**
 * Store a response by ID.
 */
function set(id, response, meta) {
  cache.set(id, { response, meta: meta || {} });
}

/**
 * Retrieve a response by ID. Returns null if not found.
 */
function get(id) {
  const entry = cache.get(id);
  return entry ? entry.response : null;
}

/**
 * Clear all cache entries. Returns count removed.
 */
function clear() {
  const count = cache.size;
  cache.clear();
  return count;
}

/**
 * Returns the number of cached entries.
 */
function size() {
  return cache.size;
}

function recordHit() {
  stats.totalCalls++;
  stats.cacheHits++;
  stats.estimatedSavedUSD = parseFloat(
    (stats.estimatedSavedUSD + COST_PER_CALL_USD).toFixed(6)
  );
}

function recordMiss() {
  stats.totalCalls++;
  stats.cacheMisses++;
}

module.exports = { set, get, clear, size, stats, recordHit, recordMiss };
