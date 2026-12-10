'use strict';

const WORKER_URL = 'https://siray-api.rh22042010.workers.dev';

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}
const initData = (tg && tg.initData) || '';

const CONFIG = {
  PREFS_KEY: 'siray_ui_prefs_v1',
  REQUEST_TIMEOUT_MS: 45000,
  DEFAULT_WORKER_URL: WORKER_URL,
  STEPS: [
    { step: 1, code: '01', title: 'ASCII System Architecture' },
    { step: 2, code: '02', title: 'Frontend & Language X-Ray' },
    { step: 3, code: '03', title: 'Backend & Business Logic' },
    { step: 4, code: '04', title: 'Database & Storage Engine' },
    { step: 5, code: '05', title: 'Hardware, VPS & Free-Tier Hacks' },
    { step: 6, code: '06', title: 'Master Build Roadmap' }
  ]
};

const vaultState = {
  theme: 'dark',
  workerUrl: CONFIG.DEFAULT_WORKER_URL,
  vaultItems: [],
  vaultLoaded: false,
  vaultError: '',
  activeLetter: 'ALL',
  searchQuery: '',
  currentSiteUrl: '',
  currentArticleMeta: null,
  currentStepResults: {},
  currentStepTokens: {},
  articleAbortController: null
};

const dom = {
  html: document.documentElement,
  themeToggleBtn: document.querySelector('#theme-toggle-btn'),
  themeIconSun: document.querySelector('#theme-icon-sun'),
  themeIconMoon: document.querySelector('#theme-icon-moon'),
  directoryView: document.querySelector('#directory-view'),
  vaultDirSearch: document.querySelector('#vault-dir-search'),
  azFilterBar: document.querySelector('#az-filter-bar'),
  dirCountPill: document.querySelector('#dir-count-pill'),
  dirList: document.querySelector('#dir-list'),
  articleView: document.querySelector('#article-view'),
  backToDirBtn: document.querySelector('#back-to-dir-btn'),
  rescanArticleLink: document.querySelector('#rescan-article-link'),
  articleFreshBadge: document.querySelector('#article-fresh-badge'),
  articleDate: document.querySelector('#article-date'),
  articleDomain: document.querySelector('#article-domain'),
  articleUrl: document.querySelector('#article-url'),
  copyShareLinkBtn: document.querySelector('#copy-share-link-btn'),
  copyArticleMdBtn: document.querySelector('#copy-article-md-btn'),
  downloadArticleTxtBtn: document.querySelector('#download-article-txt-btn'),
  articleAsciiViewport: document.querySelector('#article-ascii-viewport'),
  copyArticleAsciiBtn: document.querySelector('#copy-article-ascii-btn'),
  articleBlueprintStack: document.querySelector('#article-blueprint-stack'),
  toastRegion: document.querySelector('#toast-region')
};

function isValidHttpUrl(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed === '') return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (err) {
    return false;
  }
}

function loadUiPrefs() {
  try {
    const raw = window.localStorage.getItem(CONFIG.PREFS_KEY);
    if (!raw) return { theme: 'dark', workerUrl: CONFIG.DEFAULT_WORKER_URL };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { theme: 'dark', workerUrl: CONFIG.DEFAULT_WORKER_URL };
    }
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      workerUrl: isValidHttpUrl(parsed.workerUrl) ? parsed.workerUrl.trim() : CONFIG.DEFAULT_WORKER_URL
    };
  } catch (err) {
    return { theme: 'dark', workerUrl: CONFIG.DEFAULT_WORKER_URL };
  }
}

function saveUiPrefs() {
  try {
    window.localStorage.setItem(CONFIG.PREFS_KEY, JSON.stringify({
      theme: vaultState.theme,
      workerUrl: vaultState.workerUrl
    }));
  } catch (err) {
    return;
  }
}

function applyTheme(theme) {
  vaultState.theme = theme === 'light' ? 'light' : 'dark';
  dom.html.setAttribute('data-theme', vaultState.theme);
  const isLight = vaultState.theme === 'light';
  if (dom.themeToggleBtn) {
    dom.themeToggleBtn.setAttribute('aria-pressed', String(isLight));
    dom.themeToggleBtn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
  }
  if (dom.themeIconSun) dom.themeIconSun.classList.toggle('hidden', isLight);
  if (dom.themeIconMoon) dom.themeIconMoon.classList.toggle('hidden', !isLight);
}

function showToast(message) {
  if (!dom.toastRegion) return;
  const item = document.createElement('div');
  item.className = 'toast-item';
  item.textContent = message;
  dom.toastRegion.appendChild(item);
  window.setTimeout(function () {
    if (item.parentNode) {
      item.parentNode.removeChild(item);
    }
  }, 3400);
}

function formatNumber(num) {
  return new Intl.NumberFormat('en-US').format(Math.max(0, Math.floor(num)));
}

function extractDomain(urlStr) {
  try {
    return new URL(urlStr).hostname.replace(/^www\./i, '');
  } catch (err) {
    return String(urlStr || '').replace(/^https?:\/\//i, '').replace(/^www\./i, '').split('/')[0].trim();
  }
}

function formatVaultDate(dateInput) {
  if (!dateInput) return 'Unknown date';
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return 'Unknown date';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function isTimestampFresh(dateInput) {
  if (!dateInput) return false;
  const t = new Date(dateInput).getTime();
  if (Number.isNaN(t) || t <= 0) return false;
  return (Date.now() - t) <= 30 * 86400000;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInlineMarkdown(rawLine) {
  let safe = escapeHtml(rawLine);

  const inlineCodes = [];
  safe = safe.replace(/`([^`]+)`/g, function (_, codeText) {
    const idx = inlineCodes.length;
    inlineCodes.push('<code class="md-inline-code">' + codeText + '</code>');
    return '%%SIRAY_CODE_' + idx + '%%';
  });

  safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  safe = safe.replace(/Level 1\s*(?:\\([^)]+\\)|Free\/Open-Source|Free|OSS)/gi, function (match) {
    return '<span class="tier-badge tier-badge-l1">' + match + '</span>';
  });

  safe = safe.replace(/Level 2\s*(?:\\([^)]+\\)|Enterprise\/Paid|Enterprise|Paid)/gi, function (match) {
    return '<span class="tier-badge tier-badge-l2">' + match + '</span>';
  });

  safe = safe.replace(/%%SIRAY_CODE_(\d+)%%/g, function (_, idxStr) {
    return inlineCodes[Number(idxStr)] || '';
  });

  return safe;
}

function parseMarkdownToHtml(markdownText) {
  const lines = String(markdownText || '').replace(/\r\n/g, '\n').split('\n');
  const output = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === '') {
      i++;
      continue;
    }

    if (trimmed.indexOf('```') === 0) {
      const lang = trimmed.slice(3).trim() || 'code';
      const codeLines = [];
      i++;
      while (i < lines.length && lines[i].trim().indexOf('```') !== 0) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      const codeBody = escapeHtml(codeLines.join('\n'));
      output.push('<div class="md-code-block"><div class="md-code-header"><span>' + escapeHtml(lang) + '</span></div><pre class="md-pre"><code>' + codeBody + '</code></pre></div>');
      continue;
    }

    if (trimmed.indexOf('|') === 0 && i + 1 < lines.length && /^\|?[\s:-]+\|/.test(lines[i + 1].trim())) {
      const headerCells = trimmed.split('|').map(function (c) { return c.trim(); }).filter(function (c) { return c !== ''; });
      i += 2;
      const bodyRows = [];
      while (i < lines.length && lines[i].trim().indexOf('|') === 0) {
        const rowCells = lines[i].trim().split('|').map(function (c) { return c.trim(); }).filter(function (c) { return c !== ''; });
        bodyRows.push(rowCells);
        i++;
      }
      let tableHtml = '<div class="md-table-wrap"><table class="md-table"><thead><tr>';
      for (let h = 0; h < headerCells.length; h++) {
        tableHtml += '<th>' + formatInlineMarkdown(headerCells[h]) + '</th>';
      }
      tableHtml += '</tr></thead><tbody>';
      for (let r = 0; r < bodyRows.length; r++) {
        tableHtml += '<tr>';
        for (let c = 0; c < headerCells.length; c++) {
          const cellText = bodyRows[r][c] || '';
          tableHtml += '<td>' + formatInlineMarkdown(cellText) + '</td>';
        }
        tableHtml += '</tr>';
      }
      tableHtml += '</tbody></table></div>';
      output.push(tableHtml);
      continue;
    }

    if (trimmed.indexOf('### ') === 0) {
      output.push('<h4 class="md-h4">' + formatInlineMarkdown(trimmed.slice(4)) + '</h4>');
      i++;
      continue;
    }
    if (trimmed.indexOf('## ') === 0) {
      output.push('<h3 class="md-h3">' + formatInlineMarkdown(trimmed.slice(3)) + '</h3>');
      i++;
      continue;
    }
    if (trimmed.indexOf('# ') === 0) {
      output.push('<h3 class="md-h2">' + formatInlineMarkdown(trimmed.slice(2)) + '</h3>');
      i++;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const listItems = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        listItems.push('<li class="md-li">' + formatInlineMarkdown(lines[i].trim().replace(/^[-*]\s+/, '')) + '</li>');
        i++;
      }
      output.push('<ul class="md-ul">' + listItems.join('') + '</ul>');
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const orderedItems = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        orderedItems.push('<li class="md-li">' + formatInlineMarkdown(lines[i].trim().replace(/^\d+\.\s+/, '')) + '</li>');
        i++;
      }
      output.push('<ol class="md-ol">' + orderedItems.join('') + '</ol>');
      continue;
    }

    const paraLines = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      lines[i].trim().indexOf('#') !== 0 &&
      lines[i].trim().indexOf('```') !== 0 &&
      lines[i].trim().indexOf('|') !== 0 &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    output.push('<p class="md-p">' + formatInlineMarkdown(paraLines.join(' ')) + '</p>');
  }

  return output.join('');
}

async function copyToClipboard(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
    return true;
  } catch (err) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) {
        showToast(successMsg);
        return true;
      }
    } catch (fallbackErr) {
      return false;
    }
    showToast('Clipboard permission denied.');
    return false;
  }
}

function isTelegramWebView() {
  return Boolean(initData) || Boolean(tg && tg.platform && tg.platform !== 'unknown');
}

async function bulletproofDownloadReport(content, filename) {
  if (!content) {
    showToast('No report content available yet.');
    return;
  }

  const inTelegram = isTelegramWebView();
  let blobClicked = false;

  if (!inTelegram) {
    try {
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = blobUrl;
      anchor.download = filename;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(function () {
        URL.revokeObjectURL(blobUrl);
      }, 1500);
      blobClicked = true;
    } catch (err) {
      blobClicked = false;
    }
  }

  if (blobClicked) {
    showToast('Report downloaded (' + filename + ').');
    return;
  }

  if (typeof navigator.share === 'function') {
    try {
      const fileObj = typeof File === 'function'
        ? new File([content], filename, { type: 'text/plain;charset=utf-8' })
        : null;
      if (fileObj && navigator.canShare && navigator.canShare({ files: [fileObj] })) {
        await navigator.share({ title: filename, files: [fileObj] });
        showToast('Report shared.');
        return;
      }
      await navigator.share({ title: filename, text: content });
      showToast('Report shared.');
      return;
    } catch (shareErr) {
      if (shareErr && shareErr.name === 'AbortError') {
        return;
      }
    }
  }

  try {
    const dataUri = 'data:text/plain;charset=utf-8,' + encodeURIComponent(content);
    const link = document.createElement('a');
    link.href = dataUri;
    link.download = filename;
    link.target = '_blank';
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (dataErr) {
    // Continue to clipboard fallback
  }

  await copyToClipboard(
    content,
    'Report copied to clipboard (WebView download fallback).'
  );
}

async function postWorkerJson(payload, signal) {
  const timeoutController = new AbortController();
  const timerId = window.setTimeout(function () {
    timeoutController.abort();
  }, CONFIG.REQUEST_TIMEOUT_MS);

  const onParentAbort = function () {
    timeoutController.abort();
  };
  if (signal) {
    signal.addEventListener('abort', onParentAbort, { once: true });
  }

  try {
    const response = await fetch(vaultState.workerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload),
      signal: timeoutController.signal
    });

    if (!response.ok) {
      let msg = 'Worker HTTP ' + response.status;
      try {
        const errJson = await response.json();
        if (errJson && typeof errJson.error === 'string' && errJson.error.trim() !== '') {
          msg = errJson.error.trim();
        } else if (errJson && typeof errJson.message === 'string' && errJson.message.trim() !== '') {
          msg = errJson.message.trim();
        }
      } catch (e) {
        // Keep HTTP fallback message
      }
      throw new Error(msg);
    }

    const data = await response.json();
    if (data && typeof data.error === 'string' && data.error.trim() !== '') {
      throw new Error(data.error.trim());
    }
    return data;
  } finally {
    window.clearTimeout(timerId);
    if (signal) {
      signal.removeEventListener('abort', onParentAbort);
    }
  }
}

function renderAzFilterBar() {
  if (!dom.azFilterBar) return;
  const letters = ['ALL'];
  for (let code = 65; code <= 90; code++) {
    letters.push(String.fromCharCode(code));
  }
  letters.push('#');

  dom.azFilterBar.textContent = '';
  for (let i = 0; i < letters.length; i++) {
    const key = letters[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-sm' + (vaultState.activeLetter === key ? ' btn-primary' : '');
    btn.textContent = key;
    btn.setAttribute('aria-pressed', String(vaultState.activeLetter === key));
    btn.addEventListener('click', function () {
      vaultState.activeLetter = key;
      renderAzFilterBar();
      renderDirectoryList();
    });
    dom.azFilterBar.appendChild(btn);
  }
}

function getNormalizedSortedVaultItems() {
  const raw = Array.isArray(vaultState.vaultItems) ? vaultState.vaultItems : [];
  const normalized = [];

  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item.url !== 'string' || item.url.trim() === '') continue;
    const cleanUrl = item.url.trim();
    const cleanDomain = (typeof item.domain === 'string' && item.domain.trim() !== '')
      ? item.domain.trim().replace(/^www\./i, '')
      : extractDomain(cleanUrl);
    const scannedAt = item.scannedAt || item.updatedAt || item.createdAt || item.timestamp || '';

    normalized.push({
      url: cleanUrl,
      domain: cleanDomain,
      scannedAt: scannedAt,
      raw: item
    });
  }

  normalized.sort(function (a, b) {
    return a.domain.localeCompare(b.domain, 'en', { sensitivity: 'base' });
  });

  return normalized;
}

function renderDirectoryList() {
  if (!dom.dirList || !dom.dirCountPill) return;

  if (!vaultState.vaultLoaded) {
    dom.dirCountPill.textContent = 'Loading...';
    dom.dirList.textContent = '';
    const loadingEl = document.createElement('div');
    loadingEl.className = 'vault-empty';
    loadingEl.textContent = 'Loading Public Architecture Directory...';
    dom.dirList.appendChild(loadingEl);
    return;
  }

  if (vaultState.vaultError) {
    dom.dirCountPill.textContent = 'Vault Unavailable';
    dom.dirList.textContent = '';
    const errEl = document.createElement('div');
    errEl.className = 'vault-empty';
    errEl.textContent = vaultState.vaultError;
    dom.dirList.appendChild(errEl);
    return;
  }

  const allItems = getNormalizedSortedVaultItems();
  const query = vaultState.searchQuery.trim().toLowerCase();
  const letter = vaultState.activeLetter;

  const filtered = allItems.filter(function (entry) {
    if (letter !== 'ALL') {
      const firstChar = entry.domain.charAt(0).toUpperCase();
      if (letter === '#') {
        if (!/^[0-9]/.test(firstChar)) return false;
      } else if (firstChar !== letter) {
        return false;
      }
    }

    if (query !== '') {
      const domainMatch = entry.domain.toLowerCase().indexOf(query) !== -1;
      const urlMatch = entry.url.toLowerCase().indexOf(query) !== -1;
      if (!domainMatch && !urlMatch) return false;
    }

    return true;
  });

  dom.dirCountPill.textContent = 'Showing ' + formatNumber(filtered.length) + ' of ' + formatNumber(allItems.length);
  dom.dirList.textContent = '';

  if (allItems.length === 0) {
    const emptyEl = document.createElement('div');
    emptyEl.className = 'vault-empty';
    emptyEl.textContent = 'No archived blueprints in the Public Free Vault yet.';
    dom.dirList.appendChild(emptyEl);
    return;
  }

  if (filtered.length === 0) {
    const noMatchEl = document.createElement('div');
    noMatchEl.className = 'vault-empty';
    noMatchEl.textContent = 'No archived blueprints match your current filter.';
    dom.dirList.appendChild(noMatchEl);
    return;
  }

  for (let i = 0; i < filtered.length; i++) {
    const entry = filtered[i];
    const isFresh = isTimestampFresh(entry.scannedAt);
    const formattedDate = formatVaultDate(entry.scannedAt);

    const card = document.createElement('article');
    card.className = 'vault-card';

    const mainCol = document.createElement('div');
    mainCol.className = 'vault-item-main';

    const topRow = document.createElement('div');
    topRow.className = 'vault-item-top';

    const domainEl = document.createElement('span');
    domainEl.className = 'vault-domain';
    domainEl.textContent = entry.domain;

    const badgeEl = document.createElement('span');
    badgeEl.className = 'vault-fresh-badge ' + (isFresh ? 'vault-fresh-badge-fresh' : 'vault-fresh-badge-stale');
    badgeEl.textContent = isFresh ? 'Fresh' : '30+ Days Old';

    const dateEl = document.createElement('span');
    dateEl.className = 'vault-date';
    dateEl.textContent = formattedDate;

    topRow.appendChild(domainEl);
    topRow.appendChild(badgeEl);
    topRow.appendChild(dateEl);

    const urlEl = document.createElement('div');
    urlEl.className = 'vault-url';
    urlEl.textContent = entry.url;

    mainCol.appendChild(topRow);
    mainCol.appendChild(urlEl);

    const actionsCol = document.createElement('div');
    actionsCol.className = 'vault-item-actions';

    const openLink = document.createElement('a');
    openLink.href = 'vault.html?site=' + encodeURIComponent(entry.url);
    openLink.className = 'btn btn-sm btn-primary';
    openLink.textContent = 'Open Article';
    openLink.addEventListener('click', function (e) {
      e.preventDefault();
      navigateToArticle(entry.url);
    });

    actionsCol.appendChild(openLink);

    card.appendChild(mainCol);
    card.appendChild(actionsCol);
    dom.dirList.appendChild(card);
  }
}

async function loadPublicVaultDirectory() {
  vaultState.vaultLoaded = false;
  vaultState.vaultError = '';
  renderDirectoryList();

  try {
    const data = await postWorkerJson({ action: 'get_vault' }, null);
    let list = [];
    if (Array.isArray(data)) {
      list = data;
    } else if (data && Array.isArray(data.catalog)) {
      list = data.catalog;
    } else if (data && Array.isArray(data.vault)) {
      list = data.vault;
    } else if (data && Array.isArray(data.items)) {
      list = data.items;
    } else if (data && Array.isArray(data.data)) {
      list = data.data;
    }
    vaultState.vaultItems = list;
    vaultState.vaultLoaded = true;
    renderDirectoryList();
  } catch (err) {
    vaultState.vaultItems = [];
    vaultState.vaultLoaded = true;
    vaultState.vaultError = err instanceof Error ? err.message : 'Unable to load Public Architecture Directory.';
    renderDirectoryList();
  }
}

function splitCombinedMarkdownReport(markdownText) {
  const stepResults = {};
  const text = String(markdownText || '').replace(/\r\n/g, '\n');
  if (text.trim() === '') return stepResults;

  const headingRegex = /^##\s*0?([1-6])(?:\.|:|\s).*\$/gm;
  const matches = [];
  let m;
  while ((m = headingRegex.exec(text)) !== null) {
    matches.push({
      step: Number(m[1]),
      headerStart: m.index,
      contentStart: m.index + m[0].length
    });
  }

  if (matches.length === 0) {
    stepResults[1] = text.trim();
    return stepResults;
  }

  for (let i = 0; i < matches.length; i++) {
    const curr = matches[i];
    const nextStart = (i + 1 < matches.length) ? matches[i + 1].headerStart : text.length;
    let body = text.slice(curr.contentStart, nextStart).trim();
    body = body.replace(/^---\s*\$/gm, '').trim();

    if (curr.step === 1) {
      const codeMatch = body.match(/^```(?:text|ascii|txt)?\s*\n([\s\S]*?)\n```\$/i);
      if (codeMatch && typeof codeMatch[1] === 'string') {
        body = codeMatch[1].trim();
      }
    }

    if (body !== '') {
      stepResults[curr.step] = body;
    }
  }

  return stepResults;
}

function normalizeFetchedReportPayload(data) {
  const stepResults = {};
  const stepTokens = {};

  const reportSource = (data && data.report !== undefined)
    ? data.report
    : (data && data.steps !== undefined ? data.steps : data);

  if (typeof reportSource === 'string') {
    return {
      stepResults: splitCombinedMarkdownReport(reportSource),
      stepTokens: stepTokens
    };
  }

  if (reportSource && typeof reportSource === 'object') {
    const nestedSteps = (reportSource.steps && typeof reportSource.steps === 'object')
      ? reportSource.steps
      : reportSource;

    if (typeof nestedSteps === 'string') {
      return {
        stepResults: splitCombinedMarkdownReport(nestedSteps),
        stepTokens: stepTokens
      };
    }

    if (Array.isArray(nestedSteps)) {
      for (let i = 0; i < nestedSteps.length; i++) {
        const entry = nestedSteps[i];
        if (typeof entry === 'string' && entry.trim() !== '') {
          stepResults[i + 1] = entry.trim();
        } else if (entry && typeof entry === 'object') {
          const stepNum = Number(entry.step || (i + 1));
          const textVal = entry.result || entry.content || entry.markdown || entry.text || '';
          if (stepNum >= 1 && stepNum <= 6 && typeof textVal === 'string' && textVal.trim() !== '') {
            stepResults[stepNum] = textVal.trim();
          }
          if (Number.isFinite(entry.tokensUsed)) {
            stepTokens[stepNum] = Math.floor(entry.tokensUsed);
          }
        }
      }
      return { stepResults: stepResults, stepTokens: stepTokens };
    }

    for (let s = 1; s <= 6; s++) {
      const candidate =
        nestedSteps[s] !== undefined ? nestedSteps[s]
        : (nestedSteps[String(s)] !== undefined ? nestedSteps[String(s)]
        : (nestedSteps['0' + s] !== undefined ? nestedSteps['0' + s]
        : nestedSteps['step' + s]));

      if (typeof candidate === 'string' && candidate.trim() !== '') {
        stepResults[s] = candidate.trim();
      } else if (candidate && typeof candidate === 'object') {
        const textVal = candidate.result || candidate.content || candidate.markdown || candidate.text || '';
        if (typeof textVal === 'string' && textVal.trim() !== '') {
          stepResults[s] = textVal.trim();
        }
        if (Number.isFinite(candidate.tokensUsed)) {
          stepTokens[s] = Math.floor(candidate.tokensUsed);
        }
      }
    }

    if (Object.keys(stepResults).length === 0 && typeof reportSource.markdown === 'string') {
      return {
        stepResults: splitCombinedMarkdownReport(reportSource.markdown),
        stepTokens: stepTokens
      };
    }
  }

  return { stepResults: stepResults, stepTokens: stepTokens };
}

function buildArticleMarkdownReport() {
  const lines = [];
  lines.push('# SIRAY ARCHITECTURE X-RAY REPORT');
  lines.push('');
  lines.push('- Target URL: ' + (vaultState.currentSiteUrl || 'N/A'));
  lines.push('- Domain: ' + extractDomain(vaultState.currentSiteUrl));
  lines.push('- Archived Date: ' + (vaultState.currentArticleMeta ? formatVaultDate(vaultState.currentArticleMeta.scannedAt) : 'N/A'));
  lines.push('');

  for (let i = 0; i < CONFIG.STEPS.length; i++) {
    const meta = CONFIG.STEPS[i];
    const content = vaultState.currentStepResults[meta.step];
    if (!content) continue;
    lines.push('---');
    lines.push('');
    lines.push('## ' + meta.code + '. ' + meta.title);
    lines.push('');
    if (meta.step === 1) {
      lines.push('```text');
      lines.push(content);
      lines.push('```');
    } else {
      lines.push(content);
    }
    lines.push('');
  }

  return lines.join('\n');
}

function renderArticleLoadingState(targetUrl) {
  const domain = extractDomain(targetUrl);
  document.title = domain + ' — Siray Architecture Blueprint';
  dom.articleDomain.textContent = domain;
  dom.articleUrl.textContent = targetUrl;
  dom.articleDate.textContent = 'Fetching archive...';
  dom.articleFreshBadge.className = 'vault-fresh-badge vault-fresh-badge-fresh';
  dom.articleFreshBadge.textContent = 'Loading';
  dom.rescanArticleLink.href = 'index.html?rescan=' + encodeURIComponent(targetUrl);
  dom.articleAsciiViewport.textContent = 'Loading Stage 01 ASCII System Architecture...';
  dom.articleBlueprintStack.textContent = '';

  const loadingBox = document.createElement('div');
  loadingBox.className = 'vault-empty';
  loadingBox.textContent = 'Fetching Stages 02–06 blueprint from Public Vault...';
  dom.articleBlueprintStack.appendChild(loadingBox);
}

function renderArticleContent(targetUrl, payloadData) {
  const domain = (payloadData && typeof payloadData.domain === 'string' && payloadData.domain.trim() !== '')
    ? payloadData.domain.trim().replace(/^www\./i, '')
    : extractDomain(targetUrl);
  const scannedAt = (payloadData && (payloadData.scannedAt || payloadData.updatedAt || payloadData.createdAt || payloadData.timestamp)) || '';
  const isFresh = isTimestampFresh(scannedAt);

  vaultState.currentArticleMeta = {
    url: targetUrl,
    domain: domain,
    scannedAt: scannedAt
  };

  const parsed = normalizeFetchedReportPayload(payloadData);
  vaultState.currentStepResults = parsed.stepResults;
  vaultState.currentStepTokens = parsed.stepTokens;

  document.title = domain + ' — Siray Architecture Blueprint';
  dom.articleDomain.textContent = domain;
  dom.articleUrl.textContent = targetUrl;
  dom.articleDate.textContent = scannedAt ? ('Last scanned: ' + formatVaultDate(scannedAt)) : 'Archived Blueprint';
  dom.articleFreshBadge.className = 'vault-fresh-badge ' + (isFresh ? 'vault-fresh-badge-fresh' : 'vault-fresh-badge-stale');
  dom.articleFreshBadge.textContent = isFresh ? 'Fresh' : '30+ Days Old';
  dom.rescanArticleLink.href = 'index.html?rescan=' + encodeURIComponent(targetUrl);

  const stage1 = vaultState.currentStepResults[1];
  if (typeof stage1 === 'string' && stage1.trim() !== '') {
    dom.articleAsciiViewport.textContent = stage1;
  } else {
    dom.articleAsciiViewport.textContent = 'No Stage 01 ASCII topology recorded for this archive entry.';
  }

  dom.articleBlueprintStack.textContent = '';
  let renderedCount = 0;

  for (let i = 1; i < CONFIG.STEPS.length; i++) {
    const meta = CONFIG.STEPS[i];
    const resultText = vaultState.currentStepResults[meta.step];
    if (typeof resultText !== 'string' || resultText.trim() === '') continue;

    renderedCount++;
    const details = document.createElement('details');
    details.className = 'blueprint-card';
    details.open = true;

    const summary = document.createElement('summary');
    summary.className = 'blueprint-summary';

    const left = document.createElement('div');
    left.className = 'blueprint-summary-left';

    const numBadge = document.createElement('span');
    numBadge.className = 'blueprint-step-num';
    numBadge.textContent = meta.code;

    const titleSpan = document.createElement('span');
    titleSpan.className = 'blueprint-step-title';
    titleSpan.textContent = meta.title;

    left.appendChild(numBadge);
    left.appendChild(titleSpan);

    const right = document.createElement('div');
    right.className = 'blueprint-summary-right';

    if (Number.isFinite(vaultState.currentStepTokens[meta.step])) {
      const tokSpan = document.createElement('span');
      tokSpan.className = 'blueprint-tokens';
      tokSpan.textContent = formatNumber(vaultState.currentStepTokens[meta.step]) + ' tok';
      right.appendChild(tokSpan);
    }

    const chev = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chev.setAttribute('width', '16');
    chev.setAttribute('height', '16');
    chev.setAttribute('viewBox', '0 0 24 24');
    chev.setAttribute('fill', 'none');
    chev.setAttribute('stroke', 'currentColor');
    chev.setAttribute('stroke-width', '2');
    chev.setAttribute('aria-hidden', 'true');
    chev.setAttribute('class', 'chevron-icon');
    const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    poly.setAttribute('points', '6 9 12 15 18 9');
    chev.appendChild(poly);

    right.appendChild(chev);

    summary.appendChild(left);
    summary.appendChild(right);

    const body = document.createElement('div');
    body.className = 'blueprint-body md-prose';
    body.innerHTML = parseMarkdownToHtml(resultText);

    details.appendChild(summary);
    details.appendChild(body);
    dom.articleBlueprintStack.appendChild(details);
  }

  if (renderedCount === 0) {
    const emptyBox = document.createElement('div');
    emptyBox.className = 'vault-empty';
    emptyBox.textContent = 'No Stages 02–06 sections found for this blueprint. Try running a fresh X-Ray scan.';
    dom.articleBlueprintStack.appendChild(emptyBox);
  }
}

async function loadArticleView(targetUrl) {
  if (vaultState.articleAbortController) {
    vaultState.articleAbortController.abort();
  }
  const controller = new AbortController();
  vaultState.articleAbortController = controller;

  vaultState.currentSiteUrl = targetUrl;
  vaultState.currentArticleMeta = null;
  vaultState.currentStepResults = {};
  vaultState.currentStepTokens = {};

  dom.directoryView.classList.add('hidden');
  dom.articleView.classList.remove('hidden');
  renderArticleLoadingState(targetUrl);
  window.scrollTo({ top: 0, behavior: 'smooth' });

  try {
    const data = await postWorkerJson(
      { action: 'fetch_vault_report', url: targetUrl },
      controller.signal
    );
    if (controller.signal.aborted) return;
    renderArticleContent(targetUrl, data);
  } catch (err) {
    if (controller.signal.aborted) return;
    const message = err instanceof Error ? err.message : 'Unable to load archived blueprint.';
    dom.articleAsciiViewport.textContent = 'Failed to load Stage 01 ASCII topology.';
    dom.articleBlueprintStack.textContent = '';
    const errBox = document.createElement('div');
    errBox.className = 'vault-empty';
    errBox.textContent = 'Error loading blueprint: ' + message;
    dom.articleBlueprintStack.appendChild(errBox);
    showToast(message);
  } finally {
    if (vaultState.articleAbortController === controller) {
      vaultState.articleAbortController = null;
    }
  }
}

function showDirectoryView() {
  if (vaultState.articleAbortController) {
    vaultState.articleAbortController.abort();
    vaultState.articleAbortController = null;
  }
  vaultState.currentSiteUrl = '';
  document.title = 'Siray — Public Architecture Directory (A–Z)';
  dom.articleView.classList.add('hidden');
  dom.directoryView.classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function navigateToArticle(targetUrl) {
  const nextUrl = 'vault.html?site=' + encodeURIComponent(targetUrl);
  window.history.pushState({ site: targetUrl }, '', nextUrl);
  loadArticleView(targetUrl);
}

function navigateBackToDirectory() {
  window.history.pushState({}, '', 'vault.html');
  showDirectoryView();
}

function syncRouteFromLocation() {
  const siteParam = new URLSearchParams(window.location.search).get('site');
  if (siteParam && siteParam.trim() !== '') {
    loadArticleView(siteParam.trim());
  } else {
    showDirectoryView();
  }
}

function bindEvents() {
  if (dom.themeToggleBtn) {
    dom.themeToggleBtn.addEventListener('click', function () {
      const nextTheme = vaultState.theme === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      saveUiPrefs();
    });
  }

  if (dom.vaultDirSearch) {
    dom.vaultDirSearch.addEventListener('input', function () {
      vaultState.searchQuery = dom.vaultDirSearch.value || '';
      renderDirectoryList();
    });
  }

  if (dom.backToDirBtn) {
    dom.backToDirBtn.addEventListener('click', function () {
      navigateBackToDirectory();
    });
  }

  if (dom.copyShareLinkBtn) {
    dom.copyShareLinkBtn.addEventListener('click', function () {
      copyToClipboard(window.location.href, 'Shareable blueprint link copied.');
    });
  }

  if (dom.copyArticleAsciiBtn) {
    dom.copyArticleAsciiBtn.addEventListener('click', function () {
      const asciiText = vaultState.currentStepResults[1] || '';
      if (!asciiText) {
        showToast('No ASCII diagram available to copy.');
        return;
      }
      copyToClipboard(asciiText, 'ASCII diagram copied.');
    });
  }

  if (dom.copyArticleMdBtn) {
    dom.copyArticleMdBtn.addEventListener('click', function () {
      const md = buildArticleMarkdownReport();
      copyToClipboard(md, 'Full Markdown blueprint copied.');
    });
  }

  if (dom.downloadArticleTxtBtn) {
    dom.downloadArticleTxtBtn.addEventListener('click', function () {
      const report = buildArticleMarkdownReport();
      const domainSlug = extractDomain(vaultState.currentSiteUrl || 'blueprint').replace(/[^a-z0-9.-]/gi, '_');
      const dateTag = new Date().toISOString().slice(0, 10);
      bulletproofDownloadReport(report, 'siray-xray-' + domainSlug + '-' + dateTag + '.txt');
    });
  }

  window.addEventListener('popstate', function () {
    syncRouteFromLocation();
  });
}

function initVaultApp() {
  const prefs = loadUiPrefs();
  vaultState.theme = prefs.theme;
  vaultState.workerUrl = prefs.workerUrl;

  applyTheme(vaultState.theme);
  renderAzFilterBar();
  bindEvents();
  loadPublicVaultDirectory();
  syncRouteFromLocation();
}

initVaultApp();