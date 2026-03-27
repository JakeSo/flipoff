import { Board } from './Board.js';
import { SoundEngine } from './SoundEngine.js';
import { MessageRotator } from './MessageRotator.js';
import { KeyboardController } from './KeyboardController.js';

document.addEventListener('DOMContentLoaded', () => {
  const boardContainer = document.getElementById('board-container');
  const soundEngine = new SoundEngine();
  const board = new Board(boardContainer, soundEngine);
  const rotator = new MessageRotator(board);
  const keyboard = new KeyboardController(rotator, soundEngine);

  // Initialize audio on first user interaction (browser autoplay policy)
  let audioInitialized = false;
  const initAudio = async () => {
    if (audioInitialized) return;
    audioInitialized = true;
    await soundEngine.init();
    soundEngine.resume();
    document.removeEventListener('click', initAudio);
    document.removeEventListener('keydown', initAudio);
  };
  document.addEventListener('click', initAudio);
  document.addEventListener('keydown', initAudio);

  // Start message rotation
  rotator.start();

  // Volume toggle button in header
  const volumeBtn = document.getElementById('volume-btn');
  if (volumeBtn) {
    volumeBtn.addEventListener('click', () => {
      initAudio();
      const muted = soundEngine.toggleMute();
      volumeBtn.classList.toggle('muted', muted);
    });
  }

  // "Get Early Access" button: scroll to board and go fullscreen
  const ctaBtn = document.getElementById('cta-btn');
  if (ctaBtn) {
    ctaBtn.addEventListener('click', (e) => {
      e.preventDefault();
      initAudio();
      boardContainer.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => {
        document.documentElement.requestFullscreen().catch(() => {});
      }, 400);
    });
  }

  // --- Fullscreen exit button ---
  const exitBtn = document.createElement('button');
  exitBtn.className = 'fullscreen-exit-btn';
  exitBtn.title = 'Back to page';
  exitBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"></line>
    <line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>`;
  exitBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    document.body.classList.remove('fullscreen-active');
    if (document.fullscreenElement) document.exitFullscreen();
  });
  document.body.appendChild(exitBtn);

  // --- Swipe gestures on the board for prev/next ---
  const boardEl = board.boardEl;
  let swipeStartX = 0;
  let swipeStartY = 0;

  boardEl.addEventListener('touchstart', (e) => {
    swipeStartX = e.touches[0].clientX;
    swipeStartY = e.touches[0].clientY;
  }, { passive: true });

  boardEl.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - swipeStartX;
    const dy = e.changedTouches[0].clientY - swipeStartY;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      dx > 0 ? rotator.prev() : rotator.next();
    }
  }, { passive: true });

  // --- Mobile edit FAB ---
  const editFab = document.createElement('button');
  editFab.className = 'edit-fab';
  editFab.title = 'Edit message';
  editFab.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
  </svg>`;
  boardEl.appendChild(editFab);

  // --- Edit drawer ---
  const editDrawer = document.createElement('div');
  editDrawer.className = 'edit-drawer';
  editDrawer.innerHTML = `
    <div class="edit-drawer-handle"></div>
    <div class="edit-drawer-title">Edit Message</div>
    <div class="edit-fields">
      ${[0, 1, 2, 3, 4].map((i) => `<input
        type="text"
        class="edit-field"
        placeholder="Line ${i + 1}"
        maxlength="22"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="characters"
        spellcheck="false"
      >`).join('')}
    </div>
    <div class="edit-drawer-actions">
      <button class="edit-cancel-btn">Cancel</button>
      <button class="edit-apply-btn">Display</button>
    </div>
  `;
  document.body.appendChild(editDrawer);

  const editFields = editDrawer.querySelectorAll('.edit-field');

  // Uppercase-transform as user types
  editFields.forEach((input) => {
    input.addEventListener('input', () => {
      const pos = input.selectionStart;
      input.value = input.value.toUpperCase();
      input.setSelectionRange(pos, pos);
    });
  });

  // Open drawer: pre-fill with current message lines
  editFab.addEventListener('click', (e) => {
    e.stopPropagation();
    const lines = rotator.getCurrentLines();
    editFields.forEach((input, i) => {
      input.value = lines[i] || '';
    });
    editDrawer.classList.add('open');
    // Focus first non-empty field, or first field
    const firstFocus = Array.from(editFields).find((f) => f.value === '') || editFields[0];
    setTimeout(() => firstFocus.focus(), 100);
  });

  // Cancel
  editDrawer.querySelector('.edit-cancel-btn').addEventListener('click', () => {
    editDrawer.classList.remove('open');
  });

  // Apply
  editDrawer.querySelector('.edit-apply-btn').addEventListener('click', () => {
    const lines = Array.from(editFields).map((f) => f.value.toUpperCase());
    rotator.displayCustom(lines);
    editDrawer.classList.remove('open');
  });

  // Close drawer when tapping outside
  document.addEventListener('click', (e) => {
    if (editDrawer.classList.contains('open') && !editDrawer.contains(e.target) && e.target !== editFab) {
      editDrawer.classList.remove('open');
    }
  });
});
