import { isValidProCode, readJsonBody } from './_pro.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ valid: false, error: 'Method not allowed.' });
  }

  const body = await readJsonBody(req);
  const code = typeof body?.code === 'string' ? body.code : '';
  const valid = isValidProCode(code);

  return res.status(200).json({ valid });
}
