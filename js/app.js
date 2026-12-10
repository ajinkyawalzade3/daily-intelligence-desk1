(() => {
  'use strict';

  // 1. Register PWA Service Worker
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // 2. PWA Install Prompt handling
  let deferredPrompt = null;
  const installBtn = document.getElementById('install-app-btn');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn) {
      installBtn.hidden = false;
    }
  });

  if (installBtn) {
    installBtn.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      installBtn.hidden = true;
    });
  }

  // 3. Fallback editorial placeholder if remote publisher photo fails on slow mobile/offline
  const CATEGORY_LABELS = {
    india: 'INDIA BRIEFING',
    world: 'WORLD DESK',
    maharashtra: 'MAHARASHTRA POLITICS',
    sports: 'SPORTS DESK',
    entertainment: 'CINEMA & CULTURE',
    other: 'TECH & DEVELOPMENTS'
  };

  document.querySelectorAll('.story-media img').forEach((img) => {
    img.addEventListener('error', () => {
      const cat = img.dataset.category || 'india';
      const label = CATEGORY_LABELS[cat] || 'INTELLIGENCE DESK';
      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" role="img" aria-label="${label}">
          <rect width="800" height="500" fill="#F3EFE6"/>
          <rect x="32" y="32" width="736" height="436" rx="16" fill="#FFFFFF" stroke="#D6CFC2" stroke-width="2"/>
          <text x="400" y="232" text-anchor="middle" font-family="Georgia, serif" font-size="34" font-weight="700" fill="#1E4D7B">${label}</text>
          <line x1="310" y1="258" x2="490" y2="258" stroke="#A65E18" stroke-width="4"/>
          <text x="400" y="295" text-anchor="middle" font-family="monospace" font-size="18" fill="#64707D">VISUAL AVAILABLE AT ORIGINAL SOURCE</text>
        </svg>`;
      const wrapper = img.parentElement;
      if (wrapper) {
        img.remove();
        wrapper.insertAdjacentHTML('afterbegin', svg);
      }
    }, { once: true });
  });

  // 4. Interactive Story Briefing Modal (progressively enhances native <details> dossier)
  const modal = document.getElementById('brief-modal');
  const modalBody = document.getElementById('modal-content-body');
  const modalCloseBtn = document.getElementById('modal-close-btn');

  function openBriefModal(card) {
    if (!modal || !modalBody || !card) return;
    const category = card.querySelector('.cat-badge')?.outerHTML || '';
    const date = card.querySelector('.story-date')?.outerHTML || '';
    const headline = card.querySelector('.story-headline')?.textContent || '';
    const summary = card.querySelector('.story-summary')?.textContent || '';
    const dossier = card.querySelector('.dossier-blocks')?.outerHTML || '';
    const sourceLink = card.querySelector('.source-link')?.outerHTML || '';
    const sourceAttr = card.querySelector('.source-attr')?.textContent || '';

    modalBody.innerHTML = `
      <div class="story-top-meta">${category}${date}</div>
      <h2>${escapeHtml(headline)}</h2>
      <p class="story-summary" style="font-size:1.02rem;color:#1E293B;">${escapeHtml(summary)}</p>
      ${dossier}
      <div class="story-footer" style="margin-top:20px;">
        <span class="source-attr">${escapeHtml(sourceAttr)}</span>
        ${sourceLink}
      </div>
    `;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    modalCloseBtn?.focus();
  }

  function closeBriefModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-brief');
    if (btn) {
      const card = btn.closest('.story-card');
      openBriefModal(card);
    }
  });

  modalCloseBtn?.addEventListener('click', closeBriefModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeBriefModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('open')) {
      closeBriefModal();
    }
  });

  // 5. Sticky Nav Active Highlight on Scroll
  const navLinks = Array.from(document.querySelectorAll('.section-nav .nav-pill[href^="#"]'));
  if (navLinks.length > 0 && 'IntersectionObserver' in window) {
    const sections = navLinks
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = '#' + entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('active', link.getAttribute('href') === id);
            });
          }
        }
      },
      { rootMargin: '-25% 0px -65% 0px' }
    );
    sections.forEach((s) => observer.observe(s));
  }

  // 6. Hydrate Edition Status & Previous Editions Strip from data/editions.json
  const basePrefix = location.pathname.includes('/editions/') ? '../' : './';
  fetch(`${basePrefix}data/editions.json`)
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data) return;
      const updatedEl = document.getElementById('last-updated-text');
      const statusDot = document.getElementById('status-dot');
      const alertBox = document.getElementById('edition-alert');

      if (updatedEl && data.lastSuccessfulUpdate) {
        const dt = new Date(data.lastSuccessfulUpdate);
        updatedEl.textContent = Number.isNaN(dt.getTime())
          ? data.lastSuccessfulUpdate
          : dt.toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
              hour12: true
            }) + ' IST';
      }

      if (data.updateStatus && data.updateStatus !== 'ok') {
        statusDot?.classList.add('warn');
        if (alertBox) {
          alertBox.classList.add('visible');
          alertBox.textContent = `Latest update unavailable (${data.statusMessage || 'automation paused'}). Showing the most recent verified edition from ${data.latestDate}.`;
        }
      }

      const strip = document.getElementById('archive-strip');
      if (strip && Array.isArray(data.editions)) {
        const currentFile = location.pathname.split('/').pop();
        strip.innerHTML = data.editions
          .slice(0, 8)
          .map((ed) => {
            const isCurrent = ed.file.endsWith(currentFile) || (!location.pathname.includes('/editions/') && ed.date === data.latestDate);
            return `
              <a class="edition-pill-card ${isCurrent ? 'current' : ''}" href="${basePrefix}${ed.file}">
                <span class="edition-tag">${ed.learningCategory === 'FINANCE' ? 'Day Finance' : 'Day Theory'} • ${ed.storyCount || 18} Stories</span>
                <span class="edition-date-label">${escapeHtml(ed.displayDate)}</span>
                <span class="edition-sub">${escapeHtml(ed.headline)}</span>
              </a>
            `;
          })
          .join('');
      }
    })
    .catch(() => {
      // Static HTML fallback remains intact
    });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
})();
