import './styles/main.css';
import { BOOKS, BookCategory, BookSpec } from './data/books';
import { BookshelfController } from './shelf/shelf';
import { buildCoverSVG } from './shelf/covers';
import { BookStage, CameraPreset, LightingMode } from './stage/bookStage';
import { sfx } from './audio/sfx';

// =========================================================
// DOM REFERENCES
// =========================================================
const shelfView = document.getElementById('shelf-view')!;
const stageView = document.getElementById('stage-view')!;
const detailSheet = document.getElementById('detail-sheet')!;

const shelfViewport = document.getElementById('shelf-viewport')!;
const shelfTrack = document.getElementById('shelf-track')!;
const filterButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.filter-btn'));
const filterPillBg = document.getElementById('filter-pill-bg')!;

let inspectingBook: BookSpec = BOOKS[0];
let bookStage: BookStage | null = null;

// =========================================================
// 1. SLIDING FILTER PILL HELPER
// =========================================================
function positionFilterPill(activeBtn: HTMLButtonElement) {
  filterPillBg.style.width = `${activeBtn.offsetWidth}px`;
  filterPillBg.style.transform = `translateX(${activeBtn.offsetLeft - 4}px)`;
}

// =========================================================
// 2. BOOKSHELF CONTROLLER
// =========================================================
const shelf = new BookshelfController(BOOKS, shelfViewport, shelfTrack, {
  onInspectBook: (book) => openDetailSheet(book),
});

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterButtons.forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    positionFilterPill(btn);
    sfx.playShelfTick();
    shelf.setCategory(btn.dataset.cat as 'all' | BookCategory);
  });
});

window.addEventListener('load', () => {
  const active = filterButtons.find((b) => b.classList.contains('is-active'));
  if (active) positionFilterPill(active);
});
window.addEventListener('resize', () => {
  const active = filterButtons.find((b) => b.classList.contains('is-active'));
  if (active) positionFilterPill(active);
});

document.getElementById('btn-prev')?.addEventListener('click', () => shelf.step(-1));
document.getElementById('btn-next')?.addEventListener('click', () => shelf.step(1));
document.getElementById('btn-inspect-book')?.addEventListener('click', () => {
  openDetailSheet(shelf.getActiveBook());
});

// Sound toggle sync across Shelf & Stage
const shelfSoundBtn = document.getElementById('shelf-sound-btn')!;
const dockSoundBtn = document.getElementById('dock-sound-btn')!;
function toggleSound() {
  sfx.enabled = !sfx.enabled;
  shelfSoundBtn.classList.toggle('is-muted', !sfx.enabled);
  dockSoundBtn.classList.toggle('is-on', sfx.enabled);
  dockSoundBtn.style.opacity = sfx.enabled ? '1' : '0.45';
}
shelfSoundBtn.addEventListener('click', toggleSound);
dockSoundBtn.addEventListener('click', toggleSound);

// =========================================================
// 3. BOOK DETAIL SHEET (EDITORIAL OVERLAY)
// =========================================================
function openDetailSheet(book: BookSpec) {
  inspectingBook = book;
  sfx.playPageFlip();

  (document.getElementById('detail-status')!).textContent = book.live
    ? 'BẢN TƯƠNG TÁC 3D'
    : 'SẮP RA MẮT';
  (document.getElementById('detail-grade')!).textContent = book.grade;
  const titleEl = document.getElementById('detail-title')!;
  titleEl.textContent = `${book.title} 12`;
  titleEl.style.fontFamily = book.fontFamily;
  (document.getElementById('detail-desc')!).textContent = book.description;
  (document.getElementById('detail-chapter-count')!).textContent = `${String(book.chapters.length).padStart(2, '0')} CHƯƠNG`;

  const chList = document.getElementById('detail-chapters')!;
  chList.innerHTML = book.chapters
    .map(
      (ch) => `
      <li>
        <span class="ch-num">${ch.num}</span>
        <span>${ch.title}</span>
        <span class="ch-tag ${ch.interactive ? '' : 'is-soon'}">${ch.interactive ? '3D LAB · ' + ch.pages : ch.pages}</span>
      </li>
    `,
    )
    .join('');

  const launchBtn = document.getElementById('btn-launch-3d') as HTMLButtonElement;
  const noteEl = document.getElementById('detail-note')!;
  if (book.live) {
    launchBtn.querySelector('span')!.textContent = 'MỞ SÁCH TRÊN BÀN 3D';
    noteEl.textContent = 'Bao gồm 2 phòng thí nghiệm Vật lí 3D tương tác trực tiếp';
  } else {
    launchBtn.querySelector('span')!.textContent = 'TRẢI NGHIỆM BẢN MẪU VẬT LÍ 3D';
    noteEl.textContent = 'Môn này đang hoàn thiện nội dung — nhấn để mở bản mẫu Vật Lí 3D';
  }

  const coverStage = document.getElementById('detail-cover-stage')!;
  coverStage.innerHTML = buildCoverSVG(book);

  detailSheet.classList.add('is-open');
  detailSheet.setAttribute('aria-hidden', 'false');
}

function closeDetailSheet() {
  if (detailSheet.contains(document.activeElement)) {
    (document.activeElement as HTMLElement).blur();
  }
  detailSheet.classList.remove('is-open');
  detailSheet.setAttribute('aria-hidden', 'true');
}

document.getElementById('btn-close-detail')?.addEventListener('click', closeDetailSheet);
document.getElementById('detail-backdrop')?.addEventListener('click', closeDetailSheet);

// =========================================================
// 4. LAUNCH 3D STUDY DESK STAGE
// =========================================================
function ensureBookStage(): BookStage {
  if (!bookStage) {
    bookStage = new BookStage(
      document.getElementById('webgl-container')!,
      document.getElementById('css3d-container')!,
      document.getElementById('lab-controls-panel')!,
      (spread, index, total) => {
        (document.getElementById('page-num')!).textContent = `${String(index + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
        (document.getElementById('page-label')!).textContent = spread.shortTitle;
        (document.getElementById('crumb-lesson')!).textContent = `Bài ${index + 1}: ${spread.title}`;
      },
    );
  }
  return bookStage;
}

function enterStage(book: BookSpec) {
  const targetBook = book.live ? book : BOOKS[0];
  closeDetailSheet();
  shelf.setPaused(true);

  const stage = ensureBookStage();
  stage.openBook(targetBook, 0);
  stage.start();

  shelfView.classList.remove('is-active');
  stageView.classList.add('is-active');
}

function returnToShelf() {
  sfx.playPageFlip();
  bookStage?.stop();
  settingsPopover.classList.remove('is-open');

  stageView.classList.remove('is-active');
  shelfView.classList.add('is-active');
  shelf.setPaused(false);
}

document.getElementById('btn-launch-3d')?.addEventListener('click', () => {
  enterStage(inspectingBook);
});

document.getElementById('hud-back-shelf')?.addEventListener('click', returnToShelf);

// Stage Dock Controls
document.getElementById('dock-prev-page')?.addEventListener('click', () => bookStage?.prevSpread());
document.getElementById('dock-next-page')?.addEventListener('click', () => bookStage?.nextSpread());

document.querySelectorAll<HTMLButtonElement>('.dock-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    bookStage?.setCameraPreset(btn.dataset.cam as CameraPreset);
  });
});

// Lighting Mode Toggle (Daylight / Cozy Night Lamp)
const lightingBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('#lighting-segment .seg-btn'));
function applyLighting(mode: LightingMode) {
  bookStage?.setLightingMode(mode);
  lightingBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.mode === mode));
}

lightingBtns.forEach((btn) => {
  btn.addEventListener('click', () => applyLighting(btn.dataset.mode as LightingMode));
});

document.getElementById('dock-theme-btn')?.addEventListener('click', () => {
  const next: LightingMode = bookStage?.getLightingMode() === 'day' ? 'night' : 'day';
  applyLighting(next);
});

// Settings Popover & Pomodoro Timer
const settingsPopover = document.getElementById('settings-popover')!;
document.getElementById('hud-settings-toggle')?.addEventListener('click', () => {
  const open = settingsPopover.classList.toggle('is-open');
  settingsPopover.setAttribute('aria-hidden', String(!open));
});

let pomoSeconds = 25 * 60;
let pomoTimer: number | null = null;
const pomoTimeEl = document.getElementById('pomo-time')!;
const pomoToggleBtn = document.getElementById('pomo-toggle')!;

function renderPomo() {
  const m = Math.floor(pomoSeconds / 60);
  const s = pomoSeconds % 60;
  pomoTimeEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

pomoToggleBtn.addEventListener('click', () => {
  if (pomoTimer) {
    window.clearInterval(pomoTimer);
    pomoTimer = null;
    pomoToggleBtn.textContent = 'Tiếp tục';
  } else {
    pomoToggleBtn.textContent = 'Tạm dừng';
    pomoTimer = window.setInterval(() => {
      if (pomoSeconds > 0) {
        pomoSeconds--;
        renderPomo();
      }
    }, 1000);
  }
});

document.getElementById('pomo-reset')?.addEventListener('click', () => {
  if (pomoTimer) {
    window.clearInterval(pomoTimer);
    pomoTimer = null;
  }
  pomoSeconds = 25 * 60;
  pomoToggleBtn.textContent = 'Bắt đầu';
  renderPomo();
});

// =========================================================
// 5. KEYBOARD SHORTCUTS
// =========================================================
window.addEventListener('keydown', (e) => {
  if (detailSheet.classList.contains('is-open')) {
    if (e.key === 'Escape') closeDetailSheet();
    if (e.key === 'Enter') enterStage(inspectingBook);
    return;
  }

  if (shelfView.classList.contains('is-active')) {
    if (e.key === 'ArrowRight') shelf.step(1);
    else if (e.key === 'ArrowLeft') shelf.step(-1);
    else if (e.key === 'Enter') openDetailSheet(shelf.getActiveBook());
  } else if (stageView.classList.contains('is-active')) {
    if (e.key === 'Escape') returnToShelf();
    else if (e.key === 'ArrowRight') bookStage?.nextSpread();
    else if (e.key === 'ArrowLeft') bookStage?.prevSpread();
  }
});
