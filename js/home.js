/*
 * Homepage behaviour.
 *
 *   1. Dark mode switch
 *   2. "How I lead" rows
 *   3. About timeline
 *   4. Headline and scroll animations
 *   5. Ghost cursor
 */

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 1. Dark mode switch ---------- */

function initThemeSwitch() {
  const root = document.documentElement;
  const themeSwitch = document.getElementById('theme');

  const applyTheme = (theme) => {
    root.dataset.theme = theme;
    themeSwitch.setAttribute('aria-checked', String(theme === 'dark'));
  };

  // theme.js has already set the theme. This only brings the switch in line with it.
  applyTheme(root.dataset.theme);

  themeSwitch.addEventListener('click', () => {
    const nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    try {
      localStorage.setItem('theme', nextTheme);
    } catch {
      // Storage can be blocked. The theme then lasts for this page only.
    }
  });
}

/* ---------- 2. "How I lead" rows ---------- */

function initHabitRows() {
  document.querySelectorAll('.sec-btn').forEach((button) => {
    const panel = document.getElementById(button.getAttribute('aria-controls'));

    const setOpen = (isOpen) => {
      button.setAttribute('aria-expanded', String(isOpen));
      panel.dataset.open = String(isOpen);
      // Closed panels stay out of the tab order and away from screen readers.
      panel.inert = !isOpen;
    };

    setOpen(button.getAttribute('aria-expanded') === 'true');
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  });
}

/* ---------- 3. About timeline ---------- */

function initTimeline() {
  const stops = [...document.querySelectorAll('#journey .stop')];
  const trackFill = document.getElementById('track-fill');
  const trackScroller = document.querySelector('.track-scroll');
  const lastIndex = stops.length - 1;
  let currentIndex = lastIndex;

  const showPanel = (panel, isSelected, animate) => {
    panel.hidden = !isSelected;
    if (isSelected && animate) {
      panel.classList.remove('enter');
      void panel.offsetWidth; // forces a reflow, so the animation restarts
      panel.classList.add('enter');
    }
  };

  const selectStop = (index, { animate = false, focus = false } = {}) => {
    currentIndex = Math.max(0, Math.min(lastIndex, index));

    stops.forEach((stop, stopIndex) => {
      const isSelected = stopIndex === currentIndex;
      stop.setAttribute('aria-selected', String(isSelected));
      stop.tabIndex = isSelected ? 0 : -1;
      stop.classList.toggle('past', stopIndex < currentIndex);
      showPanel(document.getElementById(stop.getAttribute('aria-controls')), isSelected, animate);
    });

    trackFill.style.width = `${(currentIndex / lastIndex) * 100}%`;

    const currentStop = stops[currentIndex];
    if (focus) currentStop.focus();
    if (animate) {
      currentStop.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'nearest',
        inline: 'center',
      });
    }
  };

  const indexForKey = (key) => {
    switch (key) {
      case 'ArrowRight':
        return currentIndex + 1;
      case 'ArrowLeft':
        return currentIndex - 1;
      case 'Home':
        return 0;
      case 'End':
        return lastIndex;
      default:
        return null;
    }
  };

  stops.forEach((stop, index) => {
    stop.addEventListener('click', () => selectStop(index, { animate: true }));
    stop.addEventListener('keydown', (event) => {
      const nextIndex = indexForKey(event.key);
      if (nextIndex === null) return;
      event.preventDefault();
      selectStop(nextIndex, { animate: true, focus: true });
    });
  });

  selectStop(currentIndex);
  // On phones the track scrolls sideways. Start at the current job.
  trackScroller.scrollLeft = trackScroller.scrollWidth;
}

/* ---------- 4. Headline and scroll animations ---------- */

/** Wraps every word of the headline in a span, so the words can arrive one after another. */
function splitHeadline() {
  const headline = document.getElementById('h1');
  const originalNodes = [...headline.childNodes];
  let wordIndex = 0;

  headline.textContent = '';

  originalNodes.forEach((node) => {
    const className = node.nodeType === Node.ELEMENT_NODE ? node.className : '';
    const parts = node.textContent.split(/(\s+)/).filter(Boolean);

    parts.forEach((part) => {
      if (/^\s+$/.test(part)) {
        headline.append(' ');
        return;
      }
      const word = document.createElement('span');
      if (className) word.className = className;
      word.dataset.reveal = '';
      word.style.setProperty('--i', wordIndex++);
      word.textContent = part;
      headline.append(word);
    });
  });
}

/** Elements enter once when they scroll into view, then stay still. */
function initScrollReveal() {
  const journey = document.getElementById('journey');

  const playJourneyIntro = () => {
    journey.classList.replace('pre', 'intro');
    setTimeout(() => journey.classList.remove('intro'), 2200);
  };

  const observer = new IntersectionObserver(
    (entries) => {
      entries
        .filter((entry) => entry.isIntersecting)
        .forEach(({ target }) => {
          if (target === journey) playJourneyIntro();
          else target.classList.add('in');
          observer.unobserve(target);
        });
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
  );

  document.querySelectorAll('[data-reveal], [data-line]').forEach((element) => observer.observe(element));
  observer.observe(journey);
}

/* ---------- 5. Ghost cursor ---------- */

/** A small cursor glides to each keyword, highlights it, clicks it and leaves. */
function initGhostCursor() {
  const ghost = document.getElementById('ghost');
  const keywords = document.querySelectorAll('.kw');

  if (prefersReducedMotion) {
    keywords.forEach((keyword) => keyword.classList.add('on'));
    return;
  }

  const FIRST_DELAY = 1500;
  const NEXT_DELAY = 650;
  const queue = [];
  let isBusy = false;
  let isFirst = true;

  const isInView = (element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return top >= 0 && bottom <= window.innerHeight;
  };

  const moveGhost = (x, y) => {
    ghost.style.setProperty('--gx', `${x}px`);
    ghost.style.setProperty('--gy', `${y}px`);
  };

  const finishVisit = () => {
    isBusy = false;
    visitNext();
  };

  const visitKeyword = (keyword) => {
    // A keyword can wrap. The cursor aims at its last line.
    const lastLine = [...keyword.getClientRects()].at(-1);
    const x = lastLine.left + window.scrollX + lastLine.width * 0.64;
    const y = lastLine.top + window.scrollY + lastLine.height * 0.58;

    // Place the cursor beside the keyword without a transition, then let it glide in.
    ghost.style.transition = 'none';
    moveGhost(x + 90, y + 64);
    void ghost.offsetWidth;
    ghost.style.transition = '';
    ghost.classList.add('show');
    requestAnimationFrame(() => moveGhost(x, y));

    setTimeout(() => keyword.classList.add('on'), 700);
    setTimeout(() => {
      ghost.classList.add('press');
      keyword.classList.add('hit');
    }, 1150);
    setTimeout(() => {
      ghost.classList.remove('press');
      keyword.classList.remove('hit');
    }, 1330);
    setTimeout(() => ghost.classList.remove('show'), 1800);
    setTimeout(finishVisit, 2000);
  };

  const visitNext = () => {
    if (isBusy || !queue.length) return;
    isBusy = true;
    const keyword = queue.shift();
    const delay = isFirst ? FIRST_DELAY : NEXT_DELAY;
    isFirst = false;

    setTimeout(() => {
      if (isInView(keyword)) {
        visitKeyword(keyword);
      } else {
        // The reader has already scrolled past, so highlight it without the cursor.
        keyword.classList.add('on');
        finishVisit();
      }
    }, delay);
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
    { threshold: 0.9 },
  );
  keywords.forEach((keyword) => observer.observe(keyword));
}

/* ---------- Start ---------- */

initThemeSwitch();
initHabitRows();
initTimeline();
splitHeadline(); // before initScrollReveal, which observes the new words
initScrollReveal();
initGhostCursor();
