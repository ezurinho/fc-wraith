// Club crests drawn as inline SVG. Each club has its own shape and mark.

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
    default:
      return wrap(`<circle cx="32" cy="32" r="12" fill="#fff"/>`, '#c8ff2e', '#7fae12', '#0b1220');
  }
}

export function crestDataUri(id) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(crestSvg(id))}`;
}
