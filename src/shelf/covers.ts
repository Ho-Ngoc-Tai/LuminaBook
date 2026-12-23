import { BookSpec } from '../data/books';

/**
 * Generates bespoke archival editorial SVG illustrations for each subject cover.
 * Clean hairline vector linework + geometric accents — zero generic clip-art.
 */
function renderSubjectArtwork(book: BookSpec): string {
  const ink = book.coverInk;
  const accent = book.accentColor;

  switch (book.artKind) {
    case 'physics':
      return `
        <g stroke="${ink}" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <!-- Blueprint coordinate grid -->
          <g opacity="0.14" stroke-width="0.6">
            <line x1="28" y1="158" x2="220" y2="158"/>
            <line x1="28" y1="188" x2="220" y2="188"/>
            <line x1="28" y1="218" x2="220" y2="218"/>
            <line x1="28" y1="248" x2="220" y2="248"/>
            <line x1="76" y1="138" x2="76" y2="270"/>
            <line x1="124" y1="138" x2="124" y2="270"/>
            <line x1="172" y1="138" x2="172" y2="270"/>
          </g>
          <!-- Orbital rings & molecular lattice -->
          <ellipse cx="124" cy="204" rx="68" ry="26" stroke-width="1.1" opacity="0.7" transform="rotate(-18 124 204)"/>
          <ellipse cx="124" cy="204" rx="68" ry="26" stroke-width="1.1" opacity="0.7" transform="rotate(34 124 204)"/>
          <circle cx="124" cy="204" r="46" stroke-dasharray="2.5 3.5" stroke-width="0.9" opacity="0.45"/>
          <!-- Central thermal wave -->
          <path d="M 38 204 Q 60 172, 82 204 T 126 204 T 170 204 T 210 204" stroke="${accent}" stroke-width="2.1"/>
          <!-- Nucleus & particles -->
          <circle cx="124" cy="204" r="9" fill="${accent}" stroke="${ink}" stroke-width="1.4"/>
          <circle cx="176" cy="182" r="4.5" fill="${ink}"/>
          <circle cx="72" cy="224" r="4" fill="${ink}" opacity="0.85"/>
          <circle cx="152" cy="242" r="3.5" fill="${accent}"/>
          <!-- Pendulum arc at top -->
          <path d="M 92 266 A 48 48 0 0 0 156 266" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.5"/>
          <text x="124" y="286" text-anchor="middle" fill="${ink}" stroke="none" font-family="'JetBrains Mono', monospace" font-size="8.5" letter-spacing="1.6" opacity="0.65">E = 3/2 · kBT · ΔU = Q + A</text>
        </g>
      `;

    case 'chemistry':
      return `
        <g stroke="${ink}" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <!-- Benzene ring -->
          <polygon points="124,154 162,176 162,220 124,242 86,220 86,176" stroke-width="1.6"/>
          <polygon points="124,165 153,182 153,214 124,231 95,214 95,182" stroke="${accent}" stroke-width="1.2" stroke-dasharray="4 3"/>
          <circle cx="124" cy="198" r="18" stroke-width="1" opacity="0.6"/>
          <!-- Side bonds -->
          <line x1="124" y1="154" x2="124" y2="132" stroke-width="1.3"/>
          <line x1="162" y1="176" x2="184" y2="164" stroke-width="1.3"/>
          <line x1="86" y1="220" x2="64" y2="232" stroke-width="1.3"/>
          <circle cx="124" cy="130" r="5" fill="${accent}" stroke="${ink}" stroke-width="1.2"/>
          <circle cx="186" cy="162" r="4.5" fill="${ink}"/>
          <circle cx="62" cy="234" r="4.5" fill="${ink}"/>
          <text x="124" y="276" text-anchor="middle" fill="${ink}" stroke="none" font-family="'JetBrains Mono', monospace" font-size="8.5" letter-spacing="1.5" opacity="0.65">C6H6 · sp² · HYBRIDIZATION</text>
        </g>
      `;

    case 'math':
      return `
        <g stroke="${ink}" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <!-- Oxyz Axes -->
          <line x1="124" y1="138" x2="124" y2="256" stroke-width="0.9" opacity="0.45"/>
          <line x1="48" y1="210" x2="202" y2="210" stroke-width="0.9" opacity="0.45"/>
          <line x1="78" y1="254" x2="174" y2="158" stroke-width="0.9" opacity="0.45"/>
          <!-- Wireframe icosahedron / pyramid -->
          <polygon points="124,146 178,226 70,226" stroke-width="1.6"/>
          <polygon points="124,146 154,244 70,226" stroke="${accent}" stroke-width="1.2"/>
          <line x1="178" y1="226" x2="154" y2="244" stroke-width="1.3"/>
          <!-- Smooth cubic curve -->
          <path d="M 48 242 C 88 242, 92 168, 124 198 S 164 156, 200 162" stroke="${accent}" stroke-width="2"/>
          <circle cx="124" cy="198" r="4" fill="${ink}"/>
          <text x="124" y="280" text-anchor="middle" fill="${ink}" stroke="none" font-family="'JetBrains Mono', monospace" font-size="8.5" letter-spacing="1.4" opacity="0.65">∫ f(x)dx · Oxyz SPACE</text>
        </g>
      `;

    case 'biology':
      return `
        <g stroke="${ink}" fill="none" stroke-linecap="round">
          <!-- Double helix -->
          <path d="M 88 142 C 160 162, 160 188, 88 208 C 160 228, 160 250, 88 268" stroke-width="1.8"/>
          <path d="M 160 142 C 88 162, 88 188, 160 208 C 88 228, 88 250, 160 268" stroke="${accent}" stroke-width="1.8"/>
          <line x1="99" y1="156" x2="149" y2="156" stroke-width="1" opacity="0.7"/>
          <line x1="106" y1="174" x2="142" y2="174" stroke-width="1" opacity="0.7"/>
          <line x1="106" y1="194" x2="142" y2="194" stroke-width="1" opacity="0.7"/>
          <line x1="99" y1="222" x2="149" y2="222" stroke-width="1" opacity="0.7"/>
          <line x1="106" y1="242" x2="142" y2="242" stroke-width="1" opacity="0.7"/>
          <circle cx="124" cy="174" r="3" fill="${accent}" stroke="none"/>
          <circle cx="124" cy="222" r="3" fill="${ink}" stroke="none"/>
          <text x="124" y="288" text-anchor="middle" fill="${ink}" stroke="none" font-family="'JetBrains Mono', monospace" font-size="8.5" letter-spacing="1.5" opacity="0.65">5' — A·T·G·C — 3'</text>
        </g>
      `;

    case 'literature':
      return `
        <g stroke="${ink}" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <!-- Archival ornament frame -->
          <circle cx="124" cy="202" r="52" stroke-width="1" opacity="0.5"/>
          <circle cx="124" cy="202" r="44" stroke="${accent}" stroke-width="1.2" stroke-dasharray="2 4"/>
          <!-- Minimalist fountain nib & ink wave -->
          <path d="M 124 156 L 142 204 L 124 242 L 106 204 Z" stroke-width="1.5"/>
          <line x1="124" y1="156" x2="124" y2="204" stroke="${accent}" stroke-width="1.4"/>
          <circle cx="124" cy="204" r="3.5" fill="${accent}" stroke="none"/>
          <path d="M 66 254 Q 95 244, 124 254 T 182 254" stroke="${accent}" stroke-width="1.4"/>
          <text x="124" y="282" text-anchor="middle" fill="${ink}" stroke="none" font-family="'Newsreader', serif" font-style="italic" font-size="10.5" opacity="0.72">Tác phẩm & Thi pháp</text>
        </g>
      `;

    case 'english':
      return `
        <g stroke="${ink}" fill="none" stroke-linecap="round">
          <circle cx="124" cy="202" r="50" stroke-width="1.5"/>
          <ellipse cx="124" cy="202" rx="26" ry="50" stroke-width="1.1" opacity="0.75"/>
          <line x1="74" y1="202" x2="174" y2="202" stroke-width="1.1" opacity="0.75"/>
          <path d="M 82 178 Q 124 188, 166 178" stroke-width="1" opacity="0.6"/>
          <path d="M 82 226 Q 124 216, 166 226" stroke-width="1" opacity="0.6"/>
          <rect x="86" y="191" width="76" height="22" rx="11" fill="${book.coverBg}" stroke="${ink}" stroke-width="1.2"/>
          <text x="124" y="205.5" text-anchor="middle" fill="${ink}" stroke="none" font-family="'JetBrains Mono', monospace" font-size="9.5" font-weight="600">/ˈlɪŋ.ɡwɪst/</text>
          <text x="124" y="278" text-anchor="middle" fill="${ink}" stroke="none" font-family="'JetBrains Mono', monospace" font-size="8.5" letter-spacing="1.5" opacity="0.7">ACADEMIC · C1 STUDIO</text>
        </g>
      `;

    case 'informatics':
      return `
        <g stroke="${ink}" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <!-- Binary tree graph -->
          <line x1="124" y1="158" x2="86" y2="196" stroke-width="1.3" opacity="0.75"/>
          <line x1="124" y1="158" x2="162" y2="196" stroke-width="1.3" opacity="0.75"/>
          <line x1="86" y1="196" x2="64" y2="236" stroke-width="1.2" opacity="0.65"/>
          <line x1="86" y1="196" x2="108" y2="236" stroke-width="1.2" opacity="0.65"/>
          <line x1="162" y1="196" x2="140" y2="236" stroke-width="1.2" opacity="0.65"/>
          <line x1="162" y1="196" x2="184" y2="236" stroke="${accent}" stroke-width="1.6"/>
          <circle cx="124" cy="158" r="8" fill="${accent}" stroke="${ink}" stroke-width="1.4"/>
          <circle cx="86" cy="196" r="6.5" fill="${book.coverBg}" stroke="${ink}" stroke-width="1.4"/>
          <circle cx="162" cy="196" r="6.5" fill="${book.coverBg}" stroke="${accent}" stroke-width="1.6"/>
          <circle cx="64" cy="236" r="5" fill="${ink}"/>
          <circle cx="108" cy="236" r="5" fill="${ink}"/>
          <circle cx="140" cy="236" r="5" fill="${ink}"/>
          <circle cx="184" cy="236" r="6" fill="${accent}"/>
          <text x="124" y="276" text-anchor="middle" fill="${ink}" stroke="none" font-family="'JetBrains Mono', monospace" font-size="8.5" letter-spacing="1.4" opacity="0.7">&gt; O(log n) · GRAPH 3D</text>
        </g>
      `;

    case 'history':
      return `
        <g stroke="${ink}" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <!-- Compass rose -->
          <circle cx="124" cy="202" r="48" stroke-width="1.2" opacity="0.6"/>
          <circle cx="124" cy="202" r="36" stroke="${accent}" stroke-width="0.9" stroke-dasharray="3 3"/>
          <polygon points="124,144 134,192 182,202 134,212 124,260 114,212 66,202 114,192" stroke-width="1.4"/>
          <polygon points="124,144 134,192 124,202" fill="${accent}" stroke="none"/>
          <polygon points="124,260 114,212 124,202" fill="${ink}" stroke="none" opacity="0.7"/>
          <text x="124" y="282" text-anchor="middle" fill="${ink}" stroke="none" font-family="'JetBrains Mono', monospace" font-size="8.5" letter-spacing="1.6" opacity="0.68">NIÊN BIỂU · 1945 – 2026</text>
        </g>
      `;
  }
}

export function buildCoverSVG(book: BookSpec): string {
  const statusBadge = book.live
    ? `<g>
         <rect x="150" y="22" width="76" height="20" rx="10" fill="${book.accentColor}" />
         <text x="188" y="35" text-anchor="middle" fill="#fffaf2" font-family="'JetBrains Mono', monospace" font-size="8" font-weight="600" letter-spacing="0.8">3D LIVE</text>
       </g>`
    : `<g opacity="0.7">
         <rect x="148" y="22" width="78" height="20" rx="10" fill="none" stroke="${book.coverInk}" stroke-width="0.8" />
         <text x="187" y="35" text-anchor="middle" fill="${book.coverInk}" font-family="'JetBrains Mono', monospace" font-size="7.5" letter-spacing="0.6">SẮP RA MẮT</text>
       </g>`;

  return `
    <svg class="book-cover-svg" viewBox="0 0 248 356" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sheen-${book.id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.14"/>
          <stop offset="45%" stop-color="#ffffff" stop-opacity="0"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0.24"/>
        </linearGradient>
        <linearGradient id="hinge-${book.id}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#000000" stop-opacity="0.34"/>
          <stop offset="6%" stop-color="#ffffff" stop-opacity="0.14"/>
          <stop offset="10%" stop-color="#000000" stop-opacity="0.18"/>
          <stop offset="15%" stop-color="#000000" stop-opacity="0"/>
        </linearGradient>
      </defs>

      <!-- Cloth hardcover base -->
      <rect width="248" height="356" rx="4" fill="${book.coverBg}" />
      <rect width="248" height="356" rx="4" fill="url(#sheen-${book.id})" />
      <!-- Bookbinding hinge crease -->
      <rect width="248" height="356" rx="4" fill="url(#hinge-${book.id})" />

      <!-- Editorial inner hairline frame -->
      <rect x="16" y="14" width="218" height="328" rx="2" fill="none" stroke="${book.coverInk}" stroke-opacity="0.22" stroke-width="0.9" />
      <line x1="26" y1="54" x2="224" y2="54" stroke="${book.coverInk}" stroke-opacity="0.2" stroke-width="0.8" />
      <line x1="26" y1="308" x2="224" y2="308" stroke="${book.coverInk}" stroke-opacity="0.2" stroke-width="0.8" />

      <!-- Top edition label -->
      <text x="26" y="35" fill="${book.coverInk}" opacity="0.72" font-family="'JetBrains Mono', monospace" font-size="8" letter-spacing="1.4">TẬP 12 · 2026</text>
      ${statusBadge}

      <!-- Display Title -->
      <text x="26" y="96" fill="${book.coverInk}" font-family="${book.fontFamily}" font-size="34" font-weight="700" letter-spacing="-0.5">${book.title}</text>
      <text x="26" y="116" fill="${book.coverInk}" opacity="0.72" font-family="'Be Vietnam Pro', sans-serif" font-size="9.5" letter-spacing="0.4">Sách Giáo Khoa Tương Tác Không Gian</text>

      <!-- Custom Subject Vector Illustration -->
      ${renderSubjectArtwork(book)}

      <!-- Bottom Publisher Imprint -->
      <text x="26" y="328" fill="${book.coverInk}" opacity="0.68" font-family="'JetBrains Mono', monospace" font-size="7.5" letter-spacing="1.6">LUMINABOOK PRESS</text>
      <text x="224" y="328" text-anchor="end" fill="${book.accentColor}" font-family="'JetBrains Mono', monospace" font-size="8.5" font-weight="600">№ 01</text>
    </svg>
  `;
}

export function buildSpineHTML(book: BookSpec): string {
  return `
    <div class="spine-inner" style="background:${book.spineColor}; color:${book.coverInk}">
      <div class="spine-band top" style="background:${book.accentColor}"></div>
      <div class="spine-badge">${book.live ? '3D' : '12'}</div>
      <div class="spine-title" style="font-family:${book.fontFamily}">${book.spineTitle}</div>
      <div class="spine-footer">LB</div>
      <div class="spine-band bottom" style="background:${book.accentColor}"></div>
    </div>
  `;
}
