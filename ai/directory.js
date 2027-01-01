'use strict';

const $ = selector => document.querySelector(selector);
const list = $('#tools');
const query = $('#query');
const sort = $('#sort');
const saved = $('.saved');
const reset = $('#reset');
const filters = [...document.querySelectorAll('#filters button')];
const empty = $('#empty');
const storageKey = 'century.ai.bookmarks.v1';
const normalize = text => text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const keywords = {G:'text to image generator prompts art', E:'photo editing effects', C:'portraits avatars', D:'graphics layout assets', V:'animation motion', M:'developer tools code'};
const tools = [...list.children].map(element => ({
  element,
  url: element.querySelector('a').href,
  name: element.querySelector('h2').textContent,
  category: element.querySelector('.meta').textContent.trim(),
  kind: element.dataset.kind,
  text: normalize(element.querySelector('a').textContent + ' ' + keywords[element.dataset.kind] + ' ' + element.querySelector('a').href),
  bookmark: element.querySelector('button')
}));
let bookmarks = new Set();
try {
  const values = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(values)) bookmarks = new Set(tools.map(t => t.url).filter(url => values.includes(url)));
} catch { /* The in-memory list also works when storage is disabled. */ }

let category = '';
let savedOnly = false;
let noticeTimer;
function notify(message) {
  $('#notice').textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { $('#notice').textContent = ''; }, 2500);
}
function refresh() {
  const terms = query.value.trim().split(/\s+/).map(normalize).filter(Boolean);
  let count = 0;
  for (const tool of tools) {
    const marked = bookmarks.has(tool.url);
    tool.bookmark.setAttribute('aria-pressed', String(marked));
    tool.bookmark.title = marked ? 'Remove bookmark' : 'Save tool';
    const visible = (!category || category === tool.kind) && (!savedOnly || marked) &&
                    terms.every(term => tool.text.includes(term));
    tool.element.hidden = !visible;
    if (visible) count++;
  }
  for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.kind === category));
  saved.setAttribute('aria-pressed', String(savedOnly));
  $('#count').textContent = bookmarks.size;
  $('#results').textContent = count + (savedOnly ? ' saved' : '') + (count === 1 ? ' tool' : ' tools');
  reset.hidden = !(category || savedOnly || query.value);
  empty.hidden = count !== 0;
  if (!count) {
    const noBookmarks = savedOnly && !bookmarks.size;
    $('#empty h2').textContent = noBookmarks ? 'No saved tools yet' : 'No matching tools';
    $('#empty p').textContent = noBookmarks ? 'Use the bookmark icon on a tool to save it on this device.' : 'Try a different search or clear the filters.';
  }
}
function clearFilters() {
  category = '';
  savedOnly = false;
  query.value = '';
  refresh();
  query.focus();
}
for (const tool of tools) {
  tool.bookmark.hidden = false;
  tool.bookmark.addEventListener('click', () => {
    if (bookmarks.has(tool.url)) bookmarks.delete(tool.url);
    else bookmarks.add(tool.url);
    try {
      localStorage.setItem(storageKey, JSON.stringify([...bookmarks]));
      notify(bookmarks.has(tool.url) ? 'Saved on this device' : 'Bookmark removed');
    } catch { notify('Bookmarks will last until you close this page.'); }
    const next = tool.element.nextElementSibling;
    refresh();
    if (savedOnly) (next?.parentNode && !next.hidden ? next.querySelector('button') : saved).focus({preventScroll:true});
  });
}
saved.addEventListener('click', () => { savedOnly = !savedOnly; refresh(); });
for (const button of filters) button.addEventListener('click', () => {
  category = button.dataset.kind;
  refresh();
});
sort.addEventListener('change', () => {
  const order = sort.value;
  const byName = (a,b) => a.name.localeCompare(b.name, 'en', {sensitivity:'base'});
  const sorted = [...tools].sort((a,b) => {
    if (order === 'category') return a.category.localeCompare(b.category, 'en') || byName(a,b);
    return order === 'za' ? byName(b,a) : byName(a,b);
  });
  list.append(...sorted.map(tool => tool.element));
});
query.addEventListener('input', refresh);
reset.addEventListener('click', clearFilters);
$('#empty button').addEventListener('click', clearFilters);
document.addEventListener('keydown', event => {
  if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && document.activeElement !== query) {
    event.preventDefault();
    query.focus();
  }
});
for (const control of [saved, $('.search'), $('#filters'), sort]) control.hidden = false;
refresh();

// A local wire sculpture, redrawn only when the header changes size.
function drawOrbit() {
  const canvas = $('#orbit');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const scale = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale,scale);
  let seed = 719;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i=0; i<width*height/390; i++) {
    const x = width*random(), y = height*random();
    const r = random()**5 * 1.15 + .18;
    ctx.fillStyle = 'rgba(255,255,255,'+(.15+random()*.67)+')';
    ctx.fillRect(x,y,r,r);
  }
  ctx.translate(width*.55,height*.49);
  const unit = Math.min(width/445,height/283);
  ctx.scale(unit,unit);
  ctx.rotate(-.27);
  const glow = ctx.createRadialGradient(0,0,1,0,0,160);
  glow.addColorStop(0,'#e1e6ff12');
  glow.addColorStop(1,'#e1e6ff00');
  ctx.fillStyle = glow;
  ctx.fillRect(-180,-180,360,360);
  ctx.globalCompositeOperation = 'lighter';
  const pi = Math.PI;
  for (let i=0; i<168; i++) {
    const a=2*pi*i/168;
    ctx.beginPath();
    for(let n=0;n<=360;n++){
      const u=2*pi*n/360;
      const radius=110+37*Math.cos(a+u*2);
      const x=radius*Math.cos(u);
      const y=radius*Math.sin(u)*.46+45*Math.sin(a+2*u)+24*Math.cos(2*u+.6);
      if (n===0) ctx.moveTo(x,y);
      else ctx.lineTo(x,y);
    }
    ctx.lineWidth=i%8===0?.85:.48;
    ctx.strokeStyle='rgba(232,237,255,'+(.085+.12*(1+Math.cos(a+.4))+(i%8===0?.16:0))+')';
    ctx.stroke();
  }
}
drawOrbit();
window.addEventListener('resize',drawOrbit);
