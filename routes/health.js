'use strict';

const express = require('express');
const router = express.Router();

/**
 * GET /health
 */
router.get('/', (req, res) => {
  return res.json({ status: 'ok', version: '1.0.0', mode: 'demo' });
});

module.exports = router;
