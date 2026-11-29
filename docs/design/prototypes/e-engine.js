// Round 4: D2 as the base. A variant sets window.VARIANT = { layout: 'e1' | 'e2' | 'e3', group, density, preview, title, bar }.
//   e1: the folder is the title (tap for a panel with accounts, folders and tags); quick views as tabs; search turns the head into a field.
//   e2: all folders as tiles; one search field in the head with the filters behind its button.
//   e3: folders and accounts in a drawer; quick views as a segmented control; search at the bottom, in reach of the thumb.
const $ = (id) => document.getElementById(id)
const V = window.VARIANT || {}
const FOLDERS = [['inbox', 'Posteingang', 'Eingang'], ['draft', 'Entwürfe', 'Entwürfe'], ['send', 'Gesendet', 'Gesendet'], ['archive', 'Archiv', 'Archiv'], ['ban', 'Spam', 'Spam']]
const FIL_NAMES = { unread: 'Ungelesen', star: 'Markiert', clip: 'Mit Anhang' }
const VIEWS = [['all', 'Alle'], ['unread', 'Ungelesen'], ['star', 'Markiert'], ['clip', 'Anhang']]
const both = ['message', 'selection']
const ACTIONS = {
  compose: { i: 'pencil', l: 'Neue Nachricht schreiben', s: 'Schreiben', ctx: ['list'], pri: true },
  search: { i: 'search', l: 'Suchen', s: 'Suchen', ctx: ['list'] },
  select: { i: 'checksquare', l: 'Mehrere auswählen', s: 'Auswählen', ctx: ['list'] },
  refresh: { i: 'refresh', l: 'Postfach aktualisieren', s: 'Laden', ctx: ['list'] },
  view: { i: 'sliders', l: 'Ansicht und Gruppierung', s: 'Ansicht', ctx: ['list'] },
  filter: { i: 'eye', l: 'Nur Ungelesene zeigen', s: 'Ungelesen', ctx: ['list'] },
  readall: { i: 'listcheck', l: 'Alle als gelesen markieren', s: 'Alle gelesen', ctx: ['list'] },
  reply: { i: 'reply', l: 'Antworten', s: 'Antworten', ctx: ['message'], pri: true },
  replyall: { i: 'replyall', l: 'Allen antworten', s: 'Allen', ctx: ['message'] },
  forward: { i: 'forward', l: 'Weiterleiten', s: 'Weiter', ctx: ['message'] },
  unread: { i: 'mailopen', l: 'Als ungelesen markieren', s: 'Ungelesen', ctx: ['message'] },
  read: { i: 'mailopen', l: 'Als gelesen markieren', s: 'Gelesen', ctx: ['selection'] },
  archive: { i: 'archive', l: 'Archivieren', s: 'Archiv', ctx: both },
  trash: { i: 'trash', l: 'Löschen', s: 'Löschen', ctx: both },
  star: { i: 'star', l: 'Markieren', s: 'Markieren', ctx: both },
  tag: { i: 'tag', l: 'Tag vergeben', s: 'Tag', ctx: both },
  move: { i: 'folder', l: 'In Ordner verschieben', s: 'Ordner', ctx: both },
  snooze: { i: 'clock', l: 'Später erinnern', s: 'Später', ctx: ['message'] }
}
const CTX_NAMES = [['list', 'Liste'], ['message', 'Nachricht'], ['selection', 'Auswahl']]
const MAX_SLOTS = 4
const S = { folder: 0, acc: 'all', fil: new Set(), tag: null, q: '', searching: false, panel: false, group: !!V.group, density: V.density || 'normal', preview: String(V.preview ?? 1), scale: '1',
  sel: new Set(), selMode: false, cur: null, screen: 'inbox', small: false, sheet: null, custCtx: 'list', removed: [], collapsed: new Set(), undoFn: null, tt: 0, sent: null }
const BAR = { list: ['search', 'select', 'compose', 'view'], message: ['reply', 'archive', 'trash', 'star'], selection: ['archive', 'trash', 'read', 'tag'], ...V.bar }
const pic = (name) => (V.photos && typeof profilePic === 'function' ? profilePic(name) : null)
const avatarBtn = (m, sel) => { const p = !sel && pic(m.from); return `<button class="av${p ? ' img' : ''}" data-avatar aria-label="Auswählen: ${esc(m.from)}" aria-pressed="${sel}">${sel ? icon('check', 20) : p || initials(m.from)}</button>` }
const byId = (id) => MESSAGES.find((m) => m.id === id)
const inScope = (m) => S.acc === 'all' || m.acc === S.acc
const accTotal = (acc) => MESSAGES.filter((m) => m.unread && (acc === 'all' || m.acc === acc)).length
const viewCount = (k) => (k === 'all' ? 0 : MESSAGES.filter((m) => inScope(m) && (k === 'unread' ? m.unread : m[k])).length)
const folderCount = (i) => (i === 0 ? accTotal(S.acc) : 0)
const allTags = () => [...new Set(MESSAGES.flatMap((m) => m.tags))].map((t) => [t, MESSAGES.filter((m) => m.tags.includes(t)).length])

const isF = (V.layout || '')[0] === 'f'
document.body.classList.add('l2', V.layout || 'e1', 'fresh'); if (isF) document.body.classList.add('f'); const isG = !!V.g; if (isG) document.body.classList.add('g'); if (V.photos) document.body.classList.add('photos'); setTimeout(() => document.body.classList.remove('fresh'), 900)
document.body.dataset.screen = 'inbox'
document.documentElement.dataset.density = S.density; document.documentElement.dataset.preview = S.preview
document.body.insertAdjacentHTML('beforeend', `
<div class="seltop" id="seltop"></div>
<section class="screen on" id="inbox"><div id="top"></div>
  <main id="main"><div id="list"></div><div class="empty" id="empty"><div class="big">${icon('tray', 40)}</div><h2 id="empty-h"></h2><p id="empty-p"></p></div></main></section>
<section class="screen" id="message">
  <div class="mtop"><button class="ib" data-go="inbox" aria-label="Zurück zum Posteingang">${icon('left')}</button><div class="tt"><b id="m-acc"></b><span id="m-pos"></span></div>
    <button class="ib" data-nav="-1" aria-label="Vorherige Nachricht">${icon('up')}</button><button class="ib" data-nav="1" aria-label="Nächste Nachricht">${icon('down')}</button></div>
  <div class="mh"><div class="av" id="m-av" aria-hidden="true"></div><div><b id="m-from"></b><span id="m-meta"></span></div></div>
  <h1 class="subj" id="m-subject"></h1><div class="chiprow" id="m-tags"></div><div class="mb" id="m-body"></div></section>
<section class="screen" id="settings">
  <div class="mtop"><button class="ib" data-go="inbox" aria-label="Zurück">${icon('left')}</button><div class="tt"><b>Einstellungen</b></div><button class="ib" data-scheme aria-label="Hell oder dunkel wechseln">${icon('contrast')}</button></div>
  <div class="intro"><span class="mk">${icon('mail', 28)}</span><div><b>${V.title || 'Peregrine'}</b><span>Version 0.1.0, alles lokal, nichts verfolgt.</span></div></div>
  <div class="gt">Schnellzugriff</div><div id="quick"></div><div class="gt">Alle Einstellungen</div><div id="sets"></div></section>
${V.layout === 'f3' && !isG ? `<div class="bsearch" id="bsearch" role="search"><div class="sf slim"><span class="sfi">${icon('search', 20)}</span><input id="q" type="search" aria-label="Nachrichten durchsuchen" placeholder="Suchen"></div>${[['unread', 'eye'], ['star', 'star'], ['clip', 'clip']].map(([k, i]) => `<button class="ib sft" data-fil="${k}" aria-pressed="false" aria-label="Filter: ${FIL_NAMES[k]}">${icon(i, 20)}</button>`).join('')}<button class="ib" data-act="search" aria-label="Suche schließen">${icon('x')}</button></div>` : V.layout === 'e3' ? `<div class="bsearch" id="bsearch" role="search"><div class="sf"><span class="sfi">${icon('search', 20)}</span><input id="q" type="search" aria-label="Nachrichten durchsuchen" placeholder="Suchen in allen Konten"></div><button class="ib" data-act="search" aria-label="Suche schließen">${icon('x')}</button></div>` : ''}
<div class="bottom" id="bottom"><nav class="bar" id="bar"></nav></div>
<div class="toast" id="toast" role="status" aria-live="polite"><span id="toast-t"></span><button id="undo" hidden>Rückgängig</button></div>
<div class="layer" id="layer"><div class="scrim" data-close></div><div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-t"><div class="grab"></div><div class="sh"><h2 id="sheet-t"></h2><button class="ib" data-close aria-label="Schließen">${icon('x')}</button></div><div id="sheet-b"></div></div></div>
<div class="compose" id="compose" role="dialog" aria-modal="true" aria-labelledby="c-title" inert>
  <div class="ctop"><button class="ib" data-cclose aria-label="Schließen, Entwurf wird gespeichert">${icon('x')}</button><b id="c-title">Neue Nachricht</b><button class="send" data-csend>${icon('send', 20)}Senden</button></div>
  <div class="cf"><label for="c-from">Von</label><select id="c-from">${Object.entries(ACCOUNTS).map(([k, a]) => `<option value="${k}">${a.name}</option>`).join('')}</select></div>
  <div class="cf"><label for="c-to">An</label><input id="c-to" type="email" autocomplete="off" placeholder="Name oder Adresse"></div>
  <div class="cf"><label for="c-sub">Betreff</label><input id="c-sub" autocomplete="off"></div>
  <textarea id="c-body" aria-label="Nachricht" placeholder="Schreib los …"></textarea>
  <div class="ctool"><button class="ib" aria-label="Datei anhängen">${icon('clip')}</button><button class="ib" aria-label="Text formatieren">${icon('text')}</button><button class="ib" aria-label="Später senden">${icon('clock')}</button><small id="c-saved">Entwurf wird automatisch gespeichert</small></div></div>`)

/* ---------- head ---------- */
const accSeg = () => `<div class="seg" role="radiogroup" aria-label="Konto">${[['all', 'Alle', null], ['work', 'Arbeit', 215], ['home', 'Privat', 160]].map(([k, n, h]) => {
  const c = accTotal(k)
  return `<button role="radio" aria-checked="${S.acc === k}" class="${S.acc === k ? 'on' : ''}" data-acc="${k}">${h ? `<i class="dot" style="--a:${h}"></i>` : icon('layers', 16)}${n}${c ? ` <span class="n" aria-label="${c} ungelesen">${c}</span>` : ''}</button>`
}).join('')}</div>`
const hour = new Date().getHours()
const date = () => new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
const gear = `<button class="ib" data-go="settings" aria-label="Einstellungen">${icon('gear')}</button>`
const sub = () => { const n = accTotal(S.acc); return n ? `${n} ungelesene Nachricht${n > 1 ? 'en' : ''}` : 'Nichts Neues.' }
const quickTabs = () => `<div class="qtabs" role="tablist" aria-label="Ansicht">${VIEWS.map(([k, n]) => { const on = k === 'all' ? !S.fil.size : S.fil.size === 1 && S.fil.has(k), c = viewCount(k); return `<button class="qtab${on ? ' on' : ''}" role="tab" aria-selected="${on}" data-view="${k}">${n}${c && k === 'unread' ? ` <i class="bdg">${c}</i>` : ''}</button>` }).join('')}</div>`
const quickSeg = () => `<div class="seg wide" role="radiogroup" aria-label="Ansicht">${VIEWS.map(([k, n]) => { const on = k === 'all' ? !S.fil.size : S.fil.size === 1 && S.fil.has(k), c = viewCount(k); return `<button role="radio" aria-checked="${on}" class="${on ? 'on' : ''}" data-view="${k}">${n}${c && k === 'unread' ? ` <span class="n">${c}</span>` : ''}</button>` }).join('')}</div>`
const itabs = () => `<div class="itabs" role="tablist" aria-label="Ordner">${FOLDERS.map(([ic, n], i) => { const on = S.folder === i, c = folderCount(i); return `<button class="itab${on ? ' on' : ''}" role="tab" aria-selected="${on}" aria-label="${n}${c ? ', ' + c + ' ungelesen' : ''}" data-folder="${i}">${icon(ic, 22)}${on ? `<span>${n}</span>` : ''}${c ? `<i class="bdg">${c}</i>` : ''}</button>` }).join('')}</div>`
const fchips = () => `<div class="fchips" role="tablist" aria-label="Ordner">${FOLDERS.map(([ic, n], i) => { const on = S.folder === i, c = folderCount(i); return `<button class="fch${on ? ' on' : ''}" role="tab" aria-selected="${on}" aria-label="${n}${c ? ', ' + c + ' ungelesen' : ''}" data-folder="${i}">${icon(ic, 22)}${c ? `<i class="bdg">${c}</i>` : ''}</button>` }).join('')}</div>`
const panelHtml = () => `<div class="fpanel" id="fpanel"><div class="tgrid">${[['unread', 'eye'], ['star', 'star'], ['clip', 'clip']].map(([k, i]) => `<button class="tgl${S.fil.has(k) ? ' on' : ''}" aria-pressed="${S.fil.has(k)}" data-fil="${k}">${icon(i, 20)}${FIL_NAMES[k]}</button>`).join('')}</div>${accSeg()}<button class="txtb" data-act="resetf">Alles zurücksetzen</button></div>`
function renderTop() {
  const name = FOLDERS[S.folder][1], cnt = S.fil.size + (S.acc !== 'all' ? 1 : 0) + (S.tag ? 1 : 0)
  if (V.layout === 'e1') {
    $('top').innerHTML = (S.searching
      ? `<header class="hero search" id="hero"><div class="rh"><div class="sf"><span class="sfi">${icon('search', 20)}</span><input id="q" type="search" value="${esc(S.q)}" aria-label="Nachrichten durchsuchen" placeholder="Suchen in ${name}"></div><button class="txtb" data-act="search">Abbrechen</button></div></header>`
      : `<header class="hero${S.small ? ' small' : ''}" id="hero"><div class="rh"><span class="date">${date()}</span><button class="ib" data-act="search" aria-label="Suchen">${icon('search')}</button>${gear}</div>
        <h1><button class="h1btn" data-sheet="folders" aria-haspopup="dialog" aria-label="${name}. Ordner und Konten wechseln">${name}${icon('down', 24)}</button></h1><p>${sub()}${S.acc !== 'all' ? ', ' + ACCOUNTS[S.acc].short : ''}</p><span class="mark" aria-hidden="true">${icon('mail', 28)}</span></header>`) +
      `<div class="sheetTop">${quickTabs()}</div>`
  } else if (V.layout === 'e2') {
    $('top').innerHTML = `<header class="hero${S.small ? ' small' : ''}" id="hero"><div class="rh"><div class="sf"><span class="sfi">${icon('search', 20)}</span><input id="q" type="search" value="${esc(S.q)}" aria-label="Nachrichten durchsuchen" placeholder="Suchen"><button class="sfb${cnt ? ' has' : ''}" data-act="panel" aria-label="Filter${cnt ? ', ' + cnt + ' aktiv' : ''}" aria-expanded="${S.panel}">${icon('sliders', 20)}${cnt ? `<i class="bdg">${cnt}</i>` : ''}</button></div>${gear}</div>
      <h1>${hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Guten Tag' : 'Guten Abend'}</h1><p>${sub()}</p><span class="mark" aria-hidden="true">${icon('mail', 28)}</span></header>
      <div class="sheetTop">${S.panel ? panelHtml() : ''}<div class="tiles" role="tablist" aria-label="Ordner">${FOLDERS.map(([ic, n, short], i) => `<button class="tile${S.folder === i ? ' on' : ''}" role="tab" aria-selected="${S.folder === i}" aria-label="${n}${folderCount(i) ? ', ' + folderCount(i) + ' ungelesen' : ''}" data-folder="${i}">${icon(ic, 22)}${short}${folderCount(i) ? `<i class="bdg">${folderCount(i)}</i>` : ''}</button>`).join('')}</div></div>`
  } else if (isF) {
    const hero = (cls, body) => `<header class="hero${cls}${S.small ? ' small' : ''}" id="hero">${body}</header>`
    const ttl = V.layout === 'f2' ? name : hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Guten Tag' : 'Guten Abend'
    const inHead = S.searching && (V.layout !== 'f3' || isG)
    const searchHero = `<div class="rh"><div class="sf slim"><span class="sfi">${icon('search', 20)}</span><input id="q" type="search" value="${esc(S.q)}" aria-label="Nachrichten durchsuchen" placeholder="Suchen in ${name}"></div><button class="txtb" data-act="search">Abbrechen</button></div>` +
      (V.layout === 'f1' ? `<div class="sopts" role="group" aria-label="Filter">${[['unread', 'eye'], ['star', 'star'], ['clip', 'clip']].map(([k, i]) => `<button class="so" data-fil="${k}" aria-pressed="${S.fil.has(k)}">${icon(S.fil.has(k) ? 'check' : i, 18)}${FIL_NAMES[k]}</button>`).join('')}</div>` : '')
    const normal = `<div class="rh"><button class="ib" data-sheet="folders" aria-haspopup="dialog" aria-label="Menü: Konten, Ordner und Tags">${icon('menu')}</button><div class="ht"><h1>${ttl}</h1><p>${sub()}${S.acc !== 'all' ? ', ' + ACCOUNTS[S.acc].short : ''}</p></div><button class="ib" data-act="search" aria-label="Suchen">${icon('search')}</button>${gear}</div>` + (V.layout === 'f2' ? fchips() : '')
    $('top').innerHTML = hero(inHead ? ' search' : '', inHead ? searchHero : normal) + `<div class="sheetTop">${V.layout === 'f2' ? quickTabs() : itabs()}</div>`
  } else {
    $('top').innerHTML = `<header class="hero${S.small ? ' small' : ''}" id="hero"><div class="rh"><button class="ib" data-sheet="folders" aria-haspopup="dialog" aria-label="Menü: Konten, Ordner und Tags">${icon('menu')}</button><h1 class="h1s">${name}</h1>${gear}</div><p>${sub()}${S.acc !== 'all' ? ', ' + ACCOUNTS[S.acc].short : ''}</p></header>
      <div class="sheetTop">${quickSeg()}</div>`
  }
}

/* ---------- list ---------- */
const bucket = (m) => {
  const d = new Date(Date.now() - m.ago * 864e5), n = new Date(), y = d.getFullYear() === n.getFullYear()
  return m.ago === 0 ? 'Heute' : m.ago === 1 ? 'Gestern' : m.ago < 7 ? 'Diese Woche' : y && d.getMonth() === n.getMonth() ? 'Dieser Monat' : y ? 'Dieses Jahr' : String(d.getFullYear())
}
function visible() {
  if (S.folder !== 0) return []
  const q = S.q.trim().toLowerCase()
  return MESSAGES.filter((m) => inScope(m) && (!S.tag || m.tags.includes(S.tag)) && (!S.fil.has('unread') || m.unread) && (!S.fil.has('star') || m.star) && (!S.fil.has('clip') || m.clip) && (!q || `${m.from} ${m.subject} ${m.preview}`.toLowerCase().includes(q)))
}
function rowHtml(m, i) {
  const a = ACCOUNTS[m.acc], sel = S.sel.has(m.id)
  const label = `${m.unread ? 'Ungelesen. ' : ''}${m.from}. ${m.subject}. ${m.time}. ${a.short}.${m.star ? ' Markiert.' : ''}`
  return `<div class="wrap" data-id="${m.id}" style="--i:${i}"><div class="under" aria-hidden="true"><span class="l">${icon('check', 18)} Gelesen</span><span class="r">Archiv ${icon('archive', 18)}</span></div>
  <div class="row${m.unread ? ' unread' : ''}${sel ? ' sel' : ''}" style="--h:${hueOf(m.from)};--a:${a.hue}">
    ${avatarBtn(m, sel)}
    <button class="open" data-open aria-label="${esc(label)}"><span class="t1"><b>${esc(m.from)}</b><span class="meta">${m.star ? `<span class="solid">${icon('star', 13)}</span>` : ''}${S.acc === 'all' ? a.short + ', ' : ''}${m.time}</span></span>
      <span class="t2">${esc(m.subject)}${m.tags.map((t) => `<span class="tg">${icon('tag', 11)}${esc(t)}</span>`).join('')}${m.clip ? icon('clip', 14) : ''}</span><span class="t3">${esc(m.preview)}</span></button>
    ${m.unread ? '<span class="ud" aria-hidden="true"></span>' : ''}</div></div>`
}
function activeLine() {
  const parts = []
  if (S.acc !== 'all') parts.push(ACCOUNTS[S.acc].short)
  if (S.tag) parts.push('Tag ' + S.tag)
  if (['e2', 'f1', 'f3'].includes(V.layout)) S.fil.forEach((k) => parts.push(FIL_NAMES[k]))
  return parts.length ? `<div class="act" role="status">Gefiltert: <b>${parts.join(', ')}</b><button data-act="resetf">Zurücksetzen</button></div>` : ''
}
function renderList() {
  const list = visible()
  let html = activeLine(), last = ''
  list.forEach((m, i) => {
    const b = S.group ? bucket(m) : ''
    const folded = b && !S.q && S.collapsed.has(b)
    if (b && b !== last) { const n = list.filter((x) => bucket(x) === b).length; html += `<h2 class="grp"><button class="gbtn" data-grp="${b}" aria-expanded="${!folded}">${icon(folded ? 'right' : 'down', 18)}<span>${b}</span><span class="gn">${n}</span></button></h2>`; last = b }
    if (folded) return
    html += rowHtml(m, i)
  })
  $('list').innerHTML = html
  $('empty').classList.toggle('on', list.length === 0)
  const f = FOLDERS[S.folder][1], filtered = S.fil.size || S.acc !== 'all' || S.tag
  $('empty-h').textContent = S.q ? 'Nichts gefunden.' : S.folder ? `${f}: noch leer.` : filtered ? 'Nichts passt zum Filter.' : 'Alles gelesen.'
  $('empty-p').textContent = S.q ? `Zu „${S.q}“ gibt es keine Treffer.` : S.folder ? 'Hier liegt gerade nichts.' : filtered ? 'Mit „Zurücksetzen“ siehst du wieder alles.' : 'Ruhe im Posteingang.'
  bindSwipe()
}

/* ---------- the action bar ---------- */
const barCtx = () => (S.selMode ? 'selection' : S.screen === 'message' ? 'message' : 'list')
const slotHtml = (n, on = false) => { const a = ACTIONS[n]; return `<button class="slot${a.pri ? ' pri' : ''}${on ? ' on' : ''}" data-act="${n}" aria-label="${a.l}"${n === 'filter' || n === 'search' ? ` aria-pressed="${on}"` : ''}><span class="ico">${icon(a.i, 22)}</span><span>${a.s}</span></button>` }
const moreSlot = `<button class="slot" data-act="more" aria-label="Weitere Aktionen" aria-haspopup="dialog"><span class="ico">${icon('more', 22)}</span><span>Mehr</span></button>`
function renderBar() {
  const ctx = barCtx()
  $('bar').setAttribute('aria-label', ctx === 'list' ? 'Aktionen' : ctx === 'message' ? 'Aktionen für diese Nachricht' : 'Aktionen für die Auswahl')
  $('bar').innerHTML = BAR[ctx].slice(0, MAX_SLOTS).map((n) => slotHtml(n, (n === 'filter' && S.fil.has('unread')) || (n === 'search' && S.searching) || (n === 'star' && S.screen === 'message' && !S.selMode && S.cur?.star))).join('') + moreSlot
  document.body.toggleAttribute('data-sel', S.selMode)
  document.body.toggleAttribute('data-search', (V.layout === 'e3' || (V.layout === 'f3' && !isG)) && S.searching && S.screen === 'inbox')
  document.querySelectorAll('.sft').forEach((b) => { const on = S.fil.has(b.dataset.fil); b.setAttribute('aria-pressed', on); b.classList.toggle('on', on) })
  $('seltop').innerHTML = `<button class="ib" data-act="exitsel" aria-label="Auswahl beenden">${icon('x')}</button><b>${S.sel.size ? S.sel.size + ' ausgewählt' : 'Nachrichten antippen'}</b><button class="txt" data-act="selall">Alle</button>`
}
function render() { renderTop(); renderList(); renderBar() }

/* ---------- actions ---------- */
const targets = () => (S.selMode ? MESSAGES.filter((m) => S.sel.has(m.id)) : S.screen === 'message' && S.cur ? [S.cur] : [])
function toast(text, undoFn) {
  $('toast-t').textContent = text; $('undo').hidden = !undoFn; S.undoFn = undoFn || null; $('toast').classList.add('on')
  clearTimeout(S.tt); S.tt = setTimeout(() => $('toast').classList.remove('on'), undoFn ? 5000 : 2800)
}
const needSel = () => toast('Erst Nachrichten antippen.')
function removeMany(list, text) {
  if (!list.length) return needSel()
  const removed = list.map((m) => ({ m, i: MESSAGES.indexOf(m) })).sort((a, b) => a.i - b.i)
  list.forEach((m) => MESSAGES.splice(MESSAGES.indexOf(m), 1))
  exitSel(true); if (S.screen === 'message') go('inbox'); render()
  toast(`${text}${list.length > 1 ? ` (${list.length})` : ''}`, () => { removed.forEach(({ m, i }) => MESSAGES.splice(i, 0, m)); render() })
}
function enterSel(m) { S.selMode = true; if (m) S.sel.add(m.id); render() }
function exitSel(quiet) { S.selMode = false; S.sel.clear(); if (!quiet) render() }
function toggleSel(m) { S.sel.has(m.id) ? S.sel.delete(m.id) : S.sel.add(m.id); S.selMode = S.sel.size > 0; render() }
function resetFilters() { S.fil.clear(); S.acc = 'all'; S.tag = null; S.q = ''; render() }
function toggleSearch() {
  if (V.layout === 'e2') { scrollTo(0, 0); return $('q').focus() }
  S.searching = !S.searching
  if (!S.searching) { S.q = ''; if ($('q')) $('q').value = '' }
  render(); if (S.searching) $('q').focus()
}
function doAction(n) {
  const A = ACTIONS[n]
  switch (n) {
    case 'more': return openSheet('more')
    case 'view': return openSheet('view')
    case 'search': return toggleSearch()
    case 'panel': S.panel = !S.panel; renderTop(); return $('hero').querySelector('.sfb').focus()
    case 'resetf': return resetFilters()
    case 'filter': S.fil.has('unread') ? S.fil.delete('unread') : S.fil.add('unread'); return render()
    case 'select': return enterSel()
    case 'refresh': return toast('Postfach aktualisiert.')
    case 'compose': return openCompose()
    case 'reply': case 'replyall': return openCompose(replyOf(S.cur, false))
    case 'forward': return openCompose(replyOf(S.cur, true))
    case 'readall': MESSAGES.forEach((m) => (m.unread = false)); render(); return toast('Alle als gelesen markiert.')
    case 'archive': return removeMany(targets(), 'Archiviert')
    case 'trash': return removeMany(targets(), 'Gelöscht')
    case 'star': { const t = targets(); if (!t.length) return needSel(); const all = t.every((m) => m.star); t.forEach((m) => (m.star = !all)); render(); return toast(all ? 'Markierung entfernt.' : 'Markiert.') }
    case 'read': { const t = targets(); if (!t.length) return needSel(); t.forEach((m) => (m.unread = false)); exitSel(true); render(); return toast('Als gelesen markiert.') }
    case 'unread': S.cur.unread = true; go('inbox'); render(); return toast('Als ungelesen markiert.')
    default: return toast(`${A.l} (im Prototyp ohne Funktion).`)
  }
}

/* ---------- the writing window ---------- */
const mailOf = (name) => name.toLowerCase().replace(/[^a-zäöüß]+/g, '.') + '@example.test'
function replyOf(m, fwd) {
  const quote = `\n\nAm ${m.time} schrieb ${m.from}:\n` + m.body.map((l) => '> ' + l).join('\n')
  return fwd ? { acc: m.acc, sub: /^(Fwd|Wg):/.test(m.subject) ? m.subject : 'Fwd: ' + m.subject, body: '\n\n— Weitergeleitet —' + quote }
    : { acc: m.acc, to: mailOf(m.from), sub: /^Re:/.test(m.subject) ? m.subject : 'Re: ' + m.subject, body: quote }
}
function openCompose(pre = {}) {
  $('c-from').value = pre.acc || (S.acc === 'home' ? 'home' : 'work'); $('c-to').value = pre.to || ''; $('c-sub').value = pre.sub || ''; $('c-body').value = pre.body || ''
  $('c-title').textContent = pre.sub ? (pre.sub.startsWith('Re:') ? 'Antworten' : 'Weiterleiten') : 'Neue Nachricht'
  $('compose').inert = false; $('compose').classList.add('on')
  const first = !pre.to && !pre.sub ? $('c-to') : $('c-body'); setTimeout(() => { first.focus(); if (first === $('c-body')) first.setSelectionRange(0, 0) }, 60)
}
function hideCompose() { $('compose').classList.remove('on'); $('compose').inert = true }
function closeCompose() { const has = [$('c-to').value, $('c-sub').value, $('c-body').value.trim()].some(Boolean); hideCompose(); if (has) toast('Entwurf gespeichert.') }
function sendCompose() {
  if (!$('c-to').value.trim()) { toast('Bitte einen Empfänger angeben.'); return $('c-to').focus() }
  const sent = { acc: $('c-from').value, to: $('c-to').value, sub: $('c-sub').value, body: $('c-body').value }
  hideCompose(); toast('Nachricht gesendet.', () => openCompose(sent))
}

/* ---------- swipe, tap, long press ---------- */
function bindSwipe() {
  document.querySelectorAll('.wrap').forEach((wrap) => {
    const row = wrap.querySelector('.row'), l = wrap.querySelector('.l'), r = wrap.querySelector('.r'), under = wrap.querySelector('.under'), m = byId(+wrap.dataset.id)
    let x0 = null, dx = 0, moved = false, onAv = false, lp = 0, long = false
    row.addEventListener('pointerdown', (e) => { x0 = e.clientX; dx = 0; moved = false; long = false; onAv = !!e.target.closest('.av'); row.classList.add('drag'); row.setPointerCapture(e.pointerId)
      lp = setTimeout(() => { if (!moved) { long = true; x0 = null; row.classList.remove('drag'); toggleSel(m) } }, 480) })
    row.addEventListener('pointermove', (e) => {
      if (x0 === null || S.selMode) return
      dx = e.clientX - x0; if (Math.abs(dx) > 6) { moved = true; clearTimeout(lp) }
      row.style.transform = `translateX(${dx}px)`; under.style.background = dx > 0 ? 'var(--swipe-r)' : 'var(--swipe-a)'
      l.style.opacity = dx > 0 ? Math.min(1, dx / 80) : 0; r.style.opacity = dx < 0 ? Math.min(1, -dx / 80) : 0
    })
    const end = () => {
      clearTimeout(lp); if (x0 === null) return
      row.classList.remove('drag'); x0 = null
      if (!S.selMode && dx < -110) { row.style.transform = 'translateX(-110%)'; wrap.style.height = wrap.offsetHeight + 'px'; requestAnimationFrame(() => { wrap.style.height = '0px'; wrap.style.opacity = '0' }); setTimeout(() => removeMany([m], 'Archiviert'), 250); return }
      if (!S.selMode && dx > 110) { m.unread = false; render(); return toast('Als gelesen markiert.') }
      row.style.transform = ''; l.style.opacity = r.style.opacity = 0
      if (!moved && !long) { onAv || S.selMode ? toggleSel(m) : openMsg(m) }
    }
    row.addEventListener('pointerup', end); row.addEventListener('pointercancel', end)
    // keyboard and screen reader: a click without a pointer (detail 0) does the same as a tap
    wrap.querySelector('[data-open]').addEventListener('click', (e) => { if (e.detail === 0) S.selMode ? toggleSel(m) : openMsg(m) })
    wrap.querySelector('[data-avatar]').addEventListener('click', (e) => { if (e.detail === 0) toggleSel(m) })
  })
}

/* ---------- screens ---------- */
function go(id) {
  S.screen = id; document.body.dataset.screen = id
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id))
  scrollTo(0, 0); renderBar()
}
function openMsg(m) {
  S.cur = m; m.unread = false
  const a = ACCOUNTS[m.acc], list = visible()
  $('m-av').style.cssText = `--h:${hueOf(m.from)};--a:${a.hue}`; const pp = pic(m.from); $('m-av').classList.toggle('img', !!pp); $('m-av').innerHTML = pp || initials(m.from)
  $('m-from').textContent = m.from; $('m-meta').textContent = `an ${a.name}, ${m.time}`
  $('m-acc').textContent = a.short; $('m-pos').textContent = `${list.indexOf(m) + 1} von ${list.length}`
  $('m-subject').textContent = m.subject
  $('m-tags').innerHTML = m.tags.map((t) => `<span class="tg">${icon('tag', 13)}${esc(t)}</span>`).join('') + (m.clip ? `<span class="tg">${icon('clip', 13)}Anhang</span>` : '')
  $('m-body').innerHTML = m.body.map((p) => `<p>${esc(p)}</p>`).join('')
  go('message'); renderList(); renderTop()
}
function navMsg(d) { const list = visible(), i = list.indexOf(S.cur) + d; if (list[i]) openMsg(list[i]); else toast('Keine weitere Nachricht.') }

/* ---------- sheets ---------- */
const seg = (name, opts, val) => `<div class="seg" role="radiogroup">${opts.map(([v, l]) => `<button role="radio" aria-checked="${String(v) === String(val)}" class="${String(v) === String(val) ? 'on' : ''}" data-set="${name}" data-val="${v}">${l}</button>`).join('')}</div>`
function sheetHtml() {
  if (S.sheet === 'folders') return `<span class="lbl">Konto</span>${accSeg()}<span class="lbl">Ordner</span><div class="tagwrap">` +
    FOLDERS.map(([ic, n], i) => `<button class="frow${S.folder === i ? ' on' : ''}" data-pickfolder="${i}" aria-current="${S.folder === i}">${icon(ic, 22)}<span>${n}</span>${folderCount(i) ? `<i class="bdg">${folderCount(i)}</i>` : ''}${S.folder === i ? icon('check', 20) : ''}</button>`).join('') + '</div>' +
    `<span class="lbl">Tags</span><div class="tagwrap">` + allTags().map(([t, c]) => `<button class="frow${S.tag === t ? ' on' : ''}" data-picktag="${t}" aria-pressed="${S.tag === t}">${icon('tag', 22)}<span>${t}</span><small>${c}</small>${S.tag === t ? icon('check', 20) : ''}</button>`).join('') + '</div>'
  if (S.sheet === 'view') return `
    <button class="swrow" role="switch" aria-checked="${S.group}" data-sw="group"><span><b>Nach Zeit gruppieren</b><small>Heute, Gestern, Diese Woche, Dieser Monat</small></span><span class="sw"><i></i></span></button>
    <span class="lbl">Dichte</span>${seg('density', [['compact', 'Kompakt'], ['normal', 'Normal'], ['airy', 'Luftig']], S.density)}
    <span class="lbl">Vorschau</span>${seg('preview', [['0', 'Aus'], ['1', '1 Zeile'], ['2', '2 Zeilen']], S.preview)}
    <span class="lbl">Textgröße</span>${seg('scale', [['1', 'Normal'], ['1.15', 'Groß'], ['1.3', 'Sehr groß']], S.scale)}
    <button class="mrow" data-sheet="custom" style="margin-top:14px">${icon('sliders')}<span>Aktionsleiste anpassen</span></button>`
  if (S.sheet === 'more') {
    const ctx = barCtx(), rest = Object.keys(ACTIONS).filter((n) => ACTIONS[n].ctx.includes(ctx) && !BAR[ctx].slice(0, MAX_SLOTS).includes(n))
    return rest.map((n) => `<button class="mrow" data-act="${n}" data-closefirst>${icon(ACTIONS[n].i)}<span>${ACTIONS[n].l}</span></button>`).join('') +
      `<button class="mrow" data-sheet="custom" style="border-top:1px solid var(--line);border-radius:0;margin-top:6px">${icon('sliders')}<span>Aktionsleiste anpassen</span></button>`
  }
  const ctx = S.custCtx, cur = BAR[ctx], free = Object.keys(ACTIONS).filter((n) => ACTIONS[n].ctx.includes(ctx) && !cur.includes(n))
  return `<small>Die Leiste hat vier Plätze und „Mehr“. Alles andere steht unter „Mehr“, nichts geht verloren.</small><span class="lbl">Für</span>${seg('ctx', CTX_NAMES, ctx)}
    <div class="bar prev" aria-hidden="true">${cur.slice(0, MAX_SLOTS).map((n) => slotHtml(n)).join('')}${moreSlot}</div>
    <ul>${cur.map((n, i) => `<li class="crow"><span class="ci">${icon(ACTIONS[n].i, 20)}</span><span class="cl">${ACTIONS[n].l}</span>
      <button data-mv="${i}:-1" aria-label="${ACTIONS[n].l} nach links" ${i === 0 ? 'disabled' : ''}>${icon('left', 20)}</button><button data-mv="${i}:1" aria-label="${ACTIONS[n].l} nach rechts" ${i === cur.length - 1 ? 'disabled' : ''}>${icon('right', 20)}</button>
      <button data-rm="${i}" aria-label="${ACTIONS[n].l} aus der Leiste nehmen">${icon('x', 20)}</button></li>`).join('')}</ul>
    <span class="lbl">Hinzufügen${cur.length >= MAX_SLOTS ? ' (die Leiste ist voll)' : ''}</span><div class="add">${free.map((n) => `<button data-add="${n}" ${cur.length >= MAX_SLOTS ? 'disabled' : ''}>${icon(ACTIONS[n].i, 18)}${ACTIONS[n].s}</button>`).join('') || '<small>Alles ist schon in der Leiste.</small>'}</div>
    <button class="done" data-close>Fertig</button>`
}
function openSheet(kind, keep) {
  S.sheet = kind
  $('sheet-t').textContent = { folders: V.layout === 'e3' || isF ? 'Menü' : 'Ordner und Konten', view: 'Ansicht', more: 'Weitere Aktionen', custom: 'Aktionsleiste anpassen' }[kind]
  $('sheet').classList.toggle('side', kind === 'folders' && (V.layout === 'e3' || isF))
  const clean = (h) => h.replace(/ class="[^"]*"| aria-checked="\w+"| aria-pressed="\w+"| aria-current="\w+"| disabled=""/g, '')
  const sig = keep ? clean(document.activeElement?.outerHTML || '') : null
  $('sheet-b').innerHTML = sheetHtml(); $('layer').classList.add('on')
  const again = sig && [...$('sheet').querySelectorAll('button')].find((b) => clean(b.outerHTML) === sig)
  ;(again || $('sheet').querySelector('.sh .ib')).focus()
}
function closeSheet() { const k = S.sheet; $('layer').classList.remove('on'); S.sheet = null; (document.querySelector(k === 'folders' ? '[data-sheet=folders]' : '#bar [data-act=more]') || document.body).focus() }
function setView(name, val) {
  if (name === 'ctx') S.custCtx = val
  else if (name === 'density') { S.density = val; document.documentElement.dataset.density = val }
  else if (name === 'preview') { S.preview = val; document.documentElement.dataset.preview = val }
  else if (name === 'scale') { S.scale = val; document.documentElement.style.setProperty('--scale', val) }
  renderList()
}

/* ---------- one handler for everything with a data attribute ---------- */
document.addEventListener('click', (e) => {
  const t = (s) => e.target.closest(s)
  let el
  if ((el = t('[data-closefirst]'))) { const n = el.dataset.act; closeSheet(); return doAction(n) }
  if (t('[data-close]')) return closeSheet()
  if (t('[data-cclose]')) return closeCompose()
  if (t('[data-csend]')) return sendCompose()
  if ((el = t('[data-pickfolder]'))) { S.folder = +el.dataset.pickfolder; closeSheet(); return render() }
  if ((el = t('[data-picktag]'))) { S.tag = S.tag === el.dataset.picktag ? null : el.dataset.picktag; closeSheet(); return render() }
  if ((el = t('[data-sheet]'))) return openSheet(el.dataset.sheet)
  if ((el = t('[data-set]'))) { setView(el.dataset.set, el.dataset.val); return openSheet(S.sheet, true) }
  if (t('[data-sw]')) { S.group = !S.group; renderList(); return openSheet(S.sheet, true) }
  if ((el = t('[data-mv]'))) { const [i, d] = el.dataset.mv.split(':').map(Number), a = BAR[S.custCtx], x = a[i]; a.splice(i, 1); a.splice(i + d, 0, x); renderBar(); return openSheet('custom', true) }
  if ((el = t('[data-rm]'))) { BAR[S.custCtx].splice(+el.dataset.rm, 1); renderBar(); return openSheet('custom', true) }
  if ((el = t('[data-add]'))) { if (BAR[S.custCtx].length < MAX_SLOTS) BAR[S.custCtx].push(el.dataset.add); renderBar(); return openSheet('custom', true) }
  if ((el = t('[data-grp]'))) { const g = el.dataset.grp; S.collapsed.has(g) ? S.collapsed.delete(g) : S.collapsed.add(g); renderList(); return document.querySelector(`[data-grp="${g}"]`)?.focus() }
  if ((el = t('[data-view]'))) { const k = el.dataset.view; S.fil = new Set(k === 'all' ? [] : [k]); render(); return document.querySelector(`[data-view=${k}]`)?.focus() }
  if ((el = t('[data-fil]'))) { const k = el.dataset.fil; S.fil.has(k) ? S.fil.delete(k) : S.fil.add(k); render(); return document.querySelector(`[data-fil=${k}]`)?.focus() }
  if ((el = t('[data-act]'))) { const n = el.dataset.act; return n === 'exitsel' ? exitSel() : n === 'selall' ? (visible().forEach((m) => S.sel.add(m.id)), render()) : doAction(n) }
  if ((el = t('[data-go]'))) return go(el.dataset.go)
  if ((el = t('[data-nav]'))) return navMsg(+el.dataset.nav)
  if ((el = t('[data-acc]'))) { S.acc = el.dataset.acc; render(); if (S.sheet) openSheet(S.sheet, true); else document.querySelector(`[data-acc=${S.acc}]`)?.focus(); return }
  if ((el = t('[data-folder]'))) { S.folder = +el.dataset.folder; render(); return document.querySelector(`[data-folder="${S.folder}"]`)?.focus() }
  if (t("[data-scheme]")) return toggleTheme()
  if (t('#undo')) { const f = S.undoFn; $('toast').classList.remove('on'); return f && f() }
})
document.addEventListener('input', (e) => { if (e.target.id === 'q') { S.q = e.target.value; renderList() } })
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return
  if ($('compose').classList.contains('on')) closeCompose(); else if (S.sheet) closeSheet(); else if (S.selMode) exitSel(); else if (S.searching) toggleSearch(); else if (S.panel) doAction('panel')
})
addEventListener('scroll', () => { const s = scrollY > 36; if (s !== S.small) { S.small = s; $('hero')?.classList.toggle('small', s) } })

$('quick').innerHTML = `<button class="set" data-act="view"><span class="si">${icon('sliders', 20)}</span><span class="tx"><b>Ansicht und Gruppierung</b><small>Dichte, Vorschau, Textgröße, Gruppierung nach Zeit</small></span>${icon('right', 20)}</button>
  <button class="set" data-sheet="custom"><span class="si">${icon('listcheck', 20)}</span><span class="tx"><b>Aktionsleiste anpassen</b><small>Welche Aktionen unten stehen, und in welcher Reihenfolge</small></span>${icon('right', 20)}</button>`
$('sets').innerHTML = SETTINGS.map((s) => `<button class="set"><span class="si">${icon(s.icon, 20)}</span><span class="tx"><b>${s.title}</b><small>${s.sum}</small></span>${icon('right', 20)}</button>`).join('')

render()
// For looking at one state directly: ?s=message|settings|view|custom|more|sel|folders|search|panel|compose|reply|filtered
const only = new URLSearchParams(location.search).get('s')
if (only === 'settings') go('settings')
if (only === 'message') openMsg(MESSAGES[0])
if (only === 'reply') { openMsg(MESSAGES[0]); doAction('reply') }
if (only === 'view' || only === 'custom' || only === 'more' || only === 'folders') openSheet(only)
if (only === 'sel') { enterSel(MESSAGES[0]); S.sel.add(MESSAGES[2].id); render() }
if (only === 'search') { toggleSearch(); S.q = 'paket'; if ($('q')) $('q').value = 'paket'; render() }
if (only === 'panel') { S.panel = true; S.fil.add('unread'); render() }
if (only === 'compose') openCompose()
if (only === 'filtered') { S.fil.add('unread'); S.acc = 'work'; S.tag = V.layout === 'e2' ? null : 'Budget'; render() }
