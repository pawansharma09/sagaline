import crypto from 'node:crypto';

function sha256(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

export function normalizeAccessCode(value) {
  return typeof value === 'string' ? value.trim().toUpperCase() : '';
}

/**
 * Constant-time check against comma-separated PRO_ACCESS_CODES env var.
 * Never exposes configured codes in logs or responses.
 */
export function isValidProCode(submittedCode) {
  const normalizedSubmitted = normalizeAccessCode(submittedCode);
  if (!normalizedSubmitted) return false;

  const rawList = process.env.PRO_ACCESS_CODES ?? '';
  const configured = rawList
    .split(',')
    .map((entry) => normalizeAccessCode(entry))
    .filter(Boolean);

  if (configured.length === 0) return false;

  const submittedDigest = sha256(normalizedSubmitted);
  let matched = false;

  for (const validCode of configured) {
    const validDigest = sha256(validCode);
    if (crypto.timingSafeEqual(submittedDigest, validDigest)) {
      matched = true;
    }
  }

  return matched;
}

export function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === 'string') {
    try {
      return Promise.resolve(JSON.parse(req.body));
    } catch {
      return Promise.resolve({});
    }
  }
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100_000) {
        resolve({});
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}
