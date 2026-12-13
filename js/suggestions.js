(() => {
  'use strict';

  const form = document.getElementById('suggestion-form');
  if (!form) return;

  const statusEl = document.getElementById('suggestion-status');
  const submitBtn = document.getElementById('suggestion-submit');
  const categoryEl = document.getElementById('suggestion-category');
  const textEl = document.getElementById('suggestion-text');

  function showStatus(type, msg) {
    if (!statusEl) return;
    statusEl.className = `form-status ${type}`;
    statusEl.textContent = msg;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const message = (textEl?.value || '').trim();
    const category = categoryEl?.value || 'General improvement';

    if (message.length < 5) {
      showStatus('error', 'Please enter at least 5 characters so your feedback is clear.');
      textEl?.focus();
      return;
    }

    if (location.protocol === 'file:') {
      showStatus(
        'error',
        'Suggestion Box requires the local or hosted server (run "npm start" and open http://localhost:3000) so feedback can be saved persistently.'
      );
      return;
    }

    const configuredEndpoint = (window.INTEL_DESK_SUGGESTIONS_ENDPOINT || '').trim();
    const isGitHubPages = location.hostname.endsWith('github.io');

    if (isGitHubPages && !configuredEndpoint) {
      showStatus(
        'error',
        'Google Sheet endpoint is not linked yet. Deploy backend/apps-script/Code.gs as a Google Apps Script Web App and set its URL in js/config.js.'
      );
      return;
    }

    const endpoint = configuredEndpoint || '/api/suggestions';
    const isAppsScript = /script\.google\.com/i.test(endpoint);
    submitBtn.disabled = true;
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Saving feedback...';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        // Apps Script Web Apps reject CORS preflight on application/json; text/plain sends a simple request cleanly
        headers: { 'Content-Type': isAppsScript ? 'text/plain;charset=utf-8' : 'application/json' },
        body: JSON.stringify({
          category,
          message,
          page: location.pathname,
          submittedAt: new Date().toISOString()
        })
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || `Server responded with HTTP ${res.status}`);
      }

      form.reset();
      const targetNote = payload.sheetSynced || isAppsScript
        ? 'Saved persistently to your Google Sheet.'
        : 'Saved persistently to data/suggestions.json for the next improvement cycle.';
      showStatus('success', `Thank you! Suggestion #${payload.id} recorded. ${targetNote}`);
    } catch (err) {
      showStatus(
        'error',
        `Could not save suggestion (${err.message}). Make sure the Daily Intelligence Desk server is running ("npm start") or your backend endpoint is configured.`
      );
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
})();
