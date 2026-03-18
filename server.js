'use strict';

require('dotenv').config();

const express = require('express');
const path = require('path');

// Routes
const proxyRouter = require('./routes/proxy');
const cacheRouter = require('./routes/cache');
const healthRouter = require('./routes/health');
const docsRouter = require('./routes/docs');

// Lib
const { generateEmbedding } = require('./lib/embedder');
const vectorStore = require('./lib/vectorStore');
const responseCache = require('./lib/responseCache');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── Static files ──
app.use(express.static(path.join(__dirname, 'public')));

// ── Routes ──
app.use('/v1', proxyRouter);
app.use('/v1/cache', cacheRouter);
app.use('/health', healthRouter);
app.use('/docs', docsRouter);

// ── OpenAPI spec ──
app.get('/openapi.json', (req, res) => {
  res.sendFile(path.join(__dirname, 'openapi.json'));
});

// ── Home ──
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ── Demo seed function ──
/**
 * Detect keywords in user message and return a simulated response string.
 * (Mirrored from routes/proxy.js — kept in sync.)
 */
function getSimulatedContent(message) {
  const lower = message.toLowerCase();
  if (/hours|business hours/.test(lower)) {
    return "Our business hours are Monday\u2013Friday, 9am\u20136pm EST. We're closed on weekends and public holidays.";
  }
  if (/price|pricing|cost/.test(lower)) {
    return 'Our pricing starts at $19/month for the Developer plan. We also offer a free tier with 1,000 calls/month.';
  }
  if (/return|refund/.test(lower)) {
    return 'We offer a 30-day money-back guarantee on all paid plans. Contact support to initiate a refund.';
  }
  if (/contact|email/.test(lower)) {
    return 'You can reach us at support@semcache.io or via our contact form at semcache.io/contact.';
  }
  if (/support/.test(lower)) {
    return 'Our support team is available Monday\u2013Friday, 9am\u20136pm EST. Response time is typically under 4 hours.';
  }
  return 'Thank you for your question. Our team will get back to you shortly with more information.';
}

function buildSimulatedResponse(content) {
  const shortId = uuidv4().replace(/-/g, '').slice(0, 12);
  return {
    id: `chatcmpl-demo-${shortId}`,
    object: 'chat.completion',
    model: 'gpt-4o-mini',
    choices: [
      {
        index: 0,
        message: { role: 'assistant', content },
        finish_reason: 'stop',
      },
    ],
    usage: { prompt_tokens: 15, completion_tokens: 28, total_tokens: 43 },
  };
}

/**
 * Pre-seed cache with 5 demo entries so the playground shows cache hits immediately.
 */
async function seedDemoCache() {
  const demoQueries = [
    'What are your business hours?',
    'What is your pricing?',
    'What is your return policy?',
    'How do I contact support?',
    'What is your support email?',
  ];

  console.log('[seed] Pre-seeding cache with', demoQueries.length, 'demo entries…');

  for (const query of demoQueries) {
    try {
      const embedding = await generateEmbedding(query);
      const content = getSimulatedContent(query);
      const simulatedResponse = buildSimulatedResponse(content);
      const entryId = uuidv4();

      vectorStore.add(entryId, embedding, { query, createdAt: new Date().toISOString(), seeded: true });
      responseCache.set(entryId, simulatedResponse, { query, seeded: true });

      console.log(`[seed]   + "${query}"`);
    } catch (err) {
      console.error(`[seed] Failed to seed entry "${query}":`, err.message);
    }
  }

  console.log(`[seed] Done. Cache has ${vectorStore.size()} entries.`);
}

// ── Start ──
app.listen(PORT, '0.0.0.0', async () => {
  console.log(`[server] SemCache listening on http://0.0.0.0:${PORT}`);

  await seedDemoCache();
});

module.exports = app;
