// Club crests drawn as inline SVG. Each club has its own shape and mark.
// Real clubs and countries get an original crest built from their colors and code.
import { CLUBS } from './clubs.js';
import { NATIONS } from './nations.js';

const SHIELD = 'M32 3 L59 11 V33 C59 47 47 57 32 62 C17 57 5 47 5 33 V11 Z';
const SHIELD_IN = 'M32 8 L54 14.5 V33 C54 44.5 44 53 32 57.2 C20 53 10 44.5 10 33 V14.5 Z';

function wrap(inner, c1, c2, c3) {
  return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" class="crest-svg" aria-hidden="true">
  <defs><linearGradient id="g${c1.slice(1)}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
  </linearGradient></defs>
  <path d="${SHIELD}" fill="${c3}" stroke="${c1}" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="${SHIELD_IN}" fill="url(#g${c1.slice(1)})" opacity="0.95"/>
  ${inner}
</svg>`;
}


const PROC_CRESTS = {};
for (const c of CLUBS) PROC_CRESTS[c.crest] = { colors: c.colors, code: c.short, pattern: c.pattern };
for (const n of NATIONS) PROC_CRESTS[n.crest] = { colors: n.colors, code: n.short, pattern: n.pattern };

function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function patternSvg(pattern, color) {
  if (pattern === 'stripes') {
    let out = '';
    for (let x = 8; x < 62; x += 12) out += `<rect x="${x}" y="0" width="6" height="64" fill="${color}"/>`;
    return out;
  }
  if (pattern === 'hoops') {
    let out = '';
    for (let y = 8; y < 62; y += 12) out += `<rect x="0" y="${y}" width="64" height="6" fill="${color}"/>`;
    return out;
  }
  if (pattern === 'sash') return `<path d="M-4 46 L46 -4 L60 -4 L-4 60 Z" fill="${color}"/>`;
  if (pattern === 'halves') return `<rect x="32" y="0" width="32" height="64" fill="${color}"/>`;
  return '';
}

export function procCrestSvg(id) {
  const info = PROC_CRESTS[id];
  if (!info) return '';
  const { colors, code, pattern } = info;
  const safe = String(id).replace(/[^a-z0-9-]/gi, '');
  const size = code.length >= 4 ? 10.5 : code.length === 3 ? 13 : 16;
  return `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" class="crest-svg" aria-hidden="true">
  <defs><clipPath id="cp-${safe}"><path d="${SHIELD}"/></clipPath></defs>
  <path d="${SHIELD}" fill="${colors.primary}"/>
  <g clip-path="url(#cp-${safe})">${patternSvg(pattern, colors.secondary)}</g>
  <path d="${SHIELD}" fill="none" stroke="${colors.secondary}" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="${SHIELD_IN}" fill="none" stroke="rgba(6,10,18,0.35)" stroke-width="1.2"/>
  <rect x="7" y="24" width="50" height="18" fill="rgba(6,10,18,0.82)"/>
  <rect x="7" y="24" width="50" height="1.4" fill="${colors.accent}"/>
  <rect x="7" y="40.6" width="50" height="1.4" fill="${colors.accent}"/>
  <text x="32" y="37.6" text-anchor="middle" font-family="'Arial Black', Impact, 'Segoe UI', sans-serif" font-weight="900" font-size="${size}" fill="#ffffff" letter-spacing="0.4">${esc(code)}</text>
</svg>`;
}

export function crestSvg(id) {
  switch (id) {
    case 'wraith':
      return wrap(`
        <path d="M32 13 C23 13 18 21 18 30 C18 37 21 42 24 46 L24 51 C27 49 29 49 32 51 C35 49 37 49 40 51 L40 46 C43 42 46 37 46 30 C46 21 41 13 32 13 Z" fill="#0b1220"/>
        <ellipse cx="26.5" cy="30" rx="3.4" ry="4.6" fill="#c8ff2e"/>
        <ellipse cx="37.5" cy="30" rx="3.4" ry="4.6" fill="#c8ff2e"/>
        <path d="M25 42 Q32 47 39 42" stroke="#c8ff2e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <path d="M12 20 L20 16 L18 24 Z" fill="#c8ff2e" opacity="0.9"/>
      `, '#c8ff2e', '#7fae12', '#0b1220');
    case 'harbor':
      return wrap(`
        <circle cx="32" cy="22" r="4.6" fill="none" stroke="#f6f1e7" stroke-width="3"/>
        <path d="M32 26 V47 M22 32 H42" stroke="#f6f1e7" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M18 39 C22 46 42 46 46 39" stroke="#f6f1e7" stroke-width="3.2" fill="none" stroke-linecap="round"/>
        <path d="M13 50 Q19 46 25 50 T37 50 T51 50" stroke="#ffd9a8" stroke-width="2.2" fill="none" opacity="0.9"/>
      `, '#ff3b4e', '#a3121f', '#f6f1e7');
    case 'peak':
      return wrap(`
        <path d="M12 46 L25 22 L32 34 L39 18 L52 46 Z" fill="#0a1a3c"/>
        <path d="M25 22 L29 29 L25 31 L21.5 29 Z" fill="#f4f8ff"/>
        <path d="M39 18 L44 27 L39 29 L35 26 Z" fill="#f4f8ff"/>
        <path d="M12 46 L52 46" stroke="#8fd0ff" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="44" cy="16" r="2.6" fill="#ffe14d"/>
      `, '#2f7bff', '#123a8a', '#0a1a3c');
    case 'solar':
      return wrap(`
        <circle cx="32" cy="32" r="9" fill="#1a1206"/>
        <g stroke="#1a1206" stroke-width="3" stroke-linecap="round">
          <path d="M32 14 V19"/><path d="M32 45 V50"/><path d="M14 32 H19"/><path d="M45 32 H50"/>
          <path d="M19.5 19.5 L23 23"/><path d="M41 41 L44.5 44.5"/><path d="M44.5 19.5 L41 23"/><path d="M23 41 L19.5 44.5"/>
        </g>
        <circle cx="32" cy="32" r="4" fill="#fff3c4"/>
      `, '#ffb020', '#c46f00', '#1a1206');
    case 'violette':
      return wrap(`
        <path d="M32 13 L42 24 L32 47 L22 24 Z" fill="#f4f0ff"/>
        <path d="M32 13 L42 24 L32 24 Z" fill="#d9ccff"/>
        <path d="M32 24 L32 47 L22 24 Z" fill="#c9b6ff"/>
        <circle cx="32" cy="24" r="3" fill="#8b5cf6"/>
        <path d="M18 46 L22 52 M46 46 L42 52" stroke="#f4f0ff" stroke-width="2.4" stroke-linecap="round"/>
      `, '#8b5cf6', '#4c2bb8', '#f4f0ff');
    case 'emerald':
      return wrap(`
        <path d="M32 12 L43 24 L38 24 L46 35 L37 35 L44 46 L20 46 L27 35 L18 35 L26 24 L21 24 Z" fill="#04231a"/>
        <path d="M32 16 V46" stroke="#10b981" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M32 26 L38 22 M32 34 L24 29 M32 40 L39 36" stroke="#10b981" stroke-width="2" stroke-linecap="round"/>
      `, '#10b981', '#066a4a', '#04231a');
    case 'crown':
      return wrap(`
        <path d="M16 42 L14 24 L24 32 L32 18 L40 32 L50 24 L48 42 Z" fill="#1b1b2f"/>
        <rect x="16" y="44" width="32" height="5" rx="1.5" fill="#1b1b2f"/>
        <circle cx="32" cy="18" r="3.2" fill="#fff6c9"/>
        <circle cx="14" cy="24" r="2.6" fill="#fff6c9"/>
        <circle cx="50" cy="24" r="2.6" fill="#fff6c9"/>
        <circle cx="32" cy="36" r="2.4" fill="#ffd23f"/>
      `, '#ffd23f', '#c98f00', '#1b1b2f');
    case 'redstone':
      return wrap(`
        <path d="M32 14 L48 26 L42 48 L22 48 L16 26 Z" fill="#1d1d1d"/>
        <path d="M32 14 L48 26 L32 32 Z" fill="#f1e3d3"/>
        <path d="M32 32 L48 26 L42 48 L32 48 Z" fill="#e63946"/>
        <path d="M32 32 L16 26 L22 48 L32 48 Z" fill="#b3202c"/>
        <path d="M22 26 L32 20 L42 26" stroke="#f1e3d3" stroke-width="2" fill="none" stroke-linecap="round"/>
      `, '#e63946', '#8f1a24', '#1d1d1d');
    case 'azure':
      return wrap(`
        <circle cx="32" cy="24" r="6.5" fill="#caf0f8"/>
        <path d="M13 36 Q20 30 27 36 T41 36 T51 36" stroke="#03045e" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <path d="M13 44 Q20 38 27 44 T41 44 T51 44" stroke="#03045e" stroke-width="3.4" fill="none" stroke-linecap="round" opacity="0.75"/>
        <path d="M18 18 L22 14 M32 12 V17 M46 18 L42 14" stroke="#caf0f8" stroke-width="2.4" stroke-linecap="round"/>
      `, '#00b4d8', '#0077a3', '#03045e');
    case 'goldcrest':
      return wrap(`
        <path d="M32 13 L36 24 L48 24 L38 31 L42 43 L32 36 L22 43 L26 31 L16 24 L28 24 Z" fill="#264653"/>
        <circle cx="32" cy="27" r="4" fill="#e9c46a"/>
        <path d="M18 48 Q25 43 32 48 T46 48" stroke="#264653" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      `, '#f4a261', '#c46a2a', '#264653');
    case 'storm':
      return wrap(`
        <path d="M36 12 L20 34 L30 34 L26 52 L44 28 L33 28 Z" fill="#1c2530"/>
        <path d="M36 12 L20 34 L30 34" fill="#e8eef5" opacity="0.9"/>
        <path d="M14 20 Q18 16 22 20 M42 44 Q46 40 50 44" stroke="#e8eef5" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      `, '#6c7a89', '#3a4654', '#1c2530');
    case 'ivory':
      return wrap(`
        <path d="M20 48 V26 Q20 16 32 16 Q44 16 44 26 V48 Z" fill="#141414"/>
        <path d="M26 48 V30 Q26 24 32 24 Q38 24 38 30 V48 Z" fill="#f5f0e6"/>
        <rect x="16" y="48" width="32" height="4" rx="1.5" fill="#141414"/>
        <circle cx="32" cy="20" r="2.2" fill="#f5f0e6"/>
      `, '#f5f0e6', '#b9b2a2', '#141414');
    case 'titan':
      return wrap(`
        <path d="M22 48 V22 H42 V48" fill="none" stroke="#111827" stroke-width="6" stroke-linejoin="round"/>
        <path d="M16 22 H48" stroke="#111827" stroke-width="6" stroke-linecap="round"/>
        <path d="M32 12 L36 18 L32 24 L28 18 Z" fill="#fbbf24"/>
        <path d="M18 48 H46" stroke="#fbbf24" stroke-width="3" stroke-linecap="round"/>
      `, '#b91c1c', '#6d0f0f', '#111827');
    case 'phoenix':
      return wrap(`
        <path d="M32 50 C22 44 16 34 18 22 C24 28 28 28 32 22 C36 28 40 28 46 22 C48 34 42 44 32 50 Z" fill="#1c1917"/>
        <path d="M32 46 C26 41 23 34 24 27 C27 31 30 31 32 27 C34 31 37 31 40 27 C41 34 38 41 32 46 Z" fill="#fde68a"/>
        <path d="M32 16 L34 22 L30 22 Z" fill="#f97316"/>
      `, '#f97316', '#a84300', '#1c1917');
    case 'onyx':
      return wrap(`
        <path d="M32 12 L48 32 L32 52 L16 32 Z" fill="#111827"/>
        <path d="M32 12 L48 32 L32 32 Z" fill="#a78bfa"/>
        <path d="M32 32 L48 32 L32 52 Z" fill="#6d28d9"/>
        <path d="M32 20 L40 32 L32 44 L24 32 Z" fill="#e5e7eb"/>
      `, '#1f2937', '#0b0f17', '#e5e7eb');
    case 'lumen':
      return wrap(`
        <circle cx="32" cy="30" r="8" fill="#1e3a8a"/>
        <g stroke="#1e3a8a" stroke-width="3" stroke-linecap="round">
          <path d="M32 12 V18"/><path d="M32 42 V48"/><path d="M14 30 H20"/><path d="M44 30 H50"/>
          <path d="M19 17 L23 21"/><path d="M41 39 L45 43"/><path d="M45 17 L41 21"/><path d="M23 39 L19 43"/>
        </g>
        <circle cx="32" cy="30" r="3.4" fill="#ffffff"/>
      `, '#facc15', '#b58a00', '#1e3a8a');
    case 'vortex':
      return wrap(`
        <path d="M32 32 C32 26 40 26 40 32 C40 40 26 42 22 32 C18 22 30 14 40 18 C48 22 50 34 44 42" fill="none" stroke="#1e1b4b" stroke-width="4.4" stroke-linecap="round"/>
        <circle cx="32" cy="32" r="4" fill="#f0abfc"/>
      `, '#06b6d4', '#075e6b', '#1e1b4b');
    case 'kraken':
      return wrap(`
        <path d="M32 14 C24 14 18 20 18 28 C18 34 22 38 26 40 L26 48 H38 L38 40 C42 38 46 34 46 28 C46 20 40 14 32 14 Z" fill="#0f766e"/>
        <circle cx="26.5" cy="28" r="3" fill="#f0fdfa"/><circle cx="37.5" cy="28" r="3" fill="#f0fdfa"/>
        <path d="M14 46 Q18 42 22 46 M42 46 Q46 42 50 46" stroke="#f43f5e" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <path d="M28 38 Q32 42 36 38" stroke="#f43f5e" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      `, '#0f766e', '#064e46', '#f0fdfa');
    case 'nat-aurelia':
      return wrap(`
        <path d="M32 12 L37 24 L50 24 L40 32 L44 46 L32 38 L20 46 L24 32 L14 24 L27 24 Z" fill="#1e3a8a"/>
        <circle cx="32" cy="29" r="4" fill="#fbbf24"/>
      `, '#fbbf24', '#c98f00', '#ffffff');
    case 'nat-nordmark':
      return wrap(`
        <path d="M26 14 H38 V48 H26 Z" fill="#ffffff"/>
        <path d="M14 26 H50 V36 H14 Z" fill="#ffffff"/>
        <path d="M29 14 H35 V48 H29 Z" fill="#facc15"/>
        <path d="M14 29 H50 V33 H14 Z" fill="#facc15"/>
      `, '#2563eb', '#123a8a', '#ffffff');
    case 'nat-valoria':
      return wrap(`
        <path d="M16 42 L14 24 L24 32 L32 18 L40 32 L50 24 L48 42 Z" fill="#111827"/>
        <rect x="16" y="44" width="32" height="5" rx="1.5" fill="#111827"/>
        <circle cx="32" cy="36" r="3" fill="#fbbf24"/>
      `, '#dc2626', '#7f1010', '#111827');
    case 'nat-kestrel':
      return wrap(`
        <path d="M14 34 L30 26 L26 18 L38 24 L50 16 L44 30 L50 42 L36 38 L28 48 L30 36 Z" fill="#1e3a8a"/>
        <circle cx="36" cy="28" r="2.4" fill="#ffffff"/>
      `, '#ffffff', '#c9c9c9', '#dc2626');
    case 'nat-solara':
      return wrap(`
        <circle cx="32" cy="32" r="10" fill="#166534"/>
        <g stroke="#166534" stroke-width="3.4" stroke-linecap="round">
          <path d="M32 12 V18"/><path d="M32 46 V52"/><path d="M12 32 H18"/><path d="M46 32 H52"/>
          <path d="M18 18 L22 22"/><path d="M42 42 L46 46"/><path d="M46 18 L42 22"/><path d="M22 42 L18 46"/>
        </g>
        <circle cx="32" cy="32" r="4.4" fill="#fde68a"/>
      `, '#f97316', '#a84300', '#166534');
    case 'nat-riven':
      return wrap(`
        <path d="M12 46 L24 22 L32 34 L40 16 L52 46 Z" fill="#111827"/>
        <path d="M24 22 L28 29 L24 31 L20.5 29 Z" fill="#e5e7eb"/>
        <path d="M40 16 L45 26 L40 28 L36 25 Z" fill="#e5e7eb"/>
      `, '#7c3aed', '#3b1a8a', '#e5e7eb');
    case 'nat-montara':
      return wrap(`
        <path d="M32 12 L44 26 L38 26 L48 40 L36 40 L36 50 H28 V40 H16 L26 26 H20 Z" fill="#111827"/>
        <path d="M32 16 V46" stroke="#16a34a" stroke-width="2.4" stroke-linecap="round"/>
      `, '#16a34a', '#0b5c2a', '#ffffff');
    case 'nat-zephyr':
      return wrap(`
        <path d="M14 24 H40 C46 24 46 16 40 16" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>
        <path d="M14 34 H48 C54 34 54 42 48 42" fill="none" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/>
        <path d="M18 44 H34 C40 44 40 50 34 50" fill="none" stroke="#a5f3fc" stroke-width="3.4" stroke-linecap="round"/>
      `, '#06b6d4', '#075e6b', '#0f172a');
    default: {
      const proc = procCrestSvg(id);
      if (proc) return proc;
      return wrap(`<circle cx="32" cy="32" r="12" fill="#fff"/>`, '#c8ff2e', '#7fae12', '#0b1220');
    }
  }
}

export function crestDataUri(id) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(crestSvg(id))}`;
}
