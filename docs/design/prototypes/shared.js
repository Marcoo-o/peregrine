// Shared by the three prototypes: invented example data (no real people, no real domains), the theme switch and a few helpers.
// Open index.html to see the three next to each other, or any of a-*.html, b-*.html, c-*.html on its own. Add #dark to the address for the dark scheme.

const ACCOUNTS = {
  work: { name: 'work@demo.test', short: 'Arbeit', hue: 215 },
  home: { name: 'home@demo.test', short: 'Privat', hue: 160 }
}

const MESSAGES = [
  {
    id: 1, acc: 'work', from: 'Dana Ortiz', time: '23:27', unread: true, tags: ['Budget'], clip: true,
    subject: 'Budget für das nächste Quartal',
    preview: 'Kannst du dir die Zahlen vor Freitag ansehen? Ich habe die Reisekosten angepasst.',
    body: ['Hallo,', 'kannst du dir die Zahlen vor Freitag ansehen? Ich habe die Reisekosten angepasst und die Schulung ins dritte Quartal geschoben.', 'Im Anhang liegt die Tabelle. Wenn du einverstanden bist, schicke ich sie morgen weiter.', 'Danke dir, Dana']
  },
  {
    id: 2, acc: 'work', from: 'Northwind Weekly', time: '23:27', unread: true, tags: ['Newsletter'], clip: false,
    subject: 'Drei Dinge in dieser Woche',
    preview: 'Das neue Büro eröffnet, die Kantine ändert ihre Zeiten, und die Quartalszahlen sind da.',
    body: ['Northwind Weekly', 'Drei Dinge in dieser Woche: das neue Büro eröffnet, die Kantine ändert ihre Zeiten, und die Quartalszahlen sind da.', 'Die ganze Ausgabe lesen']
  },
  {
    id: 3, acc: 'home', from: 'Sam Fischer', time: '22:40', unread: false, tags: [], clip: false,
    subject: 'Mittagessen am Donnerstag?',
    preview: 'Hast du Lust auf das neue Lokal an der Ecke? Ich könnte um halb eins.',
    body: ['Hi,', 'hast du Lust auf das neue Lokal an der Ecke? Ich könnte um halb eins.', 'Sag einfach Bescheid, ich reserviere dann.', 'Sam']
  },
  {
    id: 4, acc: 'work', from: 'Lena Brandt', time: 'Gestern', unread: false, tags: ['Projekt'], clip: true,
    subject: 'Entwurf der Folien',
    preview: 'Anbei die erste Fassung. Die Diagramme auf Seite 4 sind noch Platzhalter.',
    body: ['Hallo zusammen,', 'anbei die erste Fassung der Folien. Die Diagramme auf Seite 4 sind noch Platzhalter, die echten Zahlen kommen am Montag.', 'Lena']
  },
  {
    id: 5, acc: 'home', from: 'Paketdienst', time: 'Gestern', unread: false, tags: [], clip: false,
    subject: 'Ihr Paket kommt heute',
    preview: 'Die Zustellung ist für heute zwischen 14 und 16 Uhr geplant.',
    body: ['Ihr Paket kommt heute.', 'Die Zustellung ist für heute zwischen 14 und 16 Uhr geplant. Sie müssen nichts weiter tun.']
  },
  {
    id: 6, acc: 'work', from: 'Jonas Weber', time: 'Mo', unread: false, tags: [], clip: false,
    subject: 'Re: Termin nächste Woche',
    preview: 'Passt bei mir am Dienstag um zehn. Soll ich einen Raum buchen?',
    body: ['Passt bei mir am Dienstag um zehn.', 'Soll ich einen Raum buchen?', 'Jonas']
  }
]

const SETTINGS = [
  { icon: '🎨', title: 'Aussehen und Sprache', sum: 'Hell oder dunkel, Farbe, Schrift, Sprache', hue: 270 },
  { icon: '✉️', title: 'Listen und Senden', sum: 'Konversationen, Tags, Rückgängig beim Senden', hue: 215 },
  { icon: '👥', title: 'Adressen', sum: 'Kontakte und Vorschläge', hue: 160 },
  { icon: '🔒', title: 'Sicherheit', sum: 'App-Sperre, Links und Anhänge, Schlüssel', hue: 25 },
  { icon: '🔔', title: 'Benachrichtigungen', sum: 'Meldungen, Ruhezeiten, Abruf', hue: 45 },
  { icon: '🧹', title: 'Filterregeln', sum: 'Sortieren, was im Posteingang ankommt', hue: 340 },
  { icon: '💾', title: 'Sicherung', sum: 'Verschlüsselte Datei mit Konten und Einstellungen', hue: 190 }
]

/** A stable hue for a name, so that a person has the same colour everywhere. */
function hueOf(text) {
  let h = 0
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 360
  return h
}

const initials = (name) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

/** Light or dark, from the address (#dark) or the system, switchable with the button of the prototype. */
function applyTheme() {
  const wanted = location.hash === '#dark' ? 'dark' : location.hash === '#light' ? 'light' : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  document.documentElement.dataset.theme = wanted
}
function toggleTheme() {
  location.hash = document.documentElement.dataset.theme === 'dark' ? '#light' : '#dark'
}
addEventListener('hashchange', applyTheme)
applyTheme()
