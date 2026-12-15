/*
 * Table playground: readers change the props of the listings table and see the result.
 * All data is illustrative.
 *
 *   1. Icons and data
 *   2. Props and state
 *   3. Table markup
 *   4. Rendering
 *   5. Updating state
 *   6. Controls beside the table
 *   7. Interactions inside the table
 */

/* ---------- 1. Icons and data ---------- */

const CHECK_PATH =
  'M10.02 3.18a.6.6 0 0 1 0 .85l-4.8 4.8a.6.6 0 0 1-.85 0l-2.4-2.4a.6.6 0 1 1 .85-.85l1.96 1.97 4.39-4.37a.6.6 0 0 1 .85 0Z';

const icon24 = (path) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="#323232"/></svg>`;
const trendArrow = (path) =>
  `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const ICONS = {
  check: `<svg class="ck" viewBox="0 0 12 12" aria-hidden="true"><path d="${CHECK_PATH}" fill="#fff"/></svg>`,
  checkDark: `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${CHECK_PATH}" fill="#4b4b4b"/></svg>`,
  dash: '<svg class="dash" viewBox="0 0 12 12" aria-hidden="true"><rect x="2.5" y="5.4" width="7" height="1.2" rx=".6" fill="#fff"/></svg>',
  sort: '<svg class="sort-ic" viewBox="0 0 11.2 12.8" aria-hidden="true"><path d="M0 2c0-.22.18-.4.4-.4h10.4c.22 0 .4.18.4.4s-.18.4-.4.4H.4A.4.4 0 0 1 0 2Zm0 4c0-.22.18-.4.4-.4h7.2c.22 0 .4.18.4.4s-.18.4-.4.4H.4A.4.4 0 0 1 0 6Zm4.4 4.4h-4a.4.4 0 0 1 0-.8h4a.4.4 0 0 1 0 .8Z" fill="#323232"/></svg>',
  up: trendArrow('M5 11 11 5M6 5h5v5'),
  down: trendArrow('M5 5l6 6M11 6v5H6'),
  caret: icon24(
    'M17.65 11.65 12.88 16.45c-.27.24-.57.35-.88.35-.31 0-.61-.12-.85-.35L6.39 11.65A1.2 1.2 0 0 1 7.2 9.6h9.57a1.2 1.2 0 0 1 .88 2.05Z',
  ),
  envelope: icon24(
    'M2.4 7.2c0-1.33 1.07-2.4 2.4-2.4h14.4c1.32 0 2.4 1.07 2.4 2.4v9.6c0 1.32-1.08 2.4-2.4 2.4H4.8a2.4 2.4 0 0 1-2.4-2.4V7.2Zm1.2 0v1.5l7.34 5.37c.63.47 1.5.47 2.13 0L20.4 8.7V7.2c0-.66-.54-1.2-1.2-1.2H4.77c-.63 0-1.2.54-1.2 1.2h.03Zm0 2.99v6.61c0 .66.54 1.2 1.2 1.2h14.4c.66 0 1.2-.54 1.2-1.2v-6.61l-6.63 4.85a3 3 0 0 1-3.54 0L3.6 10.19Z',
  ),
  download: icon24(
    'm12.42 15.42 5.4-5.4a.6.6 0 0 0-.85-.85l-4.38 4.38V3a.6.6 0 0 0-1.2 0v10.55L7.01 9.17a.6.6 0 0 0-.85.85l5.4 5.4c.12.12.27.18.42.18.15 0 .31-.06.42-.18h.02ZM19.2 15v3.6c0 .99-.81 1.8-1.8 1.8H6.6c-.99 0-1.8-.81-1.8-1.8V15a.6.6 0 0 0-1.2 0v3.6c0 1.65 1.35 3 3 3h10.8c1.65 0 3-1.35 3-3V15a.6.6 0 0 0-1.2 0Z',
  ),
  dots: icon24(
    'M12 16.8a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Zm0-6a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4Zm0-3.6a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Z',
  ),
  pen: icon24(
    'M15.9 4.6a2 2 0 0 1 2.83 0l.67.67a2 2 0 0 1 0 2.83L9.3 18.2l-4.1 1 1-4.1L15.9 4.6Zm-8.5 11.2-.5 1.9 1.9-.5 8.3-8.3-1.4-1.4-8.3 8.3Zm9.2-9.2 1.4 1.4.6-.6a.8.8 0 0 0 0-1.1l-.7-.7a.8.8 0 0 0-1.1 0l-.2.2Z',
  ),
  trash: icon24(
    'M9.6 3.6h4.8a1.2 1.2 0 0 1 1.2 1.2v.6h3.6a.6.6 0 0 1 0 1.2h-.65l-.8 11.3a2.4 2.4 0 0 1-2.39 2.23H8.64a2.4 2.4 0 0 1-2.39-2.23L5.45 6.6H4.8a.6.6 0 0 1 0-1.2h3.6v-.6a1.2 1.2 0 0 1 1.2-1.2Zm0 1.8h4.8v-.6H9.6v.6Zm-2.95 1.2.8 11.22c.04.63.57 1.12 1.2 1.12h6.71c.63 0 1.16-.49 1.2-1.12l.8-11.22H6.65Z',
  ),
};

const PHOTOS = ['room-a', 'room-b', 'room-c'].map((name) => `images/aviv-proto/${name}.jpg`);

const LISTINGS = [
  {
    address: 'Berliner Straße 192, Berlin (10178)',
    longAddress: 'Very long street name that will not fit in one line Straße 192, Berlin (10178)',
    type: 'Apartment',
    price: '950.000 €',
    pricePerSqm: '4.980 €/m²',
    ref: '12345789',
    created: '15/02/2025',
    days: 4,
    leads: 203,
    leadsTrend: 40,
    views: 230,
    viewsTrend: 40,
    isPublished: true,
  },
  {
    address: 'Kastanienallee 31, Berlin (10435)',
    type: 'Apartment',
    price: '689.000 €',
    pricePerSqm: '7.250 €/m²',
    ref: '12345802',
    created: '02/03/2025',
    days: 12,
    leads: 58,
    leadsTrend: 12,
    views: 1240,
    viewsTrend: -8,
    isPublished: true,
  },
  {
    address: 'Eppendorfer Weg 88, Hamburg (20259)',
    type: 'House',
    price: '1.240.000 €',
    pricePerSqm: '6.890 €/m²',
    ref: '12345817',
    created: '21/01/2025',
    days: 41,
    leads: 17,
    leadsTrend: -22,
    views: 860,
    viewsTrend: -15,
    isPublished: true,
  },
  {
    address: 'Sendlinger Straße 9, München (80331)',
    type: 'Apartment',
    price: '1.120.000 €',
    pricePerSqm: '11.200 €/m²',
    ref: '12345823',
    created: '08/03/2025',
    days: 2,
    leads: 9,
    leadsTrend: 80,
    views: 310,
    viewsTrend: 64,
    isPublished: true,
  },
  {
    address: 'Rüttenscheider Straße 140, Essen (45131)',
    type: 'Apartment',
    price: '329.000 €',
    pricePerSqm: '3.660 €/m²',
    ref: '12345841',
    created: '11/12/2024',
    days: 88,
    leads: 4,
    leadsTrend: -40,
    views: 95,
    viewsTrend: -31,
    isPublished: false,
  },
  {
    address: 'Bergmannstraße 12, Berlin (10961)',
    type: 'Apartment',
    price: '845.000 €',
    pricePerSqm: '8.120 €/m²',
    ref: '12345856',
    created: '27/02/2025',
    days: 7,
    leads: 36,
    leadsTrend: 18,
    views: 702,
    viewsTrend: 5,
    isPublished: true,
  },
  {
    address: 'Hohe Straße 57, Köln (50667)',
    type: 'Commercial',
    price: '2.100.000 €',
    pricePerSqm: '5.120 €/m²',
    ref: '12345860',
    created: '14/01/2025',
    days: 49,
    leads: 11,
    leadsTrend: -6,
    views: 420,
    viewsTrend: 3,
    isPublished: true,
  },
  {
    address: 'Königstraße 3, Stuttgart (70173)',
    type: 'House',
    price: '1.590.000 €',
    pricePerSqm: '7.010 €/m²',
    ref: '12345874',
    created: '05/03/2025',
    days: 5,
    leads: 22,
    leadsTrend: 31,
    views: 518,
    viewsTrend: 27,
    isPublished: true,
  },
];

/* ---------- 2. Props and state ---------- */

/** Names match the data-k and data-set attributes in the HTML, and the props line under the table. */
const DEFAULT_PROPS = {
  state: 'default', // state of the first row: default, hover, selected or updating
  load: 'ready', // ready or skeleton
  rows: '5',
  addr: 'short', // short or long, first row only
  trend: 'up', // up, down or none
  sqm: false,
  created: true,
  colDays: true,
  colLeads: true,
  colViews: true,
  colStatus: true,
  icons: '2', // icon buttons in the row, the others move into the menu
  zebra: false,
  big: false,
  square: false,
};
const DEFAULT_SORT = { key: null, direction: 'descending' };

const createListings = () =>
  LISTINGS.map((listing, index) => ({
    ...listing,
    id: index,
    photo: PHOTOS[index % PHOTOS.length],
    isSelected: false,
  }));

let props = { ...DEFAULT_PROPS };
let listings = createListings();
let sort = { ...DEFAULT_SORT };
let openMenuId = null;

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const component = $('#cmp');

const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const isLoading = () => props.load === 'skeleton';
const iconCount = () => Number(props.icons);

/** The listings on screen, in the chosen order. */
function visibleListings() {
  const visible = listings.slice(0, Number(props.rows));
  if (!sort.key) return visible;

  const comparators = {
    address: (a, b) => a.address.localeCompare(b.address),
    isPublished: (a, b) => Number(b.isPublished) - Number(a.isPublished),
  };
  const compare = comparators[sort.key] ?? ((a, b) => a[sort.key] - b[sort.key]);
  const direction = sort.direction === 'ascending' ? 1 : -1;
  return visible.sort((a, b) => compare(a, b) * direction);
}

/* ---------- 3. Table markup ---------- */

/** Grid columns for the table, in the same order as the cells. */
function gridColumns() {
  const iconColumnWidths = ['0px', '52px', '100px'];
  return [
    '48px',
    'minmax(320px,1fr)',
    props.colDays && '140px',
    props.colLeads && '140px',
    props.colViews && '140px',
    props.colStatus && '136px',
    props.big ? '184px' : '164px',
    iconColumnWidths[iconCount()],
    '64px',
  ]
    .filter(Boolean)
    .join(' ');
}

function trendHTML(percent) {
  if (props.trend === 'none') return '';
  const isUp = props.trend === 'up';
  const amount = Math.abs(percent);
  return `<span class="trend ${isUp ? 'up' : 'down'}" aria-label="${isUp ? 'plus' : 'minus'} ${amount} percent">${isUp ? ICONS.up : ICONS.down}${isUp ? '+' : '−'}${amount}%</span>`;
}

function headerHTML(visible) {
  const selectedCount = visible.filter((listing) => listing.isSelected).length;
  const allSelected = selectedCount > 0 && selectedCount === visible.length;

  const sortableHTML = (key, label) => {
    const direction = sort.key === key ? sort.direction : 'none';
    return `<div class="sortable" role="columnheader" tabindex="0" data-sort="${key}" aria-sort="${direction}">${label}${ICONS.sort}</div>`;
  };

  return `
    <div class="tr th" role="row">
      <div role="columnheader" class="c-chk"><label class="cb" title="Select all"><input type="checkbox" id="all" aria-label="Select all listings" ${allSelected ? 'checked' : ''}><span>${ICONS.check}${ICONS.dash}</span></label></div>
      ${sortableHTML('address', `Properties (${visible.length})`)}
      ${props.colDays ? sortableHTML('days', 'Days live') : ''}
      ${props.colLeads ? sortableHTML('leads', 'Leads') : ''}
      ${props.colViews ? sortableHTML('views', 'Views') : ''}
      ${props.colStatus ? sortableHTML('isPublished', 'Published') : ''}
      <div role="columnheader" class="c-act">Actions</div>
    </div>`;
}

function propertyCellHTML(listing) {
  const isFirst = listing.id === 0;
  const address = isFirst && props.addr === 'long' ? listing.longAddress : listing.address;
  const pricePerSqm = props.sqm
    ? `<span class="lt">/</span><span class="lt">${listing.pricePerSqm}</span>`
    : '';
  const created = props.created ? ` · Created on ${listing.created}` : '';

  return `
    <div class="c-prop">
      <img class="thumb" src="${listing.photo}" alt="">
      <div class="p-text">
        <div class="p-addr">${address}</div>
        <div class="p-feat"><span>${listing.type}</span><span>·</span><span>${listing.price}</span>${pricePerSqm}</div>
        <div class="p-help">Ref ${listing.ref}${created}</div>
      </div>
    </div>`;
}

const publishedCellHTML = ({ id, address, isPublished }) =>
  `<div class="c-tog"><button class="tg" role="switch" aria-checked="${isPublished}" data-publish="${id}" aria-label="Published: ${address}"><i>${ICONS.checkDark}</i></button><span class="tg-l">${isPublished ? 'Active' : 'Inactive'}</span></div>`;

const iconButtonHTML = (icon, label) =>
  `<button class="ib" type="button" aria-label="${label}" title="${label}" data-na>${icon}</button>`;

const iconsCellHTML = () =>
  `<div class="c-icons"${iconCount() ? '' : ' style="padding:0"'}>${iconCount() >= 1 ? iconButtonHTML(ICONS.envelope, 'Email') : ''}${iconCount() >= 2 ? iconButtonHTML(ICONS.download, 'Download') : ''}</div>`;

/** Actions without an icon button in the row move into the menu. */
function menuHTML({ opensUpwards }) {
  const itemHTML = (icon, label) => `<button role="menuitem" data-na>${icon}${label}</button>`;
  return `
    <div class="menu${opensUpwards ? ' up' : ''}" role="menu">
      ${iconCount() < 1 ? itemHTML(ICONS.envelope, 'Email') : ''}
      ${iconCount() < 2 ? itemHTML(ICONS.download, 'Download') : ''}
      ${itemHTML(ICONS.pen, 'Edit')}
      <div class="sep"></div>
      ${itemHTML(ICONS.trash, 'Delete')}
    </div>`;
}

const updatingHTML = () =>
  `<div class="upd" style="border:0;background:none;padding:0"><span>Updating listing… Your changes will be visible shortly. No need to refresh.</span><span class="upd-bar"><span class="upd-track"><span class="upd-fill" id="updfill" style="width:${updateProgress}%"></span></span><span id="updpct">${updateProgress}%</span></span></div>`;

function rowHTML(listing, index, visible) {
  const { id, address, days, leads, views, isPublished, isSelected } = listing;
  // The row state from the controls applies to the first listing only.
  const rowState = id === 0 ? props.state : 'default';
  const looksSelected = isSelected || rowState === 'selected';
  const isMenuOpen = openMenuId === id;
  const isNearTableEnd = index >= visible.length - 2 && visible.length > 2;

  const classes = [
    'tr',
    looksSelected && 'is-sel',
    rowState === 'hover' && 'is-hover',
    rowState === 'updating' && 'is-upd',
    !isPublished && 'inactive',
  ].filter(Boolean);

  return `
    <div class="${classes.join(' ')}" role="row" data-id="${id}">
      <div class="c-chk"><label class="cb"><input type="checkbox" data-select="${id}" aria-label="Select ${address}" ${looksSelected ? 'checked' : ''}><span>${ICONS.check}</span></label></div>
      ${propertyCellHTML(listing)}
      ${props.colDays ? `<div>${days} ${days === 1 ? 'day' : 'days'}</div>` : ''}
      ${props.colLeads ? `<div class="c-num">${leads}${trendHTML(listing.leadsTrend)}</div>` : ''}
      ${props.colViews ? `<div class="c-num">${views.toLocaleString('de-DE')}${trendHTML(listing.viewsTrend)}</div>` : ''}
      ${props.colStatus ? publishedCellHTML(listing) : ''}
      <div><button class="btn-o" type="button" data-na>Select boost${ICONS.caret}</button></div>
      ${iconsCellHTML()}
      <div class="c-menu"><button class="ib" type="button" aria-label="More actions" aria-haspopup="menu" aria-expanded="${isMenuOpen}" data-menu="${id}">${ICONS.dots}</button>${isMenuOpen ? menuHTML({ opensUpwards: isNearTableEnd }) : ''}</div>
      ${rowState === 'updating' ? updatingHTML() : ''}
    </div>`;
}

function skeletonRowHTML() {
  const barHTML = (style) => `<div class="sk" style="${style}"></div>`;
  const cellHTML = (style) => `<div>${barHTML(style)}</div>`;
  return `
    <div class="tr" aria-hidden="true">
      <div class="c-chk">${barHTML('width:18px;height:18px')}</div>
      <div class="c-prop"><div class="sk img"></div><div class="sk-col">${barHTML('width:70%')}${barHTML('width:45%')}${barHTML('width:55%;height:10px')}</div></div>
      ${props.colDays ? cellHTML('width:56px') : ''}
      ${props.colLeads ? cellHTML('width:72px') : ''}
      ${props.colViews ? cellHTML('width:72px') : ''}
      ${props.colStatus ? cellHTML('width:44px;height:24px;border-radius:32px') : ''}
      ${cellHTML('width:126px;height:32px;border-radius:98px')}
      <div class="c-icons"></div>
      ${cellHTML('width:24px;height:24px;border-radius:50%')}
    </div>`;
}

/* ---------- 4. Rendering ---------- */

function render() {
  const visible = visibleListings();
  const activeCount = visible.filter((listing) => listing.isPublished).length;
  const selectedCount = visible.filter((listing) => listing.isSelected).length;
  const rows = isLoading() ? visible.map(skeletonRowHTML) : visible.map(rowHTML);

  component.classList.toggle('zebra', props.zebra);
  component.classList.toggle('big', props.big);
  component.classList.toggle('sq', props.square);
  component.style.setProperty('--cols', gridColumns());
  component.innerHTML = `
    <div class="cmp-meta"><span>Displaying <b>${visible.length}/${visible.length}</b> listings</span><span><b>Active listings: ${activeCount}</b></span></div>
    <div class="tbl" role="table" aria-label="Listings" aria-busy="${isLoading()}">
      ${headerHTML(visible)}
      <div class="tb" role="rowgroup">${rows.join('')}</div>
    </div>`;
  component.querySelectorAll('.tb .tr > div:not(.upd)').forEach((cell) => cell.setAttribute('role', 'cell'));

  $('#all').indeterminate = selectedCount > 0 && selectedCount < visible.length;
  $('#selcount').textContent = `${selectedCount} ${selectedCount === 1 ? 'listing' : 'listings'} selected`;
  $('#selbar').classList.toggle('on', selectedCount > 0 && !isLoading());

  renderControls();
  startUpdating();
  alignImages();
}

/**
 * Images are centred beside one to three lines of text and aligned to the top from four lines on.
 * Measured, so it also holds when a narrow screen wraps the address.
 */
function alignImages() {
  component.querySelectorAll('.tb .c-prop').forEach((cell) => {
    const text = cell.querySelector('.p-text');
    const image = cell.querySelector('.thumb');
    if (!text || !image) return;
    cell.classList.toggle('top', text.offsetHeight > image.offsetHeight + 1);
  });
}

function renderControls() {
  $$('.seg').forEach((group) => {
    group.querySelectorAll('button').forEach((button) => {
      const isPressed = String(props[group.dataset.k]) === button.dataset.v;
      button.setAttribute('aria-pressed', String(isPressed));
    });
  });
  $$('.panel input[data-k]').forEach((checkbox) => {
    checkbox.checked = props[checkbox.dataset.k];
  });
  // The reason why an option was rejected shows while that option is on.
  $$('[data-why]').forEach((reason) => reason.classList.toggle('on', props[reason.dataset.why]));

  const changedProps = Object.keys(DEFAULT_PROPS)
    .filter((key) => props[key] !== DEFAULT_PROPS[key])
    .map((key) => `${key}=${props[key]}`);
  $('#propsline').textContent = changedProps.join(' · ') || 'Default props';
}

/* ---------- 5. Updating state ---------- */

const FIRST_PROGRESS = 5;
let updateProgress = FIRST_PROGRESS;
let updateTimer = null;

function setUpdateProgress(percent) {
  updateProgress = percent;
  const fill = $('#updfill');
  if (!fill) return;
  fill.style.width = `${percent}%`;
  $('#updpct').textContent = `${percent}%`;
}

function startUpdating() {
  clearInterval(updateTimer);
  if (props.state !== 'updating' || isLoading()) return;

  if (prefersReducedMotion()) {
    setUpdateProgress(50);
    return;
  }
  updateTimer = setInterval(() => {
    setUpdateProgress(updateProgress >= 100 ? FIRST_PROGRESS : updateProgress + 5);
  }, 400);
}

/* ---------- 6. Controls beside the table ---------- */

let toastTimer;

function showToast(text) {
  const toast = $('#toast');
  toast.textContent = text;
  toast.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('on'), 1800);
}

const showOutOfScopeToast = () => showToast('Not part of this playground');

/** Reads links such as "addr:long,sqm:1", where 1 and 0 stand for on and off. */
function applyPreset(preset) {
  preset.split(',').forEach((pair) => {
    const [key, value] = pair.split(':');
    const isSwitch = typeof DEFAULT_PROPS[key] === 'boolean';
    props[key] = isSwitch ? value === '1' : value;
  });
}

function initControls() {
  $$('.seg').forEach((group) => {
    group.addEventListener('click', ({ target }) => {
      const button = target.closest('button');
      if (!button) return;

      const key = group.dataset.k;
      props[key] = button.dataset.v;
      if (key === 'state') {
        updateProgress = FIRST_PROGRESS;
        listings[0].isSelected = props.state === 'selected';
      }
      render();
    });
  });

  $$('.panel input[data-k]').forEach((checkbox) => {
    checkbox.addEventListener('change', () => {
      props[checkbox.dataset.k] = checkbox.checked;
      render();
    });
  });

  $$('[data-set]').forEach((button) => {
    button.addEventListener('click', () => {
      applyPreset(button.dataset.set);
      render();
      $('.panel').scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  });

  $('#reset').addEventListener('click', () => {
    props = { ...DEFAULT_PROPS };
    listings = createListings();
    sort = { ...DEFAULT_SORT };
    openMenuId = null;
    render();
  });
}

/* ---------- 7. Interactions inside the table ---------- */

function closeMenu() {
  openMenuId = null;
  render();
}

function toggleSort(key) {
  const firstDirection = key === 'address' ? 'ascending' : 'descending';
  const oppositeDirection = sort.direction === 'descending' ? 'ascending' : 'descending';
  sort = { key, direction: sort.key === key ? oppositeDirection : firstDirection };
  render();
}

function togglePublished(id) {
  const listing = listings[id];
  listing.isPublished = !listing.isPublished;
  render();
  showToast(listing.isPublished ? 'Listing published' : 'Listing deactivated');
}

function toggleMenu(id) {
  openMenuId = openMenuId === id ? null : id;
  render();
  component.querySelector('.menu button')?.focus();
}

function selectListing(id, isSelected) {
  listings[id].isSelected = isSelected;
  // The first row also has a state in the controls. Keep the two in line.
  if (id === 0) {
    if (!isSelected && props.state === 'selected') props.state = 'default';
    if (isSelected && props.state === 'default') props.state = 'selected';
  }
  render();
}

function setSelectionOf(targets, isSelected) {
  targets.forEach((listing) => {
    listing.isSelected = isSelected;
  });
  if (!isSelected && props.state === 'selected') props.state = 'default';
  render();
}

function initTable() {
  component.addEventListener('change', ({ target }) => {
    if (target.id === 'all') setSelectionOf(visibleListings(), target.checked);
    else if (target.dataset.select) selectListing(Number(target.dataset.select), target.checked);
  });

  component.addEventListener('click', ({ target }) => {
    const header = target.closest('[data-sort]');
    const publishSwitch = target.closest('[data-publish]');
    const menuButton = target.closest('[data-menu]');

    if (header) {
      toggleSort(header.dataset.sort);
    } else if (publishSwitch) {
      togglePublished(Number(publishSwitch.dataset.publish));
    } else if (menuButton) {
      toggleMenu(Number(menuButton.dataset.menu));
    } else if (target.closest('[data-na]')) {
      closeMenu();
      showOutOfScopeToast();
    }
  });

  component.addEventListener('keydown', (event) => {
    const header = event.target.closest('[data-sort]');
    if (!header || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    toggleSort(header.dataset.sort);
    // Rendering replaces the header, so the focus has to move to the new one.
    component.querySelector(`[data-sort="${header.dataset.sort}"]`)?.focus();
  });

  document.addEventListener('click', ({ target }) => {
    if (openMenuId !== null && !target.closest('.c-menu')) closeMenu();
  });
  document.addEventListener('keydown', ({ key }) => {
    if (key !== 'Escape' || openMenuId === null) return;
    const id = openMenuId;
    closeMenu();
    component.querySelector(`[data-menu="${id}"]`)?.focus();
  });

  $('#selclear').addEventListener('click', () => setSelectionOf(listings, false));
  $('#selbar').addEventListener('click', ({ target }) => {
    if (target.closest('[data-na]')) showOutOfScopeToast();
  });

  new ResizeObserver(alignImages).observe(component);
}

/* ---------- Start ---------- */

initControls();
initTable();
render();
