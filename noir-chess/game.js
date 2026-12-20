const $=id=>document.getElementById(id);
const glyph={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const pieceNames={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
let s=Chess.initial(),log=[],positions=[Chess.key(s)],selected=null,available=[],flip=false,thinking=false,timer=null,pending=[],hint=null,sound=true,ctx=null,drag=null,online=null;
const board=$('board'),squares=[];
const myColor=()=>online?.color||'w';
const canPlay=()=>!thinking&&!pending.length&&(!online||(online.ready&&online.connected&&!online.sending&&!online.error))&&s.turn===myColor()&&!Chess.status(s,positions).end;
function clearSelection(){selected=null;available=[];hint=null;pending=[];$('promotion').hidden=true;}

function tone(capture=false){if(!sound)return;try{ctx=ctx||new (window.AudioContext||window.webkitAudioContext)();ctx.resume();let o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(capture?180:420,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(capture?90:250,ctx.currentTime+.085);g.gain.setValueAtTime(.055,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.12);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.13);}catch{}}
for(let i=0;i<64;i++){const btn=document.createElement('button');btn.className='square';btn.type='button';btn.addEventListener('click',()=>choose(Number(btn.dataset.index)));btn.addEventListener('dragstart',e=>{const idx=Number(btn.dataset.index);if(!canPlay()||s.b[idx]?.[0]!==myColor()){e.preventDefault();return;}drag=idx;selected=idx;available=Chess.legal(s,idx);hint=null;e.dataTransfer.setData('text/plain',String(idx));e.dataTransfer.effectAllowed='move';render();});btn.addEventListener('dragover',e=>e.preventDefault());btn.addEventListener('drop',e=>{e.preventDefault();if(drag!==null){choose(Number(btn.dataset.index));drag=null;}});btn.addEventListener('dragend',()=>{drag=null});board.append(btn);squares.push(btn);}
function render(){
 const playable=canPlay(),state=Chess.status(s,positions),last=log.at(-1)?.move,checked=state.inCheck||state.label==='Checkmate'?s.b.indexOf(s.turn+'k'):-1;
 for(let j=0;j<64;j++){const i=flip?63-j:j,el=squares[j],p=s.b[i],legal=available.some(m=>m.to===i);el.dataset.index=i;el.className='square '+((Math.floor(i/8)+i%8)%2?'dark':'light')+(i===selected?' selected':'')+(last&&(i===last.from||i===last.to)?' last':'')+(i===checked?' in-check':'')+(legal?(p||available.some(m=>m.to===i&&m.ep)?' capture':' legal'):'')+(hint&&(i===hint.from||i===hint.to)?' selected':'');el.innerHTML=p?'<span class="piece '+p[0]+'">'+glyph[p[1]]+'</span>':'';el.draggable=playable&&p?.[0]===myColor();el.setAttribute('aria-label',Chess.name(i)+(p?' '+(p[0]==='w'?'white':'black')+' '+pieceNames[p[1]]:' empty')+(legal?', legal move':''));}
 $('ranks').innerHTML=Array.from({length:8},(_,i)=>'<span>'+(flip?i+1:8-i)+'</span>').join('');
 $('files').innerHTML=(flip?'hgfedcba':'abcdefgh').split('').map(v=>'<span>'+v+'</span>').join('');
 const top=flip?'w':'b',bottom=Chess.opp(top),players=[['top',top,'black'],['bottom',bottom,'white']];
 for(const [side,c,slot] of players){
  const isMe=c===myColor(),badge=$(slot+'-turn');
  $(side+'-name').textContent=isMe?'You':online?'Friend':'Rookie';
  const av=document.querySelector(side==='top'?'.rival .avatar':'.you .avatar');av.classList.toggle('human',c==='w');av.classList.toggle('bot',c==='b');av.textContent=c==='w'?'♔':'♚';
  $(side+'-sub').textContent=(c==='w'?'White':'Black')+' pieces'+(!isMe&&!online?' · Bot':'');
  badge.classList.toggle('active',!state.end&&s.turn===c&&(!online||online.ready));
  badge.textContent=state.end?(state.winner===c?'WINNER':state.winner?'GAME OVER':'DRAW'):online&&!online.ready&&!isMe?'NOT JOINED':s.turn===c?(isMe?'YOUR TURN':online?'THEIR TURN':'THINKING…'):'WAITING';
  const captured=log.filter(x=>x.prev.turn===c&&x.captured).map(x=>x.captured);const el=$(slot+'-captures');el.textContent=captured.sort((a,b)=>Chess.values[b[1]]-Chess.values[a[1]]).map(p=>glyph[p[1]]).join('');
 }
 $('pulse').classList.toggle('think',(thinking||!!online?.sending)&&!state.end);
 const waiting=online&&!online.ready,disconnected=online&&!online.connected;
 $('status').textContent=online?.error?'Room unavailable':disconnected?'Reconnecting…':waiting?'Waiting for your friend':online?.sending?'Sending move…':state.end?(state.winner===myColor()?'You win!':state.winner?(online?'Friend wins':'Rookie wins'):state.label):thinking?'Rookie is thinking…':s.turn!==myColor()?'Friend’s turn':state.inCheck?'You are in check':'Your turn';
 $('status-detail').textContent=online?.error|| (disconnected?'Moves resume when your connection returns.':waiting?'Copy the invite and share it with your friend.':state.end?(state.winner?state.label+' · Start a new match to play again.':'Start a new match to play again.'):online?.sending?'Waiting for the room to update.':thinking?'The computer is choosing a move.':s.turn!==myColor()?'Waiting for your friend to move.':hint?'Try '+Chess.name(hint.from)+' to '+Chess.name(hint.to)+'.':state.inCheck?'Move your king to safety or block the attack.':selected!==null?'Choose a highlighted square.':'Select a piece to see its legal moves.');
 $('undo').disabled=!!online||!log.length;$('hint').disabled=!!online||!canPlay();$('move-count').textContent=log.length+' '+(log.length===1?'move':'moves');
 $('room-info').hidden=!online;$('room-state').textContent=online?.ready?'Friend joined': 'Waiting for friend';
 $('solo-mode').classList.toggle('current',!online);$('friend-mode').classList.toggle('current',!!online);
 $('match-title').innerHTML=online?'Friend<br>match<span>.</span>':'Rookie<br>match<span>.</span>';
 $('mode-label').innerHTML=online?'<i></i> PRIVATE MATCH':'<i></i> SINGLE PLAYER';
 $('new').innerHTML=online?'<span>＋</span> New room':'<span>＋</span> New game';
 $('moves').innerHTML=log.length?Array.from({length:Math.ceil(log.length/2)},(_,i)=>'<div class="move-row"><span class="num">'+(i+1)+'.</span><span>'+log[i*2].notation+'</span><span>'+(log[i*2+1]?.notation||'')+'</span></div>').join(''):'<div class="empty"><span>♙</span><p>Your moves will appear here.</p></div>';
 $('moves').scrollTop=$('moves').scrollHeight;

}
function choose(i){if(!canPlay())return;hint=null;if(selected===i){selected=null;available=[];render();return;}const choices=available.filter(m=>m.to===i);if(choices.length){if(choices.length>1){pending=choices;$('promotion').hidden=false;$('promotion-choices').replaceChildren(...choices.map(m=>{const b=document.createElement('button');b.textContent=glyph[m.promotion];b.setAttribute('aria-label',pieceNames[m.promotion]);b.onclick=()=>{pending=[];$('promotion').hidden=true;move(m);};return b;}));}else move(choices[0]);return;}if(s.b[i]?.[0]===myColor()){selected=i;available=Chess.legal(s,i);}else {selected=null;available=[];}render();}
function move(m){
 if(online){if(!canPlay())return;const current=online;current.sending=true;clearSelection();render();current.send(m,log.length).catch(e=>{if(online!==current)return;current.sending=false;current.error=e.message||'Unable to send move.';render();});return;}
 const prev=s,captured=s.b[m.to]||(m.ep?Chess.opp(s.turn)+'p':null);s=Chess.apply(s,m);log.push({prev,move:m,captured,notation:Chess.notation(prev,m,s)});positions.push(Chess.key(s));selected=null;available=[];hint=null;tone(!!captured);thinking=false;if(!Chess.status(s,positions).end&&s.turn==='b'){thinking=true;timer=setTimeout(()=>{timer=null;const m=Chess.rookie(s);if(m)move(m);else{thinking=false;render();}},550+Math.random()*450);}render();}
function reset(){clearTimeout(timer);timer=null;s=Chess.initial();log=[];positions=[Chess.key(s)];selected=null;available=[];thinking=false;pending=[];hint=null;$('promotion').hidden=true;render();}
$('new').onclick=()=>{if(online){window.FriendRooms?.open(true);return;}if(!log.length||Chess.status(s,positions).end||confirm('Start a new game? Your current match will be lost.'))reset();};
$('undo').onclick=()=>{if(online)return;clearTimeout(timer);timer=null;thinking=false;pending=[];$('promotion').hidden=true;do{const x=log.pop();if(!x)break;s=x.prev;positions.pop();}while(s.turn==='b'&&log.length);selected=null;available=[];hint=null;render();};
$('flip').onclick=()=>{flip=!flip;render();};
$('hint').onclick=()=>{if(online)return;const moves=Chess.legal(s);if(!moves.length)return;hint=moves.map(m=>{const n=Chess.apply(s,m);let v=(s.b[m.to]?Chess.values[s.b[m.to][1]]:0)+(m.promotion?800:0)+(Chess.check(n)?80:0)+(m.castle?60:0);for(const reply of Chess.legal(n)){if(reply.to===m.to)v-=Math.min(Chess.values[s.b[m.from][1]],200)*(1/4);}v+=(7-Math.abs(m.to%8-3.5)-Math.abs(Math.floor(m.to/8)-3.5))*7;return {m,v};}).sort((a,b)=>b.v-a.v)[0].m;selected=hint.from;available=Chess.legal(s,selected);render();};
$('sound').onclick=()=>{sound=!sound;$('sound').classList.toggle('off',!sound);$('sound').textContent=sound?'◖))':'◖×';$('sound').setAttribute('aria-pressed',String(sound));if(sound)tone();};
window.NoirGame={
 get isOnline(){return !!online;},
 enter(info){clearTimeout(timer);timer=null;thinking=false;clearSelection();online=info;flip=info.color==='b';s=Chess.initial();log=[];positions=[Chess.key(s)];render();},
 sync(room){if(!online)return;try{const next=MatchCore.replay(Chess,room.moves,room.ply,room.turn);if(next.log.length<log.length)return;const changed=next.log.length!==log.length;online.ready=!!room.black;if(changed){clearSelection();online.sending=false;tone(!!next.log.at(-1)?.captured);}s=next.s;log=next.log;positions=next.positions;online.error=null;render();}catch(e){online.error='Invalid room state. Leave and create a new room.';online.sending=false;render();}},
 connection(connected){if(online){online.connected=connected;if(!connected)clearSelection();render();}},
 error(message){if(online){online.error=message;online.sending=false;clearSelection();render();}},
 exit(){online=null;flip=false;reset();}
};
render();
