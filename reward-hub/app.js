'use strict';
const $=id=>document.getElementById(id);
const categories=['Overview','Subscriptions','Supercell','Daily','Drops & quests','Link accounts','Saved / checked'];
const feedUrl='https://raw.githubusercontent.com/realceeeeee/realceeeeee.github.io/main/reward-hub/feed.json';
let category='Overview',base=[],feed={sources:[],items:[]},catalogDate='',state={},loading=false;
try{state=JSON.parse(localStorage.getItem('century-reward-checked-v1')||'{}')||{}}catch{}
const day=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Amsterdam'});
const checked=item=>item.category==='Daily'?state[item.id]===day():!!state[item.id];
const dateFmt=v=>{const d=new Date(v);return Number.isNaN(+d)?'Unknown':new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Amsterdam'}).format(d)};
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
function safeUrl(s){try{const u=new URL(s);return u.protocol==='https:'?u.href:null}catch{return null}}
function link(url,label,cls){const a=node('a',cls,label),u=safeUrl(url);if(!u){a.removeAttribute('href');return a}a.href=u;a.target='_blank';a.rel='noopener noreferrer';return a}
function allItems(){return [...base,...(Array.isArray(feed.items)?feed.items:[])].filter(i=>i&&typeof i.id==='string'&&safeUrl(i.url))}
function expiry(item){if(!item.end)return '';const time=Date.parse(item.end);if(!Number.isFinite(time))return '';return time<Date.now()?'Event ended':'Ends '+(item.id==='winterfest'?'8 Jan 2027 (publisher schedule)':dateFmt(item.end)+' Amsterdam')}
function tagFor(i){if(i.end&&Date.parse(i.end)<Date.now())return 'Ended';if(i.kind==='voucher')return 'Official voucher · verify';if(i.kind==='news')return 'Announcement · verify';return i.label||'Check eligibility'}
function mark(item){try{if(checked(item))delete state[item.id];else state[item.id]=item.category==='Daily'?day():true;localStorage.setItem('century-reward-checked-v1',JSON.stringify(state))}catch{}render()}
function makeCard(i){const c=node('article','card'+(checked(i)?' done':''));const top=node('div','cardtop'),g=node('div','game'),mon=node('span','monogram',i.game.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase());mon.setAttribute('aria-hidden','true');g.append(mon,node('span','',i.game));top.append(g,node('span','tag'+(i.end&&Date.parse(i.end)>Date.now()?' active':''),tagFor(i)));c.append(top,node('h3','',i.title));
if(i.category==='Subscriptions'){const ul=node('ul','benefits');i.description.split(';').forEach(t=>ul.append(node('li','',t.trim())));c.append(ul)}else c.append(node('p','description',i.description||'Check the official publisher announcement.'));
if(i.kind==='voucher'&&typeof i.qr==='string'&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(i.qr)){const img=node('img','qr');img.src=i.qr;img.alt='QR code for the official reward link';c.append(img,node('div','qr-link',i.url))}
const ex=expiry(i);if(ex)c.append(node('span','countdown',ex));
if(i.published)c.append(node('span','subline','Published '+dateFmt(i.published)));
const foot=node('div','footer');const label=i.category==='Subscriptions'?'View plan':i.kind==='voucher'?'Open official voucher':i.kind==='news'?'Read announcement':'Open official page';foot.append(link(i.url,label,'primary'));
if(i.category!=='Subscriptions'){const btn=node('button','mini',checked(i)?'✓ Checked':'Mark checked');btn.type='button';btn.setAttribute('aria-pressed',String(checked(i)));btn.addEventListener('click',()=>mark(i));foot.append(btn)}
c.append(foot);
if(i.kind==='voucher'){const copy=node('button','mini','Copy link');copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(i.url);copy.textContent='Copied'}catch{copy.textContent='Copy unavailable'}});c.append(copy)}
const bottom=node('div','subline');bottom.append(node('span','',i.category),link(i.source||i.url,'Source',''));c.append(bottom);return c}
function syncGames(items){const select=$('game'),current=select.value;select.replaceChildren(new Option('All games & services',''));Array.from(new Set(items.map(i=>i.game))).sort().forEach(g=>select.add(new Option(g,g)));if(Array.from(select.options).some(o=>o.value===current))select.value=current}
function render(){const items=allItems();syncGames(items);const q=$('search').value.toLowerCase().trim(),game=$('game').value;let shown=items.filter(i=>(category==='Overview'||(category==='Saved / checked'?checked(i):i.category===category))&&(!game||i.game===game)&&(!q||[i.title,i.game,i.category,i.description,i.label].join(' ').toLowerCase().includes(q))&&(!($('hide').checked&&category!=='Saved / checked')||!checked(i)));
if(category==='Overview')shown.sort((a,b)=>{const weight=i=>i.kind==='voucher'?0:i.end&&Date.parse(i.end)>Date.now()?1:i.kind==='news'?2:i.category==='Subscriptions'?4:3;return weight(a)-weight(b)});
$('heading').textContent=category==='Overview'?'All rewards & plans':category;$('count').textContent=shown.length+' results';$('cards').replaceChildren(...shown.map(makeCard));$('empty').hidden=shown.length>0;
$('monitor').hidden=!['Overview','Supercell','Drops & quests','Daily'].includes(category);
const sources=Array.isArray(feed.sources)?feed.sources:[];$('sources').replaceChildren(...sources.map(s=>{const r=node('div','source-row');r.append(link(s.url,s.name,''),node('span','',s.status==='ok'?'Checked · '+(s.count||0)+' matches':s.status==='unavailable'?'Unavailable':s.status==='account'?'Open official page':'Awaiting scan'));return r}));
if(!sources.length)$('sources').append(node('p','notice','The scheduled source scanner has not returned data yet. Direct official links remain available.'));
document.querySelectorAll('.tab').forEach(t=>t.setAttribute('aria-selected',String(t.dataset.category===category)))}
for(const cat of categories){const t=node('button','tab',cat);t.dataset.category=cat;t.type='button';t.setAttribute('aria-selected',String(cat===category));t.addEventListener('click',()=>{category=cat;render()});$('tabs').append(t)}
for(const [id,event] of [['search','input'],['game','change'],['hide','change']])$(id).addEventListener(event,render);
function status(message,ok=false){const dot=node('i','dot'+(ok?' ok':''));$('feed-status').replaceChildren(dot,document.createTextNode(message))}
async function json(url){const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),9000);try{const r=await fetch(url,{cache:'no-store',signal:ctl.signal});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(timer)}}
async function refresh(){if(loading)return;loading=true;$('refresh').disabled=true;status('Refreshing public feed…');try{let fresh;try{fresh=await json(feedUrl+'?t='+Date.now())}catch{fresh=await json('./feed.json?t='+Date.now())}if(!Array.isArray(fresh.items)||!Array.isArray(fresh.sources))throw Error('Invalid feed');feed=fresh;const age=Date.now()-Date.parse(feed.updatedAt);if(!feed.updatedAt)status('Source scan pending · official links available');else if(age>6*3600000)status('Source feed may be stale · '+dateFmt(feed.updatedAt));else if(!feed.sources.some(s=>s.status==='ok'))status('Scan unavailable · '+dateFmt(feed.updatedAt));else status('Last source scan: '+dateFmt(feed.updatedAt),true)}catch{status(feed.updatedAt?'Refresh unavailable · showing last scan '+dateFmt(feed.updatedAt):'Feed unavailable · official links remain available')}
finally{loading=false;$('refresh').disabled=false;render()}}
$('refresh').addEventListener('click',refresh);
(async()=>{try{const data=await json('./catalog.json');base=data.items;catalogDate=data.verifiedOn;$('catalog-date').textContent='Catalogue reviewed '+catalogDate+' · NL / EU';render()}catch{$('catalog-date').textContent='Catalogue unavailable';$('empty').hidden=false;$('empty').textContent='Unable to load the catalogue. Refresh the page to try again.'}await refresh();setInterval(()=>{if(!document.hidden)refresh()},5*60*1000)})();