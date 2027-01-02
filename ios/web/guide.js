'use strict';
/* The guide: chapters to open when wanted, a tip the first time each screen is opened, and a page that shows what Vigilia Plus adds. */

/* ---------- Tips ---------- */
const TIPS = {
  calendar: ['Tap to note, hold to change', 'Tap a day to write a note on it. Press and hold a day to change its shift or put leave on it.'],
  notes: ['Notes live on days', 'Tap the plus sign to write one for any date, with up to four pictures. The next one coming up shows on your calendar.'],
  compare: ['Two rosters, one calendar', 'The top row is one person and the bottom row is the other. Days you’re both off glow, and the list underneath counts them up.'],
  setup: ['Everything is set from here', 'Each part has a screen of its own. The guide under About explains them.'],
  look: ['Make it yours', 'Six tabs under the preview, one for each part of your look. Save a look, or send it to someone, under Themes.']
};
function tipCard(id) {
  if (ui.tips.includes(tipName(id)) || !TIPS[id]) return '';
  return `<section class="card tip"><span class="tipmark" aria-hidden="true">${markSVG(-1)}</span><div class="grow"><strong>${TIPS[id][0]}</strong><p>${TIPS[id][1]}</p></div><button type="button" class="btn sm" data-action="tip-done" data-v="${id}">Got it</button></section>`;
}
const tipName = id => ({ hold: 'calendar2', calendar: 'calendar2', look: 'look3' })[id] || id;   // what these two say has changed since they were first shown, so everyone gets them afresh
function tipDone(id) { id = tipName(id); if (ui.tips.includes(id)) return; ui.tips.push(id); saveUI(); }
let onScreen = null;
// A tip has had its turn once the person moves on
function leftScreen() { if (onScreen && setupProgress().done && $('.tip')) tipDone(onScreen); const was = onScreen; onScreen = currentView(); if (was !== onScreen) Native.send({ t: 'screen', v: onScreen }); if (onScreen !== 'look') trying = false; else if (was !== 'look') { lookFor = ui.person && ui.person !== meId() && OWN[ui.person] ? ui.person : ''; const part = location.hash.split('/')[1]; lookTab = LOOK_TABS.some(([v]) => v === part) ? part : 'look'; } }

/* ---------- Pictures for the guide ---------- */
const vcell = (d, lab, col, more = '', tm = '') => `<div class="cell${col ? ' filled' : ' isoff'}${more}"${col ? ` style="--c:${col};--t:${textOn(col)}"` : more.includes('glow') ? ' style="--g:var(--gs)"' : ''}><span class="dtop"><span class="dnum">${d}</span></span><span class="lab">${lab}</span><span class="tm">${tm || (more.includes('shared') ? SHARED_MARK : '')}</span></div>`;
const BLUE = '#2563c9', GOLD = '#d9911a', PLUM = '#6b42b8', LEAF = '#1f8a52';
const skyPic = (phase, own, l = look) => `<img class="skypic" alt="" src="${uri(artSVG(phase, true, l, false, own).svg)}">`;
const VIS = {
  shifts: () => `<div class="viz pad"><div class="tourtypes">${[['D', BLUE, 'Day', '0700-1500'], ['N', PLUM, 'Night', '2100-0700, Sundays from 1900'], ['AL', LEAF, 'Annual Leave', 'Counts as leave']].map(([l, c, n, t]) => `<div><span class="blk" style="background:${c};color:${textOn(c)}">${l}</span><span><strong>${n}</strong><small class="muted">${t}</small></span></div>`).join('')}</div></div>`,
  pattern: () => `<div class="viz pad"><div class="vgrid">${Array.from({ length: 14 }, (_, i) => { const v = ['D', 'D', 'N', 'N', '', '', '', ''][i % 8]; return vcell(i + 1, v, v === 'D' ? BLUE : v === 'N' ? PLUM : '', i === 7 ? ' cyend' : ''); }).join('')}</div><p class="vcap">Days 1 to 8, then round again</p></div>`,
  fill: () => `<div class="viz pad"><div class="vgrid">${['D', 'D', '', 'N', 'N', '', ''].map((v, i) => vcell(5 + i, v || 'Off', v === 'D' ? BLUE : v === 'N' ? PLUM : '')).join('')}${['A', 'A', 'A', '?', '', '', ''].map((v, i) => v === '?' ? `<div class="cell empty sel"><span class="dtop"><span class="dnum">${12 + i}</span></span></div>` : v ? vcell(12 + i, v, GOLD) : `<div class="cell empty"><span class="dtop"><span class="dnum">${12 + i}</span></span></div>`).join('')}</div><p class="vcap">This week is in. Next week is half done</p></div>`,
  hold: () => `<div class="viz pad holdviz"><div class="vgrid">${['D', 'D', 'N', 'N', '', '', ''].map((v, i) => vcell(5 + i, v, v === 'D' ? BLUE : v === 'N' ? PLUM : '', i === 2 ? ' held' : '')).join('')}</div><div class="holdmenu still"><p>Wed 7 Jan<small>Night 2100-0700</small></p><span class="hrow"><span class="sw" style="background:${LEAF}"></span><span class="grow">Annual Leave</span></span><span class="hrow"><span class="sw" style="background:${BLUE}"></span><span class="grow">Day</span></span><span class="hrow"><span class="sw offsw"></span><span class="grow">Off</span></span></div></div>`,
  notes: () => `<div class="viz pad"><div class="papers"><div class="paper"><span class="ptext">Swap with Sam, start 0800</span><span class="pfoot"><strong>Fri 9 Jan</strong>In 2 days</span></div><div class="paper haspic"><span class="cover">${skyPic('dusk', false, PLAIN)}</span><span class="ptext">Camping list</span></div></div></div>`,
  hours: () => `<div class="viz pad"><ul class="hlist">${[['5 to 11 Jan', 38, 1], ['12 to 18 Jan', 47.5, 0.4], ['19 to 25 Jan', 28.5, 0]].map(([d, h, k]) => `<li><span class="hrow1"><span class="grow">${d}</span><strong>${fmtHours(h)}</strong></span><span class="hbar"><i style="width:${h / 47.5 * 100}%"><b style="width:${k * 100}%"></b></i></span></li>`).join('')}</ul></div>`,
  appcal: () => `<div class="viz pad"><div class="vcal"><p><i></i>Vigilia</p>${[['Day shift', '07:00', '15:00'], ['Night shift', '21:00', '07:00'], ['Annual Leave', 'all-day', '']].map(([n, a, b]) => `<div><span class="vt">${a}<small>${b}</small></span><span class="vb">${n}</span></div>`).join('')}</div></div>`,
  payday: () => `<div class="viz pad"><div class="vgrid">${['D', 'D', 'N', 'N', '', '', ''].map((v, i) => vcell(5 + i, v, v === 'D' ? BLUE : v === 'N' ? PLUM : '').replace('<span class="dtop">', i === 3 ? '<span class="paymark">💰</span><span class="dtop">' : '<span class="dtop">')).join('')}</div><button type="button" class="btn" data-action="pay-play">Make it rain</button></div>`,
  watch: () => `<div class="viz scene">${skyPic('night', false, PLAIN)}<div class="tournote"><img src="icons/Night.png" alt=""><span><strong>Night at 2100</strong><span>Starts in 2 hours</span></span></div></div>`,
  looks: () => `<div class="viz trio">${[['day', false, 'First Light'], ['', false, 'Simple'], ['dawn', true, 'Philosophical']].map(([p, own, n]) => `<div><span class="mini${p ? '' : ' simple'}">${p ? `<img src="${uri(artSVG(p, false, look, false, own).svg)}" alt="">` : ''}<i class="mt"><b></b><b></b></i><i class="mg">${'dd..aann....dd'.split('').map(x => `<s class="${x === '.' ? '' : x}"></s>`).join('')}</i></span><small>${n}</small></div>`).join('')}</div>`,
  patterns: () => `<div class="viz quad">${[['stars', '#1d3557'], ['contours', '#2f5d3a'], ['waves', '#0f5257'], ['flower', '#7a2e4d']].map(([id, bg]) => { const t = patternTile(id, '#ffffff'); return `<i style="background-color:${bg};background-size:${t.w * 0.6}px ${t.h * 0.6}px;background-image:url(&quot;${uri(t.svg)}&quot;)"></i>`; }).join('')}</div>`,
  picture: () => `<div class="viz pad"><div class="vpic"><strong>Alex, 5 to 11 January</strong><div class="vgrid">${['D', 'D', 'N', 'N', '', '', ''].map((v, i) => vcell(5 + i, v || 'Off', v === 'D' ? BLUE : v === 'N' ? PLUM : '')).join('')}</div></div></div>`,
  compare: () => `<div class="viz pad"><div class="vtwo"><span>You</span>${['D', 'N', 'N', '', '', '', 'D'].map((v, i) => vcell(5 + i, v, v === 'D' ? BLUE : v === 'N' ? PLUM : '', i === 4 || i === 5 ? ' shared glow' : '')).join('')}<span>Sam</span>${['', 'D', 'D', 'D', '', '', 'N'].map((v, i) => vcell(5 + i, v, v === 'D' ? BLUE : v === 'N' ? PLUM : '', i === 4 || i === 5 ? ' shared glow' : '')).join('')}</div><p class="vcap"><b>2 days</b> off together this week</p></div>`,
  leave: () => `<div class="viz pad"><div class="vleave"><strong>Mon 19 Jan to Fri 30 Jan</strong><span class="lstrip">${'bbbbboowwwoo'.split('').map(k => `<span class="sq ${{ b: 'both', o: 'off', w: 'work' }[k]}"></span>`).join('')}</span><ul class="legend"><li><span class="sq both"></span>Both on leave</li><li><span class="sq off"></span>Sam’s off</li><li><span class="sq work"></span>Sam’s working</li></ul></div></div>`,
  figure: () => `<div class="viz tall">${`<img class="skypic" alt="" src="${uri(artSVG('dawn', true, { ...PLAIN, who: look.who, sex: look.sex }, false, true).svg)}">`}<div class="figs">${['police', 'nurse', 'fire', 'doctor', 'guard'].map((w, i) => `<svg viewBox="-26 -112 52 116" aria-hidden="true">${Figures.draw(w, i % 2 ? 'f' : 'm', '#22354a', 0.12)}</svg>`).join('')}</div></div>`,
  duty: () => `<div class="viz quad">${[['police', 'm', 'night'], ['fire', 'f', 'night'], ['worker', 'm', 'day'], ['spirit', 'f', 'night']].map(([w, x, p]) => `<img src="${Duty.stage(w, x, p)}" alt="">`).join('')}</div>`,
  scenes: () => `<div class="viz quad scenes">${[['lighthouse', 'dusk', 'Lighthouse'], ['watchtower', 'day', 'The Watchtower'], ['campfire', 'night', 'Campfire'], ['city', 'night', 'City'], ['cosmos', 'night', 'Cosmos']].map(([v, p, n]) => `<div><img src="${uri(homeArt(v, p, false, { ...PLAIN, form: 'bodyflame', sex: 'f' }).svg)}" alt=""><small>${n}</small></div>`).join('')}</div>`,
  soul: () => `<div class="viz quad">${[['meditate', 'f'], ['rise', 'm'], ['flame', 'f'], ['bodyflame', 'f']].map(([form, sex]) => `<img src="${uri(homeArt('spiritual', 'night', false, { ...PLAIN, form, sex }).svg)}" alt="">`).join('')}</div>`,
  grads: () => `<div class="viz quad">${['ocean', 'aurora', 'dusk', 'ember'].map(id => { const g = GRADIENTS.find(([v]) => v === id) || GRADIENTS[0]; return `<i style="background:${Gradient.fill(g[2])}"></i>`; }).join('')}</div>`,
  each: () => `<div class="viz trio">${[['first', 'day', 'You'], ['lighthouse', 'dusk', 'Sam'], ['cosmos', 'night', 'Jo']].map(([v, p, n]) => `<div><span class="mini"><img src="${uri(homeArt(v, p, false, PLAIN).svg)}" alt=""><i class="mt"><b></b><b></b></i><i class="mg">${'dd..aann....dd'.split('').map(x => `<s class="${x === '.' ? '' : x}"></s>`).join('')}</i></span><small>${n}</small></div>`).join('')}</div>`,
  themes: () => `<div class="viz pad themeviz"><div class="qrbox">${QR.svg(THEME_PAGE)}</div><p class="vcap">Scan it, send it or paste it</p></div>`,
  weather: () => `<div class="viz quad sky4">${[['rain', 'Rain'], ['snow', 'Snow'], ['stars', 'Shooting stars'], ['flies', 'Fireflies']].map(([w, n]) => `<div>${weatherHTML(w)}<small>${n}</small></div>`).join('')}</div>`,
  moves: () => `<div class="viz pad"><div class="vgrid" id="movedemo">${['D', 'D', 'N', 'N', '', '', ''].map((v, i) => vcell(5 + i, v, v === 'D' ? BLUE : v === 'N' ? PLUM : '')).join('')}</div><div class="picks">${MOVES.filter(([v]) => v !== 'none' && v !== 'slide').map(([v, l]) => `<button type="button" class="chip" data-action="chapter-play" data-v="${v}">${l}</button>`).join('')}</div></div>`,
  colours: () => `<div class="viz themesviz">${LOOKS.filter(t => t.id !== 'vigilia').map(t => { const c = t.light, d = t.dark; return `<span style="background:linear-gradient(${d.bg} 48%, ${c.bg} 48%)"><i style="background:${c.accent}"></i><small style="color:${c.ink}">${t.name}</small></span>`; }).join('')}</div>`,
  photo: () => `<div class="viz scene">${skyPic('dusk', false, { ...PLAIN, theme: 'cockcrow' })}<div class="board"><div class="vgrid">${['D', 'D', 'N', 'N', '', '', ''].map((v, i) => vcell(5 + i, v, v === 'D' ? BLUE : v === 'N' ? PLUM : '')).join('')}</div></div></div>`,
  share: () => `<div class="viz pad"><div class="tournote"><img src="icons/Dawn.png" alt=""><span><strong>Alex roster.vigilia</strong><span>Opens in Vigilia, ready to compare</span></span></div></div>`,
  icons: () => `<div class="viz iconsviz">${ICONS.map(([v]) => `<img src="icons/${v || 'Night'}.png" alt="">`).join('')}</div>`
};

/* ---------- Chapters ---------- */
// what it's called, its picture, the points it makes, and where "Take me there" goes
const CHAPTERS = [
  { id: 'shifts', title: 'Shift types', vis: 'shifts', go: ['#set-roster', 'Open my shifts'], points: [['Name, label, colour', 'The label is what shows on each day, up to five letters. Colours come in five sets, each with a slider for the shades in between. You can also pick them in Appearance, on the Colours tab, and watch your calendar change.'], ['Times', 'Add a start and a length and Vigilia works out the finish.'], ['Different on some days', 'A start time rule moves the start on the weekdays you tick.'], ['Leave and rest days', 'Tick “Counts as leave” and those days are listed under Upcoming leave.']] },
  { id: 'pattern', title: 'A roster that repeats', vis: 'pattern', go: ['#set-roster', 'Open my roster'], points: [['One full cycle', 'Tap your shifts in order, days off included, and pick the date it starts.'], ['When it changes', 'Add a pattern change with its own start date. The old one stays in place before it.']] },
  { id: 'fill', title: 'A roster that doesn’t repeat', vis: 'fill', go: ['fill', 'Fill in a roster'], points: [['Week, fortnight or month', 'Tap each shift and Vigilia moves on to the next day.'], ['Copy last', 'Start from the one before and change what’s different.'], ['Later days stay blank', 'A reminder shows on your calendar when your roster is about to run out.']] },
  { id: 'days', title: 'Leave, swaps and single days', vis: 'hold', go: ['#calendar', 'Open the calendar'], points: [['Press and hold', 'Hold a day and pick any shift or leave. Hold it again to put the rostered one back.'], ['A longer block', 'Hold the first day, then “More than one day”.'], ['Tap', 'Opens that day’s note.'], ['Undo', 'Every change offers Undo for a few seconds.']] },
  { id: 'notes', title: 'Notes and pictures', vis: 'notes', go: ['#notes', 'Open Notes'], points: [['Tap a day', 'Write on it straight away, with up to four pictures. Search them all in the Notes tab.'], ['On the calendar', 'Choose in Setup whether the next note, a timeline or neither shows there.']] },
  { id: 'payday', title: 'Payday', vis: 'payday', go: ['pay', 'Set my payday'], points: [['Weekly, fortnightly or monthly', 'Mark it with an emoji or a letter, a glow, a picture behind the day, or a mix.'], ['Money rain', 'Falls the first time you open Vigilia on the day. Turn it off in Setup if it isn’t for you.']] },
  { id: 'hours', title: 'Hours worked', vis: 'hours', go: ['#set-calendar', 'Turn on hours'], points: [['Three ways to add up', 'By week, month or pay period, for whichever month you’re looking at.'], ['Done and to go', 'The darker part of the bar is behind you.'], ['Unpaid breaks', 'Give a shift type a break length and it comes off the hours. The finish time stays put.']] },
  { id: 'watch', title: 'Reminders and widgets', vis: 'watch', go: ['#set-remind', 'Open Reminders'], points: [['Reminders', 'From 30 minutes to a day before each shift.'], ['Widgets', 'Hold an empty spot on your Home Screen, tap Edit, then Add Widget, and search for Vigilia. There are Lock Screen ones as well.']] },
  { id: 'picture', title: 'Send your roster as a picture', vis: 'picture', go: ['picture', 'Make a picture'], points: [['The share button', 'It’s at the top right of every screen. Pick a week, a month or a year.'], ['Free for everyone', 'The person you send it to doesn’t need Vigilia.']] },
  { id: 'backup', title: 'Back up and restore', vis: 'share', go: ['#set-files', 'Back up now'], points: [['One file, and it’s free', 'Rosters, notes, pictures, looks and settings. Save it to Files or send it to yourself.'], ['On a new iPhone', 'Open the file in Vigilia and tap Restore. It replaces what’s there.']] },
  { id: 'looks', title: 'Looks, backgrounds and glow', vis: 'grads', go: ['#look', 'Appearance'], points: [['First Light or Simple', 'A living sky that follows the time of day, or a plain background you make your own.'], ['Gradient', 'Pick a ready-made one or choose three colours, then how it moves: a drift, a breath, an aurora, a wave, or along with the day.'], ['Any shade', 'Every colour choice has sets to pick from, and a slider for the shades in between.'], ['Pattern and glow', 'Lay a pattern over the background, and give days off, leave or today a glow.'], ['Too much movement?', 'Set Liveliness to Off and everything keeps still.']] },
  { id: 'themes', title: 'Save, swap and share themes', vis: 'themes', go: ['#look/themes', 'Open Themes'], points: [['What’s in a theme', 'Your look, background, glow and shift colours. Your shifts, notes and names aren’t.'], ['Send one', 'As a file, a QR code for someone beside you, or a code to paste.'], ['Add one', 'Tap the file, scan the code with your camera, or choose “Add a theme” and paste.'], ['Changed your mind?', 'The look you had before is saved for you under Themes.']] }
];
const PLUS_TOUR = [
  { id: 'compare', title: 'See when you’re both off', vis: 'compare', text: 'Add a partner, a mate or the whole crew. Shared days off glow, and the next 26 weeks are listed for you.', go: ['#compare', 'Compare'] },
  { id: 'leave', title: 'Line up your leave', vis: 'leave', text: 'Every block of your leave, checked against theirs: when you’re both away, and when they’re at work.', go: ['#compare', 'See it in Compare'] },
  { id: 'look', title: 'Philosophical', vis: 'figure', text: 'A summit above rolling fog, from dawn to night, with ten figures to stand watch. Works with every colour theme.', go: ['#look', 'Pick your figure'] },
  { id: 'duty', title: 'On Duty', vis: 'duty', text: 'Ten figures at work: beside a patrol car, hosing down a fire, on the ward, down the mine and more. Each scene changes with the hour.', go: ['#look', 'Pick your scene'] },
  { id: 'soul', title: 'Spiritual', vis: 'soul', text: 'A glowing figure adrift in the cosmos. Four forms to pick from, and it can float, wander, or rise without end.', go: ['#look', 'Choose your figure'] },
  { id: 'scenes', title: 'Five more places', vis: 'scenes', text: 'A lighthouse, a Roman watchtower, a campfire, a city that lights up while you work, and a slow galaxy.', go: ['#look', 'Choose a place'] },
  { id: 'each', title: 'A look for every roster', vis: 'each', text: 'Give each person’s roster its own look and shift colours. The calendar changes as you switch between them.', go: ['#look', 'Choose whose look'] },
  { id: 'weather', title: 'Weather in your sky', vis: 'weather', text: 'Rain, snow, shooting stars or fireflies behind your calendar, and a livelier sky if you want one.', go: ['#look/motion', 'Choose the weather'] },
  { id: 'moves', title: 'Your own way of moving', vis: 'moves', text: 'Change how months and screens come and go. Tap one to see it.', go: ['#look/motion', 'Choose a move'] },
  { id: 'colours', title: 'Colour themes', vis: 'colours', text: 'Six more, each in light and dark, plus any accent colour. The sky and your widgets change with them.', go: ['#look/colours', 'Choose a theme'] },
  { id: 'photo', title: 'Your own photo', vis: 'photo', text: 'Put it behind your calendar and set how much it blurs and fades.', go: ['#look/background', 'Choose a photo'] },
  { id: 'cal', title: 'Apple Calendar', vis: 'appcal', text: 'Your shifts in a calendar of their own, changed whenever your roster changes. Share it, and family can see your roster without Vigilia.', go: ['#set-cal', 'Set it up'] },
  { id: 'backup', title: 'Share rosters', vis: 'share', text: 'Send your roster to someone who has Vigilia, and add the ones they send you.', go: ['#set-files', 'Share a roster'] },
  { id: 'icons', title: 'The finishing touches', vis: 'icons', text: 'App icons, lettering, calendar shapes and sizes, moving patterns, and what falls on payday.', go: ['#look/calendar', 'Appearance'] }
];
const VIS_FOR = { compare: 'compare', people: 'compare', leave: 'leave', backup: 'share', cal: 'appcal', look: 'figure' };
const pointList = pts => `<ul class="tourlist">${pts.map(([a, b]) => `<li><strong>${a}</strong><span>${b}</span></li>`).join('')}</ul>`;
const chapterRow = c => `<button type="button" class="row" data-action="chapter" data-v="${c.id}"><span class="grow"><strong>${c.title}</strong></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button>`;
function viewGuide() {
  return `<div class="backbar"><a class="iconbtn" href="#set-about" aria-label="Back to About">${ICON_PREV}</a><h2 class="h">Guide</h2></div>
    <section class="card"><h3 class="h sm">Start here</h3><div class="rows"><button type="button" class="row" data-action="tour"><span class="grow"><strong>The quick start</strong><small>Five short steps, with a roster to practise on</small></span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></button></div></section>
    <section class="card"><h3 class="h sm">Chapters</h3><div class="rows">${CHAPTERS.map(chapterRow).join('')}</div></section>
    <section class="card"><h3 class="h sm">Vigilia Plus</h3>${VIS.compare()}<a class="lockrow" href="#plus">${Native.plus ? '' : LOCK}<span>See everything in Vigilia Plus</span><span class="chev" aria-hidden="true">${ICON_NEXT}</span></a></section>`;
}
function sheetChapter(s) {
  const i = CHAPTERS.findIndex(c => c.id === s.id), c = CHAPTERS[i], next = CHAPTERS[i + 1];
  return `${sheetHead(c.title, `Chapter ${i + 1} of ${CHAPTERS.length}`)}
    <div class="tour">${VIS[c.vis]()}${pointList(c.points)}</div>
    <div class="actions"><button type="button" class="btn" data-action="chapter-go" data-v="${c.go[0]}">${c.go[1]}</button><span class="spacer"></span>
      ${next ? `<button type="button" class="btn primary" data-action="chapter" data-v="${next.id}">Next</button>` : '<button type="button" class="btn primary" data-action="sheet-close">Done</button>'}</div>`;
}
function chapterAction(a, el) {
  const v = el.dataset.v;
  if (a === 'chapter-go') {
    closeSheet(v[0] !== '#');
    if (v[0] === '#') location.hash = v; else if (v === 'fill') state.types.length && activePerson() ? openFill(activePerson()) : (location.hash = 'set-roster'); else if (v === 'pay') openPay(); else if (v === 'picture') openPicture();
    return;
  }
  const box = $('#movedemo');   // plays a move on the little calendar
  if (!box) return;
  Native.send({ t: 'tick' });
  if (reduceMotion()) { showToast('Reduce Motion is on, so this keeps still', false); return; }
  playMove(v, box);
}

/* ---------- What Vigilia Plus adds ---------- */
function viewPlus() {
  const unlock = `<button type="button" class="btn primary big" data-action="plus" data-why="compare">${LOCK} Unlock Vigilia Plus${Native.price ? `, ${esc(Native.price)}` : ''}</button>`;
  return `<div class="backbar"><a class="iconbtn" href="#set-about" aria-label="Back to About">${ICON_PREV}</a><h2 class="h">Vigilia Plus</h2></div>
    <section class="card plushead">${Native.plus ? `<p class="plusline">${TICK} Vigilia Plus is unlocked</p><p>All of this is yours. Tap a button to go to it.</p>` : `<p><strong>One payment, yours for good.</strong> No subscription. Your calendar, notes, payday, hours, reminders, widgets and backups are free either way.</p>${unlock}`}</section>
    ${PLUS_TOUR.map(f => `<section class="card feature" data-feature="${f.id}">${VIS[f.vis]()}<h3 class="h sm">${f.title}</h3><p>${f.text}</p>${Native.plus ? `<div><a class="btn sm" href="${f.go[0]}">${f.go[1]}</a></div>` : f.go[0].startsWith('#look') ? '<div><a class="btn sm" href="${f.go[0]}">Try it first</a></div>' : ''}</section>`).join('')}
    ${Native.plus ? '' : `<section class="card">${unlock}</section>`}`;
}
