/*
 * Table component documentation: readers build a table from cell types and see its configuration.
 * All content is neutral sample data.
 *
 *   1. Icons
 *   2. Cell types and sample content
 *   3. Playground state
 *   4. Cell markup
 *   5. Table markup
 *   6. Rendering
 *   7. Controls below the preview
 *   8. Interactions inside the table
 *   9. Cell type gallery
 *  10. Row states
 *  11. Side navigation
 */

const $ = (selector) => document.querySelector(selector);

/* ---------- 1. Icons ---------- */

const lineIcon = (path) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const ICONS = {
  check:
    '<svg class="ck" viewBox="0 0 12 12" aria-hidden="true"><path d="M10.02 3.18a.6.6 0 0 1 0 .85l-4.8 4.8a.6.6 0 0 1-.85 0l-2.4-2.4a.6.6 0 1 1 .85-.85l1.96 1.97 4.39-4.37a.6.6 0 0 1 .85 0Z" fill="#fff"/></svg>',
  dash: '<svg class="dash" viewBox="0 0 12 12" aria-hidden="true"><rect x="2.5" y="5.4" width="7" height="1.2" rx=".6" fill="#fff"/></svg>',
  caret:
    '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 10l5 5 5-5Z" fill="currentColor"/></svg>',
  dots: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="6" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="18" r="1.4" fill="currentColor"/></svg>',
  up: lineIcon('M6 14 14 6M8 6h6v6'),
  down: lineIcon('M6 6l8 8M14 8v6H8'),
  image: lineIcon('M4 6h16v12H4zM4 15l4.5-4 4 3.5 3-2.5L20 15M15.5 9.5h.01'),
  star: lineIcon('M12 4.5l2.3 4.7 5.2.7-3.8 3.6.9 5.1L12 16.2l-4.6 2.4.9-5.1-3.8-3.6 5.2-.7z'),
  edit: lineIcon('M15.5 5.5l3 3L9 18l-4 1 1-4z'),
  share: lineIcon('M12 4v11M7.5 8.5 12 4l4.5 4.5M5 14v5h14v-5'),
  remove: lineIcon('M6 6l12 12M18 6 6 18'),
  plus: lineIcon('M12 5v14M5 12h14'),
  grid: lineIcon('M4 5h16v14H4zM4 10h16M4 15h16M10 5v14'),
};

const sortIcon = (style = '') =>
  `<svg class="sort-ic"${style && ` style="${style}"`} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/* ---------- 2. Cell types and sample content ---------- */

const FLEXIBLE = 'minmax(max-content,1fr)';

const CELL_TYPES = {
  text: { name: 'Text', defaultLabel: 'Text', width: FLEXIBLE },
  text2: { name: 'Text + subtext', defaultLabel: 'Text', width: FLEXIBLE },
  media: { name: 'Media + text', defaultLabel: 'Item', width: 'minmax(max-content,1.4fr)', isSortable: true },
  number: { name: 'Number', defaultLabel: 'Number', width: FLEXIBLE, isSortable: true },
  trend: { name: 'Number + trend', defaultLabel: 'Number', width: FLEXIBLE, isSortable: true },
  chip: { name: 'Chip', defaultLabel: 'Status', width: FLEXIBLE, isSortable: true },
  toggle: { name: 'Switch', defaultLabel: 'Switch', width: FLEXIBLE, isSortable: true },
  checkbox: { name: 'Checkbox', defaultLabel: 'Done', width: FLEXIBLE },
  button: { name: 'Button', defaultLabel: 'Action', width: 'max-content' },
  link: { name: 'Text button', defaultLabel: 'Link', width: 'max-content' },
  icons: { name: 'Icon buttons', defaultLabel: '', width: 'max-content' },
};

const CHIPS = [
  { variant: 'success', label: 'Success' },
  { variant: 'warning', label: 'Warning' },
  { variant: 'neutral', label: 'Neutral' },
  { variant: 'error', label: 'Error' },
];

const ITEM_NAMES = [
  'Item one',
  'Item two',
  'Item three',
  'Item four',
  'Item five',
  'Item six',
  'Item seven',
  'Item eight',
];

const MAX_COLUMNS = 7;

/* ---------- 3. Playground state ---------- */

const DEFAULT_COLUMNS = [
  { type: 'media', label: 'Item' },
  { type: 'text', label: 'Text' },
  { type: 'trend', label: 'Number' },
  { type: 'chip', label: 'Status' },
  { type: 'button', label: 'Action' },
];

// The keys match the data-prop and data-switch attributes of the controls in the HTML.
const DEFAULT_PROPS = {
  selectable: true,
  menu: true,
  sortable: true,
  density: 'comfortable',
  rows: '5',
  load: 'ready',
  state: 'default',
  media: 'image',
  trend: 'up',
  long: false,
  zebra: false,
  big: false,
};

let nextColumnId = 1;
const createColumn = ({ type, label }) => ({ id: nextColumnId++, type, label });

const createRows = () =>
  ITEM_NAMES.map((_, index) => ({ index, isSelected: false, isOn: index % 3 !== 2, checkedCells: {} }));

const createState = () => ({
  ...DEFAULT_PROPS,
  columns: DEFAULT_COLUMNS.map(createColumn),
  data: createRows(),
  sort: { columnId: null, direction: 'descending' },
  openMenu: null,
});

let state = createState();

const findColumn = (id) => state.columns.find((column) => column.id === id);

/* ---------- 4. Cell markup ---------- */

// Values depend only on the row and the column, so they stay the same on every render.
function cellValue(column, row) {
  switch (column.type) {
    case 'number':
    case 'trend':
      return 100 + ((row.index * 271 + column.id * 113) % 1900);
    case 'media':
      return ITEM_NAMES[row.index];
    case 'chip':
      return (row.index + column.id) % CHIPS.length;
    case 'toggle':
      return row.isOn;
    default:
      return 0;
  }
}

function trendValue(column, row) {
  const value = 3 + ((row.index * 17 + column.id * 7) % 38);
  return state.trend === 'down' ? -value : value;
}

const formatNumber = (value) => value.toLocaleString('de-DE');

const textStack = (primary, ...secondary) =>
  `<div class="t2"><span class="p">${primary}</span>${secondary.map((line) => `<span class="s">${line}</span>`).join('')}</div>`;

const trendHTML = (isUp, percent) =>
  `<span class="trend ${isUp ? 'up' : 'down'}">${isUp ? ICONS.up : ICONS.down}${isUp ? '+' : '−'}${percent}%</span>`;

const chipHTML = ({ variant, label }) => `<span class="chip ${variant}"><i></i>${label}</span>`;

const initials = (name) =>
  name
    .split(' ')
    .map((word) => word[0].toUpperCase())
    .join('');

const MEDIA = {
  image: () => `<span class="media image">${ICONS.image}</span>`,
  square: () => `<span class="media square">${ICONS.image}</span>`,
  avatar: (name) => `<span class="media avatar">${initials(name)}</span>`,
  icon: () => `<span class="media icon">${ICONS.star}</span>`,
};

const checkboxHTML = (attributes, marks = ICONS.check) =>
  `<label class="cb"><input type="checkbox" ${attributes}><span>${marks}</span></label>`;

const CELL_CONTENT = {
  text: (column, row, isLong) =>
    isLong ? 'Longer cell text that wraps onto a second line when the column is narrow' : 'Cell text',

  text2: (column, row, isLong) =>
    textStack(isLong ? 'Longer primary text that wraps onto more lines' : 'Primary text', 'Secondary text'),

  media: (column, row, isLong) => {
    const name = cellValue(column, row);
    const title = isLong ? `${name} with a much longer title that needs several lines to fit` : name;
    return MEDIA[state.media](name) + textStack(title, 'Secondary text', 'Helper text');
  },

  number: (column, row) => formatNumber(cellValue(column, row)),

  trend: (column, row) => {
    const trend = trendValue(column, row);
    return formatNumber(cellValue(column, row)) + trendHTML(trend >= 0, Math.abs(trend));
  },

  chip: (column, row) => chipHTML(CHIPS[cellValue(column, row)]),

  checkbox: (column, row) => {
    const isChecked = row.checkedCells[column.id] ?? (row.index + column.id) % 3 === 0;
    return checkboxHTML(
      `data-cell-check="${column.id}" data-row="${row.index}" aria-label="${column.label || 'Checkbox'}, row ${row.index + 1}" ${isChecked ? 'checked' : ''}`,
    );
  },

  toggle: (column, row) =>
    `<button class="tg" role="switch" aria-checked="${row.isOn}" data-toggle="${row.index}" aria-label="${column.label}, row ${row.index + 1}"><i></i></button><span>${row.isOn ? 'On' : 'Off'}</span>`,

  button: (column) =>
    `<button class="btn-o" type="button" data-example>${column.label || 'Button'}${ICONS.caret}</button>`,

  link: (column) => `<button class="btn-t" type="button" data-example>${column.label || 'Link'}</button>`,

  icons: (column, row) =>
    `<button class="ib" type="button" aria-label="Edit row ${row.index + 1}" data-example>${ICONS.edit}</button><button class="ib" type="button" aria-label="Share row ${row.index + 1}" data-example>${ICONS.share}</button>`,
};

const CELL_CLASSES = { media: 'mcell', number: 'num', trend: 'num' };

function cellHTML(column, row) {
  const isLong = state.long && row.index === 0;
  const className = CELL_CLASSES[column.type];
  const content = CELL_CONTENT[column.type](column, row, isLong);
  return `<div role="cell"${className ? ` class="${className}"` : ''}>${content}</div>`;
}

/* ---------- 5. Table markup ---------- */

const isSortable = (column) => state.sortable && Boolean(CELL_TYPES[column.type].isSortable);

function columnTemplate() {
  const widths = state.columns.map((column) => CELL_TYPES[column.type].width);
  if (state.selectable) widths.unshift('48px');
  if (state.menu) widths.push('64px');
  return widths.join(' ');
}

function compareValues(a, b) {
  if (typeof a === 'string') return a.localeCompare(b);
  if (typeof a === 'boolean') return a === b ? 0 : a ? -1 : 1;
  return a - b;
}

function visibleRows() {
  const rows = state.data.slice(0, Number(state.rows));
  const column = findColumn(state.sort.columnId);
  if (!column) return rows;

  const factor = state.sort.direction === 'ascending' ? 1 : -1;
  return rows.sort((a, b) => compareValues(cellValue(column, a), cellValue(column, b)) * factor);
}

function headerCellHTML(column) {
  if (!isSortable(column)) return `<div role="columnheader">${column.label}</div>`;
  const direction = state.sort.columnId === column.id ? state.sort.direction : 'none';
  return `<div class="sortable" role="columnheader" tabindex="0" data-sort="${column.id}" aria-sort="${direction}">${column.label}${sortIcon()}</div>`;
}

function headerHTML(rows) {
  const areAllSelected = rows.length > 0 && rows.every((row) => row.isSelected);
  const selectAll = checkboxHTML(
    `id="all" aria-label="Select all rows" ${state.load === 'ready' ? '' : 'disabled'} ${areAllSelected ? 'checked' : ''}`,
    ICONS.check + ICONS.dash,
  );
  return `<div class="tr th" role="row">
    ${state.selectable ? `<div class="c-chk" role="columnheader">${selectAll}</div>` : ''}
    ${state.columns.map(headerCellHTML).join('')}
    ${state.menu ? '<div role="columnheader"><span class="visually-hidden">More actions</span></div>' : ''}
  </div>`;
}

function menuCellHTML(row, { isDisabled, opensUpwards }) {
  const isOpen = state.openMenu === row.index;
  const menu = `<div class="menu${opensUpwards ? ' up' : ''}" role="menu">
    <button role="menuitem" data-example>Edit</button>
    <button role="menuitem" data-example>Duplicate</button>
    <div class="sep"></div>
    <button role="menuitem" data-example>Delete</button>
  </div>`;
  return `<div class="c-menu" role="cell">
    <button class="ib" type="button" aria-label="More actions, row ${row.index + 1}" aria-haspopup="menu" aria-expanded="${isOpen}" data-menu="${row.index}" ${isDisabled ? 'disabled' : ''}>${ICONS.dots}</button>
    ${isOpen ? menu : ''}
  </div>`;
}

const ROW_STATE_CLASSES = {
  hover: 'is-hover',
  selected: 'is-sel',
  disabled: 'is-dis',
  updating: 'is-upd',
};

const UPDATING_MESSAGE = `<div class="upd">
  <span>Updating… Your changes will be visible shortly.</span>
  <span class="upd-track"><span class="upd-fill"></span></span>
</div>`;

function rowHTML(row, { rowState, opensUpwards = false }) {
  const isSelected = row.isSelected || rowState === 'selected';
  const isDisabled = rowState === 'disabled';
  const classes = new Set(['tr', 'row', ROW_STATE_CLASSES[rowState], isSelected && 'is-sel'].filter(Boolean));
  const checkbox = checkboxHTML(
    `data-select="${row.index}" aria-label="Select row ${row.index + 1}" ${isSelected ? 'checked' : ''} ${isDisabled ? 'disabled' : ''}`,
  );
  return `<div class="${[...classes].join(' ')}" role="row">
    ${state.selectable ? `<div class="c-chk" role="cell">${checkbox}</div>` : ''}
    ${state.columns.map((column) => cellHTML(column, row)).join('')}
    ${state.menu ? menuCellHTML(row, { isDisabled, opensUpwards }) : ''}
    ${rowState === 'updating' ? UPDATING_MESSAGE : ''}
  </div>`;
}

const skeleton = (style) => `<div class="sk" style="${style}"></div>`;

const SKELETON_STYLES = {
  text: 'width:72px',
  text2: 'width:96px',
  number: 'width:48px',
  trend: 'width:80px',
  chip: 'width:64px;height:24px;border-radius:99px',
  toggle: 'width:44px;height:24px;border-radius:32px',
  checkbox: 'width:18px;height:18px',
  button: 'width:88px;height:32px;border-radius:99px',
  link: 'width:48px',
  icons: 'width:64px;height:22px',
};

const MEDIA_SKELETON_STYLES = {
  image: 'width:calc(var(--img)*4/3);height:var(--img);border-radius:8px',
  square: 'width:var(--img);height:var(--img);border-radius:8px',
  avatar: 'width:var(--av);height:var(--av);border-radius:50%',
  icon: 'width:var(--av);height:var(--av);border-radius:10px',
};

function skeletonCellHTML(column) {
  if (column.type !== 'media') return `<div>${skeleton(SKELETON_STYLES[column.type])}</div>`;
  return `<div class="mcell">
    ${skeleton(`flex:none;${MEDIA_SKELETON_STYLES[state.media]}`)}
    <div class="sk-lines">${skeleton('width:110px')}${skeleton('width:80px;height:10px')}</div>
  </div>`;
}

function skeletonHTML(rowCount) {
  const row = `<div class="tr" aria-hidden="true">
    ${state.selectable ? `<div class="c-chk">${skeleton('width:18px;height:18px')}</div>` : ''}
    ${state.columns.map(skeletonCellHTML).join('')}
    ${state.menu ? `<div>${skeleton('width:20px;height:20px;border-radius:50%;margin-left:auto')}</div>` : ''}
  </div>`;
  return row.repeat(rowCount);
}

const EMPTY_STATE = `<div class="tr">
  <div class="empty" role="cell">
    <span class="media icon">${ICONS.grid}</span>
    <b>Nothing here yet</b>
    <p>Items appear here once they are added.</p>
    <button class="btn-o" type="button" data-example>${ICONS.plus}Add item</button>
  </div>
</div>`;

function bodyHTML(rows) {
  if (state.load === 'loading') return skeletonHTML(Number(state.rows));
  if (state.load === 'empty') return EMPTY_STATE;
  return rows
    .map((row, position) =>
      rowHTML(row, {
        rowState: row.index === 0 ? state.state : 'default',
        // The last two rows open their menu upwards, so it is not cut off.
        opensUpwards: position >= rows.length - 2 && rows.length > 2,
      }),
    )
    .join('');
}

/* ---------- 6. Rendering ---------- */

const preview = $('#cmp');

function render() {
  const rows = visibleRows();
  const modifiers = [state.density === 'compact' && 'compact', state.zebra && 'zebra', state.big && 'big'];
  preview.className = ['cmp', ...modifiers].filter(Boolean).join(' ');
  preview.innerHTML = `<div class="tbl" role="table" aria-label="Example table" aria-busy="${state.load === 'loading'}" style="--cols:${columnTemplate()}">${headerHTML(rows)}${bodyHTML(rows)}</div>`;

  const selectAll = $('#all');
  if (selectAll) {
    const selectedCount = rows.filter((row) => row.isSelected).length;
    selectAll.indeterminate = state.load === 'ready' && selectedCount > 0 && selectedCount < rows.length;
  }

  alignMedia();
  renderControls();
  renderColumnBuilder();
  renderConfiguration();
}

// Media is centred next to one to three lines of text and top-aligned from four lines on.
function alignMedia() {
  preview.querySelectorAll('.mcell').forEach((cell) => {
    const lines = [...cell.querySelectorAll('.t2 > *')].reduce(
      (total, line) => total + Math.round(line.offsetHeight / parseFloat(getComputedStyle(line).lineHeight)),
      0,
    );
    cell.classList.toggle('c-top', lines >= 4);
  });
}

function renderControls() {
  document.querySelectorAll('[data-prop]').forEach((group) => {
    group.querySelectorAll('button').forEach((button) => {
      button.setAttribute('aria-pressed', String(state[group.dataset.prop] === button.dataset.value));
    });
  });
  document.querySelectorAll('[data-switch]').forEach((button) => {
    button.setAttribute('aria-checked', String(state[button.dataset.switch]));
  });
  document.querySelectorAll('[data-reason]').forEach((reason) => {
    reason.classList.toggle('on', state[reason.dataset.reason]);
  });
}

const escapeHTML = (text) => text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

function columnControlHTML(column, index) {
  const options = Object.entries(CELL_TYPES).map(
    ([type, { name }]) =>
      `<option value="${type}"${type === column.type ? ' selected' : ''}>${name}</option>`,
  );
  const position = index + 1;
  return `<div class="colrow" data-id="${column.id}">
    <span class="n">${position}</span>
    <select aria-label="Cell type, column ${position}" data-field="type">${options.join('')}</select>
    <input aria-label="Header label, column ${position}" data-field="label" value="${column.label}" placeholder="No header">
    <button class="rm" type="button" aria-label="Remove column ${position}" ${state.columns.length < 2 ? 'disabled' : ''}>${ICONS.remove}</button>
  </div>`;
}

function renderColumnBuilder() {
  const builder = $('#colbuilder');
  // While someone types a label, the list stays as it is, so the field keeps its focus.
  const isTyping = builder.contains(document.activeElement) && document.activeElement.tagName === 'INPUT';
  if (!isTyping) builder.innerHTML = state.columns.map(columnControlHTML).join('');

  const isFull = state.columns.length >= MAX_COLUMNS;
  const addButton = $('#addcol');
  addButton.disabled = isFull;
  addButton.innerHTML = `${ICONS.plus}Add column${isFull ? ` (max ${MAX_COLUMNS})` : ''}`;
}

function renderConfiguration() {
  const tag = (name) => `<span class="tg-n">${name}</span>`;
  const flag = (name) => ` <span class="at">${name}</span>`;
  const attribute = (name, value) => `${flag(name)}=<span class="st">"${value}"</span>`;

  const tableAttributes = [
    attribute('density', state.density),
    state.selectable && flag('selectable'),
    state.menu && flag('actionMenu'),
    state.load !== 'ready' && attribute('state', state.load),
  ];
  const columnLines = state.columns.map((column) => {
    const attributes = [
      attribute('cell', column.type),
      column.label && attribute('header', column.label),
      column.type === 'media' && attribute('media', state.media),
      isSortable(column) && flag('sortable'),
    ];
    return `  &lt;${tag('Column')}${attributes.filter(Boolean).join('')} /&gt;`;
  });

  const lines = [
    `&lt;${tag('Table')}${tableAttributes.filter(Boolean).join('')}&gt;`,
    ...columnLines,
    `&lt;/${tag('Table')}&gt;`,
  ];
  $('#code').innerHTML = `<button type="button" id="copy">Copy</button>${lines.join('\n')}`;
}

let toastTimer;

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('on'), 1600);
}

/* ---------- 7. Controls below the preview ---------- */

function clearSortFor(columnId) {
  if (state.sort.columnId === columnId) state.sort.columnId = null;
}

function changeColumnType(column, type) {
  const hasDefaultLabel = !column.label || column.label === CELL_TYPES[column.type].defaultLabel;
  column.type = type;
  if (hasDefaultLabel) column.label = CELL_TYPES[type].defaultLabel;
  clearSortFor(column.id);
}

function addColumn() {
  if (state.columns.length >= MAX_COLUMNS) return;
  const suggestions = ['checkbox', 'number', 'text2', 'toggle', 'link', 'icons', 'text', 'chip'];
  const usedTypes = state.columns.map((column) => column.type);
  const type = suggestions.find((suggestion) => !usedTypes.includes(suggestion)) ?? 'text';

  // Actions stay on the right, so a new column goes in front of a closing action column.
  const endsWithAction = ['button', 'icons', 'link'].includes(usedTypes.at(-1));
  const position = state.columns.length - (endsWithAction ? 1 : 0);
  state.columns.splice(position, 0, createColumn({ type, label: CELL_TYPES[type].defaultLabel }));
  render();
}

function removeColumn(id) {
  if (state.columns.length < 2) return;
  state.columns = state.columns.filter((column) => column.id !== id);
  clearSortFor(id);
  render();
}

async function copyConfiguration() {
  const text = $('#code').innerText.replace(/^Copy/, '').trim();
  try {
    await navigator.clipboard.writeText(text);
    showToast('Configuration copied');
  } catch {
    // The browser can refuse access to the clipboard. The text can still be selected by hand.
  }
}

function initPropControls() {
  document.querySelectorAll('[data-prop]').forEach((group) => {
    group.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const { prop } = group.dataset;
      state[prop] = button.dataset.value;
      if (prop === 'state') state.data[0].isSelected = state.state === 'selected';
      render();
    });
  });

  document.querySelectorAll('[data-switch]').forEach((button) => {
    button.addEventListener('click', () => {
      const prop = button.dataset.switch;
      state[prop] = !state[prop];
      if (!state.sortable) state.sort.columnId = null;
      render();
    });
  });
}

function initColumnBuilder() {
  const builder = $('#colbuilder');
  const columnOf = (element) => findColumn(Number(element.closest('.colrow').dataset.id));

  builder.addEventListener('change', (event) => {
    if (event.target.dataset.field === 'type') changeColumnType(columnOf(event.target), event.target.value);
    render();
  });
  builder.addEventListener('input', (event) => {
    if (event.target.dataset.field !== 'label') return;
    columnOf(event.target).label = escapeHTML(event.target.value);
    render();
  });
  builder.addEventListener('click', (event) => {
    const removeButton = event.target.closest('.rm');
    if (removeButton) removeColumn(columnOf(removeButton).id);
  });

  $('#addcol').addEventListener('click', addColumn);
  $('#reset').addEventListener('click', () => {
    state = createState();
    render();
  });
  $('#code').addEventListener('click', (event) => {
    if (event.target.id === 'copy') copyConfiguration();
  });
}

/* ---------- 8. Interactions inside the table ---------- */

function selectAllRows(isSelected) {
  visibleRows().forEach((row) => {
    row.isSelected = isSelected;
  });
  if (!isSelected && state.state === 'selected') state.state = 'default';
  render();
}

function selectRow(row, isSelected) {
  row.isSelected = isSelected;
  // The first row also has a "First row" control, which has to show the same state.
  if (row.index === 0) {
    if (!isSelected && state.state === 'selected') state.state = 'default';
    if (isSelected && state.state === 'default') state.state = 'selected';
  }
  render();
}

function sortBy(columnId) {
  const { sort } = state;
  if (sort.columnId === columnId) {
    sort.direction = sort.direction === 'descending' ? 'ascending' : 'descending';
  } else {
    state.sort = {
      columnId,
      direction: findColumn(columnId).type === 'media' ? 'ascending' : 'descending',
    };
  }
  render();
  preview.querySelector(`[data-sort="${columnId}"]`).focus();
}

function toggleMenu(rowIndex) {
  state.openMenu = state.openMenu === rowIndex ? null : rowIndex;
  render();
  preview.querySelector('.menu button')?.focus();
}

function closeMenu() {
  state.openMenu = null;
  render();
}

function handleTableClick(event) {
  const header = event.target.closest('[data-sort]');
  if (header) return sortBy(Number(header.dataset.sort));

  const toggle = event.target.closest('[data-toggle]');
  if (toggle) {
    const row = state.data[Number(toggle.dataset.toggle)];
    row.isOn = !row.isOn;
    return render();
  }

  const menuButton = event.target.closest('[data-menu]');
  if (menuButton) return toggleMenu(Number(menuButton.dataset.menu));

  if (event.target.closest('[data-example]')) {
    closeMenu();
    showToast('Example only');
  }
}

function handleTableChange({ target }) {
  if (target.id === 'all') {
    selectAllRows(target.checked);
  } else if (target.dataset.select) {
    selectRow(state.data[Number(target.dataset.select)], target.checked);
  } else if (target.dataset.cellCheck) {
    state.data[Number(target.dataset.row)].checkedCells[target.dataset.cellCheck] = target.checked;
  }
}

function initTable() {
  preview.addEventListener('click', handleTableClick);
  preview.addEventListener('change', handleTableChange);
  preview.addEventListener('keydown', (event) => {
    const header = event.target.closest('[data-sort]');
    if (!header || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    header.click();
  });

  document.addEventListener('click', (event) => {
    if (state.openMenu !== null && !event.target.closest('.c-menu')) closeMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || state.openMenu === null) return;
    const rowIndex = state.openMenu;
    closeMenu();
    preview.querySelector(`[data-menu="${rowIndex}"]`)?.focus();
  });

  new ResizeObserver(alignMedia).observe(preview);
}

/* ---------- 9. Cell type gallery ---------- */

const mediaExample = (type, content, title) =>
  `<span class="media ${type}">${content}</span>${textStack(title, 'Secondary')}`;

const iconButtonExample = (icon) => `<span class="ib">${icon}</span>`;

const checkboxExample = (modifier, marks = ICONS.check) =>
  `<span class="cb ${modifier}"><span>${marks}</span></span>`;

// Examples are [label, markup] pairs, specs are [property, value] pairs.
const GALLERY = [
  {
    title: 'Text',
    code: 'text',
    use: 'Short values: names, dates, categories.',
    examples: [
      ['One line', 'Cell text'],
      ['Wrapping', '<span class="narrow">Longer cell text that wraps onto two lines</span>'],
    ],
    specs: [
      ['Type', '14/20 regular'],
      ['Align', 'Left'],
      ['Width', 'Fits content, grows with the table'],
    ],
  },
  {
    title: 'Text with subtext',
    code: 'text2',
    use: 'A value with a supporting detail underneath.',
    examples: [['Default', textStack('Primary text', 'Secondary text')]],
    specs: [
      ['Primary', '14/20 semibold'],
      ['Secondary', '12/16 regular, muted'],
      ['Gap', '2px'],
    ],
  },
  {
    title: 'Media with text',
    code: 'media',
    use: 'Identifies the item. Usually the first column.',
    examples: [
      ['Image 4:3', mediaExample('image', ICONS.image, 'Title')],
      ['Image 1:1', mediaExample('square', ICONS.image, 'Title')],
      ['Avatar 1:1', mediaExample('avatar', 'AB', 'Name')],
      ['Icon 1:1', mediaExample('icon', ICONS.star, 'Title')],
    ],
    specs: [
      ['Image 4:3', '96 × 72, radius 8, for photographs'],
      ['Image 1:1', '72 × 72, radius 8, for product shots and logos'],
      ['Avatar, icon', '40 × 40'],
      ['Gap', '16px between media and text'],
      ['Align', 'Centred up to 3 lines, top from 4'],
    ],
  },
  {
    title: 'Number',
    code: 'number',
    use: 'Counts, amounts, measurements.',
    examples: [
      ['Default', '1.234'],
      ['Large', '128.900'],
    ],
    specs: [
      ['Type', '14/20, tabular figures'],
      ['Align', 'Left, matching the header'],
    ],
  },
  {
    title: 'Number with trend',
    code: 'trend',
    use: 'A value and its change over a period.',
    examples: [
      ['Up', `1.234 ${trendHTML(true, 12)}`],
      ['Down', `1.234 ${trendHTML(false, 8)}`],
    ],
    specs: [
      ['Trend', '12/16 medium, arrow 14px'],
      ['Gap', '8px'],
      ['Colour', 'Never alone: arrow and sign carry it too'],
    ],
  },
  {
    title: 'Chip',
    code: 'chip',
    use: 'A status people read but do not change here.',
    examples: CHIPS.map((chip) => [chip.label, chipHTML(chip)]),
    specs: [
      ['Size', '24px high, 12/16 semibold'],
      ['Shape', 'Pill, dot plus label'],
    ],
  },
  {
    title: 'Switch',
    code: 'toggle',
    use: 'A state people change directly in the row.',
    examples: [
      ['On', '<span class="tg on" aria-hidden="true"><i></i></span>On'],
      ['Off', '<span class="tg" aria-hidden="true"><i></i></span>Off'],
    ],
    specs: [
      ['Size', '44 × 24'],
      ['Label', 'Next to the switch, states the result'],
    ],
  },
  {
    title: 'Button',
    code: 'button',
    use: 'The one primary action of the row.',
    examples: [
      ['Outline', `<span class="btn-o">Button${ICONS.caret}</span>`],
      ['Text button', '<span class="btn-t">Link</span>'],
    ],
    specs: [
      ['Height', '32px, pill'],
      ['Rule', 'One primary action per row'],
    ],
  },
  {
    title: 'Icon buttons',
    code: 'icons',
    use: 'Up to two frequent secondary actions.',
    examples: [
      ['One', iconButtonExample(ICONS.edit)],
      ['Two', iconButtonExample(ICONS.edit) + iconButtonExample(ICONS.share)],
    ],
    specs: [
      ['Hit area', '40 × 40, icon 22'],
      ['Rule', 'Max two, the rest go to the menu'],
    ],
  },
  {
    title: 'Checkbox',
    code: 'checkbox',
    use: 'A yes or no value people set per row. The same checkbox forms the selection column the table adds on the left.',
    examples: [
      ['Unchecked', checkboxExample('')],
      ['Checked', checkboxExample('on')],
      ['Mixed (select all)', checkboxExample('ind', ICONS.check + ICONS.dash)],
      ['Disabled', checkboxExample('off', '')],
    ],
    specs: [
      ['Box', '18 × 18 in a 24 × 24 hit area, radius 4'],
      ['Selection column', '48px, top aligned with the first line'],
      ['Mixed', 'Only in the header, when some rows are selected'],
    ],
  },
  {
    title: 'Action menu',
    code: 'menu',
    use: 'Added by the table on the right. Holds every action that is not the primary one or one of the two icon actions.',
    examples: [['Closed', iconButtonExample(ICONS.dots)]],
    specs: [
      ['Column', '64px, right aligned'],
      ['Button', '40 × 40 hit area'],
      ['Closes', 'On Escape or a click outside, focus returns'],
    ],
  },
  {
    title: 'Header cell',
    code: 'header',
    use: 'Names the column. Sortable when the values have an order.',
    isHeader: true,
    examples: [
      ['Plain', '<b>Header</b>'],
      ['Sortable', `Header ${sortIcon()}`],
      ['Descending', `Header ${sortIcon('opacity:1')}`],
      ['Ascending', `Header ${sortIcon('opacity:1;transform:rotate(180deg)')}`],
    ],
    specs: [
      ['Size', '40px high, 14/20 semibold'],
      ['States', 'None. Only rows are interactive'],
    ],
  },
];

function galleryCardHTML({ title, code, use, examples, specs, isHeader }) {
  const exampleItems = examples.map(
    ([label, markup]) =>
      `<div class="var"><small>${label}</small><div class="cellbox${isHeader ? ' h' : ''}">${markup}</div></div>`,
  );
  const specItems = specs.map(([property, value]) => `<dt>${property}</dt><dd>${value}</dd>`);
  return `<article class="gcard">
    <div class="demo cmp">${exampleItems.join('')}</div>
    <div class="info">
      <h3>${title} <code>${code}</code></h3>
      <p class="use">${use}</p>
      <dl>${specItems.join('')}</dl>
    </div>
  </article>`;
}

/* ---------- 10. Row states ---------- */

const ROW_STATES = [
  { key: 'default', title: 'Default', text: 'Resting row.' },
  { key: 'hover', title: 'Hover', text: 'Light grey background.' },
  { key: 'selected', title: 'Selected', text: 'Tinted background, checkbox checked.' },
  { key: 'disabled', title: 'Disabled', text: 'Muted text, controls inactive.' },
  {
    key: 'updating',
    title: 'Updating',
    text: 'Content fades, a message and progress show the change is on its way.',
  },
  { key: 'loading', title: 'Loading', text: 'Skeleton keeps the shape of the row.' },
];

const ROW_STATE_COLUMNS = [
  { id: 901, type: 'media', label: 'Item' },
  { id: 902, type: 'trend', label: 'Number' },
  { id: 903, type: 'chip', label: 'Status' },
  { id: 904, type: 'button', label: 'Action' },
];

function rowStateHTML({ key, title, text }) {
  const row = key === 'loading' ? skeletonHTML(1) : rowHTML(state.data[0], { rowState: key });
  return `<div class="state">
    <div>
      <h4>${title}</h4>
      <p>${text}</p>
    </div>
    <div class="cmp">
      <div class="tbl" role="presentation" style="--cols:${columnTemplate()}">${row}</div>
    </div>
  </div>`;
}

// Uses the renderer of the playground with fixed columns, so both always look the same.
function renderRowStates() {
  const playgroundState = state;
  state = { ...playgroundState, ...DEFAULT_PROPS, columns: ROW_STATE_COLUMNS };
  $('#statelist').innerHTML = ROW_STATES.map(rowStateHTML).join('');
  state = playgroundState;
}

/* ---------- 11. Side navigation ---------- */

function initSideNavigation() {
  const links = document.querySelectorAll('.toc a');
  const observer = new IntersectionObserver(
    (entries) => {
      const current = entries.find((entry) => entry.isIntersecting);
      if (!current) return;
      links.forEach((link) => link.classList.toggle('on', link.hash === `#${current.target.id}`));
    },
    { rootMargin: '-40% 0px -55% 0px' },
  );
  document.querySelectorAll('section.doc').forEach((section) => observer.observe(section));
}

/* ---------- Start ---------- */

$('#gal').innerHTML = GALLERY.map(galleryCardHTML).join('');
renderRowStates();
initPropControls();
initColumnBuilder();
initTable();
initSideNavigation();
render();
