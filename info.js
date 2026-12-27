(() => {
  const CRITIC_SITES = [
    'Times of India', 'The Hindu', '123telugu', 'Gulte', 'GreatAndhra', 'Idlebrain',
    'Film Companion', 'Indian Express', 'Filmfare', 'Pinkvilla', 'Cinejosh',
    'Mirchi9', 'Koimoi', 'Tupaki', 'Hindustan Times'
  ];
  const AUDIENCE_SITES = [
    { name: 'BookMyShow', dot: 'cv-dot-orange', note: 'Scale out of 10 · Shown separately' },
    { name: 'IMDb', dot: 'cv-dot-amber', note: 'Scale out of 10 · Shown separately' }
  ];
  const SOCIAL_REVIEWERS = [
    { label: 'Thyview', type: 'YT' },
    { label: 'Barbell Pitch Meetings', type: 'YT' },
    { label: 'Poola Chokka', type: 'YT' },
    { label: 'MovieMatters', type: 'YT' },
    { label: 'Mahidhar Vibes', type: 'YT' },
    { label: 'RaOne For You', type: 'YT' },
    { label: 'VSN Murthy', type: 'YT' },
    { label: 'LetsXOtt', type: 'X' },
    { label: 'M9News_', type: 'X' },
    { label: 'THEPANIPURI', type: 'X' },
    { label: 'VenkyReviews', type: 'X' }
  ];

  // Initial verified snapshot from live /api/v1/movies (hydrated quietly on load)
  const samples = [
    {
      id: 24,
      title: 'Aakasamlo Oka Tara',
      short: 'Aakasamlo',
      meta: 'Drama · Romantic · 2026',
      score: '3.16',
      verdictLabel: 'Positive',
      verdictTone: 'green',
      critics: '3.2 / 5',
      audience: '9.5 / 10',
      bmsShort: '9.5/10',
      editor: '3 / 5',
      countText: '12 critic reviews',
      quote: '“A Good, Heartfelt Film That’s Quite Enjoyable and Definitely Worth Watching.”',
      dispatch: 'DISPATCH #024',
      path: '/movie/24/aakasamlo-oka-tara-reviews',
      posterUrl: 'https://assets-in.bmscdn.com/discovery-catalog/events/et00482388-vwhvgbxfcc-landscape.jpg',
      fallbackBg: 'linear-gradient(155deg, #2d1e15 0%, #8a5530 42%, #1d252a 100%)',
      floatingCritic: { name: 'Times', score: '3.5/5' },
      chips: [
        { name: 'BookMyShow', kind: 'Audience', score: '9.5/10' },
        { name: 'IMDb', kind: 'Audience', score: '8.8/10' },
        { name: 'Times of India', kind: 'Critic', score: '3.5/5' },
        { name: '123telugu', kind: 'Critic', score: '3.5/5' },
        { name: 'LetsXOtt', kind: 'Critic', score: '3.75/5' }
      ]
    },
    {
      id: 43,
      title: 'Vrushakarma',
      short: 'Vrushakarma',
      meta: 'Adventure · Thriller · 2026',
      score: '2.60',
      verdictLabel: 'Positive',
      verdictTone: 'amber',
      critics: '2.9 / 5',
      audience: '8.7 / 10',
      bmsShort: '8.7/10',
      editor: '3.2 / 5',
      countText: '15 critic reviews',
      quote: '“A good thriller with a fresh story concept — the climax is satisfying and gives you goosebumps!”',
      dispatch: 'DISPATCH #043',
      path: '/movie/43/vrushakarma-reviews',
      posterUrl: 'https://assets-in.bmscdn.com/discovery-catalog/events/et00472260-twtxxxrtmj-landscape.jpg',
      fallbackBg: 'linear-gradient(155deg, #272015 0%, #86683b 45%, #171411 100%)',
      floatingCritic: { name: 'Times', score: '3.5/5' },
      chips: [
        { name: 'BookMyShow', kind: 'Audience', score: '8.7/10' },
        { name: 'IMDb', kind: 'Audience', score: '6.3/10' },
        { name: 'Times of India', kind: 'Critic', score: '3.5/5' },
        { name: '123telugu', kind: 'Critic', score: '3.25/5' },
        { name: 'Gulte', kind: 'Critic', score: '3/5' }
      ]
    }
  ];

  let activeSample = 0;

  function formatRating(val, outOf) {
    if (typeof val !== 'number' || !Number.isFinite(val)) return null;
    const clean = Number.isInteger(val) ? String(val) : val.toFixed(2).replace(/0$/, '');
    return `${clean}/${outOf === 10 ? 10 : 5}`;
  }

  function formatScaleWithSpaces(val, outOf) {
    if (typeof val !== 'number' || !Number.isFinite(val)) return '—';
    const clean = Number.isInteger(val) ? String(val) : val.toFixed(1);
    return `${clean} / ${outOf}`;
  }

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
  }

  function genreLabel(entry) {
    if (typeof entry === 'string') return entry.trim();
    if (entry && typeof entry.name === 'string') return entry.name.trim();
    return '';
  }

  function movieSlugPath(id, title) {
    const slug = String(title || '')
      .toLowerCase()
      .replace(/['’‘]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return slug ? `/movie/${id}/${slug}-reviews` : `/movie/${id}`;
  }

  function renderSourceLists() {
    const total = CRITIC_SITES.length + AUDIENCE_SITES.length + SOCIAL_REVIEWERS.length;
    const totalEl = document.getElementById('sources-total');
    if (totalEl) totalEl.textContent = String(total);
    const mobileCount = document.getElementById('mobile-source-count');
    if (mobileCount) mobileCount.textContent = `✓ ${total} sources`;

    const criticsEl = document.getElementById('list-critics');
    if (criticsEl) {
      criticsEl.innerHTML = CRITIC_SITES.map(name => `<span>${name}</span>`).join('');
    }
    const audEl = document.getElementById('list-audience');
    if (audEl) {
      audEl.innerHTML = AUDIENCE_SITES.map(a => `
        <div class="cv-aud-card">
          <div class="aud-head"><span class="cv-dot ${a.dot}"></span><span>${a.name}</span></div>
          <small>${a.note}</small>
        </div>
      `).join('');
    }
    const socialEl = document.getElementById('list-social');
    if (socialEl) {
      socialEl.innerHTML = SOCIAL_REVIEWERS.map(r =>
        `<span><b class="${r.type === 'YT' ? 'src-yt' : 'src-x'}">${r.type}</b>${r.label}</span>`
      ).join('');
    }
  }

  function renderSample() {
    const s = samples[activeSample];
    const isAmber = s.verdictTone === 'amber';

    const cardLink = document.getElementById('hero-card-link');
    if (cardLink) cardLink.href = s.path;

    const posterBg = document.getElementById('hero-poster-bg');
    if (posterBg) posterBg.style.background = s.fallbackBg;

    const posterImg = document.getElementById('hero-poster-img');
    if (posterImg) {
      posterImg.style.display = 'block';
      posterImg.src = s.posterUrl;
      posterImg.alt = `${s.title} poster`;
    }

    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    setText('hero-meta', s.meta);
    setText('hero-title', s.title);
    setText('hero-score', s.score);
    setText('hero-consensus-sub', `${s.countText} · ${s.verdictLabel}`);
    setText('hero-critics', s.critics);
    setText('hero-audience', s.audience);
    setText('hero-editor', s.editor);
    setText('hero-quote', s.quote);
    setText('m-chip-bms', s.bmsShort);
    setText('m-chip-critic-name', s.floatingCritic.name);
    setText('m-chip-critic-score', s.floatingCritic.score);
    setText('step-verdict-label', s.verdictLabel);
    setText('step-verdict-sub', `AI Consensus · ${s.short}`);

    const verdictPill = document.getElementById('hero-verdict-pill');
    if (verdictPill) {
      verdictPill.textContent = s.verdictLabel;
      verdictPill.classList.toggle('is-amber', isAmber);
    }
    const box = document.getElementById('hero-consensus-box');
    if (box) box.classList.toggle('is-amber', isAmber);

    const chipsWrap = document.getElementById('desktop-source-chips');
    if (chipsWrap) {
      chipsWrap.innerHTML = s.chips.map(c => `
        <span class="cv-chip">
          <span class="cv-dot ${c.kind === 'Audience' ? 'cv-dot-amber' : 'cv-dot-orange'}"></span>
          <span>${escapeHtml(c.name)}</span>
          <strong>${escapeHtml(c.score)}</strong>
        </span>
      `).join('');
    }

    document.querySelectorAll('.js-live-score').forEach(el => { el.textContent = `${s.score}/5`; });
    document.querySelectorAll('.js-bare-score').forEach(el => { el.textContent = s.score; });
    document.querySelectorAll('.js-live-score-big').forEach(el => { el.innerHTML = `${s.score}<small>/5</small>`; });
    document.querySelectorAll('.js-ticket-dispatch').forEach(el => {
      const year = String(s.meta || '').match(/\b(19|20)\d{2}\b/);
      el.textContent = year ? year[0] : s.dispatch;
    });
    document.querySelectorAll('.js-ticket-title').forEach(el => { el.textContent = s.title; });
    document.querySelectorAll('.js-ticket-breakdown').forEach(el => {
      el.textContent = `Critics ${s.critics.replace(/\s+/g, '')} · BMS ${s.bmsShort}`;
    });
    document.querySelectorAll('.js-ticket-slug').forEach(el => { el.textContent = `critivue.pages.dev/movie/${s.id}`; });
    document.querySelectorAll('.js-ticket-band').forEach(el => el.classList.toggle('is-amber', isAmber));
    document.querySelectorAll('.js-ticket-score').forEach(el => {
      el.innerHTML = `${s.score}<small>/5</small>`;
    });
    document.querySelectorAll('.js-ticket-img').forEach(img => {
      img.style.display = 'block';
      img.src = s.posterUrl;
    });

    const bannerPoster = document.getElementById('banner-phone-poster');
    if (bannerPoster) {
      bannerPoster.style.backgroundImage = `url("${s.posterUrl}"), ${s.fallbackBg}`;
    }

    document.querySelectorAll('[data-sample]').forEach((btn, idx) => {
      const m = samples[idx];
      btn.textContent = `${m.short} · ${m.score}`;
      btn.classList.toggle('is-active', idx === activeSample);
    });
  }

  function wireImageFallbacks() {
    document.querySelectorAll('img.cv-poster-img, img.js-ticket-img').forEach(img => {
      img.addEventListener('error', () => { img.style.display = 'none'; });
    });
  }

  function wireThemeToggle() {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;
    const syncMeta = theme => {
      const meta = document.getElementById('meta-theme-color');
      if (meta) meta.setAttribute('content', theme === 'light' ? '#f8f6f1' : '#0f0e0d');
    };
    syncMeta(document.documentElement.getAttribute('data-theme') || 'dark');

    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      syncMeta(next);
      try { localStorage.setItem('critivue.infoTheme', next); } catch {}
    });
  }

  function wireSampleSwitcher() {
    document.querySelectorAll('[data-sample]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeSample = Number(btn.dataset.sample) || 0;
        renderSample();
      });
    });
  }

  function wireStoryCarousel() {
    const deck = document.getElementById('story-deck');
    const dots = [...document.querySelectorAll('[data-story-dot]')];
    if (!deck || !dots.length) return;

    const setActive = idx => {
      dots.forEach((d, i) => d.classList.toggle('is-active', i === idx));
    };

    const cardWidth = () => {
      const first = deck.querySelector('.cv-story-card');
      return first ? first.getBoundingClientRect().width + 12 : 300;
    };

    let timer = null;
    deck.addEventListener('scroll', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const idx = Math.max(0, Math.min(dots.length - 1, Math.round(deck.scrollLeft / cardWidth())));
        setActive(idx);
      }, 60);
    }, { passive: true });

    dots.forEach((dot, idx) => {
      dot.addEventListener('click', () => {
        deck.scrollTo({ left: idx * cardWidth(), behavior: 'smooth' });
        setActive(idx);
      });
    });
  }

  function wireStepTabs() {
    const tabs = [...document.querySelectorAll('[data-step]')];
    const panels = [...document.querySelectorAll('[data-step-panel]')];
    if (!tabs.length) return;
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.step;
        tabs.forEach(t => {
          const on = t.dataset.step === target;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        panels.forEach(p => p.classList.toggle('is-active', p.dataset.stepPanel === target));
      });
    });
  }

  function wireSourceTabs() {
    const tabs = [...document.querySelectorAll('[data-source-tab]')];
    const panels = [...document.querySelectorAll('[data-source-panel]')];
    if (!tabs.length) return;
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.sourceTab;
        tabs.forEach(t => {
          const on = t.dataset.sourceTab === target;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        panels.forEach(p => p.classList.toggle('is-active', p.dataset.sourcePanel === target));
      });
    });
  }

  async function hydrateLiveSamples() {
    if (!location.protocol.startsWith('http')) return;
    await Promise.all(samples.map(async (sample, idx) => {
      try {
        const res = await fetch(`/api/v1/movies/${sample.id}`, { headers: { accept: 'application/json' } });
        if (!res.ok) return;
        const payload = await res.json();
        const m = payload && payload.data;
        if (!m || typeof m.overallRating !== 'number') return;

        const score = m.overallRating.toFixed(2);
        const rawFeedback = String(m.overallFeedback || '').toLowerCase();
        const verdictLabel = rawFeedback === 'negative' ? 'Negative' : rawFeedback === 'neutral' || rawFeedback === 'mixed' ? 'Mixed' : 'Positive';
        const verdictTone = m.overallRating >= 3.0 ? 'green' : 'amber';
        const bms = (m.audienceReviews || []).find(r => String(r.source || '').toUpperCase() === 'BOOKMYSHOW' && typeof r.rating === 'number');
        const imdb = (m.audienceReviews || []).find(r => String(r.source || '').toUpperCase() === 'IMDB' && typeof r.rating === 'number');
        const ratedCritics = (m.criticsReviews || []).filter(r => typeof r.rating === 'number' && Number(r.outOf) > 0);
        const firstCritic = ratedCritics.find(r => /times/i.test(r.name || '')) || ratedCritics[0];

        const genreNames = (Array.isArray(m.genres) ? m.genres : [])
          .map(genreLabel)
          .filter(Boolean)
          .slice(0, 2);

        samples[idx] = {
          ...sample,
          title: m.title || sample.title,
          meta: [...genreNames, m.releaseYear || 2026].join(' · '),
          score,
          verdictLabel,
          verdictTone,
          critics: typeof m.criticsRating === 'number' ? formatScaleWithSpaces(m.criticsRating, 5) : sample.critics,
          audience: bms ? formatScaleWithSpaces(bms.rating, Number(bms.outOf) || 10) : sample.audience,
          bmsShort: bms ? formatRating(bms.rating, Number(bms.outOf) || 10) : sample.bmsShort,
          editor: typeof m.adminRating === 'number' ? formatScaleWithSpaces(m.adminRating, 5).replace(/\.0 /, ' ') : sample.editor,
          countText: m.criticsCount ? `${m.criticsCount} critic reviews` : sample.countText,
          path: movieSlugPath(sample.id, m.title || sample.title),
          posterUrl: m.landscapePosterUrl || m.backdropUrl || sample.posterUrl,
          floatingCritic: firstCritic
            ? { name: String(firstCritic.name || 'Critic').split(' ')[0], score: formatRating(firstCritic.rating, Number(firstCritic.outOf) || 5) }
            : sample.floatingCritic,
          chips: [
            ...(bms ? [{ name: 'BookMyShow', kind: 'Audience', score: formatRating(bms.rating, Number(bms.outOf) || 10) }] : []),
            ...(imdb ? [{ name: 'IMDb', kind: 'Audience', score: formatRating(imdb.rating, Number(imdb.outOf) || 10) }] : []),
            ...ratedCritics.slice(0, 3).map(r => ({
              name: r.name,
              kind: 'Critic',
              score: formatRating(r.rating, Number(r.outOf) || 5)
            }))
          ].filter(Boolean)
        };
      } catch {
        // Keep verified static snapshot silently on network error
      }
    }));
    renderSample();
  }

  renderSourceLists();
  renderSample();
  wireImageFallbacks();
  wireThemeToggle();
  wireSampleSwitcher();
  wireStoryCarousel();
  wireStepTabs();
  wireSourceTabs();
  hydrateLiveSamples();
})();
