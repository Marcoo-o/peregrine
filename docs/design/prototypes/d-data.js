// Round 3: the shared example data, extended with an age in days (for the grouping by time) and three older messages.
const AGO = { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1, 6: 3 }
MESSAGES.forEach((m) => { m.ago = AGO[m.id] })
MESSAGES.push(
  { id: 7, acc: 'work', from: 'Reisestelle', time: '12. Nov', ago: 12, unread: false, tags: [], clip: true, subject: 'Abrechnung Ihrer Reise nach Hamburg',
    preview: 'Die Erstattung von 214,80 Euro wird in den nächsten Tagen überwiesen.',
    body: ['Guten Tag,', 'die Erstattung von 214,80 Euro für Ihre Reise nach Hamburg wird in den nächsten Tagen überwiesen.', 'Die Abrechnung finden Sie im Anhang.', 'Ihre Reisestelle'] },
  { id: 8, acc: 'home', from: 'Stadtwerke', time: '5. Nov', ago: 23, unread: false, tags: ['Budget'], clip: false, subject: 'Ihre Abschlagszahlung ab Dezember',
    preview: 'Der monatliche Abschlag ändert sich auf 78 Euro. Sie müssen nichts tun.',
    body: ['Guten Tag,', 'der monatliche Abschlag ändert sich ab Dezember auf 78 Euro. Sie müssen nichts tun.', 'Ihre Stadtwerke'] },
  { id: 9, acc: 'home', from: 'Maren Schulz', time: '18. Okt', ago: 41, unread: false, tags: [], clip: false, subject: 'Fotos vom Wochenende',
    preview: 'Hier sind die Bilder, die ich versprochen hatte. Das mit dem Sonnenuntergang ist mein Liebling.',
    body: ['Hallo,', 'hier sind die Bilder, die ich versprochen hatte. Das mit dem Sonnenuntergang ist mein Liebling.', 'Maren'] }
)
SETTINGS.length = 0
SETTINGS.push(
  { icon: 'palette', title: 'Aussehen und Sprache', sum: 'Hell oder dunkel, Farbe, Schrift, Sprache' },
  { icon: 'eye', title: 'Bedienungshilfen', sum: 'Textgröße, Kontrast, Bewegung, Wischgesten' },
  { icon: 'mail', title: 'Listen und Senden', sum: 'Konversationen, Tags, Rückgängig beim Senden' },
  { icon: 'users', title: 'Adressen', sum: 'Kontakte und Vorschläge' },
  { icon: 'lock', title: 'Sicherheit', sum: 'App-Sperre, Links und Anhänge, Schlüssel' },
  { icon: 'bell', title: 'Benachrichtigungen', sum: 'Meldungen, Ruhezeiten, Abruf' },
  { icon: 'funnel', title: 'Filterregeln', sum: 'Sortieren, was im Posteingang ankommt' },
  { icon: 'save', title: 'Sicherung', sum: 'Verschlüsselte Datei mit Konten und Einstellungen' }
)

// Round 6: older messages for the groups by month, year and earlier years; the date label is worked out from the age.
MESSAGES.push(
  { id: 10, acc: 'work', from: 'Personalabteilung', time: '', ago: 90, unread: false, tags: [], clip: false, subject: 'Ihr Urlaubsantrag wurde genehmigt', preview: 'Gute Erholung! Die Vertretung ist eingetragen.', body: ['Guten Tag,', 'Ihr Urlaubsantrag wurde genehmigt. Die Vertretung ist eingetragen.', 'Gute Erholung!'] },
  { id: 11, acc: 'home', from: 'Maren Schulz', time: '', ago: 150, unread: false, tags: [], clip: false, subject: 'Einladung zur Hochzeit', preview: 'Wir würden uns riesig freuen, wenn du dabei bist.', body: ['Hallo,', 'wir würden uns riesig freuen, wenn du dabei bist.', 'Maren'] },
  { id: 12, acc: 'home', from: 'Stadtwerke', time: '', ago: 400, unread: false, tags: ['Budget'], clip: true, subject: 'Ihre Jahresabrechnung', preview: 'Die Abrechnung für das vergangene Jahr liegt bei.', body: ['Guten Tag,', 'die Abrechnung für das vergangene Jahr liegt bei.', 'Ihre Stadtwerke'] },
  { id: 13, acc: 'work', from: 'Lena Brandt', time: '', ago: 520, unread: false, tags: ['Projekt'], clip: false, subject: 'Protokoll vom Sommerfest', preview: 'Hier die Notizen und die Liste, wer was mitbringt.', body: ['Hallo zusammen,', 'hier die Notizen und die Liste, wer was mitbringt.', 'Lena'] },
  { id: 14, acc: 'home', from: 'Maren Schulz', time: '', ago: 800, unread: false, tags: [], clip: false, subject: 'Fotos vom Sommer', preview: 'Die besten Bilder vom Urlaub, sortiert nach Tagen.', body: ['Hallo,', 'die besten Bilder vom Urlaub, sortiert nach Tagen.', 'Maren'] },
  { id: 15, acc: 'work', from: 'Jonas Weber', time: '', ago: 1000, unread: false, tags: [], clip: false, subject: 'Willkommen im Team', preview: 'Schön, dass du da bist. Hier das Wichtigste für die erste Woche.', body: ['Hallo,', 'schön, dass du da bist. Hier das Wichtigste für die erste Woche.', 'Jonas'] }
)
MESSAGES.sort((a, b) => a.ago - b.ago)
MESSAGES.forEach((m) => {
  if (m.ago < 7) return
  const d = new Date(Date.now() - m.ago * 864e5), same = d.getFullYear() === new Date().getFullYear()
  m.time = d.toLocaleDateString('de-DE', same ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' })
})
