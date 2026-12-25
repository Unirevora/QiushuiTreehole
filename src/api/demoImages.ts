// Local fixtures exercise the same blob URLs and image decoding as uploaded attachments.
const scenes = [
    [1600, 900, '#e98d69', '#ffe4ab', '#975969', '#442f49'],
    [600, 1000, '#658fb2', '#ffe6ce', '#627890', '#203953'],
    [900, 900, '#7aa39e', '#f8e6b2', '#447975', '#133d42'],
    [1500, 700, '#4f5285', '#eea69c', '#695577', '#302844'],
    [760, 1040, '#c7a66a', '#fff0bb', '#a07550', '#53372e'],
    [1400, 800, '#d77163', '#ffcb86', '#aa5143', '#51283a'],
] as const;

export function demoImage(id: number) {
    const scene = scenes[id - 1];
    if (!scene) return;
    const [width, height, sky, glow, hill, ink] = scene;
    const sun = id % 2 ? 65 : 35;
    const ripples = Array.from({ length: 24 }, (_, i) => {
        const x = sun + Math.sin(i * 11) * (2 + i / 5);
        return `<path d="M${x} ${62 + i * 1.42} h${1 + (i % 5)}"/>`;
    }).join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stop-color="${sky}"/><stop offset=".55" stop-color="${glow}"/><stop offset="1" stop-color="${hill}"/>
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#sky)"/>
      <ellipse cx="${sun}" cy="${24 + id * 3}" rx="${(7 * height) / width}" ry="7" fill="#fff5d5"/>
      <g transform="${id % 2 ? '' : 'translate(100) scale(-1 1)'}">
        <path fill="${hill}" opacity=".55" d="M0 41 Q18 26 42 45 T78 44 Q89 36 100 39 V58 H0Z"/>
        <path fill="${hill}" d="M0 56 Q16 35 39 49 T80 50 L100 44 V60 H0Z"/>
        <path fill="${ink}" d="M0 40 Q12 48 19 49 L44 60 H0Z M100 51 L78 61 H100Z"/>
        <path fill="${ink}" d="M0 77 Q12 80 23 88 L63 100 H0Z"/>
      </g>
      <g stroke="#fff2c8" stroke-width=".6" opacity=".62">${ripples}</g>
    </svg>`;
    return new Blob([svg], { type: 'image/svg+xml' });
}
