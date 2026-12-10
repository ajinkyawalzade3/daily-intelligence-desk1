import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DATA_DIR } from './config.mjs';
import { readSuggestions } from './suggestions-store.mjs';

const SUGGESTIONS_PATH = path.join(DATA_DIR, 'suggestions.json');
const SHEET_CONFIG_PATH = path.join(DATA_DIR, 'sheets-config.json');

async function main() {
  const suggestions = await readSuggestions();
  if (suggestions.length === 0) {
    console.log('No local suggestions to sync.');
    return;
  }

  let sheetId = process.env.SUGGESTIONS_SHEET_ID || '';
  if (!sheetId) {
    try {
      const cfg = JSON.parse(await fs.readFile(SHEET_CONFIG_PATH, 'utf8'));
      sheetId = cfg.spreadsheetId || '';
    } catch {
      // ignore
    }
  }

  const pending = suggestions.filter((s) => !s.syncedToSheets);
  if (pending.length === 0) {
    console.log(`All ${suggestions.length} suggestions are already synced.`);
    return;
  }

  if (!sheetId) {
    console.log(`Found ${pending.length} unsynced suggestion(s). Set SUGGESTIONS_SHEET_ID or data/sheets-config.json to sync via gsheets.`);
    console.log(JSON.stringify(pending, null, 2));
    return;
  }

  const rows = pending
    .map((s) => {
      const clean = (v) => String(v || '').replace(/,/g, '\\,').replace(/\|/g, '/').replace(/\r?\n/g, ' ');
      return [s.id, s.submittedAt, clean(s.category), clean(s.message), clean(s.page), s.status].join(',');
    })
    .join('|');

  execFileSync('gsheets', ['mutate', 'append', sheetId, 'Sheet1', rows], { stdio: 'inherit' });

  for (const s of pending) s.syncedToSheets = true;
  await fs.writeFile(SUGGESTIONS_PATH, JSON.stringify(suggestions, null, 2), 'utf8');
  console.log(`Synced ${pending.length} suggestion(s) to Google Sheet ${sheetId}.`);
}

main().catch((err) => {
  console.error('Sync failed:', err.message);
  process.exitCode = 1;
});
