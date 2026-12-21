(() => {
  const dialog = document.getElementById('movie-share');
  const preview = document.getElementById('movie-share-preview');
  const urlText = document.getElementById('movie-share-url');
  const linkBar = document.getElementById('movie-share-link-bar');
  const copyBtn = document.getElementById('movie-share-copy');
  const closeBtn = document.getElementById('movie-share-close');
  const primaryBtn = document.getElementById('movie-share-primary');
  const primaryLabel = document.getElementById('movie-share-primary-label');
  const copyImgBtn = document.getElementById('movie-share-copy-img');
  const downloadBtn = document.getElementById('movie-share-download');
  const whatsappLink = document.getElementById('movie-share-whatsapp');
  const toast = document.getElementById('movie-share-status');

  let currentUrl = '';
  let currentFilename = 'critivue-movie.png';
  let currentBlob = null;
  let currentFile = null;
  let currentObjectUrl = null;
  let toastTimer = null;
  let copyResetTimer = null;
  let closeTimer = null;

  const hasWebShare = () => typeof navigator.share === 'function';
  const hasImageClipboard = () =>
    typeof window.ClipboardItem === 'function' &&
    !!(navigator.clipboard && typeof navigator.clipboard.write === 'function');

  function showToast(message, tone = '') {
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.className = 'ms-toast is-visible' + (tone ? ' is-' + tone : '');
    toastTimer = setTimeout(() => {
      toast.classList.remove('is-visible');
    }, 2200);
  }

  function flashCopied() {
    clearTimeout(copyResetTimer);
    copyBtn.classList.add('is-copied');
    linkBar.classList.add('is-copied');
    copyBtn.setAttribute('aria-label', 'Copied');
    copyResetTimer = setTimeout(() => {
      copyBtn.classList.remove('is-copied');
      linkBar.classList.remove('is-copied');
      copyBtn.setAttribute('aria-label', 'Copy link');
    }, 2000);
  }

  function fallbackCopy(text) {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    temp.remove();
    return ok;
  }

  async function copyLink() {
    if (!currentUrl) return;
    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(currentUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) copied = fallbackCopy(currentUrl);

    if (copied) {
      flashCopied();
      showToast('Link copied', 'success');
    } else {
      const range = document.createRange();
      range.selectNodeContents(urlText);
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(range);
      }
      showToast('Select link to copy', 'error');
    }
  }

  function downloadImage() {
    if (!currentObjectUrl) return;
    const anchor = document.createElement('a');
    anchor.href = currentObjectUrl;
    anchor.download = currentFilename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    showToast('Image downloaded', 'success');
  }

  async function copyImage() {
    if (!currentBlob || !hasImageClipboard()) return;
    try {
      await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': currentBlob })]);
      showToast('Image copied — paste anywhere', 'success');
    } catch {
      showToast('Could not copy image', 'error');
    }
  }

  async function handlePrimaryAction() {
    if (!hasWebShare()) {
      downloadImage();
      return;
    }
    const canShareFile =
      !!(currentFile && typeof navigator.canShare === 'function' && (() => {
        try { return navigator.canShare({ files: [currentFile] }); } catch { return false; }
      })());

    try {
      if (canShareFile) {
        await navigator.share({ files: [currentFile], title: 'CritiVue', text: currentUrl });
      } else {
        await navigator.share({ title: 'CritiVue', url: currentUrl });
      }
      showToast('Shared', 'success');
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      try {
        await navigator.share({ title: 'CritiVue', url: currentUrl });
        showToast('Shared', 'success');
      } catch (innerErr) {
        if (innerErr && innerErr.name === 'AbortError') return;
        downloadImage();
      }
    }
  }

  function closeDialog() {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      dialog.close();
      return;
    }
    dialog.classList.add('is-closing');
    closeTimer = setTimeout(() => {
      dialog.classList.remove('is-closing');
      if (dialog.open) dialog.close();
    }, 170);
  }

  function resetUiState() {
    clearTimeout(toastTimer);
    clearTimeout(copyResetTimer);
    clearTimeout(closeTimer);
    dialog.classList.remove('is-closing');
    toast.className = 'ms-toast';
    toast.textContent = '';
    copyBtn.classList.remove('is-copied');
    linkBar.classList.remove('is-copied');
    copyBtn.setAttribute('aria-label', 'Copy link');
  }

  function updateControls() {
    const shareSupported = hasWebShare();
    primaryBtn.classList.toggle('is-download-mode', !shareSupported);
    primaryLabel.textContent = shareSupported ? 'Share' : 'Save image';
    downloadBtn.hidden = !shareSupported;
    copyImgBtn.hidden = !hasImageClipboard();
  }

  copyBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    copyLink();
  });

  linkBar.addEventListener('click', () => {
    copyLink();
  });

  primaryBtn.addEventListener('click', handlePrimaryAction);
  downloadBtn.addEventListener('click', downloadImage);
  copyImgBtn.addEventListener('click', copyImage);
  closeBtn.addEventListener('click', closeDialog);

  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeDialog();
  });

  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeDialog();
  });

  dialog.addEventListener('close', resetUiState);

  window.cinevoxaShareCard = (encoded, filename, link) => {
    resetUiState();
    const bytes = Uint8Array.from(atob(encoded), (char) => char.charCodeAt(0));
    const blob = new Blob([bytes], { type: 'image/png' });
    const nextUrl = URL.createObjectURL(blob);

    if (currentObjectUrl) {
      URL.revokeObjectURL(currentObjectUrl);
    }

    currentObjectUrl = nextUrl;
    currentBlob = blob;
    currentFilename = filename || 'critivue-movie.png';
    currentUrl = link || '';
    try {
      currentFile = new File([blob], currentFilename, { type: 'image/png' });
    } catch {
      currentFile = null;
    }

    preview.src = nextUrl;
    urlText.textContent = currentUrl;
    whatsappLink.href = 'https://wa.me/?text=' + encodeURIComponent(currentUrl);
    updateControls();

    if (!dialog.open) {
      dialog.showModal();
      dialog.focus({ preventScroll: true });
    }
  };
})();
