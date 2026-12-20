const $=id=>document.getElementById(id);
let services=null,initializing=null,roomCode=null,unsubscribe=null,connectionOff=null,working=false;
const validCode=/^[0-9a-f]{32}$/;
function codeFrom(value){
 const t=value.trim().toLowerCase();
 if(validCode.test(t))return t;
 try{const hash=new URL(value.trim()).hash;const code=new URLSearchParams(hash.slice(1)).get('room');return code&&validCode.test(code.toLowerCase())?code.toLowerCase():null;}catch{return null;}
}
function newCode(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');}
function setMessage(message){$('room-error').textContent=message;}
function setBusy(on){working=on;$('create-room').disabled=on;$('join-room').disabled=on;$('close-friend').disabled=on;}
function open(newRoom=false){if(working)return;$('friend-dialog').hidden=false;setMessage('');if(newRoom)$('room-code').value='';}
function close(){if(!working)$('friend-dialog').hidden=true;}
async function connect(){
 if(services)return services;if(initializing)return initializing;
 const config=window.NOIR_FIREBASE_CONFIG;
 if(!config?.apiKey||!config?.databaseURL||!config?.projectId)throw Error('Friend rooms are not connected to Firebase yet. The rookie game is still available.');
 const base='https://www.gstatic.com/firebasejs/12.16.0/';
 initializing=(async()=>{
  const [appApi,authApi,dbApi]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-database.js')]);
  const app=appApi.initializeApp(config),auth=authApi.initializeAuth(app,{persistence:[authApi.browserSessionPersistence,authApi.inMemoryPersistence]});
  await auth.authStateReady();
  if(!auth.currentUser)await authApi.signInAnonymously(auth);
  const db=dbApi.getDatabase(app);
  services={...dbApi,db,uid:auth.currentUser.uid};return services;
 })();
 try{return await initializing;}finally{initializing=null;}
}
function stop(){if(unsubscribe)unsubscribe();if(connectionOff)connectionOff();unsubscribe=null;connectionOff=null;roomCode=null;}
function invite(){const u=new URL(location.href);u.hash='room='+roomCode;return u.href;}
function activate(api,code,room){
 stop();roomCode=code;
 const color=room.white===api.uid?'w':'b',roomRef=api.ref(api.db,'rooms/'+code);
 const info={color,ready:!!room.black,connected:false,sending:false,error:null,async send(move,ply){
  if(roomCode!==code)throw Error('The room was closed.');
  const result=await api.runTransaction(roomRef,data=>MatchCore.append(Chess,data,api.uid,move,ply),{applyLocally:false});
  if(!result.committed)throw Error('Move not accepted. The room may have changed.');
  if(roomCode===code)window.NoirGame.sync(result.snapshot.val());
 }};
 window.NoirGame.enter(info);window.NoirGame.sync(room);
 unsubscribe=api.onValue(roomRef,snap=>{
  if(roomCode!==code)return;const data=snap.val();if(!data){window.NoirGame.error('This room is no longer available. Create a new room.');return;}
  if(data.white!==api.uid&&data.black!==api.uid){window.NoirGame.error('This room no longer belongs to you.');return;}
  window.NoirGame.sync(data);
 },()=>{if(roomCode===code)window.NoirGame.error('This room expired or is no longer accessible.');});
 connectionOff=api.onValue(api.ref(api.db,'.info/connected'),snap=>{if(roomCode===code)window.NoirGame.connection(snap.val()===true);});
 history.replaceState(null,'',invite());
 $('friend-dialog').hidden=true;
}
async function create(){
 if(working)return;setBusy(true);setMessage('Creating your private room…');
 try{
  const api=await connect(),code=newCode(),room={white:api.uid,black:'',turn:'w',ply:0,moves:'[]',createdAt:Date.now()};
  await api.set(api.ref(api.db,'rooms/'+code),{...room,createdAt:api.serverTimestamp()});
  activate(api,code,room);
 }catch(e){setMessage(e.message?.includes('Firebase yet')?e.message:'Could not create the room. Check the Firebase connection and try again.');}
 finally{setBusy(false);}
}
async function join(value){
 if(working)return;const code=codeFrom(value);if(!code){setMessage('Paste a valid invite link or 32-character room code.');return;}
 setBusy(true);setMessage('Joining your friend…');
 try{
  const api=await connect(),r=api.ref(api.db,'rooms/'+code);
  const current=(await api.get(r)).val();
  if(!current){setMessage('Room not found. Ask your friend for a fresh invite.');return;}
  if(current.white===api.uid||current.black===api.uid){activate(api,code,current);return;}
  if(current.black){setMessage('This room already has two players.');return;}
  const result=await api.runTransaction(r,data=>data&&!data.black&&data.white!==api.uid?{...data,black:api.uid}:undefined,{applyLocally:false});
  if(!result.committed){setMessage('The room is full or no longer available.');return;}
  activate(api,code,result.snapshot.val());
 }catch(e){setMessage(e.message?.includes('Firebase yet')?e.message:'Could not join this room. It may have expired, or your connection is unavailable.');}
 finally{setBusy(false);}
}
window.FriendRooms={open};
$('friend-mode').onclick=()=>open();$('close-friend').onclick=close;
$('friend-dialog').addEventListener('keydown',e=>{if(e.key==='Escape')close();});
$('create-room').onclick=create;
$('join-form').onsubmit=e=>{e.preventDefault();join($('room-code').value);};
$('solo-mode').onclick=()=>{if(!window.NoirGame.isOnline)return;if(confirm('Leave your friend match and play the rookie?')){stop();history.replaceState(null,'',location.pathname+location.search);window.NoirGame.exit();}};
$('copy-invite').onclick=async()=>{if(!roomCode)return;const link=invite();try{await navigator.clipboard.writeText(link);$('copy-invite').textContent='Copied!';setTimeout(()=>$('copy-invite').textContent='Copy invite',1800);}catch{open();$('room-code').value=link;$('room-code').focus();$('room-code').select();setMessage('Copy the invite link above and send it to your friend.');}};
const startCode=new URLSearchParams(location.hash.slice(1)).get('room');
if(startCode&&validCode.test(startCode.toLowerCase())){$('room-code').value=startCode.toLowerCase();open();}
