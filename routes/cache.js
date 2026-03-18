'use strict';

const express = require('express');
const vectorStore = require('../lib/vectorStore');
const responseCache = require('../lib/responseCache');

const router = express.Router();

/**
 * GET /v1/cache/stats
 */
router.get('/stats', (req, res) => {
  const { totalCalls, cacheHits, cacheMisses, estimatedSavedUSD, startTime } = responseCache.stats;

  const hitRate = totalCalls > 0
    ? ((cacheHits / totalCalls) * 100).toFixed(1) + '%'
    : '0.0%';

  const uptimeSeconds = Math.floor((Date.now() - startTime) / 1000);

  return res.json({
    totalCalls,
    cacheHits,
    cacheMisses,
    hitRate,
    estimatedSavedUSD: estimatedSavedUSD.toFixed(3),
    cachedEntries: vectorStore.size(),
    uptimeSeconds,
  });
});

/**
 * DELETE /v1/cache
 */
router.delete('/', (req, res) => {
  const vectorRemoved = vectorStore.delete();
  const cacheRemoved = responseCache.clear();
  const entriesRemoved = Math.max(vectorRemoved, cacheRemoved);

  return res.json({ cleared: true, entriesRemoved });
});

/**
 * POST /v1/cache/seed
 */
router.post('/seed', (req, res) => {
  return res.status(501).json({ error: 'Not implemented' });
});

module.exports = router;
