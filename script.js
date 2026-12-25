document.addEventListener('DOMContentLoaded', () => {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Mobile navigation
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('main-nav');
  if (navToggle && nav) {
    navToggle.addEventListener('click', () => {
      const expanded = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!expanded));
      navToggle.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
      nav.classList.toggle('open', !expanded);
    });
    nav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Open navigation');
      });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        nav.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Open navigation');
      }
    });
  }

  // Gentle pointer tilt on the hero visual; no effect on touch-first devices.
  const heroStage = document.getElementById('hero-stage');
  if (heroStage && window.matchMedia('(pointer: fine)').matches) {
    heroStage.addEventListener('pointermove', (event) => {
      const rect = heroStage.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      heroStage.style.setProperty('--tilt-x', (y * -9).toFixed(1) + 'deg');
      heroStage.style.setProperty('--tilt-y', (x * 12).toFixed(1) + 'deg');
    });
    heroStage.addEventListener('pointerleave', () => {
      heroStage.style.setProperty('--tilt-x', '0deg');
      heroStage.style.setProperty('--tilt-y', '0deg');
    });
  }

  // Signal Hunt mini-game
  const board = document.getElementById('game-board');
  const cells = board ? Array.from(board.querySelectorAll('.signal-cell')) : [];
  const startButton = document.getElementById('game-start');
  const scoreEl = document.getElementById('score');
  const timeEl = document.getElementById('time');
  const bestEl = document.getElementById('best');
  const messageEl = document.getElementById('game-message');

  if (!board || !startButton || cells.length === 0) return;

  const GAME_LENGTH = 20;
  let score = 0;
  let timeLeft = GAME_LENGTH;
  let activeCell = -1;
  let playing = false;
  let clock = null;
  let signalClock = null;
  let best = 0;

  try {
    best = Number(window.localStorage.getItem('signal-hunt-best') || 0);
  } catch (_error) {
    best = 0;
  }

  const format = (value) => String(value).padStart(2, '0');
  const renderStats = () => {
    scoreEl.textContent = format(score);
    timeEl.textContent = format(timeLeft);
    bestEl.textContent = format(best);
  };

  const moveSignal = () => {
    cells.forEach((cell) => {
      cell.classList.remove('active');
      cell.setAttribute('aria-label', 'Empty signal cell');
    });
    let next = Math.floor(Math.random() * cells.length);
    if (cells.length > 1 && next === activeCell) next = (next + 1 + Math.floor(Math.random() * (cells.length - 1))) % cells.length;
    activeCell = next;
    cells[activeCell].classList.add('active');
    cells[activeCell].setAttribute('aria-label', 'Glowing signal — activate to score');
  };

  const stopClocks = () => {
    window.clearInterval(clock);
    window.clearInterval(signalClock);
    clock = null;
    signalClock = null;
  };

  const finishGame = () => {
    playing = false;
    stopClocks();
    cells.forEach((cell) => cell.classList.remove('active'));
    activeCell = -1;
    if (score > best) {
      best = score;
      try { window.localStorage.setItem('signal-hunt-best', String(best)); } catch (_error) { /* Storage can be disabled. */ }
      messageEl.textContent = 'New personal best. Nice signal hunting!';
    } else {
      messageEl.textContent = score > 0 ? 'Signal lost. Solid run — go again?' : 'No signal captured. Try another run!';
    }
    startButton.textContent = 'Run it back  →';
    renderStats();
  };

  const startGame = () => {
    stopClocks();
    score = 0;
    timeLeft = GAME_LENGTH;
    playing = true;
    renderStats();
    messageEl.textContent = 'Find the glowing cell!';
    startButton.textContent = 'Hunt in progress…';
    moveSignal();

    clock = window.setInterval(() => {
      timeLeft -= 1;
      renderStats();
      if (timeLeft <= 0) finishGame();
    }, 1000);

    const scheduleSignal = () => {
      window.clearInterval(signalClock);
      const interval = Math.max(420, 1150 - score * 35);
      signalClock = window.setInterval(() => {
        if (playing) moveSignal();
      }, interval);
    };
    scheduleSignal();

    // Store a fresh scheduler for each correct hit to gradually increase difficulty.
    board.dataset.reschedule = 'true';
  };

  board.addEventListener('click', (event) => {
    const cell = event.target.closest('.signal-cell');
    if (!playing || !cell || !board.contains(cell)) return;
    if (Number(cell.dataset.cell) === activeCell) {
      score += 1;
      messageEl.textContent = score >= 10 ? 'You're locked in. Keep going!' : 'Signal captured. Find the next one!';
      renderStats();
      moveSignal();
      window.clearInterval(signalClock);
      signalClock = window.setInterval(() => {
        if (playing) moveSignal();
      }, Math.max(420, 1150 - score * 35));
    } else {
      messageEl.textContent = 'Missed it. Track the glow!';
    }
  });

  startButton.addEventListener('click', () => {
    if (playing) return;
    startGame();
  });

  renderStats();
});
