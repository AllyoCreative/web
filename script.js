const menuButton = document.querySelector('.menu-toggle');
const mobileMenu = document.querySelector('.mobile-nav');
const navMenuControllers = [];

function createHoverMenu(itemSelector, toggleSelector, menuSelector) {
  const item = document.querySelector(itemSelector);
  const toggle = item?.querySelector(toggleSelector);
  const menu = item?.querySelector(menuSelector);

  if (!item || !toggle || !menu) return null;

  let closeTimer;
  let hideTimer;

  const cancelClose = () => {
    window.clearTimeout(closeTimer);
    closeTimer = undefined;
  };

  const close = ({ immediate = false } = {}) => {
    cancelClose();
    window.clearTimeout(hideTimer);
    toggle.setAttribute('aria-expanded', 'false');
    menu.classList.remove('is-open');

    if (immediate) {
      menu.hidden = true;
      return;
    }

    hideTimer = window.setTimeout(() => {
      menu.hidden = true;
    }, 240);
  };

  const open = () => {
    if (window.innerWidth <= 980) return;

    navMenuControllers.forEach((controller) => {
      if (controller.item !== item) controller.close({ immediate: true });
    });

    cancelClose();
    window.clearTimeout(hideTimer);
    toggle.setAttribute('aria-expanded', 'true');
    menu.hidden = false;
    menu.getBoundingClientRect();
    menu.classList.add('is-open');
  };

  const scheduleClose = () => {
    cancelClose();
    closeTimer = window.setTimeout(() => close(), 220);
  };

  const controller = {
    item,
    toggle,
    close,
    isOpen: () => toggle.getAttribute('aria-expanded') === 'true',
  };

  navMenuControllers.push(controller);

  toggle.addEventListener('click', (event) => {
    event.stopPropagation();
    controller.isOpen() ? close() : open();
  });

  item.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') open();
  });

  item.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') scheduleClose();
  });

  menu.addEventListener('pointerenter', cancelClose);
  menu.addEventListener('pointerleave', scheduleClose);

  item.addEventListener('focusin', open);
  item.addEventListener('focusout', () => {
    window.requestAnimationFrame(() => {
      if (!item.contains(document.activeElement)) close();
    });
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => close({ immediate: true }));
  });

  return controller;
}

createHoverMenu('.services-nav-item', '.services-nav-toggle', '.services-mega-menu');
createHoverMenu('.why-nav-item', '.why-nav-toggle', '.why-mega-menu');

document.addEventListener('click', (event) => {
  navMenuControllers.forEach((controller) => {
    if (!controller.item.contains(event.target)) controller.close();
  });
});

function closeMenu() {
  if (!menuButton || !mobileMenu) return;
  menuButton.setAttribute('aria-expanded', 'false');
  mobileMenu.hidden = true;
  document.body.classList.remove('menu-open');
}

menuButton?.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  mobileMenu.hidden = isOpen;
  document.body.classList.toggle('menu-open', !isOpen);
});

mobileMenu?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', closeMenu);
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 980) {
    closeMenu();
  } else {
    navMenuControllers.forEach((controller) => controller.close({ immediate: true }));
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    const openController = navMenuControllers.find((controller) => controller.isOpen());
    closeMenu();
    navMenuControllers.forEach((controller) => controller.close());
    openController?.toggle.focus();
  }
});

const showcaseColumns = document.querySelectorAll('.showcase-column');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const showcaseStates = new Map();

function getTranslateY(element) {
  const transform = window.getComputedStyle(element).transform;

  if (!transform || transform === 'none') return 0;

  const values = transform.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi)?.map(Number) ?? [];

  if (transform.startsWith('matrix3d')) return values[13] ?? 0;
  return values[5] ?? 0;
}

function getShowcaseDistance(track) {
  const gap = Number.parseFloat(window.getComputedStyle(track).rowGap) || 0;
  return track.scrollHeight / 2 + gap / 2;
}

function initializeShowcaseMotion() {
  if (reduceMotion || !showcaseColumns.length) return;

  showcaseColumns.forEach((column) => {
    const track = column.querySelector('.showcase-track');
    if (!track) return;

    const initialPosition = getTranslateY(track);
    const isSecondColumn = column.classList.contains('col-2');
    const duration = isSecondColumn ? 42 : column.classList.contains('col-3') ? 38 : 34;
    const distance = getShowcaseDistance(track);
    const initialTargetRate = column.matches(':hover') ? 0.25 : 1;

    track.style.animation = 'none';

    showcaseStates.set(column, {
      track,
      direction: isSecondColumn ? 1 : -1,
      duration,
      distance,
      position: initialPosition,
      currentRate: 1,
      targetRate: initialTargetRate,
    });

    track.style.transform = `translate3d(0, ${initialPosition}px, 0)`;
  });

  let previousTime = performance.now();

  function updateShowcaseMotion(currentTime) {
    const delta = Math.min((currentTime - previousTime) / 1000, 0.05);
    previousTime = currentTime;

    showcaseStates.forEach((state) => {
      const easingTime = state.targetRate < state.currentRate ? 0.42 : 0.58;
      const blend = 1 - Math.exp(-delta / easingTime);

      state.currentRate += (state.targetRate - state.currentRate) * blend;
      state.position += state.direction * (state.distance / state.duration) * state.currentRate * delta;

      if (state.position <= -state.distance) state.position += state.distance;
      if (state.position >= 0) state.position -= state.distance;

      state.track.style.transform = `translate3d(0, ${state.position}px, 0)`;
    });

    window.requestAnimationFrame(updateShowcaseMotion);
  }

  window.requestAnimationFrame(updateShowcaseMotion);
}

function setShowcaseSpeed(column, rate) {
  const state = showcaseStates.get(column);
  if (!state) return;

  state.targetRate = rate;
}

window.addEventListener('load', initializeShowcaseMotion, { once: true });

window.addEventListener('resize', () => {
  showcaseStates.forEach((state) => {
    const previousDistance = state.distance;
    const nextDistance = getShowcaseDistance(state.track);

    state.position = previousDistance ? (state.position / previousDistance) * nextDistance : state.position;
    state.distance = nextDistance;
  });
});

showcaseColumns.forEach((column) => {
  column.addEventListener('pointerenter', () => setShowcaseSpeed(column, 0.25));
  column.addEventListener('pointerleave', () => setShowcaseSpeed(column, 1));
});

const serviceSequence = document.querySelector('[data-service-sequence]');

if (serviceSequence) {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  serviceSequence.querySelectorAll('.service-tags span').forEach((tag, index) => {
    tag.style.setProperty('--tag-delay', `${0.08 + index * 0.045}s`);
  });

  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    serviceSequence.classList.add('is-visible');
  } else {
    serviceSequence.classList.add('motion-ready');

    const serviceObserver = new IntersectionObserver(
      ([entry], observer) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      },
      {
        threshold: 0.28,
        rootMargin: '0px 0px -10% 0px',
      },
    );

    serviceObserver.observe(serviceSequence);
  }
}

const revealItems = document.querySelectorAll('[data-reveal]');

if (revealItems.length) {
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach((item) => item.classList.add('is-revealed'));
  } else {
    document.documentElement.classList.add('reveal-ready');

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -7% 0px',
      },
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  }
}

const workTimeline = document.querySelector('.work-with-you-steps');

if (workTimeline) {
  const workSteps = [...workTimeline.querySelectorAll('li')];
  let timelineFrame;

  const updateWorkTimeline = () => {
    timelineFrame = undefined;

    const triggerY = window.innerHeight * 0.52;
    const firstNumber = workSteps[0]?.querySelector('.work-step-number');
    const lastNumber = workSteps.at(-1)?.querySelector('.work-step-number');

    if (!firstNumber || !lastNumber) return;

    const firstRect = firstNumber.getBoundingClientRect();
    const lastRect = lastNumber.getBoundingClientRect();
    const firstCenter = firstRect.top + firstRect.height / 2;
    const lastCenter = lastRect.top + lastRect.height / 2;
    const distance = Math.max(lastCenter - firstCenter, 1);
    const progress = Math.min(Math.max((triggerY - firstCenter) / distance, 0), 1);

    workTimeline.style.setProperty('--work-progress', progress.toFixed(4));

    workSteps.forEach((step) => {
      const number = step.querySelector('.work-step-number');
      if (!number) return;

      const rect = number.getBoundingClientRect();
      const center = rect.top + rect.height / 2;
      step.classList.toggle('is-active', center <= triggerY + 1);
    });
  };

  const requestTimelineUpdate = () => {
    if (timelineFrame) return;
    timelineFrame = window.requestAnimationFrame(updateWorkTimeline);
  };

  window.addEventListener('scroll', requestTimelineUpdate, { passive: true });
  window.addEventListener('resize', requestTimelineUpdate);
  window.addEventListener('load', requestTimelineUpdate, { once: true });
  requestTimelineUpdate();
}
