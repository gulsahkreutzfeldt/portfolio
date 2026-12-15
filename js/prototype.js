/*
 * Clickable prototype: portfolio list, boost dialog and listing detail page.
 * The interface is in German, all numbers are illustrative.
 * Listings and illustrations come from prototype-data.js.
 *
 *   1. State
 *   2. Rules for trends, risk and boosts
 *   3. Formatting and small HTML parts
 *   4. Portfolio list
 *   5. Boost dialog and messages
 *   6. Scaling
 *   7. Menus
 *   8. Click hints
 *   9. Listing detail
 *  10. Recommendations
 *  11. Performance chart
 *  12. Events
 */

const IMAGES = 'images/aviv-proto/';
const DETAIL_IMAGES = `${IMAGES}d2/`;
const RECOMMENDATION_IMAGES = `${IMAGES}recs/`;

const ROWS_PER_PAGE = 20;
const TODAY = new Date(2025, 6, 7);

const STATUS_LABELS = { active: 'Aktiv', review: 'In Prüfung', inactive: 'Inaktiv' };
const PERIOD_LABELS = { day: 'Täglich', week: 'Wöchentlich', month: 'Monatlich' };
const DATE_RANGES = ['Letzte 7 Tage', 'Letzte 30 Tage', 'Letzte 90 Tage'];
const DEFAULT_DATE_RANGE = 'Letzte 30 Tage';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

/* ---------- 1. State ---------- */

let state;

function resetState() {
  state = {
    listings: structuredClone(LISTINGS).map((listing) => ({ ...listing, isSelected: false })),
    currentId: null,

    // Portfolio list
    searchTerm: '',
    statusFilter: new Set(),
    sortKey: null,
    sortDirection: -1,
    page: 1,

    // Boost quotas
    rankingQuota: 2,
    pushQuota: 7,
    pushesLeft: 5,

    // Chart
    chartView: 'enquiries',
    chartPeriod: 'week',
    hiddenSeries: new Set(),
  };
}

const findListing = (id) => state.listings.find((listing) => listing.id === Number(id));
const currentListing = () => findListing(state.currentId);

/* ---------- 2. Rules for trends, risk and boosts ---------- */

/** A 7-day comparison needs two full weeks, so nothing is judged before day 14. */
const TREND_START_DAY = 14;
/** Fewer enquiries than this from day 14 on means the listing is at risk. */
const MIN_ENQUIRIES = 10;

const isLive = (listing) => listing.status === 'active';
const hasTwoWeeksOfData = (listing) => isLive(listing) && listing.days >= TREND_START_DAY;
const hasEnquiryData = (listing) => listing.messages != null;
const enquiryCount = (listing) => (hasEnquiryData(listing) ? listing.messages + listing.calls : 0);

/** The 7-day trends of a listing, or null while it is too young to compare. */
const trendsOf = (listing) => (hasTwoWeeksOfData(listing) ? listing.trends : null);

/** 'warn' when at risk, 'ok' when on track, null when it is too early to tell. */
function riskLevel(listing) {
  if (!hasTwoWeeksOfData(listing) || !hasEnquiryData(listing)) return null;
  return enquiryCount(listing) < MIN_ENQUIRIES ? 'warn' : 'ok';
}

const rankingsLeft = () =>
  state.rankingQuota - state.listings.filter((listing) => listing.boosts.includes('ranking')).length;

const BOOSTS = [
  {
    key: 'ranking',
    title: 'Top Immo Ranking',
    icon: 'double-chevron-up.svg',
    iconSize: 16,
    description: 'Erhöhen Sie die Sichtbarkeit Ihres Inserats in den Suchergebnissen.',
    runningNote: 'Aktiv, bis die Aktivität gestoppt wird',
    available: () => rankingsLeft(),
    quotaLabel: () => `${rankingsLeft()}/${state.rankingQuota} Kontingent verfügbar`,
  },
  {
    key: 'booster',
    title: 'Immo booster',
    icon: 'arrow-maximise.svg',
    iconSize: 16,
    description:
      'Präsentieren Sie Ihr Inserat in einem größeren Kartenformat mit Ihrem Logo und Ihren Markenfarben.',
    runningNote: 'Aktiv, bis die Aktivität gestoppt wird',
    available: () => 0,
    quotaLabel: () => '0/2 Kontingent verfügbar',
  },
  {
    key: 'push',
    title: 'Objektpush',
    icon: 'plus-push.svg',
    iconSize: 20,
    description:
      'Senden Sie Ihr Inserat als Benachrichtigung an Suchende mit passenden Suchalarmen. Ihr Inserat wird 7 Tage lang gepusht.',
    runningNote: 'Wird 7 Tage lang gepusht',
    available: () => state.pushesLeft,
    quotaLabel: () => `${state.pushesLeft}/${state.pushQuota} Pushes diesen Monat verfügbar`,
  },
];

const boostTitle = (key) => BOOSTS.find((boost) => boost.key === key).title;

/* ---------- 3. Formatting and small HTML parts ---------- */

const escapeHTML = (text) =>
  String(text).replace(
    /[&<>"]/g,
    (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character],
  );
const valueOrDash = (value) => value ?? '–';
const formatPrice = (price) => `${price.toLocaleString('de-DE')} €`;
const dayWord = (days) => (days === 1 ? 'Tag' : 'Tage');

const twoDigits = (number) => String(number).padStart(2, '0');
const formatDayMonth = (date) => `${twoDigits(date.getDate())}/${twoDigits(date.getMonth() + 1)}`;
const formatDate = (date) => `${formatDayMonth(date)}/${date.getFullYear()}`;

/** The listing went live `days` days ago, counting today as a full day. */
function publishDate({ days }) {
  const date = new Date(TODAY);
  date.setDate(TODAY.getDate() - days + 1);
  return date;
}

const ALERT_ICON = `
  <svg class="i16" viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="7" fill="currentColor"/>
    <path d="M8 4.5v4.2" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="8" cy="11.3" r=".95" fill="#fff"/>
  </svg>`.trim();

const trendArrow = (path) =>
  `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const TREND_ARROWS = {
  up: trendArrow('M6 10V2.5M2.5 6 6 2.5 9.5 6'),
  down: trendArrow('M6 2v7.5M2.5 6 6 9.5 9.5 6'),
};

function trendHTML(percent) {
  if (percent == null) return '';
  if (percent === 0) {
    return '<span class="trend flat" title="Unverändert gegenüber den 7 Tagen davor">± 0 %</span>';
  }
  const direction = percent > 0 ? 'up' : 'down';
  const sign = percent > 0 ? 'plus' : 'minus';
  const amount = Math.abs(percent);
  const label = `${sign} ${amount} Prozent in den letzten 7 Tagen`;
  return `<span class="trend ${direction}" title="Letzte 7 Tage gegenüber den 7 Tagen davor" aria-label="${label}">${TREND_ARROWS[direction]}${amount} %</span>`;
}

function statusTagHTML({ status }) {
  const styles = { active: 'ok-strong', inactive: 'inactive', review: 'err' };
  const icon = status === 'review' ? ALERT_ICON : '';
  return `<span class="tag ${styles[status]}">${icon}${STATUS_LABELS[status]}</span>`;
}

function ageTagHTML({ days, created }) {
  const text = days ? `${days} ${dayWord(days)} aktiv` : `Erstellt am ${created}`;
  return `<span class="tag plain">${text}</span>`;
}

const riskTagHTML = (listing) =>
  riskLevel(listing) === 'warn' ? '<span class="risk warn">Gefährdet</span>' : '';

const boostTagHTML = (key) =>
  `<span class="tag ok"><img class="i16" src="${IMAGES}power-green.svg" alt="">${boostTitle(key)}</span>`;

/** Label of a running boost: its name, or the number when several are running. */
function runningBoostHTML({ boosts }) {
  const label = boosts.length > 1 ? `${boosts.length} Boosts aktiv` : boostTitle(boosts[0]);
  return `<span class="st"><i class="gdot"></i>${label}</span>`;
}

const runningBoostLabel = ({ boosts }) => `Boosts verwalten: ${boosts.map(boostTitle).join(', ')} aktiv`;

/* ---------- 4. Portfolio list ---------- */

function enquiriesCellHTML(listing) {
  if (!hasEnquiryData(listing)) return '–';

  const count = enquiryCount(listing);
  const { id, missedCalls } = listing;
  const missedLabel = missedCalls ? `, ${missedCalls} verpasste Anrufe` : '';
  const missedBadge = missedCalls
    ? `<span class="missed" title="${missedCalls} verpasste Anrufe"><img src="${IMAGES}phone-missed-red.svg" alt="">${missedCalls}</span>`
    : '';
  return `<button class="req-btn" data-enquiries="${id}" aria-haspopup="true" aria-label="${count} Anfragen, Details anzeigen${missedLabel}"><b>${count}</b>${trendHTML(trendsOf(listing)?.enquiries)}${missedBadge}<img class="i16 chev" src="${IMAGES}chevron-down.svg" alt=""></button>`;
}

function rowActionHTML(listing) {
  if (listing.status === 'review') {
    return '<button class="btn row-b err" data-na>Jetzt prüfen</button>';
  }
  if (isLive(listing) && listing.boosts.length) {
    return `<button class="btn row-b on run" data-boost="${listing.id}" title="Boosts verwalten" aria-label="${runningBoostLabel(listing)}">${runningBoostHTML(listing)}</button>`;
  }
  return `<button class="btn row-b" data-boost="${listing.id}" ${isLive(listing) ? '' : 'disabled'}><img class="i16" src="${IMAGES}power.svg" alt="">Aufwerten</button>`;
}

function rowHTML(listing) {
  const { id, status, photo, address, type, price, size, ref, boosts, isSelected } = listing;
  const trends = trendsOf(listing);
  const reviewNote =
    status === 'review'
      ? `<div class="row-err">${ALERT_ICON}Betrugsverdacht: Bitte prüfen Sie die Angaben.</div>`
      : '';

  return `
    <div class="row${isSelected ? ' sel' : ''}" role="row" data-id="${id}">
      <div class="row-main">
        <div class="td-cb"><label class="cb"><input type="checkbox" data-select="${id}" ${isSelected ? 'checked' : ''} aria-label="Anzeige auswählen"><i></i></label></div>
        <div class="td-thumb"><img class="thumb${status === 'inactive' ? ' bw' : ''}" data-open="${id}" src="${IMAGES}${photo}.jpg" alt=""></div>
        <div class="td-info">
          <div class="info-top">
            <div class="info-tags">${statusTagHTML(listing)}${ageTagHTML(listing)}${riskTagHTML(listing)}</div>
            <button class="addr" data-open="${id}">${escapeHTML(address)}</button>
            <div class="feat"><span>${type}</span><span>·</span><span>${formatPrice(price)}</span><span>·</span><span>${size}m²</span></div>
            <div class="helper">Ref ${ref} · Online-ID ${ref}</div>
          </div>
          ${reviewNote}
          <div class="boosts">${boosts.map(boostTagHTML).join('')}</div>
        </div>
        <div class="td-num td-sv">${valueOrDash(listing.searchViews)}${trendHTML(trends?.searchViews)}</div>
        <div class="td-num td-au">${valueOrDash(listing.views)}${trendHTML(trends?.views)}</div>
        <div class="td-req">${enquiriesCellHTML(listing)}</div>
      </div>
      <div class="td-cta">
        <div class="cta-wrap">
          ${rowActionHTML(listing)}
          <button class="btn icon" data-na ${hasEnquiryData(listing) ? '' : 'disabled'} title="Anfragen in Leads ansehen" aria-label="Anfragen in Leads ansehen"><img class="i20" src="${IMAGES}envelope.svg" alt=""></button>
          <button class="btn icon" data-menu="${id}" aria-label="Weitere Aktionen"><img class="i20" src="${IMAGES}ellipsis.svg" alt=""></button>
        </div>
      </div>
    </div>`;
}

/** Days online, or a negative day number from the creation date, so newer listings come first. */
function ageForSorting({ days, created }) {
  if (days != null) return days;
  const [day, month, year] = created.split('/');
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  return -Date.UTC(year, month - 1, day) / millisecondsPerDay;
}

/** Listings that match search and filter, in display order. */
function filteredListings() {
  const { searchTerm, statusFilter, sortKey, sortDirection } = state;

  const listings = state.listings.filter((listing) => {
    if (listing.isHidden) return false;
    const matchesSearch = `${listing.address} ${listing.ref}`.toLowerCase().includes(searchTerm);
    const matchesStatus = !statusFilter.size || statusFilter.has(listing.status);
    return matchesSearch && matchesStatus;
  });

  if (sortKey) {
    const valueOf = (listing) => (sortKey === 'enquiries' ? enquiryCount(listing) : (listing[sortKey] ?? -1));
    return listings.sort((a, b) => (valueOf(a) - valueOf(b)) * sortDirection);
  }

  // Default order: listings that need a check, then live ones from young to old, then inactive ones.
  const statusRank = { review: 0, active: 1, inactive: 2 };
  return listings.sort(
    (a, b) => statusRank[a.status] - statusRank[b.status] || ageForSorting(a) - ageForSorting(b),
  );
}

const loadedListings = () => filteredListings().slice(0, state.page * ROWS_PER_PAGE);

/* Loads the next rows when the reader reaches the end of the list. */
let loadMoreTimer = null;

const loadMoreObserver = new IntersectionObserver(
  ([entry]) => {
    if (!entry.isIntersecting || loadMoreTimer || entry.target.hidden) return;
    // A short pause, so the loading line is visible.
    loadMoreTimer = setTimeout(() => {
      loadMoreTimer = null;
      state.page++;
      renderList();
    }, 450);
  },
  { rootMargin: '0px 0px 200px 0px' },
);

function watchListEnd(hasMore) {
  const loadingLine = $('#more');
  loadingLine.hidden = !hasMore;
  loadMoreObserver.unobserve(loadingLine);
  if (hasMore) loadMoreObserver.observe(loadingLine);
}

function renderList() {
  const total = filteredListings().length;
  state.page = Math.min(state.page, Math.max(1, Math.ceil(total / ROWS_PER_PAGE)));
  const listings = loadedListings();
  const hasMore = listings.length < total;

  $('#rows').innerHTML = listings.length
    ? listings.map(rowHTML).join('')
    : '<div style="padding:40px;text-align:center;color:var(--ink-sub)">Keine Anzeigen für diese Filter.</div>';
  $('#propCount').innerHTML = `Objekte&nbsp;&nbsp;(${total})`;
  $('#showing').textContent = hasMore
    ? `${listings.length} von ${total} Anzeigen`
    : `Alle ${total} Anzeigen geladen`;
  watchListEnd(hasMore);

  renderQuotas();
  renderSelection(listings);
  renderListControls();
}

function renderQuotas() {
  $('#qTir').textContent = `${rankingsLeft()}/${state.rankingQuota} verfügbar`;
  $('#qPush').textContent = `${state.pushesLeft}/${state.pushQuota} diesen Monat übrig`;
}

function renderSelection(visibleListings) {
  const selectedCount = state.listings.filter((listing) => listing.isSelected).length;
  $('#mabCount').textContent = selectedCount;
  $('#mab').hidden = selectedCount === 0;

  const selectAll = $('#all');
  selectAll.checked = visibleListings.length > 0 && visibleListings.every((listing) => listing.isSelected);
  selectAll.indeterminate = !selectAll.checked && visibleListings.some((listing) => listing.isSelected);
}

function renderListControls() {
  $$('.th.sortable').forEach((header) => {
    const isSorted = header.dataset.sort === state.sortKey;
    header.classList.toggle('active', isSorted);
    header.classList.toggle('asc', isSorted && state.sortDirection === 1);
  });

  const filterCount = state.statusFilter.size;
  const statusButton = $('#statusBtn');
  statusButton.classList.toggle('on', filterCount > 0);
  statusButton.innerHTML = `Status${filterCount ? ` <span class="count">${filterCount}</span>` : ''}`;
}

/** First click sorts descending, the second ascending, the third restores the default order. */
function toggleSort(key) {
  if (state.sortKey !== key) {
    state.sortKey = key;
    state.sortDirection = -1;
  } else if (state.sortDirection === -1) {
    state.sortDirection = 1;
  } else {
    state.sortKey = null;
    state.sortDirection = -1;
  }
  renderList();
}

/* ---------- 5. Boost dialog and messages ---------- */

function boostCardHTML(boost, listing) {
  const isRunning = listing.boosts.includes(boost.key);
  const isAvailable = boost.available() > 0;
  const isUsedUp = !isAvailable && !isRunning;

  const action = isRunning
    ? `<button class="btn outline" data-stop="${boost.key}"><img src="${IMAGES}ban.svg" alt="">Stoppen</button><span class="bc-note">${boost.runningNote}</span>`
    : `<button class="btn ${isAvailable ? 'primary' : 'grey'}" data-start="${boost.key}" ${isAvailable ? '' : 'disabled'}><img src="${IMAGES}${isAvailable ? 'power-btn.svg' : 'power-disabled.svg'}" alt="">Einschalten</button>`;
  const runningTag = isRunning
    ? `<span class="tag ok"><img class="i16" src="${IMAGES}power-green.svg" alt="">Aktiv</span>`
    : '';
  const quotaTag = isUsedUp
    ? `<span class="tag grey" style="color:var(--ink)">${boost.quotaLabel()}</span>`
    : `<span class="tag info">${boost.quotaLabel()}</span>`;

  return `
    <div class="bcard${isRunning ? ' active' : ''}">
      <div class="bc-text">
        <div class="bc-title"><span class="bc-icon"><img src="${IMAGES}${boost.icon}" width="${boost.iconSize}" height="${boost.iconSize}" alt=""></span>${boost.title}${runningTag}</div>
        <div class="bc-desc">${boost.description}</div>
        <div class="bc-quota">${quotaTag}</div>
      </div>
      <div class="bc-right">${action}</div>
    </div>`;
}

const isDialogOpen = () => !$('#scrim').hidden;

function renderBoostCards() {
  const listing = currentListing();
  $('#cards').innerHTML = BOOSTS.map((boost) => boostCardHTML(boost, listing)).join('');
}

let focusBeforeDialog = null;

function openBoostDialog(id) {
  state.currentId = Number(id);
  focusBeforeDialog = document.activeElement;
  renderBoostCards();

  const backdrop = $('#scrim');
  backdrop.hidden = false;
  void backdrop.offsetWidth; // forces a reflow, so the opening transition runs
  backdrop.classList.add('open');
  $('#mX').focus();
}

function closeBoostDialog() {
  const backdrop = $('#scrim');
  backdrop.classList.remove('open');
  setTimeout(() => {
    backdrop.hidden = true;
  }, 200);
  focusBeforeDialog?.focus();
}

/** Keeps the Tab key inside the open dialog. */
function trapFocus(event) {
  const buttons = $$('#scrim button:not([disabled])');
  const first = buttons[0];
  const last = buttons.at(-1);

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function setBoost(key, isOn, { withMessage = true } = {}) {
  const listing = currentListing();

  listing.boosts = isOn ? [...listing.boosts, key] : listing.boosts.filter((boost) => boost !== key);
  if (key === 'push') state.pushesLeft += isOn ? -1 : 1;
  renderEverything();

  if (!withMessage) return;
  const action = isOn ? 'aktiviert' : 'gestoppt';
  showSnackbar(`${boostTitle(key)} wurde für <b>${escapeHTML(listing.address)}</b> ${action}.`, () => {
    state.currentId = listing.id;
    setBoost(key, !isOn, { withMessage: false });
  });
}

function renderEverything() {
  renderList();
  if (isDialogOpen() && currentListing()) renderBoostCards();
  if (isDetailOpen()) renderDetail();
}

/* Snackbar with an undo button */
let undoAction = null;
let snackbarTimer;

function showSnackbar(html, onUndo) {
  undoAction = onUndo;
  $('#snackText').innerHTML = html;
  $('#snack').hidden = false;
  clearTimeout(snackbarTimer);
  snackbarTimer = setTimeout(hideSnackbar, 6000);
}

function hideSnackbar() {
  $('#snack').hidden = true;
}

/* Short message, for example for things outside the prototype */
let toastTimer;

function showToast(text) {
  const toast = $('#toast');
  toast.textContent = text;
  toast.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('on'), 1800);
}

/* ---------- 6. Scaling ---------- */

const DESIGN_WIDTH = 1512;

/** Below the design width the whole page is scaled down. Above it the content stays centred. */
function fitToWindow() {
  const root = document.documentElement;
  root.style.zoom = '';
  const scale = Math.min(1, window.innerWidth / DESIGN_WIDTH);
  root.style.zoom = scale < 1 ? scale : '';
}

/** Ratio between pixels on screen and pixels in the layout. */
const pageScale = () => document.body.getBoundingClientRect().width / document.body.offsetWidth || 1;

/** Position of an element in layout pixels, relative to the page. */
function layoutBox(element) {
  const scale = pageScale();
  const box = element.getBoundingClientRect();
  const origin = document.documentElement.getBoundingClientRect();
  return {
    left: (box.left - origin.left) / scale,
    right: (box.right - origin.left) / scale,
    top: (box.top - origin.top) / scale,
    bottom: (box.bottom - origin.top) / scale,
    width: box.width / scale,
    height: box.height / scale,
  };
}

/* ---------- 7. Menus ---------- */

let menu = null;
let menuButton = null;

function closeMenu() {
  if (!menu) return;
  menu.remove();
  menuButton.setAttribute('aria-expanded', 'false');
  menu = null;
  menuButton = null;
}

function openMenu(button, html, { alignRight = false, minWidth = 0 } = {}) {
  closeMenu();

  menu = document.createElement('div');
  menu.className = 'menu';
  menu.innerHTML = html;
  // Set before measuring, so a right-aligned menu ends exactly at the button's right edge.
  if (minWidth) menu.style.minWidth = `${minWidth}px`;
  document.body.append(menu);

  const box = layoutBox(button);
  menu.style.top = `${box.bottom + 8}px`;
  menu.style.left = `${alignRight ? box.right - menu.offsetWidth : box.left}px`;

  menuButton = button;
  menuButton.setAttribute('aria-expanded', 'true');
}

function toggleMenu(button, html, options) {
  if (menuButton === button) closeMenu();
  else openMenu(button, html, options);
}

const menuItemHTML = (icon, label) =>
  `<button data-na><img class="i24" src="${IMAGES}${icon}.svg" alt="">${label}</button>`;

/** The detail page has its own edit button, so its menu leaves that item out. */
const listingMenuHTML = ({ withEdit }) =>
  [
    menuItemHTML('eye-slash-dark', 'Deaktivieren'),
    withEdit ? menuItemHTML('pen', 'Bearbeiten') : '',
    menuItemHTML('external-link', 'Vorschau'),
    menuItemHTML('download', 'Exposé herunterladen'),
    menuItemHTML('trash', 'Löschen'),
  ].join('');

function statusMenuHTML() {
  const options = Object.entries(STATUS_LABELS).map(([status, label]) => {
    const checked = state.statusFilter.has(status) ? 'checked' : '';
    return `<label><span class="cb"><input type="checkbox" data-status="${status}" ${checked}><i></i></span>${label}</label>`;
  });
  const clearButton = state.statusFilter.size
    ? '<div class="sep"></div><button data-clear-status style="font-weight:700">Filter zurücksetzen</button>'
    : '';
  return options.join('') + clearButton;
}

const dateMenuHTML = () =>
  DATE_RANGES.map((range) => `<button data-date="${range}">${range}</button>`).join('');

const periodMenuHTML = () =>
  Object.entries(PERIOD_LABELS)
    .map(([period, label]) => {
      const current = period === state.chartPeriod ? ' aria-current="true"' : '';
      return `<button data-period="${period}"${current}>${label}</button>`;
    })
    .join('');

function enquiriesMenuHTML(listing) {
  const { calls, messages, missedCalls, unreadMessages } = listing;
  const count = enquiryCount(listing);
  const callShare = Math.round((calls / (count || 1)) * 100);
  const missedNote = missedCalls
    ? `<small class="miss">${missedCalls} verpasst, zuerst zurückrufen</small>`
    : '<small>Keine verpassten Anrufe</small>';
  const unreadNote = `<small>${unreadMessages ? `${unreadMessages} ungelesen` : 'Alle gelesen'}</small>`;

  return `
    <div class="reqpop" role="dialog" aria-label="Anfragen im Detail">
      <p class="rp-h"><b>${count} Anfragen</b>${trendHTML(trendsOf(listing)?.enquiries)}</p>
      <div class="rp-bar" aria-hidden="true"><i style="width:${callShare}%;background:var(--series-2)"></i><i style="width:${100 - callShare}%;background:var(--series-1)"></i></div>
      <div class="rp-row"><span class="dot" style="background:var(--series-2)"></span><span>Anrufe</span><b>${calls}</b>${missedNote}</div>
      <div class="rp-row"><span class="dot" style="background:var(--series-1)"></span><span>Nachrichten</span><b>${messages}</b>${unreadNote}</div>
    </div>
    <div class="sep"></div>
    ${menuItemHTML('envelope', 'Alle Anfragen in Leads ansehen')}`;
}

/* ---------- 8. Click hints ---------- */

let hintTimer;

const removeClickHints = () => $$('.hot').forEach((hint) => hint.remove());

/** A click on an empty area briefly outlines everything that can be clicked. */
function showClickHints() {
  removeClickHints();
  clearTimeout(hintTimer);

  const screen = isDialogOpen() ? $('#scrim') : $('.screen:not([hidden])');
  const clickable = [
    ...screen.querySelectorAll(
      'button:not([disabled], [data-na], .addr), .row, label.cb, .th.sortable, .search, .crumbs button',
    ),
    ...(menu?.querySelectorAll('button:not([data-na]), label') ?? []),
  ];

  clickable.filter(isInViewport).forEach((element) => {
    const { left, top, width, height } = layoutBox(element);
    const hint = document.createElement('div');
    hint.className = 'hot';
    Object.assign(hint.style, {
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      height: `${height}px`,
    });
    if (element.classList.contains('row')) hint.style.borderRadius = '0';
    document.body.append(hint);
  });

  hintTimer = setTimeout(removeClickHints, 1000);
}

function isInViewport(element) {
  const { left, right, top, bottom, width } = element.getBoundingClientRect();
  return width > 0 && bottom >= 0 && top <= window.innerHeight && right >= 0 && left <= window.innerWidth;
}

/* ---------- 9. Listing detail ---------- */

const isDetailOpen = () => !$('#detail').hidden;

function showScreen(id) {
  $$('.screen').forEach((screen) => {
    screen.hidden = screen.id !== id;
  });
  closeMenu();
  window.scrollTo(0, 0);
  if (id === 'detail') renderDetail();

  try {
    history.replaceState(null, '', id === 'detail' ? `#detail-${state.currentId}` : '#');
  } catch {
    // Sandboxed previews refuse URL changes. The page works without the hash.
  }
}

function openDetail(id) {
  state.currentId = Number(id);
  showScreen('detail');
}

function renderDetail() {
  const listing = currentListing();
  if (!listing) return;

  renderDetailHeader(listing);
  renderKpis(listing);
  renderListingAge(listing);
  renderRecommendations(listing);
  renderChart();
}

function renderDetailHeader(listing) {
  const { address, type, photo, price, size, rooms, ref, created, boosts } = listing;

  $('#dTitle').textContent = address;
  $('#dCrumb').textContent = `${type} zum Verkauf - ${address}`;
  $('#dImg').src = `${IMAGES}${photo}.jpg`;
  $('#dImg').classList.toggle('bw', listing.status === 'inactive');
  $('#dTags').innerHTML = statusTagHTML(listing) + ageTagHTML(listing);
  $('#dPrice').innerHTML =
    `<b>${formatPrice(price)}</b><span>${Math.round(price / size).toLocaleString('de-DE')} €/m²</span>`;
  $('#dFeat').innerHTML =
    `<span>${type}</span><span>·</span><span>${rooms} Zimmer</span><span>·</span><span>${size}m²</span>`;
  $('#dRef').textContent = `Ref ${ref} · Online-ID ${ref}${created ? ` · Erstellt am ${created}` : ''}`;
  $('#dBoosts').innerHTML = boosts.map(boostTagHTML).join('');

  const hasRunningBoost = isLive(listing) && boosts.length > 0;
  const boostButton = $('#dBoost');
  boostButton.disabled = !isLive(listing);
  boostButton.className = `btn ${hasRunningBoost ? 'running run' : 'primary'}`;
  boostButton.title = hasRunningBoost ? 'Boosts verwalten' : '';
  boostButton.innerHTML = hasRunningBoost
    ? runningBoostHTML(listing)
    : `<img class="i20" src="${IMAGES}power.svg" alt="">Aufwerten`;
  boostButton.setAttribute('aria-label', hasRunningBoost ? runningBoostLabel(listing) : 'Aufwerten');
}

const kpiCardHTML = ({ icon, label, value, trend }) =>
  `<div class="kcard"><div class="lab"><img class="i20" src="${DETAIL_IMAGES}${icon}.svg" alt="">${label}</div><div class="val"><span class="num">${valueOrDash(value)}</span>${trendHTML(trend)}</div></div>`;

function renderKpis(listing) {
  const trends = trendsOf(listing);
  const hasEnquiries = hasEnquiryData(listing);

  const kpis = [
    {
      icon: 'comment',
      label: 'Anfragen',
      value: hasEnquiries ? enquiryCount(listing) : null,
      trend: trends?.enquiries,
    },
    { icon: 'eye', label: 'Aufrufe', value: listing.views, trend: trends?.views },
    {
      icon: 'magnifying-glass',
      label: 'In Suchen erschienen',
      value: listing.searchViews,
      trend: trends?.searchViews,
    },
    {
      icon: 'heart',
      label: 'Favoriten',
      value: hasEnquiries ? (listing.favorites ?? 0) : null,
      trend: trends?.favorites,
    },
  ];
  $('#dKpis').innerHTML = kpis.map(kpiCardHTML).join('');
}

/** Head of the recommendations panel: age, risk badge, one sentence and the life bar. */
function renderListingAge(listing) {
  const { days } = listing;
  const isAtRisk = riskLevel(listing) === 'warn';

  $('#rIco').className = isAtRisk ? 'risk warn' : '';
  $('#rIco').textContent = isAtRisk ? 'Gefährdet' : '';
  $('#rAgeLab').hidden = !isLive(listing);
  $('#rDay').innerHTML = isLive(listing) ? `<b>${days}</b>${dayWord(days)}` : STATUS_LABELS[listing.status];
  $('#rText').textContent = performanceSummary(listing);
  renderLifeBar(listing);
}

function performanceSummary(listing) {
  if (!isLive(listing)) return 'Für diese Anzeige gibt es noch keine Trends.';

  const trends = trendsOf(listing);
  if (!trends) return 'Trends gibt es ab Tag 14, wenn zwei volle Wochen zum Vergleich da sind.';

  const direction = trends.views >= 0 ? 'gestiegen' : 'gesunken';
  const viewsSentence = `Ansichten sind in den letzten 7 Tagen um ${Math.abs(trends.views)} % ${direction}.`;
  if (riskLevel(listing) !== 'warn') return viewsSentence;

  const count = enquiryCount(listing);
  return `Nach ${listing.days} Tagen erst ${count} ${count === 1 ? 'Anfrage' : 'Anfragen'}. ${viewsSentence}`;
}

/** The day similar properties sell on average. Illustrative, between 75 and 180 days. */
function averageSellingDay({ id, type, price }) {
  const base = type === 'Haus' ? 130 : 100;
  const priceEffect = Math.round((price / 1_000_000) * 15);
  const variation = (id * 7) % 25;
  return Math.min(180, Math.max(75, base + priceEffect + variation));
}

/** Bar from day 0 to the average selling day, with a mark at day 14. */
function renderLifeBar(listing) {
  const bar = $('#rLife');
  const { days } = listing;
  const isVisible = isLive(listing) && days > 0;

  bar.hidden = !isVisible;
  $('#rSince').textContent = isVisible ? `Online seit ${formatDate(publishDate(listing))}` : '';
  if (!isVisible) {
    bar.innerHTML = '';
    return;
  }

  const sellingDay = averageSellingDay(listing);
  const lastDay = Math.max(sellingDay, Math.ceil((days + 7) / 7) * 7);
  const position = (day) => `${((day / lastDay) * 100).toFixed(2)}%`;
  const risk = riskLevel(listing) ?? '';

  bar.innerHTML = `
    <div class="life-track" role="img" aria-label="Tag ${days} von durchschnittlich ${sellingDay} Tagen bis zum Verkauf ähnlicher Objekte">
      <i class="${risk}" style="width:${position(days)}"></i>
      <s style="left:${position(TREND_START_DAY)}"></s>
      <b style="left:${position(sellingDay)}"></b>
      <u class="${risk}" style="left:${position(days)}" title="Heute, Tag ${days}"></u>
    </div>
    <div class="life-lab">
      <span class="m" style="left:${position(TREND_START_DAY)}">Tag 14</span>
      <span class="m end">Ähnliche Objekte im Schnitt verkauft: Tag ${sellingDay}</span>
    </div>`;
}

/* ---------- 10. Recommendations ---------- */

const PHOTOS_PER_ROOM = 3;

const REQUIRED_FIELDS = {
  price: 'Preis',
  type: 'Objektart',
  size: 'Wohnfläche',
  address: 'vollständige Adresse',
  energy: 'Energieausweis',
  title: 'Titel',
  description: 'Beschreibung',
};

/* Which fields and photos are missing is illustrative. Most listings follow a repeating pattern. */
const MISSING_FIELD_PATTERN = [
  [],
  ['energy'],
  ['energy', 'description'],
  ['energy', 'title', 'description'],
  ['description'],
];
const PHOTO_SHARE_PATTERN = [1, 0.5, 0.25, 0.75, 1.2, 0];
const INCOMPLETE_FIELDS = ['address', 'energy', 'title', 'description'];
const COMPLETENESS_EXCEPTIONS = {
  1: { missing: ['energy'], photos: 7 },
  13: { missing: INCOMPLETE_FIELDS, photos: 0 },
  21: { missing: INCOMPLETE_FIELDS, photos: 2 },
  33: { missing: INCOMPLETE_FIELDS, photos: 4 },
};

/** Completeness has eight equal parts: the seven required fields and the photos. */
function completenessOf({ id, rooms }) {
  const photosNeeded = rooms * PHOTOS_PER_ROOM;
  const { missing, photos } = COMPLETENESS_EXCEPTIONS[id] ?? {
    missing: MISSING_FIELD_PATTERN[id % MISSING_FIELD_PATTERN.length],
    photos: Math.round(photosNeeded * PHOTO_SHARE_PATTERN[id % PHOTO_SHARE_PATTERN.length]),
  };

  const fieldCount = Object.keys(REQUIRED_FIELDS).length;
  const completedParts = fieldCount - missing.length + Math.min(photos / photosNeeded, 1);
  return {
    photos,
    photosNeeded,
    missingFields: Object.keys(REQUIRED_FIELDS)
      .filter((field) => missing.includes(field))
      .map((field) => REQUIRED_FIELDS[field]),
    percent: Math.round((completedParts / (fieldCount + 1)) * 100),
  };
}

/** Illustrations are assembled from image parts. Rotated parts also carry a width and a height. */
function illustrationHTML(name) {
  const parts = ILLUSTRATIONS[name].map(([file, inset, width, height]) => {
    const src = `${RECOMMENDATION_IMAGES}${file}.svg`;
    return width
      ? `<span class="rot" style="inset:${inset}"><img src="${src}" alt="" style="width:${width};height:${height}"></span>`
      : `<img src="${src}" alt="" style="inset:${inset}">`;
  });
  return `<span class="ill" aria-hidden="true">${parts.join('')}</span>`;
}

const photosRecommendation = (listing, { photos, photosNeeded }) => ({
  title: 'Alle Räume zeigen um maximale Aufmerksamkeit zu erzielen',
  body: `
    ${illustrationHTML('photos')}
    <p><b>Ihr Inserat enthält zurzeit ${photos} von ${photosNeeded} Bildern.</b> Empfohlen sind 3 Bilder pro Raum, bei ${listing.rooms} Zimmern also ${photosNeeded}. Inserate mit vollständiger Galerie erhalten mehr Klicks.</p>
    <button class="btn outline" data-na><img src="${RECOMMENDATION_IMAGES}plus.svg" alt="">Bilder hinzufügen</button>`,
});

const COMPLETENESS_TITLE = 'Vollständige Inserate erzielen höheres Ranking in der Suchergebnisliste';

const fieldsRecommendation = ({ percent, missingFields }) => ({
  title: COMPLETENESS_TITLE,
  body: `
    <div class="score-ill"><img class="blob" src="${DETAIL_IMAGES}blob.svg" alt=""><div class="pct"><b>${percent}%</b><span>ausgefüllt</span></div><div class="bar"><i style="width:${percent}%"></i></div></div>
    <p><b>Es fehlt noch: ${missingFields.join(', ')}.</b> Füllen Sie alle Angaben aus, damit Ihre Anzeige in den Suchergebnissen weiter oben erscheint.</p>
    <button class="btn outline" data-na><img src="${DETAIL_IMAGES}pen.svg" alt="">Anzeige vervollständigen</button>`,
});

const completedFieldsRecommendation = ({ photos, photosNeeded }) => ({
  isDone: true,
  title: COMPLETENESS_TITLE,
  body: `<p>Preis, Objektart, Wohnfläche, vollständige Adresse, Energieausweis, Titel und Beschreibung sind ausgefüllt.${photos < photosNeeded ? ' Es fehlen nur noch Bilder.' : ''}</p>`,
});

const boostCardBodyHTML = ({ listing, illustration, title, text, quota }) => `
  <div class="boost-card">${illustrationHTML(illustration)}<h4>${title}</h4><p>${text}</p><div class="act"><button class="btn outline" data-boost="${listing.id}">1 Kontingent aktivieren</button><span>${quota}</span></div></div>`;

function boostRecommendation(listing, { percent }) {
  const rankingCard = boostCardBodyHTML({
    listing,
    illustration: 'ranking',
    title: 'Top Immo Ranking',
    text: 'Höhere Sichtbarkeit, prominente Anzeigen und XL Bilder Ihrer Anzeige',
    quota: `<b>${rankingsLeft()}</b> von ${state.rankingQuota} Kontingenten frei`,
  });
  const pushCard = boostCardBodyHTML({
    listing,
    illustration: 'push',
    title: 'Objekt-Push',
    text: 'Mehr Interessenten durch E-Mails und Push-Benachrichtigungen erreichen',
    quota: `<b>${state.pushesLeft}</b> Pushes diesen Monat übrig`,
  });
  return {
    title: 'Nach 14 Tagen Anzeige hervorheben, und die Sichtbarkeit wiederherstellen',
    body: `
      <p>Streben Sie eine Vollständigkeit von 85 % an, um eine optimale Boost Wirkung zu erzielen. Ihre Anzeige ist zu ${percent} % ausgefüllt.</p>
      ${listing.boosts.includes('ranking') ? '' : rankingCard}
      ${listing.boosts.includes('push') ? '' : pushCard}`,
  };
}

/** Only what applies to this listing: quality first, boosts after that, done items last. */
function recommendationsFor(listing) {
  const completeness = completenessOf(listing);
  const { photos, photosNeeded, percent, missingFields } = completeness;
  const recommendations = [];

  // Photos do not help an unfinished listing, so they wait until it is at least half complete.
  if (photos < photosNeeded && percent >= 50) {
    recommendations.push(photosRecommendation(listing, completeness));
  }
  if (missingFields.length) {
    recommendations.push(fieldsRecommendation(completeness));
  }
  const runsAllBoosts = ['ranking', 'push'].every((key) => listing.boosts.includes(key));
  if (hasTwoWeeksOfData(listing) && !runsAllBoosts) {
    recommendations.push(boostRecommendation(listing, completeness));
  }
  if (!missingFields.length) {
    recommendations.push(completedFieldsRecommendation(completeness));
  }
  return recommendations;
}

function renderRecommendations(listing) {
  const recommendations = recommendationsFor(listing);
  const hasOpenItems = recommendations.some(({ isDone }) => !isDone);

  // Done items always come last, so the index is also the number of an open item.
  const items = recommendations.map(({ title, body, isDone }, index) => {
    const isOpen = index === 0 && !isDone;
    const marker = isDone
      ? `<img class="done" src="${RECOMMENDATION_IMAGES}check.svg" alt="Erledigt">`
      : `<img src="${DETAIL_IMAGES}num-circle.svg" alt="">${index + 1}`;
    return `
      <div class="acc${isOpen ? ' open' : ''}">
        <button class="acc-top" data-accordion aria-expanded="${isOpen}"><span class="acc-n">${marker}</span><b>${title}</b><img class="chev" src="${DETAIL_IMAGES}acc-chevron.svg" alt=""></button>
        <div class="acc-body">${body}</div>
      </div>`;
  });

  const emptyNote = hasOpenItems
    ? ''
    : '<p class="rec-none">Für diese Anzeige gibt es gerade keine offenen Empfehlungen.</p>';
  $('#recList').innerHTML = emptyNote + items.join('');
}

function setAccordionOpen(accordion, isOpen) {
  accordion.classList.toggle('open', isOpen);
  accordion.querySelector('.acc-top').setAttribute('aria-expanded', String(isOpen));
}

function goToRecommendations() {
  const panel = $('#recs');
  const firstItem = $('#recList .acc');
  if (firstItem) setAccordionOpen(firstItem, true);
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  panel.classList.add('flash');
  setTimeout(() => panel.classList.remove('flash'), 1200);
}

/* ---------- 11. Performance chart ---------- */

const MONTHS = [
  { short: 'Jan', long: 'Januar' },
  { short: 'Feb', long: 'Februar' },
  { short: 'Mär', long: 'März' },
  { short: 'Apr', long: 'April' },
  { short: 'Mai', long: 'Mai' },
  { short: 'Jun', long: 'Juni' },
  { short: 'Jul', long: 'Juli' },
  { short: 'Aug', long: 'August' },
  { short: 'Sep', long: 'September' },
  { short: 'Okt', long: 'Oktober' },
  { short: 'Nov', long: 'November' },
  { short: 'Dez', long: 'Dezember' },
];

/** `seed` keeps the random course of each line the same on every visit. */
const CHART_VIEWS = {
  enquiries: [
    { name: 'E-Mails', field: 'messages', seed: 4 },
    { name: 'Anrufabsichten', field: 'calls', seed: 17 },
  ],
  views: [{ name: 'Exposéaufrufe', field: 'views', seed: 2 }],
  searchViews: [{ name: 'Suchanzeigen', field: 'searchViews', seed: 2 }],
  favorites: [{ name: 'Favoriten', field: 'favorites', seed: 3 }],
};
const SERIES_COLORS = ['var(--series-1)', 'var(--series-2)'];

const AXIS_STEPS = [1, 2, 2.5, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];
const AXIS_LINES = 5;
const MAX_DATE_LABELS = 12;

const CHART = { height: 280, left: 38, top: 8, plotHeight: 228 };
const CHART_PADDING = 24;
const TOOLTIP_WIDTH = 184;

const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);

/** Random numbers between 0 and 1 that are the same for the same seed (mulberry32). */
function createRandom(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Splits a total into whole numbers per day: busier at the start, with some noise. */
function spreadOverDays(total, dayCount, seed) {
  const random = createRandom(seed);
  const weights = Array.from(
    { length: dayCount },
    (_, day) => (1 + 0.8 * Math.exp(-day / 6)) * (0.55 + random() * 0.9),
  );
  const totalWeight = sum(weights);
  const exactValues = weights.map((weight) => (weight / totalWeight) * total);
  const values = exactValues.map(Math.floor);

  // Rounding down leaves a few over. They go to the days that lost the most.
  const remainder = total - sum(values);
  exactValues
    .map((exact, day) => ({ day, lost: exact - values[day] }))
    .sort((a, b) => b.lost - a.lost)
    .slice(0, remainder)
    .forEach(({ day }) => values[day]++);
  return values;
}

/** Groups the days since publishing by day, week or month. */
function chartPoints(listing) {
  const firstDate = publishDate(listing);
  const lastDay = listing.days - 1;
  const dateOf = (day) => {
    const date = new Date(firstDate);
    date.setDate(firstDate.getDate() + day);
    return date;
  };
  const points = [];

  if (state.chartPeriod === 'day') {
    for (let day = 0; day <= lastDay; day++) {
      const date = dateOf(day);
      points.push({ from: day, to: day, label: formatDayMonth(date), title: formatDate(date) });
    }
  }

  if (state.chartPeriod === 'week') {
    for (let from = 0; from <= lastDay; from += 7) {
      const to = Math.min(from + 6, lastDay);
      const label = formatDayMonth(dateOf(from));
      points.push({
        from,
        to,
        label,
        title: from === to ? label : `${label} bis ${formatDayMonth(dateOf(to))}`,
      });
    }
  }

  if (state.chartPeriod === 'month') {
    for (let day = 0; day <= lastDay; day++) {
      const date = dateOf(day);
      const month = MONTHS[date.getMonth()];
      const title = `${month.long} ${date.getFullYear()}`;
      const current = points.at(-1);
      if (current?.title === title) current.to = day;
      else points.push({ from: day, to: day, label: month.short, title });
    }
  }
  return points;
}

function chartSeries(listing, points) {
  return CHART_VIEWS[state.chartView].map(({ name, field, seed }, index) => {
    const perDay = spreadOverDays(listing[field] ?? 0, listing.days, listing.id * 97 + seed);
    return {
      name,
      color: SERIES_COLORS[index],
      isHidden: state.hiddenSeries.has(name),
      values: points.map(({ from, to }) => sum(perDay.slice(from, to + 1))),
    };
  });
}

/** The highest value on the axis: a round step, large enough for every visible line. */
function axisMaximum(visibleSeries) {
  const highest = Math.max(1, ...visibleSeries.flatMap(({ values }) => values));
  const step =
    AXIS_STEPS.find((candidate) => candidate * AXIS_LINES >= highest) ?? Math.ceil(highest / AXIS_LINES);
  return step * AXIS_LINES;
}

const axisTextSVG = (x, y, text, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="12" fill="#646464">${text}</text>`;

function renderChart() {
  const listing = currentListing();
  const tooltip = $('#ctip');
  tooltip.classList.remove('on');

  if (!listing?.days) {
    $('#chart').innerHTML =
      '<p class="chart-empty">Noch keine Daten. Der Verlauf erscheint, sobald die Anzeige online ist.</p>';
    $('#legend').innerHTML = '';
    return;
  }

  const { height, left, top, plotHeight } = CHART;
  const width = $('#chart').clientWidth || 800;
  const plotWidth = width - left;
  const bottom = top + plotHeight;

  const points = chartPoints(listing);
  const series = chartSeries(listing, points);
  const visibleSeries = series.filter(({ isHidden }) => !isHidden);
  const maximum = axisMaximum(visibleSeries);

  const pointWidth = plotWidth / points.length;
  const xOf = (index) => left + pointWidth * (index + 0.5);
  const yOf = (value) => top + plotHeight * (1 - value / maximum);

  const gridLines = Array.from({ length: AXIS_LINES + 1 }, (_, index) => {
    const y = top + (plotHeight * index) / AXIS_LINES;
    const value = Number(((maximum * (AXIS_LINES - index)) / AXIS_LINES).toFixed(1));
    const isBaseline = index === AXIS_LINES;
    const stroke = isBaseline ? '#959595' : '#e0e0e0';
    return `<line x1="${left}" x2="${width}" y1="${y}" y2="${y}" stroke="${stroke}" stroke-width="${isBaseline ? 1 : 0.5}"/>${axisTextSVG(30, y - top + 12, value, 'end')}`;
  });

  const labelInterval = Math.ceil(points.length / MAX_DATE_LABELS);
  const dateLabels = points.map(({ label }, index) => {
    if (index % labelInterval) return '';
    const x = xOf(index);
    return `<line x1="${x}" x2="${x}" y1="${top}" y2="${bottom + 8}" stroke="#e0e0e0" stroke-width=".5"/>${axisTextSVG(x, bottom + 20, label)}`;
  });
  const years = new Set([publishDate(listing).getFullYear(), TODAY.getFullYear()]);
  const yearLabel = axisTextSVG(left + plotWidth / 2, bottom + 40, [...years].join(' bis '));

  // One or two points do not make a visible line, so their dots always show.
  const restingOpacity = points.length < 3 ? 1 : 0;
  const lines = visibleSeries.map(({ color, values }) => {
    const path = values.map((value, index) => `${xOf(index)},${yOf(value)}`).join(' ');
    const dots = values.map(
      (value, index) =>
        `<circle class="pt" data-index="${index}" cx="${xOf(index)}" cy="${yOf(value)}" r="4" fill="#fff" stroke="${color}" stroke-width="2" opacity="${restingOpacity}"/>`,
    );
    return `<polyline fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" points="${path}"/>${dots.join('')}`;
  });

  $('#chart').innerHTML = `
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Leistungsverlauf">
      ${gridLines.join('')}
      ${dateLabels.join('')}
      ${yearLabel}
      ${lines.join('')}
      <line id="guide" y1="${top}" y2="${bottom}" stroke="#323232" stroke-width="1" stroke-dasharray="3 3" opacity="0"/>
      <rect id="hit" x="${left}" y="0" width="${plotWidth}" height="${bottom}" fill="transparent"/>
    </svg>`.trim();

  $('#legend').innerHTML = series
    .map(
      ({ name, color, isHidden }) =>
        `<label><span class="cb"><input type="checkbox" data-series="${name}" ${isHidden ? '' : 'checked'}><i></i></span><span class="dot" style="background:${color}"></span>${name}</label>`,
    )
    .join('');

  const svg = $('#chart svg');
  const guide = svg.querySelector('#guide');
  const hoverArea = svg.querySelector('#hit');
  const dots = svg.querySelectorAll('.pt');

  const highlightPoint = (activeIndex) => {
    dots.forEach((dot) => {
      const isActive = Number(dot.dataset.index) === activeIndex;
      dot.setAttribute('opacity', isActive ? 1 : restingOpacity);
    });
    guide.setAttribute('x1', xOf(activeIndex));
    guide.setAttribute('x2', xOf(activeIndex));
    guide.setAttribute('opacity', 0.4);
    if (!visibleSeries.length) return;

    const rows = visibleSeries.map(
      ({ name, color, values }) =>
        `<div class="v"><i style="background:${color}"></i>${values[activeIndex]} ${name}</div>`,
    );
    tooltip.innerHTML = `<div class="d">${points[activeIndex].title}</div>${rows.join('')}`;

    const highestDot = Math.min(...visibleSeries.map(({ values }) => yOf(values[activeIndex])));
    const tooltipLeft = Math.min(Math.max(xOf(activeIndex) - TOOLTIP_WIDTH / 2, 0), width - TOOLTIP_WIDTH);
    const tooltipTop = Math.max(highestDot - tooltip.offsetHeight - 14, 0);
    tooltip.style.left = `${CHART_PADDING + tooltipLeft}px`;
    tooltip.style.top = `${CHART_PADDING + tooltipTop}px`;
    tooltip.classList.add('on');
  };

  hoverArea.addEventListener('mousemove', (event) => {
    const x = (event.clientX - svg.getBoundingClientRect().left) / pageScale() - left;
    const index = Math.floor(x / pointWidth);
    highlightPoint(Math.max(0, Math.min(points.length - 1, index)));
  });
  hoverArea.addEventListener('mouseleave', () => {
    tooltip.classList.remove('on');
    dots.forEach((dot) => dot.setAttribute('opacity', restingOpacity));
    guide.setAttribute('opacity', 0);
  });
}

function selectChartView(chip) {
  state.chartView = chip.dataset.set;
  state.hiddenSeries.clear();
  $$('#chips .chip').forEach((otherChip) => {
    const isSelected = otherChip === chip;
    otherChip.classList.toggle('on', isSelected);
    otherChip.setAttribute('aria-selected', String(isSelected));
  });
  renderChart();
}

/* ---------- 12. Events ---------- */

function resetPrototype() {
  resetState();
  $('#q').value = '';
  $('#quota').classList.remove('collapsed');
  $('#quotaToggle').setAttribute('aria-expanded', 'true');
  $('#dateLbl').textContent = DEFAULT_DATE_RANGE;
  $('#periodLbl').textContent = PERIOD_LABELS[state.chartPeriod];
  hideSnackbar();
  if (isDialogOpen()) closeBoostDialog();
  $$('#chips .chip').forEach((chip, index) => {
    chip.classList.toggle('on', index === 0);
    chip.setAttribute('aria-selected', String(index === 0));
  });
  showScreen('list');
  renderList();
}

const MENU_BUTTONS = '[data-menu], [data-enquiries], #statusBtn, #dMore, #dateBtn, #periodBtn';

/** What a click does, by selector. The first match wins. */
const CLICK_ACTIONS = {
  // Outside the prototype
  '[data-na]': () => {
    showToast('Nicht Teil dieses Prototyps');
    closeMenu();
  },

  // Navigation
  '[data-open]': (element) => openDetail(element.dataset.open),
  '[data-go]': (button) => showScreen(button.dataset.go),
  '#toRecs': goToRecommendations,

  // Menus
  '[data-menu]': (button) => toggleMenu(button, listingMenuHTML({ withEdit: true }), { alignRight: true }),
  '#dMore': (button) => toggleMenu(button, listingMenuHTML({ withEdit: false }), { alignRight: true }),
  '[data-enquiries]': (button) =>
    toggleMenu(button, enquiriesMenuHTML(findListing(button.dataset.enquiries))),
  '#statusBtn': (button) => toggleMenu(button, statusMenuHTML()),
  '#dateBtn': (button) => toggleMenu(button, dateMenuHTML(), { alignRight: true, minWidth: 200 }),
  '#periodBtn': (button) =>
    toggleMenu(button, periodMenuHTML(), { alignRight: true, minWidth: button.offsetWidth }),

  // Menu items
  '[data-clear-status]': () => {
    state.statusFilter.clear();
    state.page = 1;
    renderList();
    openMenu($('#statusBtn'), statusMenuHTML());
  },
  '[data-period]': (button) => {
    state.chartPeriod = button.dataset.period;
    $('#periodLbl').textContent = PERIOD_LABELS[state.chartPeriod];
    closeMenu();
    renderChart();
  },
  '[data-date]': (button) => {
    $('#dateLbl').textContent = button.dataset.date;
    closeMenu();
    showToast('Illustrative Daten: Der Zeitraum ändert die Zahlen nicht');
  },

  // Boosts
  '[data-boost]': (button) => openBoostDialog(button.dataset.boost),
  '#dBoost': () => openBoostDialog(state.currentId),
  '#mX': closeBoostDialog,
  '[data-start]': (button) => setBoost(button.dataset.start, true),
  '[data-stop]': (button) => setBoost(button.dataset.stop, false),
  '#undo': () => {
    undoAction?.();
    hideSnackbar();
  },
  '#snackX': hideSnackbar,

  // List and detail controls
  '#mabClose': () => {
    state.listings.forEach((listing) => {
      listing.isSelected = false;
    });
    renderList();
  },
  '#quotaToggle': (button) => {
    const isCollapsed = $('#quota').classList.toggle('collapsed');
    button.setAttribute('aria-expanded', String(!isCollapsed));
  },
  '[data-accordion]': (button) => {
    const accordion = button.closest('.acc');
    setAccordionOpen(accordion, !accordion.classList.contains('open'));
  },
  '#chips [data-set]': selectChartView,
  '#reset': resetPrototype,
};

function handleClick({ target }) {
  const control = target.closest('button, [data-open], input, label');

  const isMenuClick = target.closest('.menu') || control?.matches(MENU_BUTTONS);
  if (!isMenuClick) closeMenu();

  if (control) {
    const selector = Object.keys(CLICK_ACTIONS).find((candidate) => control.matches(candidate));
    if (selector) CLICK_ACTIONS[selector](control);
    return;
  }

  // A click anywhere on a row opens the listing, except in the checkbox and button cells.
  const row = target.closest('.row');
  if (row && !target.closest('.td-cb, .td-cta')) {
    openDetail(row.dataset.id);
  } else if (target.id !== 'scrim' && !target.closest('.menu, #hit')) {
    showClickHints();
  }
}

function handleChange({ target }) {
  const { select, status, series } = target.dataset;
  const toggleIn = (set, value, isIncluded) => (isIncluded ? set.add(value) : set.delete(value));

  if (select) {
    findListing(select).isSelected = target.checked;
    renderList();
  } else if (target.id === 'all') {
    loadedListings().forEach((listing) => {
      listing.isSelected = target.checked;
    });
    renderList();
  } else if (status) {
    toggleIn(state.statusFilter, status, target.checked);
    state.page = 1;
    renderList();
    if (menu) menu.innerHTML = statusMenuHTML();
  } else if (series) {
    toggleIn(state.hiddenSeries, series, !target.checked);
    renderChart();
  }
}

function handleKeydown(event) {
  if (event.key === 'Escape') {
    if (menu) closeMenu();
    else if (isDialogOpen()) closeBoostDialog();
  }
  if (event.key === 'Tab' && isDialogOpen()) trapFocus(event);
}

function initEvents() {
  document.addEventListener('click', handleClick);
  document.addEventListener('change', handleChange);
  document.addEventListener('keydown', handleKeydown);

  $$('.th.sortable').forEach((header) => {
    const sort = () => toggleSort(header.dataset.sort);
    header.addEventListener('click', sort);
    header.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      sort();
    });
  });

  $('#q').addEventListener('input', ({ target }) => {
    state.searchTerm = target.value.trim().toLowerCase();
    state.page = 1;
    renderList();
  });
  $('#scrim').addEventListener('click', ({ target }) => {
    if (target.id === 'scrim') closeBoostDialog();
  });

  window.addEventListener('load', fitToWindow);
  window.addEventListener('resize', () => {
    fitToWindow();
    closeMenu();
    removeClickHints();
    if (isDetailOpen()) renderChart();
  });
}

/* ---------- Start ---------- */

resetState();
fitToWindow();
initEvents();
renderList();

// A link such as #detail-3 opens that listing directly.
const linkedId = location.hash.match(/^#detail-(\d+)$/)?.[1];
if (linkedId && findListing(linkedId)) openDetail(linkedId);
