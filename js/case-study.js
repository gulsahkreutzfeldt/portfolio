/*
 * AVIV case study behaviour.
 *
 *   1. Reading progress bar
 *   2. Side navigation and full-width bands
 *   3. Distrust loop (step 1)
 *   4. System map (step 2)
 *   5. Donut chart in the bet
 *   6. Annotated screenshots and table zones
 *   7. First draft and final version slider
 *   8. Image viewer
 *   9. Prototype frame and setup panel
 *  10. Reading cursor
 */

const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const round = (value) => value.toFixed(1);

/** Makes a non-button element respond to a click, Enter and Space. */
function onActivate(element, handler) {
  element.addEventListener('click', handler);
  element.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    handler();
  });
}

/* ---------- 1. Reading progress bar ---------- */

function initProgressBar() {
  const bar = document.querySelector('.rprog i');

  const update = () => {
    const scrollableHeight = document.documentElement.scrollHeight - innerHeight;
    const progress = scrollableHeight > 0 ? clamp(scrollY / scrollableHeight, 0, 1) : 0;
    bar.style.transform = `scaleX(${progress})`;
  };

  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  addEventListener('load', update);
  update();
}

/* ---------- 2. Side navigation and full-width bands ---------- */

/** Highlights the section being read in the side navigation. */
function initSideNavigation() {
  const nav = document.querySelector('.snav');
  const items = [...nav.querySelectorAll('li')].map((item) => {
    const link = item.querySelector('a');
    return { item, link, section: document.querySelector(link.getAttribute('href')) };
  });
  let isUpdateQueued = false;

  const findCurrentIndex = () => {
    const isAtPageEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    if (isAtPageEnd) return items.length - 1;

    const readingLine = innerHeight * 0.35;
    const index = items.findLastIndex(({ section }) => section.getBoundingClientRect().top <= readingLine);
    return Math.max(index, 0);
  };

  // On small screens the navigation is a scrolling row. Keep the current item visible.
  const scrollItemIntoRow = (item) => {
    if (getComputedStyle(nav).flexDirection !== 'row') return;
    const isCutOffLeft = item.offsetLeft < nav.scrollLeft;
    const isCutOffRight = item.offsetLeft + item.offsetWidth > nav.scrollLeft + nav.clientWidth;
    if (isCutOffLeft || isCutOffRight) nav.scrollLeft = item.offsetLeft - 20;
  };

  const update = () => {
    isUpdateQueued = false;
    const currentIndex = findCurrentIndex();

    items.forEach(({ item, link }, index) => {
      const isCurrent = index === currentIndex;
      item.classList.toggle('on', isCurrent);
      if (isCurrent) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    scrollItemIntoRow(items[currentIndex].item);
  };

  addEventListener(
    'scroll',
    () => {
      if (isUpdateQueued) return;
      isUpdateQueued = true;
      requestAnimationFrame(update);
    },
    { passive: true },
  );
  addEventListener('resize', update);
  update();
}

/** Coloured bands span the whole case study column, but not the side navigation. */
function initFullWidthBands() {
  const page = document.querySelector('.page');

  const update = () => {
    const pageLeft = page.getBoundingClientRect().left;
    const pageWidth = `${page.clientWidth}px`;

    document.querySelectorAll('.ba').forEach((band) => {
      band.style.marginLeft = '0px';
      band.style.width = '';
      band.style.marginLeft = `${pageLeft - band.getBoundingClientRect().left}px`;
      band.style.width = pageWidth;
    });

    document.querySelectorAll('.hmw, .bet').forEach((band) => {
      band.style.setProperty('--bl', `${pageLeft - band.getBoundingClientRect().left}px`);
      band.style.setProperty('--bw', pageWidth);
    });
  };

  addEventListener('resize', update);
  update();
}

/* ---------- 3. Distrust loop ---------- */

const LOOP = {
  center: 180,
  radius: 120,
  parts: [
    { label: 'Distrust', angle: -90 },
    { label: 'Own charts', angle: -18 },
    { label: 'More boosts', angle: 54 },
    { label: 'Feels salesy', angle: 126 },
    { label: 'Trust falls', angle: 198 },
  ],
  leverAngle: -54,
  description:
    'The distrust loop: Distrust, Own charts, More boosts, Feels salesy, Trust falls, and back to Distrust',
  descriptionWithLever: 'The distrust loop with the leverage point between Distrust and Own charts',
};

function pointOnLoop(angle, radius = LOOP.radius) {
  const radians = (angle * Math.PI) / 180;
  return [LOOP.center + radius * Math.cos(radians), LOOP.center + radius * Math.sin(radians)];
}

function loopArrowSVG({ angle }) {
  const middle = angle + 36;
  const [x, y] = pointOnLoop(middle);
  return `<path class="chev" d="M-4,-5 L3,0 L-4,5" transform="translate(${round(x)},${round(y)}) rotate(${middle + 90})"/>`;
}

function loopPartSVG({ label, angle }, index) {
  const [x, y] = pointOnLoop(angle);
  const width = label.length * 8 + 26;
  return `
    <g class="node" data-n="${index}">
      <rect x="${round(x - width / 2)}" y="${round(y - 16)}" width="${width}" height="32" rx="16"/>
      <text x="${round(x)}" y="${round(y)}">${label}</text>
    </g>`;
}

function loopLeverSVG() {
  const [x1, y1] = pointOnLoop(LOOP.leverAngle, LOOP.radius - 16);
  const [x2, y2] = pointOnLoop(LOOP.leverAngle, LOOP.radius + 16);
  const [textX, textY] = pointOnLoop(LOOP.leverAngle, LOOP.radius + 34);
  return `
    <line class="lever" x1="${round(x1)}" y1="${round(y1)}" x2="${round(x2)}" y2="${round(y2)}"/>
    <text class="levtxt" x="${round(textX + 4)}" y="${round(textY - 4)}">Leverage point</text>`;
}

function loopSVG() {
  const { center, radius, parts, descriptionWithLever } = LOOP;
  return `
    <svg viewBox="-20 0 420 360" role="img" aria-label="${descriptionWithLever}">
      <circle class="ring" cx="${center}" cy="${center}" r="${radius}"/>
      ${parts.map(loopArrowSVG).join('')}
      <text class="rlabel" x="${center}" y="${center + 8}">R</text>
      <text class="rsub" x="${center}" y="${center + 32}">reinforcing loop</text>
      ${loopLeverSVG()}
      ${parts.map(loopPartSVG).join('')}
    </svg>`;
}

function initDistrustLoop() {
  const figure = document.getElementById('loopA');
  figure.insertAdjacentHTML('afterbegin', loopSVG());

  const parts = [...figure.querySelectorAll('.node')];

  // The text for each part lives in a hidden list in the HTML.
  const descriptions = [...document.querySelectorAll('.steps[data-loop="a"] li')];
  const title = document.getElementById('loopT');
  const text = document.getElementById('loopP');

  const showPart = (index) => {
    parts.forEach((part, partIndex) => part.classList.toggle('on', partIndex === index));
    title.textContent = descriptions[index].querySelector('b').textContent;
    text.textContent = [...descriptions[index].childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent)
      .join('')
      .trim();
  };

  parts.forEach((part, index) => {
    part.setAttribute('tabindex', '0');
    part.setAttribute('role', 'button');
    part.setAttribute('aria-label', LOOP.parts[index].label);
    onActivate(part, () => showPart(index));
  });

  initLeverToggle(figure);
  demonstrateClick(figure, parts, 0, showPart);
}

/** The switch that shows where the loop can be broken. It starts switched on. */
function initLeverToggle(figure) {
  const svg = figure.querySelector('svg');
  const button = document.getElementById('levBtn');
  const explanation = document.getElementById('levDef');

  const setLeverVisible = (isVisible) => {
    figure.classList.toggle('show-lev', isVisible);
    button.setAttribute('aria-pressed', String(isVisible));
    explanation.hidden = !isVisible;
    svg.setAttribute('aria-label', isVisible ? LOOP.descriptionWithLever : LOOP.description);
  };

  button.textContent = 'Show where to break it';
  button.addEventListener('click', () => setLeverVisible(button.getAttribute('aria-pressed') !== 'true'));
  setLeverVisible(true);
}

/**
 * Shows once that the parts of a figure can be clicked: a small cursor glides to
 * one of them and clicks it. Does nothing if the reader was faster.
 */
function demonstrateClick(figure, targets, targetIndex, onClick) {
  if (prefersReducedMotion) return;

  let hasReaderClicked = false;
  targets.forEach((target) => {
    target.addEventListener('pointerdown', () => {
      hasReaderClicked = true;
    });
  });

  const createCursor = () => {
    const cursor = document.createElement('div');
    cursor.className = 'demo-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = `
      <svg viewBox="0 0 24 24">
        <path d="M4 3 L4 19 L8.5 14.8 L11.4 21 L14.2 19.8 L11.4 13.7 L17.5 13.7 Z"
          fill="#11100f" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>
      </svg>`;
    return cursor;
  };

  const showRipple = (x, y) => {
    const ripple = document.createElement('div');
    ripple.className = 'demo-ripple';
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    figure.append(ripple);
    setTimeout(() => ripple.remove(), 700);
  };

  const play = () => {
    if (hasReaderClicked) return;

    const figureBox = figure.getBoundingClientRect();
    const targetBox = targets[targetIndex].getBoundingClientRect();
    const x = targetBox.left - figureBox.left + targetBox.width * 0.55;
    const y = targetBox.top - figureBox.top + targetBox.height * 0.6;

    const cursor = createCursor();
    cursor.style.transform = `translate(${figureBox.width - 30}px, ${figureBox.height - 20}px)`;
    figure.append(cursor);

    // Two frames, so the browser paints the start position before the glide begins.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        cursor.style.opacity = '1';
        cursor.style.transition = 'opacity 200ms linear, transform 1000ms cubic-bezier(.2,.8,.2,1)';
        cursor.style.transform = `translate(${x - 4}px, ${y - 3}px)`;
      }),
    );

    setTimeout(() => {
      if (hasReaderClicked) {
        cursor.remove();
        return;
      }
      cursor.classList.add('press');
      showRipple(x, y);
      onClick(targetIndex);
      setTimeout(() => cursor.classList.remove('press'), 160);
      setTimeout(() => {
        cursor.style.opacity = '0';
        setTimeout(() => cursor.remove(), 250);
      }, 1300);
    }, 1150);
  };

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setTimeout(play, 400);
    },
    { threshold: 0.6 },
  );
  observer.observe(figure);
}

/* ---------- 4. System map ---------- */

const PERSON_ICON =
  '<circle class="gl" cx="0" cy="-6" r="5"/><path class="gl" d="M-10,11 a10,10 0 0 1 20,0"/>';

/** Parts of the system around a listing. Parts with a text can be clicked. The texts are research findings. */
const SYSTEM_NODES = [
  {
    id: 'listing',
    x: 380,
    y: 260,
    radius: 44,
    label: '',
    isCenter: true,
    icon: '<path class="gl" d="M-13,3 L0,-10 L13,3 M-9,0 V12 H9 V0"/>',
    kicker: 'Where the starting view looked',
    title: 'The listing',
    text: 'The starting view focused on a single listing and its statistics. The product only spoke one listing at a time.',
  },
  {
    id: 'portfolio',
    x: 380,
    y: 78,
    radius: 30,
    label: 'The portfolio',
    icon: '<rect class="gl" x="-11" y="-10" width="22" height="6" rx="2"/><rect class="gl" x="-11" y="-2" width="22" height="6" rx="2"/><rect class="gl" x="-11" y="6" width="22" height="6" rx="2"/>',
    kicker: 'Force on the decision',
    title: 'The portfolio',
    text: 'Agents scan their whole book for risk, then open a listing. The product only spoke one listing at a time.',
  },
  { id: 'agent', x: 190, y: 168, radius: 30, label: 'Agent', icon: PERSON_ICON },
  {
    id: 'owner',
    x: 86,
    y: 330,
    radius: 30,
    label: 'Owner',
    icon: PERSON_ICON,
    kicker: 'Force on the decision',
    title: 'The owner',
    text: 'Weak performance was sometimes the plan. Agents published an overpriced listing, let it sit for about two weeks, and used the weak numbers to talk the owner down on price. In those two weeks they need proof for the owner, not more visibility.',
  },
  {
    id: 'support',
    x: 236,
    y: 426,
    radius: 30,
    label: 'Support',
    icon: '<path class="gl" d="M-11,2 v-3 a11,11 0 0 1 22,0 v3"/><rect class="gl" x="-13" y="1" width="6" height="9" rx="2"/><rect class="gl" x="7" y="1" width="6" height="9" rx="2"/>',
    kicker: 'Where the distrust surfaced',
    title: 'Support',
    text: "Support's voice-of-customer channel: the charts agents sent in. Same listing, fewer views, you are not performing.",
  },
  {
    id: 'seekers',
    x: 560,
    y: 426,
    radius: 30,
    label: 'Seekers',
    icon: PERSON_ICON,
    kicker: 'Force on the decision',
    title: 'Seekers',
    text: "Seekers are where an agent's results come from: every call or email they send about a listing is a lead, and leads are what agents pay for. Agents judge a listing by whether seekers get in touch, and a missed call is the one they return first. The search display count was unreliable, so I dropped it and moved seeker behaviour to the next phase.",
  },
  {
    id: 'market',
    x: 590,
    y: 140,
    radius: 30,
    label: 'The market',
    icon: '<polyline class="gl" points="-13,7 -5,-1 1,5 13,-8"/>',
    kicker: 'Force on the decision',
    title: 'The market',
    text: 'Listing performance moves with forces no agent controls: public holidays, elections, mortgage rate changes. Without that context, a market dip looks like a failing listing.',
  },
  {
    id: 'time',
    x: 670,
    y: 300,
    radius: 30,
    label: 'Time',
    icon: '<circle class="gl" cx="0" cy="0" r="12"/><path class="gl" d="M0,0 V-7 M0,0 H6"/>',
    kicker: 'Force on the decision',
    title: 'Time',
    text: "When a listing draws no calls or emails within 10 to 15 days, agents act. One agent's CRM flagged it only after 60 days.",
  },
];

/** Pairs of connected parts. A third value is the control point that bends the line. */
const SYSTEM_LINKS = [
  ['agent', 'listing'],
  ['agent', 'portfolio'],
  ['portfolio', 'listing'],
  ['agent', 'owner'],
  ['agent', 'support'],
  ['seekers', 'listing'],
  ['market', 'listing'],
  ['time', 'listing'],
  ['owner', 'listing'],
  ['seekers', 'agent', { x: 300, y: 470 }],
];

const findSystemNode = (id) => SYSTEM_NODES.find((node) => node.id === id);

function systemLinkSVG([fromId, toId, bend]) {
  const from = findSystemNode(fromId);
  const to = findSystemNode(toId);
  const data = `data-a="${fromId}" data-b="${toId}"`;
  return bend
    ? `<path class="s-edge" fill="none" ${data} d="M${from.x},${from.y} Q${bend.x},${bend.y} ${to.x},${to.y}"/>`
    : `<line class="s-edge" ${data} x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}"/>`;
}

function systemNodeSVG({ id, x, y, radius, label, icon, title, text, isCenter }) {
  const isClickable = Boolean(text);
  const classes = ['s-node', isClickable && 'click', isCenter && 'center'].filter(Boolean).join(' ');
  const buttonAttributes = isClickable ? `tabindex="0" role="button" aria-label="${title}"` : '';
  return `
    <g class="${classes}" data-id="${id}" transform="translate(${x},${y})" ${buttonAttributes}>
      <circle class="halo" r="${radius + 12}"/>
      <circle class="body" r="${radius}"/>
      ${icon}
      ${label ? `<text y="${radius + 20}">${label}</text>` : ''}
    </g>`;
}

function initSystemMap() {
  const svg = document.getElementById('sysSvg');
  svg.innerHTML = `
    ${SYSTEM_LINKS.map(systemLinkSVG).join('')}
    <circle class="s-bound" cx="380" cy="260" r="78"/>
    <text class="s-bound-t" x="380" y="362">The starting boundary</text>
    ${SYSTEM_NODES.map(systemNodeSVG).join('')}`;

  const nodes = svg.querySelectorAll('.s-node');
  const links = svg.querySelectorAll('.s-edge');
  const kicker = document.getElementById('sysKicker');
  const title = document.getElementById('sysTitle');
  const text = document.getElementById('sysText');
  const roadmapButton = document.getElementById('viewRoad');
  const systemButton = document.getElementById('viewSys');

  const selectNode = (id) => {
    const selected = findSystemNode(id);
    kicker.textContent = selected.kicker;
    title.textContent = selected.title;
    text.textContent = selected.text;

    const relatedIds = new Set([id]);
    links.forEach((link) => {
      const { a, b } = link.dataset;
      const isConnected = a === id || b === id;
      if (isConnected) relatedIds.add(a).add(b);
      link.classList.toggle('hot', isConnected);
      link.classList.toggle('dim', !isConnected);
    });

    nodes.forEach((node) => {
      node.classList.toggle('sel', node.dataset.id === id);
      node.classList.toggle('dim', !relatedIds.has(node.dataset.id));
    });
  };

  // Two views: what the roadmap covered, and the whole system around the agent.
  const setRoadmapView = (isRoadmap) => {
    svg.classList.toggle('road', isRoadmap);
    roadmapButton.setAttribute('aria-pressed', String(isRoadmap));
    systemButton.setAttribute('aria-pressed', String(!isRoadmap));
  };

  svg.querySelectorAll('.s-node.click').forEach((node) => {
    onActivate(node, () => {
      setRoadmapView(false);
      selectNode(node.dataset.id);
    });
  });
  roadmapButton.addEventListener('click', () => {
    setRoadmapView(true);
    selectNode('listing');
  });
  systemButton.addEventListener('click', () => {
    setRoadmapView(false);
    selectNode('owner');
  });
  selectNode('owner');

  // The boundary around the listing only turns while the map is on screen.
  const map = document.querySelector('.sysmap');
  const observer = new IntersectionObserver(([entry]) => map.classList.toggle('spin', entry.isIntersecting), {
    threshold: 0.2,
  });
  observer.observe(map);
}

/* ---------- 5. Donut chart in the bet ---------- */

/** Illustrative shares, not AVIV data. */
const LEADS_PER_PORTAL = [
  { name: 'Portal A', percent: 58, color: '#4472c4' },
  { name: 'Portal B', percent: 26, color: '#ed7d31' },
  { name: 'Our portal', percent: 16, color: '#a5a5a5', isHighlighted: true },
];

function initDonut() {
  const RADIUS = 74;
  const GAP = 2.5;
  const circumference = 2 * Math.PI * RADIUS;
  let offset = 0;

  // Each segment is a full circle with a dashed outline, of which only one dash is visible.
  const segments = LEADS_PER_PORTAL.map(({ name, percent, color, isHighlighted }) => {
    const length = (percent / 100) * circumference;
    const dashes = `${(length - GAP).toFixed(2)} ${(circumference - length + GAP).toFixed(2)}`;
    const segment = `
      <circle class="d-seg${isHighlighted ? ' ours' : ''}" cx="100" cy="100" r="${RADIUS}" stroke="${color}"
        stroke-dasharray="${dashes}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 100 100)">
        <title>${name}: ${percent}%</title>
      </circle>`;
    offset += length;
    return segment;
  });

  const legendItems = LEADS_PER_PORTAL.map(({ name, percent, color, isHighlighted }) => {
    const highlight = isHighlighted ? ' class="ours"' : '';
    return `<li${highlight}><i style="background:${color}"></i>${name}<b>${percent}%</b></li>`;
  });

  document.getElementById('donut').innerHTML = segments.join('');
  document.getElementById('dLegend').innerHTML = legendItems.join('');
}

/* ---------- 6. Annotated screenshots and table zones ---------- */

/** Redraw functions by figure. Filled by initAnnotations, used by the image viewer. */
const redrawAnnotations = new Map();

const sortByPosition = (notes, axis) => [...notes].sort((a, b) => a.dataset[axis] - b.dataset[axis]);

/** Splits the notes evenly: the half whose spots are furthest left goes left. */
function splitNotes(notes) {
  const sorted = sortByPosition(notes, 'x');
  let leftCount = Math.floor(sorted.length / 2);

  // With an odd number, the middle note follows its spot.
  const isOdd = sorted.length % 2 === 1;
  if (isOdd && Number(sorted[leftCount].dataset.x) < 50) leftCount++;

  return { left: sorted.slice(0, leftCount), right: sorted.slice(leftCount) };
}

/** Corner points of the dotted line from a note to its spot. It turns only at the spot, so lines never cross. */
function routeLine(start, spot, detour) {
  if (detour) {
    return [start, [detour.x, start[1]], [detour.x, detour.y], [spot[0], detour.y], spot];
  }
  const isAlmostLevel = Math.abs(start[1] - spot[1]) < 2;
  return isAlmostLevel ? [[start[0], spot[1]], spot] : [start, [spot[0], start[1]], spot];
}

function annotationSVG(note, points, [spotX, spotY]) {
  const path = points.map((point) => point.map((value) => Math.round(value * 10) / 10).join(',')).join(' ');
  const zone = note.dataset.z ? ` data-z="${note.dataset.z}"` : '';
  const hasRing = note.classList.contains('cnote');
  return `
    <g class="zl"${zone}>
      <polyline class="halo" points="${path}"/>
      <polyline points="${path}"/>
      ${hasRing ? `<circle class="ring" cx="${spotX}" cy="${spotY}" r="11"/>` : ''}
      <circle cx="${spotX}" cy="${spotY}" r="4.5"/>
    </g>`;
}

/**
 * Places the notes of a screenshot beside it and joins each one to its spot.
 * The spot comes from data-x and data-y on the note, in percent of the image.
 */
function initAnnotations(figure) {
  const MIN_GAP = 16;
  const wrapper = figure.querySelector('.zwrap');
  const svg = figure.querySelector('.zlinks');
  const image = figure.querySelector('.shot-img img');
  const leftColumn = figure.querySelector('.zside.l');
  const rightColumn = figure.querySelector('.zside.r');

  const { left, right } = splitNotes(figure.querySelectorAll('.znote, .cnote'));
  leftColumn?.append(...left);
  rightColumn?.append(...right);

  const drawColumn = (column, isLeft) => {
    const visibleNotes = [...column.querySelectorAll('.znote, .cnote')].filter((note) => !note.hidden);
    const notes = sortByPosition(visibleNotes, 'y');
    const origin = svg.parentElement.getBoundingClientRect();
    const imageBox = image.getBoundingClientRect();
    const columnBox = column.getBoundingClientRect();

    // Spread the notes evenly down the screenshot.
    const heights = notes.map((note) => note.offsetHeight);
    const freeSpace = columnBox.height - heights.reduce((sum, height) => sum + height, 0);
    const gap = freeSpace > 0 ? freeSpace / (notes.length + 1) : MIN_GAP;
    let top = gap;

    const lines = notes.map((note, index) => {
      note.style.top = `${top}px`;

      const start = [
        (isLeft ? columnBox.right : columnBox.left) - origin.left,
        columnBox.top - origin.top + top + heights[index] / 2,
      ];
      const spot = [
        imageBox.left - origin.left + (imageBox.width * note.dataset.x) / 100,
        imageBox.top - origin.top + (imageBox.height * note.dataset.y) / 100,
      ];
      top += heights[index] + gap;

      // data-route="below" leads the line around the bottom of the screenshot.
      const imageEdge = (isLeft ? imageBox.left : imageBox.right) - origin.left;
      const detour = note.dataset.route === 'below' && {
        x: (start[0] + imageEdge) / 2,
        y: imageBox.bottom - origin.top + 7,
      };
      return annotationSVG(note, routeLine(start, spot, detour), spot);
    });
    return lines.join('');
  };

  const draw = () => {
    // On narrow screens the notes become a list and the lines are hidden.
    if (!wrapper.offsetWidth || getComputedStyle(svg).display === 'none') return;
    const leftLines = leftColumn ? drawColumn(leftColumn, true) : '';
    const rightLines = rightColumn ? drawColumn(rightColumn, false) : '';
    svg.innerHTML = leftLines + rightLines;
  };

  redrawAnnotations.set(figure, draw);
  new ResizeObserver(draw).observe(wrapper);
  image.addEventListener('load', draw);
  draw();
}

/** Table zones: hover a zone or its note to light it up, click to keep it lit. */
function initTableZones() {
  const NONE = -1;
  const figure = document.querySelector('.zones');
  let pinnedZone = NONE;

  // Copy each explanation from the legend onto the screenshot.
  document.querySelectorAll('.zlegend li[data-z]').forEach((item) => {
    const zone = document.querySelector(`.zone[data-z="${item.dataset.z}"]`);
    if (!zone || zone.querySelector('.ztip')) return;
    const tip = document.createElement('p');
    tip.className = 'ztip';
    tip.textContent = item.querySelector('p').textContent;
    zone.append(tip);
  });

  const triggers = [...document.querySelectorAll('.zone, .znote, .zlegend li')];

  const highlightZone = (activeZone) => {
    figure.classList.toggle('focus', activeZone !== NONE);
    [...triggers, ...figure.querySelectorAll('.zl')].forEach((element) => {
      element.classList.toggle('on', Number(element.dataset.z) === activeZone);
    });
  };

  triggers.forEach((trigger) => {
    const zone = Number(trigger.dataset.z);
    trigger.addEventListener('mouseenter', () => highlightZone(zone));
    trigger.addEventListener('mouseleave', () => highlightZone(pinnedZone));
    trigger.addEventListener('click', () => {
      pinnedZone = pinnedZone === zone ? NONE : zone;
      highlightZone(pinnedZone);
    });
  });
}

/* ---------- 7. First draft and final version slider ---------- */

function initBeforeAfterSlider() {
  const frame = document.querySelector('.ba-frame');
  const range = frame.querySelector('input');
  const handle = frame.querySelector('.ba-line');
  const [beforeTag, afterTag] = frame.querySelectorAll('.ba-tag');
  let isDragging = false;

  const setPosition = (percent) => {
    frame.style.setProperty('--p', `${percent}%`);
    range.value = percent;
    // Hide a label when its side becomes too narrow for it.
    beforeTag.style.opacity = percent < 18 ? 0 : 1;
    afterTag.style.opacity = percent > 82 ? 0 : 1;
  };

  const stopDemo = () => frame.classList.remove('anim');

  const followPointer = (event) => {
    const { left, width } = frame.getBoundingClientRect();
    setPosition(Math.round(clamp(((event.clientX - left) / width) * 100, 0, 100)));
  };

  const stopDragging = () => {
    isDragging = false;
  };

  range.addEventListener('input', () => {
    stopDemo();
    setPosition(Number(range.value));
  });
  handle.addEventListener('pointerdown', (event) => {
    isDragging = true;
    handle.setPointerCapture(event.pointerId);
    stopDemo();
    followPointer(event);
  });
  handle.addEventListener('pointermove', (event) => {
    if (isDragging) followPointer(event);
  });
  handle.addEventListener('pointerup', stopDragging);
  handle.addEventListener('pointercancel', stopDragging);

  if (prefersReducedMotion) return;

  // On first view the line sweeps once to show both versions.
  const playDemo = () => {
    const moveUnlessStopped = (percent) => {
      if (frame.classList.contains('anim')) setPosition(percent);
    };
    frame.classList.add('anim');
    setTimeout(() => moveUnlessStopped(85), 300);
    setTimeout(() => moveUnlessStopped(15), 1400);
    setTimeout(() => moveUnlessStopped(50), 2500);
    setTimeout(stopDemo, 3500);
  };

  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      playDemo();
    },
    { threshold: 0.6 },
  );
  observer.observe(frame);
}

/* ---------- 8. Image viewer ---------- */

function initImageViewer() {
  const dialog = document.getElementById('lb');
  const largeImage = dialog.querySelector('img');
  const closeButton = dialog.querySelector('.lb-x');
  let openedFrom = null;

  const openViewer = (image) => {
    openedFrom = image;
    largeImage.src = image.dataset.full || image.currentSrc || image.src;
    largeImage.alt = image.alt;
    document.documentElement.classList.add('lb-lock');
    dialog.showModal();
    closeButton.focus();
  };

  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('lb-lock');
    openedFrom?.focus();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  closeButton.addEventListener('click', () => dialog.close());

  document.querySelectorAll('.shot-img img').forEach((image) => {
    // The slider and the zones table have their own interaction.
    if (image.closest('.ba-frame, .zd')) return;

    image.tabIndex = 0;
    image.setAttribute('role', 'button');
    image.setAttribute('aria-label', `Open image larger: ${image.alt}`);
    onActivate(image, () => openViewer(image));
    initHoverLift(image);
  });
}

/** On hover the window around a screenshot grows a little. Its annotation lines follow. */
function initHoverLift(image) {
  const TRANSITION_TIME = 320;
  const frame = image.closest('.clay');
  if (!frame) return;

  const redraw = redrawAnnotations.get(image.closest('figure'));
  let redrawUntil = 0;

  const followFrame = () => {
    redraw?.();
    if (performance.now() < redrawUntil) requestAnimationFrame(followFrame);
  };

  const setLifted = (isLifted) => {
    frame.classList.toggle('lift', isLifted);
    redrawUntil = performance.now() + TRANSITION_TIME;
    requestAnimationFrame(followFrame);
  };

  frame.classList.add('zoom-host');
  image.addEventListener('pointerenter', () => setLifted(true));
  image.addEventListener('pointerleave', () => setLifted(false));
  image.addEventListener('focus', () => setLifted(true));
  image.addEventListener('blur', () => setLifted(false));
}

/* ---------- 9. Prototype frame and setup panel ---------- */

/** Readers click inside the prototype, but the mouse wheel always scrolls the case study. */
function initPrototypeFrame() {
  const frame = document.querySelector('.proto-frame');
  if (!frame) return;

  const passScrollToPage = () => {
    const prototype = frame.contentDocument;
    if (!prototype?.head || prototype.getElementById('no-scroll')) return;

    const style = prototype.createElement('style');
    style.id = 'no-scroll';
    style.textContent = 'html, body { overflow: hidden !important; overscroll-behavior: none; }';
    prototype.head.append(style);

    prototype.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        scrollBy({ top: event.deltaY, left: 0 });
      },
      { passive: false },
    );
  };

  frame.addEventListener('load', passScrollToPage);
  passScrollToPage();
}

function initSetupPanel() {
  const button = document.querySelector('.setup-btn');
  if (!button) return;
  const panel = document.getElementById(button.getAttribute('aria-controls'));

  button.addEventListener('click', () => {
    const isOpen = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(isOpen));
    panel.classList.toggle('open', isOpen);
  });
}

/* ---------- 10. Reading cursor ---------- */

/** A cursor glides to each key phrase as it comes into view, clicks it and leaves. */
function initReadingCursor() {
  const phrases = document.querySelectorAll('mark.hlt');
  const isPhone = matchMedia('(max-width: 760px)').matches;

  if (prefersReducedMotion || isPhone) {
    phrases.forEach((phrase) => phrase.classList.add('on'));
    return;
  }

  const TIP_OFFSET = { x: 4.6, y: 2.8 }; // from the corner of the cursor to the tip of its arrow
  const EASING = 0.14;
  const MIN_GLIDE_TIME = 700;
  const MAX_GLIDE_TIME = 2500;

  const cursor = document.getElementById('rcur');
  const queue = [];
  let isBusy = false;

  const firstLineOf = (phrase) => phrase.getClientRects()[0];

  const findTarget = (phrase) => {
    const line = firstLineOf(phrase);
    if (!line) return null;
    return {
      x: line.left + Math.min(line.width * 0.35, 48) - TIP_OFFSET.x,
      y: line.top + line.height * 0.5 - TIP_OFFSET.y,
    };
  };

  const isOnScreen = (phrase) => {
    const line = firstLineOf(phrase);
    return Boolean(line) && line.bottom >= 0 && line.top <= innerHeight;
  };

  const placeCursor = ({ x, y }) => {
    cursor.style.setProperty('--cx', `${x}px`);
    cursor.style.setProperty('--cy', `${y}px`);
  };

  const finishVisit = () => {
    isBusy = false;
    visitNext();
  };

  const clickPhrase = (phrase) => {
    cursor.classList.add('press');
    phrase.classList.add('on');
    setTimeout(() => cursor.classList.remove('press'), 180);
    setTimeout(() => cursor.classList.remove('show'), 550);
    setTimeout(finishVisit, 850);
  };

  /** Follows the phrase on every frame, so the click lands even while the reader scrolls. */
  const glideTo = (phrase) => {
    const start = findTarget(phrase);
    const position = { x: start.x + 90, y: start.y + 64 };
    const startTime = performance.now();
    let clickedAt = null;

    placeCursor(position);
    cursor.classList.add('show');

    const step = (now) => {
      // Keep following for a moment after the click, while the cursor fades out.
      if (clickedAt !== null && now - clickedAt > 800) return;

      const elapsed = now - startTime;
      const target = findTarget(phrase);

      if (target) {
        position.x += (target.x - position.x) * EASING;
        position.y += (target.y - position.y) * EASING;
        placeCursor(position);

        const distance = Math.hypot(target.x - position.x, target.y - position.y);
        if (clickedAt === null && elapsed > MIN_GLIDE_TIME && distance < 1.5) {
          clickedAt = now;
          placeCursor(target);
          clickPhrase(phrase);
        }
      }

      // The reader scrolls too fast to catch up: highlight the phrase and move on.
      if (clickedAt === null && elapsed > MAX_GLIDE_TIME) {
        phrase.classList.add('on');
        cursor.classList.remove('show');
        finishVisit();
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  const visitNext = () => {
    if (isBusy || !queue.length) return;
    const phrase = queue.shift();

    if (isOnScreen(phrase)) {
      isBusy = true;
      glideTo(phrase);
    } else {
      phrase.classList.add('on');
      visitNext();
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach(({ target }) => {
          observer.unobserve(target);
          queue.push(target);
          visitNext();
        });
    },
    { rootMargin: '0px 0px -30% 0px', threshold: 1 },
  );
  phrases.forEach((phrase) => observer.observe(phrase));
}

/* ---------- Start ---------- */

function start() {
  initProgressBar();
  initDonut();
  initFullWidthBands(); // before anything that measures the bands
  initSideNavigation();
  initBeforeAfterSlider();
  initTableZones();
  document.querySelectorAll('.zones.ba, .callouts').forEach(initAnnotations);
  initSystemMap();
  initDistrustLoop();
  initImageViewer(); // after initAnnotations, so the lines can follow a lifted screenshot
  initPrototypeFrame();
  initSetupPanel();
  initReadingCursor();
}

// js/gate.js sets caseStudyGate when part of the page is password protected: start once it is open.
if (window.caseStudyGate) window.caseStudyGate.then(start);
else start();

/* Go back: return to the previous page when it was this site, else open the work section. */
document.querySelectorAll('.js-back').forEach((link) => {
  link.addEventListener('click', (event) => {
    let sameSite = false;
    try {
      sameSite = document.referrer && new URL(document.referrer).host === location.host;
    } catch {
      sameSite = false;
    }
    if (sameSite && history.length > 1) {
      event.preventDefault();
      history.back();
    }
  });
});
