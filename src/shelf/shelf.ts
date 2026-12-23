import { BookCategory, BookSpec } from '../data/books';
import { buildCoverSVG, buildSpineHTML } from './covers';
import { sfx } from '../audio/sfx';

export interface ShelfCallbacks {
  onInspectBook: (book: BookSpec) => void;
  onActiveChange?: (book: BookSpec) => void;
}

interface BookNode {
  el: HTMLElement;
  innerEl: HTMLElement;
  book: BookSpec;
  currentAngle: number; // radians: 0 = spine facing front, PI/2 = cover facing front
  currentX: number;
  currentZ: number;
  currentY: number;
  hoverLift: number;
  tiltX: number;
  tiltY: number;
}

/**
 * Pure CSS 3D Bookshelf with exact geometric projection spacing (zero overlap),
 * frame-rate-independent exponential spring damping, and pointer tilt.
 */
export class BookshelfController {
  private allBooks: BookSpec[];
  private books: BookSpec[];
  private trackEl: HTMLElement;
  private viewportEl: HTMLElement;
  private callbacks: ShelfCallbacks;

  private nodes: BookNode[] = [];
  private activeIndex = 0;
  private targetScroll = 0; // continuous index float
  private currentScroll = 0;

  private isDragging = false;
  private dragStartX = 0;
  private dragStartScroll = 0;
  private dragMoved = false;

  private pointerNormX = 0;
  private pointerNormY = 0;

  private rafId = 0;
  private lastTime = performance.now();
  private paused = false;

  constructor(
    books: BookSpec[],
    viewportEl: HTMLElement,
    trackEl: HTMLElement,
    callbacks: ShelfCallbacks,
  ) {
    this.allBooks = books;
    this.books = [...books];
    this.viewportEl = viewportEl;
    this.trackEl = trackEl;
    this.callbacks = callbacks;

    this.buildDOM();
    this.bindEvents();
    this.syncCaption(this.books[this.activeIndex]);
    this.applyBookTheme(this.books[this.activeIndex]);
    this.startLoop();
  }

  public setCategory(cat: 'all' | BookCategory) {
    this.books = cat === 'all' ? [...this.allBooks] : this.allBooks.filter((b) => b.category === cat);
    this.activeIndex = 0;
    this.targetScroll = 0;
    this.currentScroll = 0;
    this.buildDOM();
    const active = this.books[0];
    if (active) {
      this.syncCaption(active);
      this.applyBookTheme(active);
    }
    const countEl = document.getElementById('shelf-count');
    if (countEl) {
      countEl.textContent = `${String(this.books.length).padStart(2, '0')} ĐẦU SÁCH`;
    }
  }

  public step(delta: number) {
    const next = Math.max(0, Math.min(this.books.length - 1, this.activeIndex + delta));
    if (next !== this.activeIndex) {
      this.selectIndex(next);
    }
  }

  public selectIndex(index: number) {
    const clamped = Math.max(0, Math.min(this.books.length - 1, index));
    if (clamped !== this.activeIndex) {
      sfx.playShelfTick();
    }
    this.activeIndex = clamped;
    this.targetScroll = clamped;
    const book = this.books[clamped];
    if (book) {
      this.syncCaption(book);
      this.applyBookTheme(book);
      this.callbacks.onActiveChange?.(book);
    }
  }

  public getActiveBook(): BookSpec {
    return this.books[this.activeIndex] || this.books[0];
  }

  public setPaused(p: boolean) {
    this.paused = p;
    if (!p) {
      this.lastTime = performance.now();
    }
  }

  private buildDOM() {
    this.trackEl.innerHTML = '';
    this.nodes = [];

    this.books.forEach((book, idx) => {
      const el = document.createElement('div');
      el.className = 'book-3d';
      el.style.setProperty('--bw', `${book.width}px`);
      el.style.setProperty('--bh', `${book.height}px`);
      el.style.setProperty('--bd', `${book.thickness}px`);

      el.innerHTML = `
        <div class="book-inner">
          <div class="book-face book-spine">${buildSpineHTML(book)}</div>
          <div class="book-face book-front">${buildCoverSVG(book)}</div>
          <div class="book-face book-back" style="background:${book.spineColor}"></div>
          <div class="book-face book-pages-right"></div>
          <div class="book-face book-pages-top"></div>
        </div>
        <div class="book-ground-shadow"></div>
      `;

      const innerEl = el.querySelector('.book-inner') as HTMLElement;

      const node: BookNode = {
        el,
        innerEl,
        book,
        currentAngle: idx === this.activeIndex ? Math.PI / 2 : 0,
        currentX: 0,
        currentZ: 0,
        currentY: 0,
        hoverLift: 0,
        tiltX: 0,
        tiltY: 0,
      };

      el.addEventListener('mouseenter', () => {
        if (idx !== this.activeIndex) {
          node.hoverLift = 1;
        }
      });
      el.addEventListener('mouseleave', () => {
        node.hoverLift = 0;
      });
      el.addEventListener('click', () => {
        if (this.dragMoved) return;
        if (idx === this.activeIndex) {
          this.callbacks.onInspectBook(book);
        } else {
          this.selectIndex(idx);
        }
      });

      this.trackEl.appendChild(el);
      this.nodes.push(node);
    });
  }

  private bindEvents() {
    // Pointer drag & active card tilt
    this.viewportEl.addEventListener('pointerdown', (e) => {
      this.isDragging = true;
      this.dragStartX = e.clientX;
      this.dragStartScroll = this.targetScroll;
      this.dragMoved = false;
      this.viewportEl.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', (e) => {
      const rect = this.viewportEl.getBoundingClientRect();
      this.pointerNormX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      this.pointerNormY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;

      if (!this.isDragging) return;
      const dx = e.clientX - this.dragStartX;
      if (Math.abs(dx) > 6) this.dragMoved = true;
      const nextScroll = this.dragStartScroll - dx / 130;
      this.targetScroll = Math.max(-0.25, Math.min(this.books.length - 0.75, nextScroll));
      const snapped = Math.max(0, Math.min(this.books.length - 1, Math.round(this.targetScroll)));
      if (snapped !== this.activeIndex) {
        this.activeIndex = snapped;
        sfx.playShelfTick();
        this.syncCaption(this.books[snapped]);
        this.applyBookTheme(this.books[snapped]);
      }
    });

    window.addEventListener('pointerup', () => {
      if (!this.isDragging) return;
      this.isDragging = false;
      this.viewportEl.classList.remove('is-dragging');
      this.targetScroll = this.activeIndex;
      setTimeout(() => {
        this.dragMoved = false;
      }, 40);
    });

    // Smooth wheel navigation
    let wheelAccum = 0;
    let wheelTimer: number | null = null;
    this.viewportEl.addEventListener(
      'wheel',
      (e) => {
        if (this.paused) return;
        e.preventDefault();
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        wheelAccum += delta;
        if (Math.abs(wheelAccum) >= 55) {
          this.step(wheelAccum > 0 ? 1 : -1);
          wheelAccum = 0;
        }
        if (wheelTimer) window.clearTimeout(wheelTimer);
        wheelTimer = window.setTimeout(() => {
          wheelAccum = 0;
        }, 140);
      },
      { passive: false },
    );
  }

  private syncCaption(book: BookSpec) {
    const eyebrow = document.getElementById('caption-eyebrow');
    const title = document.getElementById('caption-title');
    const sub = document.getElementById('caption-sub');
    const btn = document.getElementById('btn-inspect-book');
    if (eyebrow) eyebrow.textContent = book.eyebrow;
    if (title) {
      title.textContent = book.title;
      title.style.fontFamily = book.fontFamily;
    }
    if (sub) sub.textContent = book.subtitle;
    if (btn) {
      const span = btn.querySelector('span');
      if (span) {
        span.textContent = book.live ? 'Mở sách & Thí nghiệm 3D' : 'Xem thông tin sách';
      }
    }
  }

  private applyBookTheme(book: BookSpec) {
    document.documentElement.style.setProperty('--theme-accent', book.themeColor);
    document.documentElement.style.setProperty('--theme-highlight', book.accentColor);
  }

  private startLoop() {
    const tick = (now: number) => {
      this.rafId = requestAnimationFrame(tick);
      if (this.paused) return;

      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;

      // Exponential frame-rate independent spring smoothing
      const kScroll = 1 - Math.exp(-10.5 * dt);
      const kAngle = 1 - Math.exp(-9.0 * dt);
      const kPos = 1 - Math.exp(-11.0 * dt);
      const kTilt = 1 - Math.exp(-7.5 * dt);

      this.currentScroll += (this.targetScroll - this.currentScroll) * kScroll;

      const gap = 14;
      // 1. Compute target angles & projected widths using exact geometry:
      //    projectedWidth = thickness * cos(theta) + width * sin(theta)
      const projectedWidths: number[] = [];
      for (let i = 0; i < this.nodes.length; i++) {
        const node = this.nodes[i];
        const dist = Math.abs(i - this.currentScroll);
        // Active book rotates smoothly to PI/2 (front cover facing viewer)
        const openness = Math.max(0, 1 - dist * 1.15);
        const smoothOpen = openness * openness * (3 - 2 * openness);
        const targetAngle = smoothOpen * (Math.PI / 2);

        node.currentAngle += (targetAngle - node.currentAngle) * kAngle;

        const wProj =
          node.book.thickness * Math.cos(node.currentAngle) +
          node.book.width * Math.sin(node.currentAngle);
        projectedWidths.push(wProj);
      }

      // 2. Compute cumulative X positions centered on the active continuous scroll position
      const centers: number[] = new Array(this.nodes.length).fill(0);
      let cursor = 0;
      for (let i = 0; i < this.nodes.length; i++) {
        const w = projectedWidths[i];
        centers[i] = cursor + w / 2;
        cursor += w + gap;
      }

      // Interpolate focal center at currentScroll
      const lowIdx = Math.max(0, Math.min(this.nodes.length - 1, Math.floor(this.currentScroll)));
      const highIdx = Math.max(0, Math.min(this.nodes.length - 1, Math.ceil(this.currentScroll)));
      const frac = this.currentScroll - lowIdx;
      const focalX =
        centers.length > 0
          ? centers[lowIdx] + (centers[highIdx] - centers[lowIdx]) * frac
          : 0;

      // 3. Apply transforms
      for (let i = 0; i < this.nodes.length; i++) {
        const node = this.nodes[i];
        const isActive = i === this.activeIndex;
        const dist = Math.abs(i - this.currentScroll);
        const openness = Math.max(0, 1 - dist * 1.15);

        const targetX = centers[i] - focalX;
        // Pull active book forward slightly so it feels presented to the reader;
        // keep all book bottoms resting cleanly on top of the oak plank
        const targetZ = openness * 72 + node.hoverLift * 18;
        const targetY = -12 - openness * 14 - node.hoverLift * 10;

        node.currentX += (targetX - node.currentX) * kPos;
        node.currentZ += (targetZ - node.currentZ) * kPos;
        node.currentY += (targetY - node.currentY) * kPos;

        const targetTiltY = isActive ? this.pointerNormX * 8.5 : 0;
        const targetTiltX = isActive ? -this.pointerNormY * 5.5 : 0;
        node.tiltX += (targetTiltX - node.tiltX) * kTilt;
        node.tiltY += (targetTiltY - node.tiltY) * kTilt;

        // Angle in degrees: 0deg shows spine, -90deg shows front cover facing user
        const rotYDeg = -(node.currentAngle * 180) / Math.PI + node.tiltY;

        node.el.style.transform = `translate3d(${node.currentX.toFixed(2)}px, ${node.currentY.toFixed(2)}px, ${node.currentZ.toFixed(2)}px)`;
        node.innerEl.style.transform = `rotateX(${node.tiltX.toFixed(2)}deg) rotateY(${rotYDeg.toFixed(2)}deg)`;
        node.el.style.zIndex = String(100 - Math.round(dist * 10));
        node.el.classList.toggle('is-active', isActive);
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy() {
    cancelAnimationFrame(this.rafId);
  }
}
