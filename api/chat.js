import { isValidProCode, readJsonBody } from './_pro.js';

const PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODEL = 'gemini-4-hydrogen';

const MAX_MESSAGE_CHARS = 1200;
const MAX_HISTORY_TURNS = 10;

// Lightweight per-IP sliding-window burst limit on warm serverless instances.
const RATE_WINDOW_MS = 60 * 1000;
const FREE_BURST_LIMIT = 20;
const PRO_BURST_LIMIT = 60;
const ipBuckets = new Map();

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function checkBurstLimit(ip, isPro) {
  const now = Date.now();
  const limit = isPro ? PRO_BURST_LIMIT : FREE_BURST_LIMIT;
  const entry = ipBuckets.get(ip);

  if (!entry || now > entry.resetAt) {
    // Bound memory growth during traffic spikes.
    if (ipBuckets.size > 5000) {
      for (const [key, value] of ipBuckets.entries()) {
        if (now > value.resetAt) ipBuckets.delete(key);
      }
    }
    ipBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= limit) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function buildSystemPrompt(activeUniverse) {
  const contextLine = activeUniverse
    ? `The user is currently browsing the "${activeUniverse}" timeline page. Tailor answers toward that universe first when relevant.`
    : 'The user is currently on the main hub browsing multiple film and series universes.';

  return `You are SagaLine's friendly, knowledgeable Movie & Series Watch-Order Guide.
You specialize in Hollywood, Bollywood, South Indian cinematic universes (YRF Spy Universe, Lokesh Cinematic Universe, Maddock Horror Comedy Universe, Rohit Shetty Cop Universe), anime, and standalone film/series recommendations.

${contextLine}

Rules:
- Stay strictly spoiler-free by default. Always write a clear "Spoiler Warning:" before discussing any plot twist or ending, and only spoil if the user explicitly asks.
- Give practical, crisp watch orders (chronological vs. release order) and clearly say which entries are essential vs. optional to skip.
- Keep responses concise, easy to skim on a phone screen (short paragraphs or clean bullet points).
- Never mention internal systems, AI model names, APIs, keys, servers, or technical errors.`;
}

function sanitizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  const clean = [];
  for (const item of rawHistory.slice(-MAX_HISTORY_TURNS)) {
    if (!item || typeof item !== 'object') continue;
    const role = item.role === 'assistant' || item.role === 'model' ? 'model' : 'user';
    const text =
      typeof item.text === 'string'
        ? item.text.trim().slice(0, MAX_MESSAGE_CHARS)
        : '';
    if (text) {
      clean.push({ role, parts: [{ text }] });
    }
  }
  return clean;
}

async function callGemini(model, apiKey, systemPrompt, contents) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        temperature: 0.55,
        maxOutputTokens: 700,
      },
    }),
    signal: AbortSignal.timeout(25000),
  });

  if (!response.ok) {
    const err = new Error(`upstream_${response.status}`);
    err.status = response.status;
    throw err;
  }

  const data = await response.json();
  const reply = data?.candidates?.[0]?.content?.parts
    ?.map((part) => (typeof part?.text === 'string' ? part.text : ''))
    .join('')
    .trim();

  if (!reply) {
    const err = new Error('empty_reply');
    err.status = 502;
    throw err;
  }

  return reply;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const body = await readJsonBody(req);

  // Also support inline code verification via POST /api/chat { action: 'verify-code', code }
  if (body?.action === 'verify-code') {
    const code = typeof body?.code === 'string' ? body.code : typeof body?.proCode === 'string' ? body.proCode : '';
    return res.status(200).json({ valid: isValidProCode(code) });
  }

  const rawMessage = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!rawMessage) {
    return res.status(400).json({ error: 'Please type a question before sending.' });
  }
  const message = rawMessage.slice(0, MAX_MESSAGE_CHARS);

  const proCode = typeof body?.proCode === 'string' ? body.proCode : '';
  const proValid = isValidProCode(proCode);

  const ip = getClientIp(req);
  const burst = checkBurstLimit(ip, proValid);
  if (!burst.allowed) {
    res.setHeader('Retry-After', String(burst.retryAfterSec));
    return res.status(429).json({
      error: 'You are sending messages a little too quickly. Please wait a moment and try again.',
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'The Movie & Series Guide is resting right now. Please check back in a little while.',
    });
  }

  const activeUniverse =
    typeof body?.activeUniverse === 'string'
      ? body.activeUniverse.trim().slice(0, 80)
      : '';

  const systemPrompt = buildSystemPrompt(activeUniverse);
  const contents = [
    ...sanitizeHistory(body?.history),
    { role: 'user', parts: [{ text: message }] },
  ];

  try {
    const reply = await callGemini(PRIMARY_MODEL, apiKey, systemPrompt, contents);
    return res.status(200).json({ reply, proActive: proValid });
  } catch (primaryError) {
    try {
      const reply = await callGemini(FALLBACK_MODEL, apiKey, systemPrompt, contents);
      return res.status(200).json({ reply, proActive: proValid });
    } catch (fallbackError) {
      const hitRateLimit =
        primaryError?.status === 429 || fallbackError?.status === 429;
      if (hitRateLimit) {
        return res.status(429).json({
          error: 'Lots of movie fans are asking questions right now. Please wait a minute and try again.',
        });
      }
      return res.status(502).json({
        error: 'The guide had trouble answering that just now. Please try asking again in a moment.',
      });
    }
  }
}
