const MatchCore=(()=>{
 function replay(engine, raw, expectedPly, expectedTurn){
  const moves=typeof raw==='string'?JSON.parse(raw):raw;
  if(!Array.isArray(moves)||moves.length>600||moves.length!==expectedPly)throw Error('Invalid move history');
  let s=engine.initial(),log=[],positions=[engine.key(s)];
  for(const entry of moves){
   if(engine.status(s,positions).end)throw Error('Move after match ended');
   if(!entry||!Number.isInteger(entry.from)||!Number.isInteger(entry.to))throw Error('Invalid move');
   const m=engine.legal(s,entry.from).find(x=>x.to===entry.to&&(x.promotion||'')===(entry.promotion||''));
   if(!m)throw Error('Illegal move in room');
   const prev=s,captured=s.b[m.to]||(m.ep?engine.opp(s.turn)+'p':null);
   s=engine.apply(s,m);
   log.push({prev,move:m,captured,notation:engine.notation(prev,m,s)});
   positions.push(engine.key(s));
  }
  if(s.turn!==expectedTurn)throw Error('Invalid turn');
  return {s,log,positions};
 }
 function append(engine,room,uid,move,expectedPly){
  if(!room||!room.black||room.ply!==expectedPly||room.ply>=600||room[room.turn==='w'?'white':'black']!==uid)return;
  const state=replay(engine,room.moves,room.ply,room.turn);
  if(engine.status(state.s,state.positions).end)return;
  const legal=engine.legal(state.s,move.from).find(x=>x.to===move.to&&(x.promotion||'')===(move.promotion||''));
  if(!legal)return;
  const history=JSON.parse(room.moves);history.push({from:legal.from,to:legal.to,...(legal.promotion?{promotion:legal.promotion}:{})});
  return {...room,moves:JSON.stringify(history),ply:room.ply+1,turn:engine.opp(room.turn)};
 }
 return {replay,append};
})();
if(typeof module!=='undefined')module.exports=MatchCore;
