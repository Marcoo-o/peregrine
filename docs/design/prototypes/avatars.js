// Invented profile pictures for the prototypes: flat portraits for people, small marks for companies. No real people, no real brands.
// In the app these would come from the contacts on the phone (nothing is fetched from the web); the initials stay as the fallback.
const LOGO_PATHS = {
  box: 'M21 8l-9-5-9 5v8l9 5 9-5z M3 8l9 5 9-5 M12 13v8',
  bolt: 'M13 2L4 14h7l-1 8 9-12h-7z',
  plane: 'M17.8 19.2L16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z',
  layers: 'M12 3l9 5-9 5-9-5z M3 13l9 5 9-5',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8'
}
const PROFILES = {
  'Dana Ortiz': { t: 'p', skin: '#c98f6b', hair: '#2b1b14', style: 'long', shirt: '#2f6fb0' },
  'Sam Fischer': { t: 'p', skin: '#f0c8a0', hair: '#7a4a22', style: 'short', shirt: '#3a8f6b' },
  'Lena Brandt': { t: 'p', skin: '#f5d3b8', hair: '#c8892e', style: 'bun', shirt: '#c4553a' },
  'Jonas Weber': { t: 'p', skin: '#8d5a3b', hair: '#1a1410', style: 'short', shirt: '#d08a1e' },
  'Maren Schulz': { t: 'p', skin: '#e8b894', hair: '#5a3a2a', style: 'long', shirt: '#d46a8a' },
  'Northwind Weekly': { t: 'l', bg: '#1f5fd1', fg: '#ffffff', icon: 'layers' },
  'Paketdienst': { t: 'l', bg: '#f2b705', fg: '#1a1a1a', icon: 'box' },
  'Stadtwerke': { t: 'l', bg: '#0f7a8a', fg: '#ffffff', icon: 'bolt' },
  'Reisestelle': { t: 'l', bg: '#2a9d6b', fg: '#ffffff', icon: 'plane' },
  'Personalabteilung': { t: 'l', bg: '#c2482f', fg: '#ffffff', icon: 'users' }
}
function profilePic(name) {
  const p = PROFILES[name]
  if (!p) return null
  const open = '<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">'
  if (p.t === 'l') {
    const paths = LOGO_PATHS[p.icon].split(' M').map((d, i) => `<path d="${i ? 'M' : ''}${d}"/>`).join('')
    return `${open}<rect width="40" height="40" fill="${p.bg}"/><svg x="8" y="8" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="${p.fg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg></svg>`
  }
  const cap = `<path d="M12.4 15.8C12 9.6 15.4 7.3 20 7.3s8 2.3 7.6 8.5c-1.7-2.9-4.5-4.2-7.6-4.2s-5.9 1.3-7.6 4.2z" fill="${p.hair}"/>`
  const back = p.style === 'long' ? `<path d="M11 17c-.6-8 3.6-12 9-12s9.6 4 9 12l.6 10c-3 1.6-5.6 1.6-9.6 0-4 1.6-6.6 1.6-9.6 0z" fill="${p.hair}"/>` : ''
  const bun = p.style === 'bun' ? `<circle cx="20" cy="5.6" r="3.3" fill="${p.hair}"/>` : ''
  return `${open}<rect width="40" height="40" fill="var(--accent-soft)"/>${back}${bun}<path d="M5 41c0-8.5 6-12.5 15-12.5S35 32.5 35 41z" fill="${p.shirt}"/><rect x="17" y="22" width="6" height="8" rx="3" fill="${p.skin}"/><circle cx="20" cy="16" r="7.6" fill="${p.skin}"/>${cap}</svg>`
}
