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
  IDENTITY_KEY: 'siray_sovereign_identity_v1',
  REQUEST_TIMEOUT_MS: 60000,
  AUTO_RETRY_DELAY_MS: 4000,
  DEFAULT_RATE_LIMIT_SECONDS: 5,
  DEFAULT_WORKER_URL: WORKER_URL,
  RATE_LIMIT_STATUS_TEXT: 'High live traffic — processing your X-Ray in queue...',
  STEPS: [
    { step: 1, code: '01', title: 'ASCII System Architecture' },
    { step: 2, code: '02', title: 'Frontend & Language X-Ray' },
    { step: 3, code: '03', title: 'Backend & Business Logic' },
    { step: 4, code: '04', title: 'Database & Storage Engine' },
    { step: 5, code: '05', title: 'Hardware, VPS & Free-Tier Hacks' },
    { step: 6, code: '06', title: 'Master Build Roadmap' }
  ]
};

const appState = {
  theme: 'dark',
  workerUrl: CONFIG.DEFAULT_WORKER_URL,
  seedPhrase: '',
  accountHash: '',
  tokensBalance: 0,
  isOwner: false,
  isScanning: false,
  pausedStep: null,
  abortController: null,
  currentTargetUrl: '',
  stepStatuses: {},
  stepResults: {},
  stepTokens: {},
  vaultItems: [],
  vaultLoaded: false
};

const dom = {
  html: document.documentElement,
  tokenMeterBtn: document.querySelector('#token-meter-btn'),
  tokenMeterText: document.querySelector('#token-meter-text'),
  buyTokensLabel: document.querySelector('#buy-tokens-label'),
  identityLockBtn: document.querySelector('#identity-lock-btn'),
  openSettingsBtn: document.querySelector('#open-settings-btn'),
  themeToggleBtn: document.querySelector('#theme-toggle-btn'),
  themeIconSun: document.querySelector('#theme-icon-sun'),
  themeIconMoon: document.querySelector('#theme-icon-moon'),
  scanForm: document.querySelector('#scan-form'),
  targetUrlInput: document.querySelector('#target-url-input'),
  runScanBtn: document.querySelector('#run-scan-btn'),
  runScanBtnText: document.querySelector('#run-scan-btn-text'),
  resumeScanBtn: document.querySelector('#resume-scan-btn'),
  resumeScanBtnText: document.querySelector('#resume-scan-btn-text'),
  abortScanBtn: document.querySelector('#abort-scan-btn'),
  ownerControlsRow: document.querySelector('#owner-controls-row'),
  forceFreshCheckbox: document.querySelector('#force-fresh-checkbox'),
  vaultCountPill: document.querySelector('#vault-count-pill'),
  vaultSearchInput: document.querySelector('#vault-search-input'),
  vaultList: document.querySelector('#vault-list'),
  alertBanner: document.querySelector('#alert-banner'),
  alertTitle: document.querySelector('#alert-title'),
  alertMessage: document.querySelector('#alert-message'),
  alertActionBtn: document.querySelector('#alert-action-btn'),
  alertDismissBtn: document.querySelector('#alert-dismiss-btn'),
  stepperGrid: document.querySelector('#stepper-grid'),
  pipelineSummaryStatus: document.querySelector('#pipeline-summary-status'),
  outputToolbar: document.querySelector('#output-toolbar'),
  outputTargetUrl: document.querySelector('#output-target-url'),
  outputTokensTotal: document.querySelector('#output-tokens-total'),
  copyFullMdBtn: document.querySelector('#copy-full-md-btn'),
  downloadTxtBtn: document.querySelector('#download-txt-btn'),
  emptyState: document.querySelector('#empty-state'),
  asciiSection: document.querySelector('#ascii-section'),
  asciiViewport: document.querySelector('#ascii-viewport'),
  copyAsciiBtn: document.querySelector('#copy-ascii-btn'),
  blueprintSection: document.querySelector('#blueprint-section'),
  blueprintStack: document.querySelector('#blueprint-stack'),
  authGateDialog: document.querySelector('#auth-gate-dialog'),
  authGateForm: document.querySelector('#auth-gate-form'),
  authCloseBtn: document.querySelector('#auth-close-btn'),
  seedPhraseInput: document.querySelector('#seed-phrase-input'),
  authSeedTools: document.querySelector('#auth-seed-tools'),
  copySeedBtn: document.querySelector('#copy-seed-btn'),
  authOfflineNote: document.querySelector('#auth-offline-note'),
  authHashPreview: document.querySelector('#auth-hash-preview'),
  authError: document.querySelector('#auth-error'),
  authSubmitBtn: document.querySelector('#auth-submit-btn'),
  generateIdentityBtn: document.querySelector('#generate-identity-btn'),
  authModalFooter: document.querySelector('#auth-modal-footer'),
  authLogoutBtn: document.querySelector('#auth-logout-btn'),
  authFooterCloseBtn: document.querySelector('#auth-footer-close-btn'),
  settingsDialog: document.querySelector('#settings-dialog'),
  settingsForm: document.querySelector('#settings-form'),
  workerUrlInput: document.querySelector('#worker-url-input'),
  settingsError: document.querySelector('#settings-error'),
  resetWorkerBtn: document.querySelector('#reset-worker-btn'),
  topupDialog: document.querySelector('#topup-dialog'),
  modalTokenBalance: document.querySelector('#modal-token-balance'),
  refreshBalanceBtn: document.querySelector('#refresh-balance-btn'),
  tmaEnvironmentNote: document.querySelector('#tma-environment-note'),
  toastRegion: document.querySelector('#toast-region')
};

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
      theme: appState.theme,
      workerUrl: appState.workerUrl
    }));
  } catch (err) {
    return;
  }
}

function loadSovereignIdentity() {
  try {
    const raw = window.localStorage.getItem(CONFIG.IDENTITY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.seedPhrase === 'string' &&
      parsed.seedPhrase.trim() !== '' &&
      typeof parsed.accountHash === 'string' &&
      /^[0-9a-f]{64}$/.test(parsed.accountHash)
    ) {
      return {
        seedPhrase: parsed.seedPhrase.trim(),
        accountHash: parsed.accountHash
      };
    }
    return null;
  } catch (err) {
    return null;
  }
}

function saveSovereignIdentity(seedPhrase, accountHash) {
  try {
    window.localStorage.setItem(CONFIG.IDENTITY_KEY, JSON.stringify({
      seedPhrase: seedPhrase,
      accountHash: accountHash
    }));
  } catch (err) {
    return;
  }
}

function clearSovereignIdentity() {
  appState.seedPhrase = '';
  appState.accountHash = '';
  try {
    window.localStorage.removeItem(CONFIG.IDENTITY_KEY);
  } catch (err) {
    return;
  }
}

async function computeSha256Hex(text) {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(function (b) {
    return b.toString(16).padStart(2, '0');
  }).join('');
}

function generateSovereignSeedPhrase() {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const alphabetLen = alphabet.length;
  const words = [];
  for (let w = 0; w < 16; w++) {
    let token = '';
    while (token.length < 6) {
      const buf = new Uint8Array(12);
      window.crypto.getRandomValues(buf);
      for (let i = 0; i < buf.length && token.length < 6; i++) {
        if (buf[i] < 252) {
          token += alphabet[buf[i] % alphabetLen];
        }
      }
    }
    words.push(token);
  }
  return words.join(' ');
}

function normalizeSeedPhrase(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ');
}

function formatNumber(num) {
  return new Intl.NumberFormat('en-US').format(Math.max(0, Math.floor(num)));
}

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

function extractDomain(urlStr) {
  try {
    return new URL(urlStr).hostname.replace(/^www\./i, '');
  } catch (err) {
    return String(urlStr || '').trim();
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

function showToast(message) {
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

function applyTheme(theme) {
  appState.theme = theme === 'light' ? 'light' : 'dark';
  dom.html.setAttribute('data-theme', appState.theme);
  const isLight = appState.theme === 'light';
  dom.themeToggleBtn.setAttribute('aria-pressed', String(isLight));
  dom.themeToggleBtn.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
  dom.themeIconSun.classList.toggle('hidden', isLight);
  dom.themeIconMoon.classList.toggle('hidden', !isLight);
}

function updateTokenUI() {
  dom.ownerControlsRow.classList.toggle('hidden', !appState.isOwner);
  dom.openSettingsBtn.classList.toggle('hidden', !appState.isOwner);

  if (appState.isOwner) {
    dom.tokenMeterText.textContent = 'OWNER \u00B7 UNLIMITED';
    dom.buyTokensLabel.classList.add('hidden');
    dom.tokenMeterBtn.classList.remove('token-badge-empty');
    dom.tokenMeterBtn.classList.add('token-badge-owner');
    dom.tokenMeterBtn.disabled = true;
    dom.tokenMeterBtn.setAttribute('aria-label', 'Owner mode unlimited scans active');
    dom.modalTokenBalance.textContent = 'UNLIMITED';
    return;
  }

  const balStr = formatNumber(appState.tokensBalance);
  dom.tokenMeterText.textContent = 'Tokens: ' + balStr;
  dom.modalTokenBalance.textContent = balStr;
  dom.buyTokensLabel.classList.remove('hidden');
  dom.tokenMeterBtn.classList.remove('token-badge-owner');
  dom.tokenMeterBtn.classList.toggle('token-badge-empty', appState.tokensBalance <= 0);
  dom.tokenMeterBtn.disabled = false;
  dom.tokenMeterBtn.setAttribute('aria-label', 'Token balance and top-up options');
}

function showAlert(title, message, options) {
  const opts = options || {};
  dom.alertTitle.textContent = title;
  dom.alertMessage.textContent = message;

  if (opts.actionLabel && typeof opts.onAction === 'function') {
    dom.alertActionBtn.textContent = opts.actionLabel;
    dom.alertActionBtn.classList.remove('hidden');
    dom.alertActionBtn.onclick = opts.onAction;
  } else {
    dom.alertActionBtn.classList.add('hidden');
    dom.alertActionBtn.onclick = null;
  }

  dom.alertBanner.classList.remove('hidden');
}

function hideAlert() {
  dom.alertBanner.classList.add('hidden');
}

function resetScanResults() {
  appState.pausedStep = null;
  appState.stepStatuses = {};
  appState.stepResults = {};
  appState.stepTokens = {};
  for (let i = 0; i < CONFIG.STEPS.length; i++) {
    const s = CONFIG.STEPS[i].step;
    appState.stepStatuses[s] = 'pending';
  }
  updateResumeButton();
}

function updateResumeButton() {
  const canResume = !appState.isScanning && Number.isInteger(appState.pausedStep) && appState.pausedStep >= 1 && appState.pausedStep <= 6;
  dom.resumeScanBtn.classList.toggle('hidden', !canResume);
  if (canResume) {
    dom.resumeScanBtnText.textContent = 'Resume Step 0' + appState.pausedStep;
  }
}

function renderStepper() {
  dom.stepperGrid.textContent = '';
  for (let i = 0; i < CONFIG.STEPS.length; i++) {
    const item = CONFIG.STEPS[i];
    const status = appState.stepStatuses[item.step] || 'pending';

    const card = document.createElement('div');
    card.className = 'step-card';
    card.setAttribute('data-status', status);

    const label = document.createElement('span');
    label.className = 'step-label';
    label.textContent = item.code + '. ' + item.title;

    const pill = document.createElement('span');
    pill.className = 'step-status-pill';

    if (status === 'scanning') {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '12');
      svg.setAttribute('height', '12');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2.5');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('class', 'spin-icon');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M21 12a9 9 0 1 1-6.219-8.56');
      svg.appendChild(path);
      pill.appendChild(svg);
      const txt = document.createElement('span');
      txt.textContent = 'Scanning...';
      pill.appendChild(txt);
    } else if (status === 'completed') {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '12');
      svg.setAttribute('height', '12');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2.5');
      svg.setAttribute('aria-hidden', 'true');
      const poly = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      poly.setAttribute('points', '20 6 9 17 4 12');
      svg.appendChild(poly);
      pill.appendChild(svg);
      const txt = document.createElement('span');
      txt.textContent = 'Completed';
      pill.appendChild(txt);
    } else if (status === 'paused') {
      pill.textContent = 'Paused (Low Balance)';
    } else {
      pill.textContent = 'Pending';
    }

    card.appendChild(label);
    card.appendChild(pill);
    dom.stepperGrid.appendChild(card);
  }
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

function renderOutputs() {
  const hasAnyResult = Object.keys(appState.stepResults).length > 0;
  dom.emptyState.classList.toggle('hidden', hasAnyResult);
  dom.outputToolbar.classList.toggle('hidden', !hasAnyResult);

  if (!hasAnyResult) {
    dom.asciiSection.classList.add('hidden');
    dom.blueprintSection.classList.add('hidden');
    return;
  }

  dom.outputTargetUrl.textContent = appState.currentTargetUrl || '\u2014';

  let totalTokens = 0;
  for (let i = 0; i < CONFIG.STEPS.length; i++) {
    const s = CONFIG.STEPS[i].step;
    totalTokens += Number(appState.stepTokens[s] || 0);
  }
  dom.outputTokensTotal.textContent = formatNumber(totalTokens);

  const step1Result = appState.stepResults[1];
  if (typeof step1Result === 'string' && step1Result.trim() !== '') {
    dom.asciiSection.classList.remove('hidden');
    dom.asciiViewport.textContent = step1Result;
  } else {
    dom.asciiSection.classList.add('hidden');
  }

  dom.blueprintStack.textContent = '';
  let hasMarkdownSteps = false;

  for (let i = 1; i < CONFIG.STEPS.length; i++) {
    const meta = CONFIG.STEPS[i];
    const resultText = appState.stepResults[meta.step];
    if (typeof resultText !== 'string' || resultText.trim() === '') continue;

    hasMarkdownSteps = true;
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

    const tokSpan = document.createElement('span');
    tokSpan.className = 'blueprint-tokens';
    tokSpan.textContent = formatNumber(appState.stepTokens[meta.step] || 0) + ' tok';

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

    right.appendChild(tokSpan);
    right.appendChild(chev);

    summary.appendChild(left);
    summary.appendChild(right);

    const body = document.createElement('div');
    body.className = 'blueprint-body md-prose';
    body.innerHTML = parseMarkdownToHtml(resultText);

    details.appendChild(summary);
    details.appendChild(body);
    dom.blueprintStack.appendChild(details);
  }

  dom.blueprintSection.classList.toggle('hidden', !hasMarkdownSteps);
}

function renderVaultList() {
  const query = (dom.vaultSearchInput.value || '').trim().toLowerCase();
  const items = Array.isArray(appState.vaultItems) ? appState.vaultItems : [];

  const filtered = items.filter(function (item) {
    if (!item || typeof item.url !== 'string') return false;
    if (!query) return true;
    const domain = (item.domain || extractDomain(item.url)).toLowerCase();
    return domain.indexOf(query) !== -1 || item.url.toLowerCase().indexOf(query) !== -1;
  });

  dom.vaultCountPill.textContent = formatNumber(filtered.length) + ' / ' + formatNumber(items.length) + ' Blueprints';
  dom.vaultList.textContent = '';

  if (!appState.vaultLoaded) {
    const loadingEl = document.createElement('div');
    loadingEl.className = 'vault-empty';
    loadingEl.textContent = 'Loading Public Free Architecture Vault...';
    dom.vaultList.appendChild(loadingEl);
    return;
  }

  if (filtered.length === 0) {
    const emptyEl = document.createElement('div');
    emptyEl.className = 'vault-empty';
    emptyEl.textContent = items.length === 0
      ? 'No archived blueprints in the Public Free Vault yet. Run the first scan above!'
      : 'No archived architectures match "' + query + '".';
    dom.vaultList.appendChild(emptyEl);
    return;
  }

  for (let i = 0; i < filtered.length; i++) {
    const item = filtered[i];
    const domain = item.domain || extractDomain(item.url);
    const scannedAt = item.scannedAt || item.updatedAt || item.createdAt || item.timestamp;
    const scannedTime = scannedAt ? new Date(scannedAt).getTime() : 0;
    const isFresh = scannedTime > 0 && (Date.now() - scannedTime) <= 30 * 86400000;
    const formattedDate = formatVaultDate(scannedAt);

    const card = document.createElement('article');
    card.className = 'vault-card';

    const mainCol = document.createElement('div');
    mainCol.className = 'vault-item-main';

    const topRow = document.createElement('div');
    topRow.className = 'vault-item-top';

    const domainEl = document.createElement('span');
    domainEl.className = 'vault-domain';
    domainEl.textContent = domain;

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
    urlEl.textContent = item.url;

    mainCol.appendChild(topRow);
    mainCol.appendChild(urlEl);

    const actionsCol = document.createElement('div');
    actionsCol.className = 'vault-item-actions';

    const viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'btn btn-sm btn-primary';
    viewBtn.textContent = 'View & Download Free';
    viewBtn.addEventListener('click', function () {
      handleFetchVaultReport(item.url, viewBtn);
    });

    const rescanBtn = document.createElement('button');
    rescanBtn.type = 'button';
    rescanBtn.className = 'btn btn-sm';
    rescanBtn.textContent = 'Re-Scan Fresh';
    rescanBtn.addEventListener('click', function () {
      handleVaultRescan(item.url);
    });

    actionsCol.appendChild(viewBtn);
    actionsCol.appendChild(rescanBtn);

    card.appendChild(mainCol);
    card.appendChild(actionsCol);
    dom.vaultList.appendChild(card);
  }
}

async function loadPublicVault() {
  try {
    const data = await postWorkerJson({ action: 'get_vault' }, null, { omitAuth: true });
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
    appState.vaultItems = list;
    appState.vaultLoaded = true;
    renderVaultList();
  } catch (err) {
    appState.vaultItems = [];
    appState.vaultLoaded = true;
    renderVaultList();
    dom.vaultCountPill.textContent = 'Vault Unavailable';
  }
}

async function handleFetchVaultReport(targetUrl, triggerBtn) {
  if (appState.isScanning) {
    showToast('A live scan is currently running.');
    return;
  }

  const originalLabel = triggerBtn.textContent;
  triggerBtn.disabled = true;
  triggerBtn.textContent = 'Loading...';
  hideAlert();

  try {
    const data = await postWorkerJson(
      { action: 'fetch_vault_report', url: targetUrl },
      null,
      { omitAuth: true }
    );

    resetScanResults();
    appState.currentTargetUrl = targetUrl;

    const stepsPayload = (data && (data.steps || data.results || data.report)) || data;
    let populatedCount = 0;

    if (Array.isArray(stepsPayload)) {
      for (let i = 0; i < stepsPayload.length; i++) {
        const entry = stepsPayload[i];
        if (!entry) continue;
        const stepNum = Number(entry.step || (i + 1));
        const content = entry.result || entry.content || entry.markdown || '';
        if (stepNum >= 1 && stepNum <= 6 && typeof content === 'string' && content.trim() !== '') {
          appState.stepStatuses[stepNum] = 'completed';
          appState.stepResults[stepNum] = content;
          appState.stepTokens[stepNum] = Number.isFinite(entry.tokensUsed) ? Math.floor(entry.tokensUsed) : 0;
          populatedCount++;
        }
      }
    } else if (stepsPayload && typeof stepsPayload === 'object') {
      for (let s = 1; s <= 6; s++) {
        const val = stepsPayload[s] !== undefined ? stepsPayload[s] : stepsPayload[String(s)];
        if (typeof val === 'string' && val.trim() !== '') {
          appState.stepStatuses[s] = 'completed';
          appState.stepResults[s] = val;
          appState.stepTokens[s] = 0;
          populatedCount++;
        } else if (val && typeof val === 'object' && typeof val.result === 'string' && val.result.trim() !== '') {
          appState.stepStatuses[s] = 'completed';
          appState.stepResults[s] = val.result;
          appState.stepTokens[s] = Number.isFinite(val.tokensUsed) ? Math.floor(val.tokensUsed) : 0;
          populatedCount++;
        }
      }
    }

    if (populatedCount === 0) {
      throw new Error('Vault report returned empty blueprint data.');
    }

    dom.pipelineSummaryStatus.textContent = 'Vault Archive (06 / 06)';
    renderStepper();
    renderOutputs();

    dom.outputToolbar.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const reportText = buildFullMarkdownReport();
    const domainSlug = extractDomain(targetUrl).replace(/[^a-z0-9.-]/gi, '_');
    await bulletproofDownloadReport(reportText, 'siray-vault-' + domainSlug + '.txt');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to fetch archived blueprint.';
    showAlert('Vault Fetch Error', message);
  } finally {
    triggerBtn.disabled = false;
    triggerBtn.textContent = originalLabel;
  }
}

function handleVaultRescan(targetUrl) {
  if (appState.isScanning) {
    showToast('A scan is already in progress.');
    return;
  }
  dom.targetUrlInput.value = targetUrl;
  if (appState.isOwner && dom.forceFreshCheckbox) {
    dom.forceFreshCheckbox.checked = true;
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
  runDeepXRay(targetUrl, 1, { forceFresh: true });
}

function setScanningState(scanning) {
  appState.isScanning = scanning;
  dom.runScanBtn.disabled = scanning;
  dom.targetUrlInput.disabled = scanning;
  dom.forceFreshCheckbox.disabled = scanning;
  dom.runScanBtnText.textContent = scanning ? 'Scanning...' : 'Run Deep X-Ray';
  dom.abortScanBtn.classList.toggle('hidden', !scanning);
  updateResumeButton();
}

function buildFullMarkdownReport() {
  const lines = [];
  lines.push('# SIRAY ARCHITECTURE X-RAY REPORT');
  lines.push('');
  lines.push('- Target URL: ' + (appState.currentTargetUrl || 'N/A'));
  lines.push('- Generated: ' + new Date().toISOString());
  lines.push('');

  for (let i = 0; i < CONFIG.STEPS.length; i++) {
    const meta = CONFIG.STEPS[i];
    const content = appState.stepResults[meta.step];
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

  const copied = await copyToClipboard(
    content,
    'Report copied to clipboard (WebView download fallback).'
  );
  if (!copied) {
    showAlert('Export Ready', 'Copy your report using the "Copy Full Blueprint (.md)" button above.');
  }
}

function sleepWithAbort(ms, signal) {
  return new Promise(function (resolve, reject) {
    if (signal && signal.aborted) {
      reject(new Error('Scan aborted by user.'));
      return;
    }
    const timerId = window.setTimeout(function () {
      if (signal) {
        signal.removeEventListener('abort', onAbort);
      }
      resolve();
    }, ms);

    function onAbort() {
      window.clearTimeout(timerId);
      reject(new Error('Scan aborted by user.'));
    }

    if (signal) {
      signal.addEventListener('abort', onAbort, { once: true });
    }
  });
}

async function parseWorkerError(response) {
  let parsedMessage = '';
  let parsedJson = null;
  try {
    parsedJson = await response.json();
    if (parsedJson && typeof parsedJson.error === 'string' && parsedJson.error.trim() !== '') {
      parsedMessage = parsedJson.error.trim();
    } else if (parsedJson && typeof parsedJson.message === 'string' && parsedJson.message.trim() !== '') {
      parsedMessage = parsedJson.message.trim();
    }
  } catch (e) {
    parsedMessage = '';
  }
  const err = new Error(parsedMessage || ('Worker HTTP ' + response.status));
  err.status = response.status;
  err.data = parsedJson;
  return err;
}

async function postWorkerJson(payload, signal, options) {
  const opts = options || {};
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

  const enrichedPayload = opts.omitAuth
    ? Object.assign({}, payload)
    : Object.assign({}, payload, {
        initData: initData,
        accountHash: appState.accountHash
      });

  try {
    const response = await fetch(appState.workerUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(enrichedPayload),
      signal: timeoutController.signal
    });

    if (response.status === 429 && opts.allowRateLimitReturn) {
      let rlData = {};
      try {
        rlData = await response.json();
      } catch (e) {
        rlData = {};
      }
      return {
        rateLimited: true,
        retryAfter: Number.isFinite(rlData && rlData.retryAfter) && rlData.retryAfter > 0
          ? rlData.retryAfter
          : CONFIG.DEFAULT_RATE_LIMIT_SECONDS,
        message: (rlData && typeof rlData.message === 'string' && rlData.message.trim() !== '')
          ? rlData.message.trim()
          : CONFIG.RATE_LIMIT_STATUS_TEXT
      };
    }

    if (!response.ok) {
      throw await parseWorkerError(response);
    }

    const data = await response.json();
    if (data && data.rateLimited === true && opts.allowRateLimitReturn) {
      return {
        rateLimited: true,
        retryAfter: Number.isFinite(data.retryAfter) && data.retryAfter > 0
          ? data.retryAfter
          : CONFIG.DEFAULT_RATE_LIMIT_SECONDS,
        message: (typeof data.message === 'string' && data.message.trim() !== '')
          ? data.message.trim()
          : CONFIG.RATE_LIMIT_STATUS_TEXT
      };
    }

    if (data && typeof data.error === 'string' && data.error.trim() !== '') {
      const appErr = new Error(data.error.trim());
      appErr.status = response.status;
      throw appErr;
    }
    return data;
  } finally {
    window.clearTimeout(timerId);
    if (signal) {
      signal.removeEventListener('abort', onParentAbort);
    }
  }
}

async function refreshServerBalance() {
  if (!initData && !appState.accountHash) {
    return null;
  }
  try {
    const data = await postWorkerJson({
      action: 'balance'
    });
    appState.isOwner = data.isOwner === true;
    appState.tokensBalance = Number.isFinite(data.balance) && data.balance >= 0
      ? Math.floor(data.balance)
      : 0;
    updateTokenUI();
    return data;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to sync balance from Worker.';
    showAlert('Balance Sync Error', message);
    return null;
  }
}

function isLowBalanceError(err) {
  if (!err) return false;
  if (err.status === 402) return true;
  const msg = String(err.message || '').toLowerCase();
  return msg.indexOf('insufficient') !== -1 || msg.indexOf('low balance') !== -1 || msg.indexOf('no tokens') !== -1;
}

async function runDeepXRay(targetUrl, startFromStep, runOptions) {
  const opts = runOptions || {};
  hideAlert();

  if (!initData && !appState.accountHash) {
    openAuthGateModal(true);
    return;
  }

  if (!appState.isOwner && appState.tokensBalance <= 0) {
    appState.pausedStep = startFromStep || 1;
    appState.currentTargetUrl = targetUrl;
    updateResumeButton();
    showAlert(
      'Token Balance Depleted',
      'Your token balance is 0. Top up with Telegram Stars to run or resume your scan.',
      {
        actionLabel: 'Buy Tokens',
        onAction: function () { openDialog(dom.topupDialog); }
      }
    );
    openDialog(dom.topupDialog);
    return;
  }

  if (!isWorkerConfigured()) {
    showAlert(
      'Invalid Worker Endpoint',
      'Configure a valid endpoint URL.',
      {
        actionLabel: appState.isOwner ? 'Worker Settings' : undefined,
        onAction: appState.isOwner ? function () { openSettingsModal(); } : undefined
      }
    );
    return;
  }

  const startIndex = Number.isInteger(startFromStep) && startFromStep >= 1 && startFromStep <= 6
    ? startFromStep - 1
    : 0;

  if (startIndex === 0) {
    resetScanResults();
  } else {
    appState.pausedStep = null;
  }

  appState.currentTargetUrl = targetUrl;
  appState.abortController = new AbortController();
  setScanningState(true);
  renderStepper();
  renderOutputs();

  let pausedByLowBalance = false;
  let abortedByUser = false;

  try {
    for (let i = startIndex; i < CONFIG.STEPS.length; i++) {
      if (appState.abortController.signal.aborted) {
        abortedByUser = true;
        break;
      }

      if (!appState.isOwner && appState.tokensBalance <= 0) {
        appState.pausedStep = CONFIG.STEPS[i].step;
        appState.stepStatuses[CONFIG.STEPS[i].step] = 'paused';
        pausedByLowBalance = true;
        break;
      }

      const meta = CONFIG.STEPS[i];
      appState.stepStatuses[meta.step] = 'scanning';
      dom.pipelineSummaryStatus.textContent = 'Running ' + meta.code + ' / 06';
      renderStepper();

      let stepData = null;
      while (true) {
        if (appState.abortController.signal.aborted) {
          abortedByUser = true;
          break;
        }

        const analyzePayload = {
          action: 'analyze',
          url: targetUrl,
          step: meta.step
        };
        if (opts.forceFresh === true || (appState.isOwner && dom.forceFreshCheckbox.checked)) {
          analyzePayload.forceFresh = true;
        }

        try {
          stepData = await postWorkerJson(
            analyzePayload,
            appState.abortController.signal,
            { allowRateLimitReturn: true }
          );
        } catch (stepErr) {
          if (appState.abortController.signal.aborted) {
            abortedByUser = true;
            stepData = null;
            break;
          }

          if (!appState.isOwner && isLowBalanceError(stepErr)) {
            appState.pausedStep = meta.step;
            appState.stepStatuses[meta.step] = 'paused';
            pausedByLowBalance = true;
            stepData = null;
            break;
          }

          // Silent auto-retry every 4 seconds for network drops, timeouts, and retryable server errors
          appState.stepStatuses[meta.step] = 'scanning';
          dom.pipelineSummaryStatus.textContent = 'Running ' + meta.code + ' /06 (retrying...)';
          renderStepper();
          try {
            await sleepWithAbort(CONFIG.AUTO_RETRY_DELAY_MS, appState.abortController.signal);
          } catch (sleepErr) {
            abortedByUser = true;
            stepData = null;
            break;
          }
          continue;
        }

        if (stepData && stepData.rateLimited) {
          const queueMessage = (typeof stepData.message === 'string' && stepData.message.trim() !== '')
            ? stepData.message.trim()
            : CONFIG.RATE_LIMIT_STATUS_TEXT;
          const waitSeconds = Number.isFinite(stepData.retryAfter) && stepData.retryAfter > 0
            ? stepData.retryAfter
            : CONFIG.DEFAULT_RATE_LIMIT_SECONDS;

          appState.stepStatuses[meta.step] = 'scanning';
          dom.pipelineSummaryStatus.textContent = queueMessage;
          showAlert('High-Traffic Queue', queueMessage);
          renderStepper();

          try {
            await sleepWithAbort(waitSeconds * 1000, appState.abortController.signal);
          } catch (sleepErr) {
            abortedByUser = true;
            stepData = null;
            break;
          }

          dom.pipelineSummaryStatus.textContent = 'Running ' + meta.code + ' /06';
          continue;
        }

        if (!stepData || typeof stepData.result !== 'string') {
          appState.stepStatuses[meta.step] = 'scanning';
          dom.pipelineSummaryStatus.textContent = 'Running ' + meta.code + ' /06 (retrying...)';
          renderStepper();
          try {
            await sleepWithAbort(CONFIG.AUTO_RETRY_DELAY_MS, appState.abortController.signal);
          } catch (sleepErr) {
            abortedByUser = true;
            stepData = null;
            break;
          }
          continue;
        }

        break;
      }

      if (abortedByUser || pausedByLowBalance) {
        break;
      }

      hideAlert();

      const tokensUsed = Number.isFinite(stepData.tokensUsed) && stepData.tokensUsed >= 0
        ? Math.floor(stepData.tokensUsed)
        : 0;

      appState.stepStatuses[meta.step] = 'completed';
      appState.stepResults[meta.step] = stepData.result;
      appState.stepTokens[meta.step] = tokensUsed;

      if (!appState.isOwner) {
        if (Number.isFinite(stepData.balance) && stepData.balance >= 0) {
          appState.tokensBalance = Math.floor(stepData.balance);
        } else {
          appState.tokensBalance = Math.max(0, appState.tokensBalance - tokensUsed);
        }
        updateTokenUI();
      }

      renderStepper();
      renderOutputs();
    }

    if (abortedByUser) {
      for (let i = 0; i < CONFIG.STEPS.length; i++) {
        const s = CONFIG.STEPS[i].step;
        if (appState.stepStatuses[s] === 'scanning') {
          appState.stepStatuses[s] = 'pending';
        }
      }
      renderStepper();
      dom.pipelineSummaryStatus.textContent = 'Stopped by User';
      showToast('Scan stopped.');
    } else if (pausedByLowBalance) {
      renderStepper();
      dom.pipelineSummaryStatus.textContent = 'Paused at 0' + appState.pausedStep + ' / 06';
      showAlert(
        'Paused — Low Token Balance',
        'Your balance ran out at Step 0' + appState.pausedStep + '. Top up with Telegram Stars and click Resume Step 0' + appState.pausedStep + ' to continue.',
        {
          actionLabel: 'Buy Tokens',
          onAction: function () { openDialog(dom.topupDialog); }
        }
      );
      openDialog(dom.topupDialog);
    } else {
      appState.pausedStep = null;
      dom.pipelineSummaryStatus.textContent = 'Completed 06 / 06';
      showToast('Deep X-Ray complete.');
      loadPublicVault();
    }
  } finally {
    setScanningState(false);
    appState.abortController = null;
  }
}

function isWorkerConfigured() {
  return isValidHttpUrl(appState.workerUrl);
}

function openDialog(dialogEl) {
  if (!dialogEl.open) {
    dialogEl.showModal();
  }
}

function closeDialog(dialogEl) {
  if (dialogEl.open) {
    dialogEl.close();
  }
}

function openAuthGateModal(allowDismiss) {
  const canClose = allowDismiss !== false || Boolean(initData) || Boolean(appState.accountHash);
  dom.authCloseBtn.classList.toggle('hidden', !canClose);
  dom.authLogoutBtn.classList.toggle('hidden', !appState.accountHash);
  dom.authError.classList.add('hidden');
  dom.authError.textContent = '';

  if (appState.seedPhrase) {
    dom.seedPhraseInput.value = appState.seedPhrase;
    dom.authSeedTools.classList.remove('hidden');
    dom.authOfflineNote.classList.remove('hidden');
  } else {
    dom.seedPhraseInput.value = '';
    dom.authSeedTools.classList.add('hidden');
    dom.authOfflineNote.classList.add('hidden');
  }

  if (appState.accountHash) {
    dom.authHashPreview.textContent = 'Account Hash (SHA-256): ' + appState.accountHash;
    dom.authHashPreview.classList.remove('hidden');
  } else {
    dom.authHashPreview.classList.add('hidden');
  }

  openDialog(dom.authGateDialog);
}

function openSettingsModal() {
  if (!appState.isOwner) return;
  dom.workerUrlInput.value = appState.workerUrl || CONFIG.DEFAULT_WORKER_URL;
  dom.settingsError.classList.add('hidden');
  dom.settingsError.textContent = '';
  openDialog(dom.settingsDialog);
}

function updateTelegramEnvironmentUI() {
  const hasInitData = typeof initData === 'string' && initData.trim() !== '';
  if (hasInitData) {
    dom.tmaEnvironmentNote.textContent = 'Telegram Mini App verified. Stars (XTR) invoice checkout is active.';
  } else {
    dom.tmaEnvironmentNote.textContent = 'Browser Mode active. Selecting a package opens a Telegram Deep-Link (@siray_xray_bot) to complete Stars (XTR) payment, then click Refresh Balance.';
  }
}

async function handleStarsPurchase(pkgId, label, btn) {
  const originalText = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Processing...';

  try {
    if (initData) {
      const data = await postWorkerJson({
        action: 'create_invoice',
        pkg: pkgId
      });

      if (!data || typeof data.invoiceLink !== 'string' || data.invoiceLink.trim() === '') {
        throw new Error('Worker did not return a valid invoiceLink.');
      }

      if (tg && typeof tg.openInvoice === 'function') {
        tg.openInvoice(data.invoiceLink, async function (status) {
          if (status === 'paid') {
            showToast('Payment confirmed (' + label + '). Syncing balance...');
            await refreshServerBalance();
            closeDialog(dom.topupDialog);
            if (appState.pausedStep && appState.currentTargetUrl && (appState.isOwner || appState.tokensBalance > 0)) {
              runDeepXRay(appState.currentTargetUrl, appState.pausedStep);
            }
          } else if (status === 'cancelled') {
            showToast('Invoice cancelled.');
          } else if (status === 'failed') {
            showAlert('Payment Failed', 'Telegram Stars payment failed. Please try again.');
          }
        });
      } else {
        window.open(data.invoiceLink, '_blank', 'noopener');
      }
    } else {
      if (!appState.accountHash) {
        closeDialog(dom.topupDialog);
        openAuthGateModal(true);
        return;
      }

      const data = await postWorkerJson({
        action: 'create_browser_order',
        pkg: pkgId
      });

      if (!data || typeof data.deepLink !== 'string' || data.deepLink.trim() === '') {
        throw new Error('Worker did not return a valid deepLink.');
      }

      window.open(data.deepLink, '_blank', 'noopener');
      showToast('Telegram checkout opened for ' + label + '. Click Refresh Balance after paying.');
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to initiate Stars payment.';
    showAlert('Payment Error', message);
  } finally {
    btn.disabled = false;
    btn.textContent = originalText;
  }
}

function bindEvents() {
  dom.themeToggleBtn.addEventListener('click', function () {
    const nextTheme = appState.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    saveUiPrefs();
  });

  dom.identityLockBtn.addEventListener('click', function () {
    openAuthGateModal(true);
  });

  dom.openSettingsBtn.addEventListener('click', openSettingsModal);

  dom.tokenMeterBtn.addEventListener('click', function () {
    if (!appState.isOwner) {
      openDialog(dom.topupDialog);
    }
  });

  dom.vaultSearchInput.addEventListener('input', renderVaultList);

  dom.refreshBalanceBtn.addEventListener('click', async function () {
    dom.refreshBalanceBtn.disabled = true;
    await refreshServerBalance();
    dom.refreshBalanceBtn.disabled = false;
    showToast('Balance synced.');
    if (appState.pausedStep && appState.currentTargetUrl && (appState.isOwner || appState.tokensBalance > 0)) {
      closeDialog(dom.topupDialog);
      runDeepXRay(appState.currentTargetUrl, appState.pausedStep);
    }
  });

  document.querySelectorAll('[data-close-dialog]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const targetId = btn.getAttribute('data-close-dialog');
      const dlg = document.querySelector('#' + targetId);
      if (dlg) closeDialog(dlg);
    });
  });

  [dom.settingsDialog, dom.topupDialog, dom.authGateDialog].forEach(function (dlg) {
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) {
        closeDialog(dlg);
      }
    });
  });

  dom.authCloseBtn.addEventListener('click', function () {
    closeDialog(dom.authGateDialog);
  });

  dom.authFooterCloseBtn.addEventListener('click', function () {
    closeDialog(dom.authGateDialog);
  });

  dom.generateIdentityBtn.addEventListener('click', async function () {
    const seed = generateSovereignSeedPhrase();
    dom.seedPhraseInput.value = seed;
    dom.authSeedTools.classList.remove('hidden');
    dom.authOfflineNote.classList.remove('hidden');
    dom.authError.classList.add('hidden');
    try {
      const hash = await computeSha256Hex(seed);
      dom.authHashPreview.textContent = 'Account Hash (SHA-256): ' + hash;
      dom.authHashPreview.classList.remove('hidden');
    } catch (err) {
      dom.authHashPreview.classList.add('hidden');
    }
  });

  dom.copySeedBtn.addEventListener('click', function () {
    const seed = normalizeSeedPhrase(dom.seedPhraseInput.value);
    if (!seed) {
      showToast('No seed phrase to copy.');
      return;
    }
    copyToClipboard(seed, 'Seed phrase copied. Store it offline.');
  });

  dom.authGateForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const normalized = normalizeSeedPhrase(dom.seedPhraseInput.value);

    if (normalized.length < 6) {
      dom.authError.textContent = 'Enter a valid cryptographic seed phrase or passphrase (minimum 6 characters).';
      dom.authError.classList.remove('hidden');
      return;
    }

    dom.authError.classList.add('hidden');
    dom.authSubmitBtn.disabled = true;

    try {
      const hash = await computeSha256Hex(normalized);
      appState.seedPhrase = normalized;
      appState.accountHash = hash;
      saveSovereignIdentity(normalized, hash);
      dom.authHashPreview.textContent = 'Account Hash (SHA-256): ' + hash;
      dom.authHashPreview.classList.remove('hidden');

      const balanceData = await refreshServerBalance();
      updateTokenUI();
      closeDialog(dom.authGateDialog);

      if (appState.isOwner) {
        showToast('Owner identity authenticated. Unlimited scans active.');
      } else if (balanceData) {
        showToast('Identity authenticated. Balance: ' + formatNumber(appState.tokensBalance) + ' tokens.');
      } else {
        showToast('Sovereign identity authenticated.');
      }
    } catch (err) {
      dom.authError.textContent = 'WebCrypto SHA-256 hashing failed in this browser.';
      dom.authError.classList.remove('hidden');
    } finally {
      dom.authSubmitBtn.disabled = false;
    }
  });

  dom.authLogoutBtn.addEventListener('click', function () {
    clearSovereignIdentity();
    appState.isOwner = false;
    appState.tokensBalance = 0;
    updateTokenUI();
    closeDialog(dom.authGateDialog);
    if (initData) {
      refreshServerBalance();
    }
    showToast('Sovereign identity cleared.');
  });

  dom.settingsForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const candidate = dom.workerUrlInput.value.trim();
    if (!isValidHttpUrl(candidate)) {
      dom.settingsError.textContent = 'Enter a valid http:// or https:// Cloudflare Worker URL.';
      dom.settingsError.classList.remove('hidden');
      return;
    }
    appState.workerUrl = candidate;
    saveUiPrefs();
    hideAlert();
    closeDialog(dom.settingsDialog);
    showToast('Worker endpoint saved.');
    loadPublicVault();
    if (initData || appState.accountHash) {
      refreshServerBalance();
    }
  });

  dom.resetWorkerBtn.addEventListener('click', function () {
    appState.workerUrl = CONFIG.DEFAULT_WORKER_URL;
    saveUiPrefs();
    closeDialog(dom.settingsDialog);
    showToast('Worker endpoint reset.');
    loadPublicVault();
    if (initData || appState.accountHash) {
      refreshServerBalance();
    }
  });

  dom.scanForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (appState.isScanning) return;
    const urlVal = dom.targetUrlInput.value.trim();
    if (!isValidHttpUrl(urlVal)) {
      showAlert('Invalid Target URL', 'Please enter a valid URL starting with http:// or https://.');
      dom.targetUrlInput.focus();
      return;
    }
    runDeepXRay(urlVal);
  });

  dom.resumeScanBtn.addEventListener('click', function () {
    if (appState.isScanning || !appState.pausedStep || !appState.currentTargetUrl) return;
    runDeepXRay(appState.currentTargetUrl, appState.pausedStep);
  });

  dom.abortScanBtn.addEventListener('click', function () {
    if (appState.abortController) {
      appState.abortController.abort();
    }
  });

  dom.alertDismissBtn.addEventListener('click', hideAlert);

  dom.copyAsciiBtn.addEventListener('click', function () {
    const text = appState.stepResults[1] || '';
    if (text) copyToClipboard(text, 'ASCII diagram copied.');
  });

  dom.copyFullMdBtn.addEventListener('click', function () {
    const md = buildFullMarkdownReport();
    copyToClipboard(md, 'Full Markdown blueprint copied.');
  });

  dom.downloadTxtBtn.addEventListener('click', function () {
    const report = buildFullMarkdownReport();
    const dateTag = new Date().toISOString().slice(0, 10);
    bulletproofDownloadReport(report, 'siray-xray-' + dateTag + '.txt');
  });

  document.querySelectorAll('.buy-stars-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const pkgId = btn.getAttribute('data-pkg');
      const label = btn.getAttribute('data-label') || 'Token Pack';
      if (pkgId) {
        handleStarsPurchase(pkgId, label, btn);
      }
    });
  });
}

async function initApp() {
  const prefs = loadUiPrefs();
  appState.theme = prefs.theme;
  appState.workerUrl = prefs.workerUrl;

  const savedIdentity = loadSovereignIdentity();
  if (savedIdentity) {
    appState.seedPhrase = savedIdentity.seedPhrase;
    appState.accountHash = savedIdentity.accountHash;
  }

  applyTheme(appState.theme);
  updateTokenUI();
  updateTelegramEnvironmentUI();
  resetScanResults();
  renderStepper();
  renderOutputs();
  bindEvents();

  loadPublicVault();

  if (appState.accountHash || initData) {
    await refreshServerBalance();
  }
}

initApp();
