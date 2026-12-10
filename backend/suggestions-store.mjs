import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA_DIR } from './config.mjs';

const SUGGESTIONS_PATH = path.join(DATA_DIR, 'suggestions.json');

export async function readSuggestions() {
  try {
    const raw = await fs.readFile(SUGGESTIONS_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

export async function saveSuggestion({ category = 'General improvements', message, page = '/' }) {
  const cleanMessage = String(message || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  const cleanCategory = String(category || 'General improvements').trim().slice(0, 80);

  if (cleanMessage.length < 5 || cleanMessage.length > 2000) {
    const err = new Error('Suggestion must be between 5 and 2000 characters.');
    err.statusCode = 400;
    throw err;
  }

  const list = await readSuggestions();
  const nextId = list.length > 0 ? Math.max(...list.map((s) => Number(s.id) || 0)) + 1 : 1;

  const entry = {
    id: nextId,
    category: cleanCategory,
    message: cleanMessage,
    page: String(page || '/').slice(0, 120),
    submittedAt: new Date().toISOString(),
    status: 'new',
    syncedToSheets: false
  };

  // Optional server-side Google Apps Script / Sheets webhook (never exposed to frontend)
  const webhookUrl = process.env.SUGGESTIONS_WEBHOOK_URL;
  if (webhookUrl && /^https:\/\//i.test(webhookUrl)) {
    try {
      const resp = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry)
      });
      if (resp.ok) entry.syncedToSheets = true;
    } catch {
      // Keep local persistence even if webhook fails
    }
  }

  list.push(entry);
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(SUGGESTIONS_PATH, JSON.stringify(list, null, 2), 'utf8');

  return entry;
}
