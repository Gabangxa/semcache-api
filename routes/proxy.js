'use strict';

require('dotenv').config();

const express = require('express');
const fetch = require('node-fetch');
const { v4: uuidv4 } = require('uuid');
const { generateEmbedding, isSimulatedMode } = require('../lib/embedder');
const vectorStore = require('../lib/vectorStore');
const responseCache = require('../lib/responseCache');

const router = express.Router();

const SIMILARITY_THRESHOLD = parseFloat(process.env.SIMILARITY_THRESHOLD || '0.95');

/**
 * Detect keywords in user message and return a simulated response string.
 */
function getSimulatedContent(message) {
  const lower = message.toLowerCase();

  if (/hours|business hours/.test(lower)) {
    return 'Our business hours are Monday–Friday, 9am–6pm EST. We\'re closed on weekends and public holidays.';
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
    return 'Our support team is available Monday–Friday, 9am–6pm EST. Response time is typically under 4 hours.';
  }

  return 'Thank you for your question. Our team will get back to you shortly with more information.';
}

/**
 * Build a simulated OpenAI-compatible chat completion response.
 */
function buildSimulatedResponse(content) {
  const shortId = uuidv4().replace(/-/g, '').slice(0, 12);
  return {
    id: `chatcmpl-demo-${shortId}`,
    object: 'chat.completion',
    model: 'gpt-4o-mini',
    choices: [
      {
        index: 0,
        message: {
          role: 'assistant',
          content,
        },
        finish_reason: 'stop',
      },
    ],
    usage: {
      prompt_tokens: 15,
      completion_tokens: 28,
      total_tokens: 43,
    },
  };
}

/**
 * POST /v1/chat/completions
 */
router.post('/chat/completions', async (req, res) => {
  // Auth check
  const semcacheKey = req.headers['x-semcache-key'];
  if (semcacheKey !== 'sk-sc-demo') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const messages = req.body && req.body.messages;
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  // Extract last user message
  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
  if (!lastUserMsg || !lastUserMsg.content) {
    return res.status(400).json({ error: 'No user message found in messages array' });
  }

  const userMessage = lastUserMsg.content;
  const startTime = Date.now();

  try {
    // Generate embedding
    const embedding = await generateEmbedding(userMessage);

    // Search vector store
    const results = vectorStore.search(embedding, 1);

    if (results.length > 0 && results[0].score >= SIMILARITY_THRESHOLD) {
      const hit = results[0];
      const cachedResponse = responseCache.get(hit.id);

      if (cachedResponse) {
        // CACHE HIT
        responseCache.recordHit();
        const elapsedMs = Date.now() - startTime;

        res.set('X-SemCache-Hit', 'true');
        res.set('X-SemCache-Saved-Ms', String(elapsedMs));
        return res.json(cachedResponse);
      }
    }

    // CACHE MISS — generate response
    let responseBody;

    if (isSimulatedMode()) {
      const content = getSimulatedContent(userMessage);
      responseBody = buildSimulatedResponse(content);
    } else {
      // Forward to real OpenAI
      const openaiKey = req.headers['x-openai-key'];
      if (!openaiKey) {
        return res.status(400).json({ error: 'X-OpenAI-Key header is required in real mode' });
      }

      const openaiRes = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify(req.body),
      });

      responseBody = await openaiRes.json();

      if (!openaiRes.ok) {
        return res.status(openaiRes.status).json(responseBody);
      }
    }

    // Store in vector store and response cache
    const entryId = uuidv4();
    vectorStore.add(entryId, embedding, { query: userMessage, createdAt: new Date().toISOString() });
    responseCache.set(entryId, responseBody, { query: userMessage });

    responseCache.recordMiss();

    res.set('X-SemCache-Hit', 'false');
    return res.json(responseBody);
  } catch (err) {
    console.error('[proxy] error:', err.message);
    return res.status(500).json({ error: 'Internal server error', details: err.message });
  }
});

module.exports = router;
