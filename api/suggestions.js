// Serverless Suggestion Box endpoint compatible with Vercel Functions (Node.js)
// Never expose webhook/API credentials to the browser; set SUGGESTIONS_WEBHOOK_URL in Vercel Env Vars.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const { category = 'General improvements', message = '', page = '/' } = req.body || {};
  const cleanMessage = String(message).trim();
  if (cleanMessage.length < 5 || cleanMessage.length > 2000) {
    return res.status(400).json({ ok: false, error: 'Suggestion must be 5–2000 characters.' });
  }

  const webhookUrl = process.env.SUGGESTIONS_WEBHOOK_URL;
  if (!webhookUrl) {
    return res.status(503).json({
      ok: false,
      error: 'SUGGESTIONS_WEBHOOK_URL is not configured on the server.'
    });
  }

  try {
    const resp = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        category: String(category).slice(0, 80),
        message: cleanMessage,
        page: String(page).slice(0, 120),
        submittedAt: new Date().toISOString()
      })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || data.ok === false) {
      throw new Error(data.error || `Upstream error ${resp.status}`);
    }
    return res.status(201).json({ ok: true, id: data.id || Date.now(), sheetSynced: true });
  } catch (err) {
    return res.status(502).json({ ok: false, error: err.message });
  }
}
