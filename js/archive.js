(() => {
  'use strict';

  const archiveListEl = document.getElementById('archive-list');
  const learningListEl = document.getElementById('learning-history-list');
  const searchInput = document.getElementById('archive-search');
  const filterSelect = document.getElementById('archive-filter');

  if (!archiveListEl) return;

  let editions = [];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderEditions() {
    const query = (searchInput?.value || '').trim().toLowerCase();
    const filter = filterSelect?.value || 'all';

    const filtered = editions.filter((ed) => {
      const matchesFilter = filter === 'all' || ed.learningCategory === filter;
      const haystack = `${ed.displayDate} ${ed.date} ${ed.headline} ${ed.learningTopic}`.toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      return matchesFilter && matchesQuery;
    });

    if (filtered.length === 0) {
      archiveListEl.innerHTML = `<p style="color:var(--ink-muted);">No archived editions match your filter.</p>`;
      return;
    }

    archiveListEl.innerHTML = filtered
      .map(
        (ed) => `
        <a class="edition-pill-card" href="./${escapeHtml(ed.file)}">
          <span class="edition-tag">${ed.learningCategory === 'FINANCE' ? 'Day Finance' : 'Day Theory & Case Studies'} • ${escapeHtml(ed.dayOfWeek || '')}</span>
          <span class="edition-date-label">${escapeHtml(ed.displayDate)}</span>
          <span class="edition-sub"><strong>Briefing:</strong> ${escapeHtml(ed.headline)}</span>
          <span class="edition-sub" style="color:var(--accent-brass);"><strong>Lesson:</strong> ${escapeHtml(ed.learningTopic)}</span>
        </a>
      `
      )
      .join('');
  }

  Promise.all([
    fetch('./data/editions.json').then((r) => (r.ok ? r.json() : null)),
    fetch('./data/learning-history.json').then((r) => (r.ok ? r.json() : null))
  ])
    .then(([editionsData, learningData]) => {
      editions = editionsData?.editions || [];
      renderEditions();

      if (learningListEl && learningData?.coveredTopics) {
        learningListEl.innerHTML = learningData.coveredTopics
          .slice()
          .reverse()
          .map(
            (item) => `
            <div class="who-mini-card">
              <div class="who-avatar-fallback" style="background:linear-gradient(135deg,#B45309,#F59E0B);">D${item.dayNumber}</div>
              <div class="who-info">
                <h4 class="who-name">${escapeHtml(item.title)}</h4>
                <span class="who-role" style="color:var(--accent-brass);">${item.category === 'FINANCE' ? 'Finance' : 'Theories & Case Studies'} • ${escapeHtml(item.date)}</span>
              </div>
            </div>
          `
          )
          .join('');
      }
    })
    .catch(() => {
      archiveListEl.innerHTML = `<p style="color:var(--ink-muted);">Open <a href="./editions/2026-12-10.html">10 December 2026</a> edition directly.</p>`;
    });

  searchInput?.addEventListener('input', renderEditions);
  filterSelect?.addEventListener('change', renderEditions);
})();
