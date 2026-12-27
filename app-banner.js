(() => {
  const banner = document.getElementById('app-banner');
  const closeBtn = document.getElementById('app-banner-close');
  const getBtn = document.getElementById('app-banner-get');
  const canvas = document.getElementById('ComposeTarget');
  const shareDialog = document.getElementById('movie-share');
  if (!banner || !closeBtn || !getBtn || !canvas) return;

  const DISMISS_KEY = 'critivue.appBannerDismissedAt';
  const DISMISS_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const SHOW_DELAY_MS = 3500;
  const SHARE_CLOSE_DELAY_MS = 600;
  const OPEN_MS = 380;
  const CLOSE_MS = 260;

  let showTimer = null;
  let settleTimer = null;
  let hideTimer = null;
  let loadingObserver = null;
  let shareCloseHandler = null;
  let isOpen = false;
  let isSettled = false;

  const prefersReducedMotion = () =>
    !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const isStandalone = () =>
    !!(window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);

  const isAndroidBrowser = () => {
    const ua = navigator.userAgent || '';
    if (!/Android/i.test(ua)) return false;
    if (/bot|crawler|spider|preview|lighthouse/i.test(ua)) return false;
    return !isStandalone();
  };

  function getMovieIdFromLocation() {
    const hash = window.location.hash || '';
    if (hash.startsWith('#/')) {
      const match = /^#\/movie\/([1-9]\d{0,18})(?:\/(?:landscape|portrait))?\/?$/.exec(hash);
      return match ? match[1] : null;
    }
    const match = /^\/movie\/([1-9]\d{0,18})(?:\/[a-z0-9]+(?:-[a-z0-9]+)*-reviews)?\/?$/.exec(window.location.pathname || '');
    return match ? match[1] : null;
  }

  function isDismissed() {
    try {
      const raw = window.localStorage.getItem(DISMISS_KEY);
      if (!raw) return false;
      const dismissedAt = Number(raw);
      return Number.isFinite(dismissedAt) && Date.now() - dismissedAt < DISMISS_TTL_MS;
    } catch {
      return false;
    }
  }

  function rememberDismissal() {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore storage errors in restricted webviews.
    }
  }

  function clearDismissal() {
    try {
      window.localStorage.removeItem(DISMISS_KEY);
    } catch {
      // Ignore storage errors.
    }
  }

  function clearShowWaiters() {
    clearTimeout(showTimer);
    showTimer = null;
    if (loadingObserver) {
      loadingObserver.disconnect();
      loadingObserver = null;
    }
    if (shareDialog && shareCloseHandler) {
      shareDialog.removeEventListener('close', shareCloseHandler);
      shareCloseHandler = null;
    }
  }

  function clearMotionTimers() {
    clearTimeout(settleTimer);
    clearTimeout(hideTimer);
    settleTimer = null;
    hideTimer = null;
  }

  function dispatchResize() {
    window.dispatchEvent(new Event('resize'));
  }

  function measureBannerHeight() {
    return Math.round(banner.getBoundingClientRect().height) || 68;
  }

  function commitSettledOffset(height) {
    isSettled = true;
    document.documentElement.setAttribute('data-app-banner-offset', String(height));
    canvas.classList.remove('ab-animating-in', 'ab-animating-out');
    canvas.style.transform = '';
    canvas.style.marginTop = `${height}px`;
    dispatchResize();
  }

  function showBanner() {
    if (isOpen) return;
    if (shareDialog && shareDialog.open) {
      if (!shareCloseHandler) {
        shareCloseHandler = () => {
          shareCloseHandler = null;
          if (shouldShowNow()) {
            showTimer = setTimeout(showBanner, SHARE_CLOSE_DELAY_MS);
          }
        };
        shareDialog.addEventListener('close', shareCloseHandler, { once: true });
      }
      return;
    }

    clearMotionTimers();
    isOpen = true;
    isSettled = false;

    banner.classList.remove('is-closing', 'is-open');
    banner.hidden = false;
    const height = measureBannerHeight();

    if (prefersReducedMotion()) {
      banner.classList.add('is-open');
      commitSettledOffset(height);
      return;
    }

    canvas.classList.remove('ab-animating-out');
    canvas.style.marginTop = '';
    canvas.style.transform = 'translateY(0px)';
    void banner.offsetHeight;

    canvas.classList.add('ab-animating-in');
    banner.classList.add('is-open');
    canvas.style.transform = `translateY(${height}px)`;

    settleTimer = setTimeout(() => {
      settleTimer = null;
      if (isOpen) commitSettledOffset(measureBannerHeight());
    }, OPEN_MS + 20);
  }

  function hideBanner() {
    clearShowWaiters();
    if (!isOpen && banner.hidden) return;
    clearMotionTimers();

    const height = measureBannerHeight();
    isOpen = false;

    if (prefersReducedMotion()) {
      isSettled = false;
      document.documentElement.removeAttribute('data-app-banner-offset');
      banner.classList.remove('is-open', 'is-closing');
      banner.hidden = true;
      canvas.classList.remove('ab-animating-in', 'ab-animating-out');
      canvas.style.marginTop = '';
      canvas.style.transform = '';
      dispatchResize();
      return;
    }

    if (isSettled) {
      isSettled = false;
      document.documentElement.removeAttribute('data-app-banner-offset');
      canvas.classList.remove('ab-animating-in', 'ab-animating-out');
      canvas.style.marginTop = '';
      canvas.style.transform = `translateY(${height}px)`;
      dispatchResize();
      void banner.offsetHeight;
    }

    banner.classList.remove('is-open');
    banner.classList.add('is-closing');
    canvas.classList.remove('ab-animating-in');
    canvas.classList.add('ab-animating-out');
    canvas.style.transform = 'translateY(0px)';

    hideTimer = setTimeout(() => {
      hideTimer = null;
      if (!isOpen) {
        banner.classList.remove('is-closing');
        banner.hidden = true;
        canvas.classList.remove('ab-animating-out');
        canvas.style.transform = '';
      }
    }, CLOSE_MS + 30);
  }

  function shouldShowNow() {
    return isAndroidBrowser() && !isDismissed() && getMovieIdFromLocation() !== null;
  }

  function scheduleShow() {
    clearShowWaiters();
    if (!shouldShowNow() || isOpen) return;

    const startCountdown = () => {
      if (!shouldShowNow() || isOpen) return;
      showTimer = setTimeout(() => {
        showTimer = null;
        if (shouldShowNow()) showBanner();
      }, SHOW_DELAY_MS);
    };

    if (!document.getElementById('loading-screen')) {
      startCountdown();
      return;
    }

    loadingObserver = new MutationObserver(() => {
      if (!document.getElementById('loading-screen')) {
        if (loadingObserver) {
          loadingObserver.disconnect();
          loadingObserver = null;
        }
        startCountdown();
      }
    });
    loadingObserver.observe(document.body, { childList: true, subtree: true });
  }

  function syncRoute() {
    if (!shouldShowNow()) {
      hideBanner();
      return;
    }
    if (!isOpen && !showTimer && !loadingObserver && !shareCloseHandler) {
      scheduleShow();
    }
  }

  closeBtn.addEventListener('click', () => {
    rememberDismissal();
    hideBanner();
  });

  window.addEventListener('resize', () => {
    if (isOpen && isSettled) {
      const nextHeight = measureBannerHeight();
      const current = Number(document.documentElement.getAttribute('data-app-banner-offset') || '0');
      if (nextHeight !== current) {
        document.documentElement.setAttribute('data-app-banner-offset', String(nextHeight));
        canvas.style.marginTop = `${nextHeight}px`;
      }
    }
  });

  // Track SPA navigation via pushState/replaceState, popstate, and hashchange.
  ['pushState', 'replaceState'].forEach((method) => {
    const original = window.history[method];
    if (typeof original !== 'function') return;
    window.history[method] = function () {
      const result = original.apply(this, arguments);
      syncRoute();
      return result;
    };
  });
  window.addEventListener('popstate', syncRoute);
  window.addEventListener('hashchange', syncRoute);

  window.critivueAppBanner = {
    show: showBanner,
    hide: hideBanner,
    reset: () => {
      clearDismissal();
      syncRoute();
    },
  };

  syncRoute();
})();
