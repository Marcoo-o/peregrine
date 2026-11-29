// The behaviour of the "C" family: the lists, the swipe, the message, the settings. A variant sets `VARIANT` before this file loads.
//   VARIANT = { header: 'gradient' | 'wave' | 'stars', nav: 'fab' | 'dock', groupByDay: bool, title: 'Peregrine', empty: ['🎉', 'Alles gelesen.', '...'], greeting: ['🌅','☀️','🌙'] }
const $ = (id) => document.getElementById(id)
const TAG_EMOJI = { Budget: '💰', Newsletter: '📰', Projekt: '🚀' }
const FOLDERS = [['📥', 'Posteingang'], ['✏️', 'Entwürfe'], ['📤', 'Gesendet'], ['🗄️', 'Archiv'], ['🚫', 'Spam']]
const FALCON = `<symbol id="falcon" viewBox="0 0 80 80">
  <path d="M10 62 Q4 72 2 78 Q20 75 30 66Z" fill="var(--bird-wing)"/>
  <ellipse cx="38" cy="52" rx="22" ry="20" fill="var(--bird-body)"/>
  <path d="M20 50 Q34 36 52 50 Q40 70 20 50Z" fill="var(--bird-wing)"/>
  <circle cx="40" cy="28" r="17" fill="var(--bird-head)"/>
  <path d="M24 34 Q30 48 40 44 Q50 48 56 34 Q40 40 24 34Z" fill="#fff" opacity=".92"/>
  <path d="M52 27 L68 32 L53 37Z" fill="var(--beak)"/>
  <g class="eye"><circle cx="45" cy="25" r="3.6" fill="#fff"/><circle cx="46" cy="25.3" r="1.9" fill="#1b1d2b"/></g>
  <path d="M34 62 L34 72 M42 62 L42 72" stroke="var(--beak)" stroke-width="2.6" stroke-linecap="round"/>
</symbol>`
const bird = (cls = 'bob') => `<svg class="bird ${cls}"><use href="#falcon"/></svg>`
const dayOf = (m) => (m.time.includes(':') ? '☀️ Heute' : m.time === 'Gestern' ? '🌙 Gestern' : '📅 Diese Woche')

let current = null, lastRemoved = null, tt
const V = window.VARIANT || {}

document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute"><defs>${FALCON}</defs></svg>`)
document.body.insertAdjacentHTML('beforeend', `
<section class="screen on" id="inbox">
  <header class="hero" id="hero">
    <div class="deco" id="deco"></div>
    <div class="row1"><span id="date"></span><button class="ib">🔍</button><button class="ib" onclick="go('settings')">⚙️</button></div>
    <h1 id="greet"></h1><p id="sub"></p>${bird()}
    ${V.header === 'wave' ? '<svg class="wave" viewBox="0 0 400 24" preserveAspectRatio="none"><path d="M0 24 V12 Q50 0 100 12 T200 12 T300 12 T400 12 V24Z" fill="var(--bg)"/></svg>' : ''}
  </header>
  <div class="sheetTop ${V.header === 'wave' ? 'flat' : ''}">
    <div class="folders">${FOLDERS.map(([e, n], i) => `<button class="fp ${i === 0 ? 'on' : ''}"><em>${e}</em>${n}${i === 0 ? ' <b id="cnt"></b>' : ''}</button>`).join('')}</div>
    <div id="list"></div>
    <div class="empty" id="empty"><div style="font-size:44px">${(V.empty || ['🎉'])[0]}</div>${bird()}<h2>${(V.empty || [])[1] || 'Alles gelesen.'}</h2><p>${(V.empty || [])[2] || 'Ruhe im Posteingang.'}</p></div>
  </div>
  ${V.nav === 'dock' ? `<nav class="dock"><button class="on">📥</button><button>🔍</button><button class="go" title="Schreiben">✏️</button><button>✅</button><button onclick="go('settings')">⚙️</button></nav>` : `<button class="fab"><span style="font-size:19px">✏️</span>Schreiben</button>`}
</section>

<section class="screen" id="message">
  <div class="mbar"><button class="ib" onclick="go('inbox')">‹</button><span id="m-top"></span><button class="ib">⋯</button></div>
  <div class="mh"><div class="av" id="m-av"></div><div><b id="m-from"></b><span id="m-meta"></span></div></div>
  <div class="subj" id="m-subject"></div><div class="chiprow" id="m-tags"></div><div class="mb" id="m-body"></div>
  <div class="pill"><button class="main">↩️ Antworten</button><button onclick="archiveCurrent()" title="Archivieren">🗄️</button><button title="Markieren">⭐</button><button title="Löschen">🗑️</button></div>
</section>

<section class="screen" id="settings">
  <div class="mbar"><button class="ib" onclick="go('inbox')">‹</button><span>⚙️ Einstellungen</span><button class="ib" onclick="toggleTheme()">◐</button></div>
  <div class="intro">${bird()}<div><b>${V.title || 'Peregrine'}</b><span>Version 0.1.0 · Alles lokal, nichts verfolgt. 🔒</span></div></div>
  <div id="sets"></div>
</section>
<div class="toast" id="toast"><span id="toast-t"></span><button id="undo">Rückgängig</button></div>`)

if (V.header === 'stars') {
  const dots = Array.from({ length: 22 }, () => `<circle cx="${Math.random() * 430}" cy="${Math.random() * 120}" r="${(Math.random() * 1.2 + 0.4).toFixed(1)}" fill="#fff" opacity="${(Math.random() * 0.6 + 0.3).toFixed(2)}"/>`).join('')
  $('deco').innerHTML = `<svg width="100%" height="100%" viewBox="0 0 430 140" preserveAspectRatio="xMidYMid slice">${dots}</svg><span style="position:absolute;right:104px;top:48px;font-size:26px;opacity:.95">🌙</span>`
}
const hour = new Date().getHours(), g = V.greeting || ['🌅', '☀️', '🌙']
$('greet').textContent = (hour < 11 ? g[0] + ' Guten Morgen' : hour < 18 ? g[1] + ' Guten Tag' : g[2] + ' Guten Abend')
$('date').textContent = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })

function render() {
  const n = MESSAGES.filter((m) => m.unread).length
  $('cnt').textContent = n || ''
  $('sub').textContent = n ? `${n} neue Nachricht${n > 1 ? 'en' : ''} ${V.subtail || 'warten auf dich'} ✨` : 'Nichts Neues. Genieß die Ruhe. 🍃'
  $('empty').classList.toggle('on', MESSAGES.length === 0)
  let lastDay = ''
  $('list').innerHTML = MESSAGES.map((m, i) => {
    const d = V.groupByDay ? dayOf(m) : ''
    const head = d && d !== lastDay ? `<div class="day">${d}</div>` : ''
    lastDay = d || lastDay
    return head + `
    <div class="wrap" data-id="${m.id}" style="--i:${i}"><div class="under"><span class="l">✅ Gelesen</span><span class="r">🗄️ Archiv</span></div>
      <div class="row ${m.unread ? 'unread' : ''}" style="--h:${hueOf(m.from)}; --a:${ACCOUNTS[m.acc].hue}">
        <div class="av">${initials(m.from)}</div>
        <div class="t"><div class="t1"><b>${esc(m.from)}</b><time>${m.time}</time></div><div class="t2">${esc(m.subject)}${m.tags.map((t) => `<span class="tg">${TAG_EMOJI[t] || '🏷️'} ${esc(t)}</span>`).join('')}${m.clip ? ' 📎' : ''}</div><div class="t3">${esc(m.preview)}</div></div>
        ${m.unread ? '<span class="pulse"></span>' : ''}
      </div></div>`
  }).join('')
  $('sets').innerHTML = SETTINGS.map((s, i) => `<button class="set" style="--i:${i};--h:${s.hue}"><span class="si">${s.icon}</span><div><b>${s.title}</b><span>${s.sum}</span></div><i>›</i></button>`).join('')
  bindSwipe()
}

function bindSwipe() {
  document.querySelectorAll('.wrap').forEach((wrap) => {
    const row = wrap.querySelector('.row'), l = wrap.querySelector('.l'), r = wrap.querySelector('.r'), under = wrap.querySelector('.under')
    let x0 = null, dx = 0, moved = false
    row.addEventListener('pointerdown', (e) => { x0 = e.clientX; dx = 0; moved = false; row.classList.add('drag'); row.setPointerCapture(e.pointerId) })
    row.addEventListener('pointermove', (e) => {
      if (x0 === null) return
      dx = e.clientX - x0; if (Math.abs(dx) > 6) moved = true
      row.style.transform = `translateX(${dx}px)`
      under.style.background = dx > 0 ? 'var(--swipe-r)' : 'var(--swipe-a)'
      l.style.opacity = dx > 0 ? Math.min(1, dx / 80) : 0; r.style.opacity = dx < 0 ? Math.min(1, -dx / 80) : 0
    })
    const end = () => {
      if (x0 === null) return
      row.classList.remove('drag'); const id = +wrap.dataset.id; x0 = null
      if (dx < -110) removeRow(wrap, id, '🗄️ Archiviert')
      else if (dx > 110) { MESSAGES.find((q) => q.id === id).unread = false; row.style.transform = ''; render(); toast('✅ Als gelesen markiert') }
      else { row.style.transform = ''; l.style.opacity = r.style.opacity = 0; if (!moved) open_(id) }
    }
    row.addEventListener('pointerup', end); row.addEventListener('pointercancel', end)
  })
}
function removeRow(wrap, id, text) {
  wrap.querySelector('.row').style.transform = 'translateX(-110%)'
  wrap.style.height = wrap.offsetHeight + 'px'
  requestAnimationFrame(() => { wrap.style.height = '0px'; wrap.style.opacity = '0' })
  setTimeout(() => { const i = MESSAGES.findIndex((m) => m.id === id); lastRemoved = { m: MESSAGES[i], i }; MESSAGES.splice(i, 1); render(); toast(text, true) }, 260)
}
function toast(text, undo) { $('toast-t').textContent = text; $('undo').style.display = undo ? '' : 'none'; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 3200) }
$('undo').onclick = () => { if (lastRemoved) { MESSAGES.splice(lastRemoved.i, 0, lastRemoved.m); lastRemoved = null; render(); $('toast').classList.remove('on') } }

function go(id) { document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); scrollTo(0, 0) }
function open_(id) {
  current = MESSAGES.find((m) => m.id === id); current.unread = false
  $('m-av').style.cssText = `--h:${hueOf(current.from)};--a:${ACCOUNTS[current.acc].hue}`; $('m-av').textContent = initials(current.from)
  $('m-from').textContent = current.from; $('m-meta').textContent = `an ${ACCOUNTS[current.acc].name} · ${current.time}`; $('m-top').textContent = (current.acc === 'work' ? '💼 ' : '🏡 ') + ACCOUNTS[current.acc].short
  $('m-subject').textContent = current.subject
  $('m-tags').innerHTML = current.tags.map((t) => `<span class="tg">${TAG_EMOJI[t] || '🏷️'} ${esc(t)}</span>`).join('') + (current.clip ? '<span class="tg">📎 Anhang</span>' : '')
  $('m-body').innerHTML = current.body.map((p) => `<p>${esc(p)}</p>`).join('')
  render(); go('message')
}
function archiveCurrent() { const i = MESSAGES.indexOf(current); lastRemoved = { m: current, i }; MESSAGES.splice(i, 1); render(); go('inbox'); toast('🗄️ Archiviert', true) }
addEventListener('scroll', () => $('hero').classList.toggle('small', scrollY > 40))
render()
// For looking at one screen directly: ?s=message or ?s=settings
const only = new URLSearchParams(location.search).get('s')
if (only === 'settings') go('settings')
if (only === 'message') open_(1)
