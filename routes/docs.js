'use strict';

const express = require('express');
const router = express.Router();

const docsHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SemCache API Docs</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Segoe UI', system-ui, sans-serif;
      background: #0d1117;
      color: #e6edf3;
      padding: 2rem;
      line-height: 1.6;
    }
    a { color: #7c3aed; text-decoration: none; }
    a:hover { text-decoration: underline; }
    h1 { font-size: 2rem; color: #7c3aed; margin-bottom: 0.5rem; }
    h2 { font-size: 1.3rem; color: #a78bfa; margin: 2rem 0 0.8rem; border-bottom: 1px solid #21262d; padding-bottom: 0.4rem; }
    p { color: #8b949e; margin-bottom: 1rem; }
    .nav-links { margin-bottom: 2rem; }
    .nav-links a { margin-right: 1.5rem; font-size: 0.9rem; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 1.5rem;
      font-size: 0.9rem;
    }
    th {
      background: #161b22;
      color: #7c3aed;
      text-align: left;
      padding: 0.6rem 1rem;
      border: 1px solid #30363d;
    }
    td {
      padding: 0.6rem 1rem;
      border: 1px solid #21262d;
      color: #c9d1d9;
      vertical-align: top;
    }
    tr:nth-child(even) td { background: #0d1117; }
    tr:nth-child(odd) td { background: #161b22; }
    .method {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-weight: bold;
      font-size: 0.75rem;
      font-family: monospace;
    }
    .get { background: #1f4d1f; color: #3fb950; }
    .post { background: #1a3a5c; color: #58a6ff; }
    .delete { background: #5c1a1a; color: #f85149; }
    pre {
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 1rem 1.2rem;
      overflow-x: auto;
      font-size: 0.85rem;
      color: #c9d1d9;
      margin-bottom: 1.5rem;
    }
    code { font-family: 'Fira Code', 'Courier New', monospace; }
    .section { max-width: 900px; margin: 0 auto; }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 10px;
      font-size: 0.75rem;
      background: #1a1a2e;
      color: #a78bfa;
      border: 1px solid #7c3aed;
      margin-bottom: 1rem;
    }
    .lang-label {
      font-size: 0.75rem;
      color: #8b949e;
      margin-bottom: 0.3rem;
    }
    footer {
      margin-top: 4rem;
      border-top: 1px solid #21262d;
      padding-top: 1.5rem;
      color: #8b949e;
      font-size: 0.85rem;
    }
  </style>
</head>
<body>
  <div class="section">
    <h1>SemCache API Docs</h1>
    <p>OpenAI-compatible semantic caching proxy. Drop in, cut costs.</p>
    <div class="nav-links">
      <a href="/">Home</a>
      <a href="/openapi.json">OpenAPI JSON</a>
      <a href="/health">Health</a>
    </div>

    <h2>Endpoints</h2>
    <table>
      <thead>
        <tr>
          <th>Method</th>
          <th>Path</th>
          <th>Description</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><span class="method post">POST</span></td>
          <td><code>/v1/chat/completions</code></td>
          <td>OpenAI-compatible chat completion endpoint with semantic caching</td>
        </tr>
        <tr>
          <td><span class="method get">GET</span></td>
          <td><code>/v1/cache/stats</code></td>
          <td>Returns live cache statistics: hit rate, savings, entry count</td>
        </tr>
        <tr>
          <td><span class="method delete">DELETE</span></td>
          <td><code>/v1/cache</code></td>
          <td>Clears all cached embeddings and responses</td>
        </tr>
        <tr>
          <td><span class="method post">POST</span></td>
          <td><code>/v1/cache/seed</code></td>
          <td>Seed the cache with pre-defined entries (not yet implemented)</td>
        </tr>
        <tr>
          <td><span class="method get">GET</span></td>
          <td><code>/health</code></td>
          <td>Health check — returns status, version, and mode</td>
        </tr>
        <tr>
          <td><span class="method get">GET</span></td>
          <td><code>/docs</code></td>
          <td>This documentation page</td>
        </tr>
      </tbody>
    </table>

    <h2>Sample Request — POST /v1/chat/completions</h2>
    <div class="lang-label">Request</div>
    <pre><code>POST /v1/chat/completions HTTP/1.1
Host: api.semcache.io
Content-Type: application/json
X-SemCache-Key: sk-sc-demo
X-OpenAI-Key: sk-...your-key...

{
  "model": "gpt-4o-mini",
  "messages": [
    { "role": "user", "content": "What are your business hours?" }
  ]
}</code></pre>

    <div class="lang-label">Response (Cache Miss)</div>
    <pre><code>HTTP/1.1 200 OK
X-SemCache-Hit: false

{
  "id": "chatcmpl-demo-abc123",
  "object": "chat.completion",
  "model": "gpt-4o-mini",
  "choices": [{
    "index": 0,
    "message": {
      "role": "assistant",
      "content": "Our business hours are Monday–Friday, 9am–6pm EST..."
    },
    "finish_reason": "stop"
  }],
  "usage": { "prompt_tokens": 15, "completion_tokens": 28, "total_tokens": 43 }
}</code></pre>

    <div class="lang-label">Response (Cache Hit)</div>
    <pre><code>HTTP/1.1 200 OK
X-SemCache-Hit: true
X-SemCache-Saved-Ms: 312

{ ...same cached response body... }</code></pre>

    <h2>Integration Guide</h2>
    <p>Switch to SemCache in 1 line — no other code changes needed.</p>

    <div class="lang-label">Python (openai SDK)</div>
    <pre><code>client = OpenAI(base_url="https://api.semcache.io/v1", api_key="sk-sc-demo")
# All openai.chat.completions.create() calls now go through SemCache.
# Add X-OpenAI-Key header for real completions: client = OpenAI(base_url=..., default_headers={"X-OpenAI-Key": "sk-..."})</code></pre>

    <div class="lang-label">Node.js (openai SDK)</div>
    <pre><code>const openai = new OpenAI({ baseURL: "https://api.semcache.io/v1", apiKey: "sk-sc-demo",
  defaultHeaders: { "X-OpenAI-Key": "sk-...your-real-key..." } });
// Use openai.chat.completions.create() exactly as before — SemCache handles the rest.</code></pre>

    <footer>
      SemCache &mdash; Drop-in semantic caching for LLM APIs &mdash;
      <a href="/">Home</a> &middot; <a href="/health">Health</a> &middot; <a href="/openapi.json">OpenAPI</a>
    </footer>
  </div>
</body>
</html>`;

/**
 * GET /docs
 */
router.get('/', (req, res) => {
  res.set('Content-Type', 'text/html');
  return res.send(docsHtml);
});

module.exports = router;
