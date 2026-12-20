const Chess = (() => {
const files='abcdefgh', values={p:100,n:320,b:330,r:500,q:900,k:0};
const row=i=>i>>3, col=i=>i%8, square=(r,c)=>r>=0&&r<8&&c>=0&&c<8?r*8+c:-1, name=i=>files[col(i)]+(8-row(i));
const opp=c=>c==='w'?'b':'w';
function initial(){return {b:'br bn bb bq bk bb bn br bp bp bp bp bp bp bp bp'.split(' ').concat(Array(32).fill(null),'wp wp wp wp wp wp wp wp wr wn wb wq wk wb wn wr'.split(' ')),turn:'w',rights:'KQkq',ep:-1,half:0,full:1};}
function pseudo(s,from,attack=false){
 const p=s.b[from]; if(!p)return [];const [c,t]=p, r=row(from),f=col(from),out=[];
 const push=(to,extra={})=>{if(to<0)return false;const target=s.b[to];if(attack||!target||(target[0]!==c&&target[1]!=='k'))out.push({from,to,...extra});return !target;};
 const pawn=(to,extra={})=>{if(row(to)===(c==='w'?0:7)){for(const promotion of ['q','r','b','n'])push(to,{...extra,promotion});}else push(to,extra);};
 if(t==='p'){
 const d=c==='w'?-1:1,one=square(r+d,f); if(!attack&&one>=0&&!s.b[one]){pawn(one);const two=square(r+d*2,f);if(r===(c==='w'?6:1)&&!s.b[two])push(two,{double:true});}
 for(const df of [-1,1]){const to=square(r+d,f+df);if(to<0)continue;const q=s.b[to];if(attack)push(to);else if(q&&q[0]!==c&&q[1]!=='k')pawn(to);else if(to===s.ep&&!q&&s.b[square(r,f+df)]===opp(c)+'p')pawn(to,{ep:true});}
 return out;
 }
 const diag=[[1,1],[1,-1],[-1,1],[-1,-1]],straight=[[1,0],[-1,0],[0,1],[0,-1]];
 const dirs=t==='n'?[[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]]:t==='b'?diag:t==='r'?straight:diag.concat(straight);
 for(const [dr,df] of dirs){for(let n=1;n<=(t==='k'||t==='n'?1:7);n++){const to=square(r+dr*n,f+df*n);if(to<0||!push(to))break;}}
 if(t==='k'&&!attack&&from===(c==='w'?60:4)&&!attacked(s,from,opp(c))){
 const k=c==='w'?'K':'k',q=c==='w'?'Q':'q';
 if(s.rights.includes(k)&&s.b[from+3]===c+'r'&&!s.b[from+1]&&!s.b[from+2]&&!attacked(s,from+1,opp(c))&&!attacked(s,from+2,opp(c)))push(from+2,{castle:'K'});
 if(s.rights.includes(q)&&s.b[from-4]===c+'r'&&!s.b[from-1]&&!s.b[from-2]&&!s.b[from-3]&&!attacked(s,from-1,opp(c))&&!attacked(s,from-2,opp(c)))push(from-2,{castle:'Q'});
 }
 return out;
}
function attacked(s,i,by){for(let j=0;j<64;j++)if(s.b[j]?.[0]===by&&pseudo(s,j,true).some(m=>m.to===i))return true;return false;}
function check(s,c=s.turn){return attacked(s,s.b.indexOf(c+'k'),opp(c));}
function apply(s,m){
 const b=s.b.slice(),p=b[m.from],c=p[0],t=p[1],target=b[m.to];b[m.from]=null;b[m.to]=m.promotion?c+m.promotion:p;
 if(m.ep)b[m.to+(c==='w'?8:-8)]=null;
 if(m.castle){const rf=m.castle==='K'?m.from+3:m.from-4,rt=m.castle==='K'?m.from+1:m.from-1;b[rt]=b[rf];b[rf]=null;}
 let rights=s.rights;
 if(t==='k')rights=rights.replace(c==='w'?/[KQ]/g:/[kq]/g,'');
 for(const [i,ch] of [[0,'q'],[7,'k'],[56,'Q'],[63,'K']])if(m.from===i||m.to===i)rights=rights.replace(ch,'');
 return {b,turn:opp(c),rights,ep:m.double?(m.from+m.to)/2:-1,half:t==='p'||target||m.ep?0:s.half+1,full:s.full+(c==='b'?1:0)};
}
function legal(s,from){const out=[];for(let i=0;i<64;i++){if((from===undefined||i===from)&&s.b[i]?.[0]===s.turn)for(const m of pseudo(s,i))if(!check(apply(s,m),s.turn))out.push(m);}return out;}
function key(s){const ep=s.ep!==-1&&legal(s).some(m=>m.ep)?s.ep:-1;return s.b.map(p=>p||'--').join('')+' '+s.turn+s.rights+' '+ep;}
function status(s,positions=[]){const moves=legal(s),inCheck=check(s);if(!moves.length)return inCheck?{end:true,winner:opp(s.turn),label:'Checkmate'}:{end:true,label:'Stalemate'};
 if(s.half>=100)return {end:true,label:'Draw · fifty-move rule'};
 if(positions.filter(x=>x===key(s)).length>=3)return {end:true,label:'Draw · repetition'};
 const material=s.b.map((p,i)=>({p,i})).filter(x=>x.p&&x.p[1]!=='k');
 if(material.length===0||(material.length===1&&['n','b'].includes(material[0].p[1]))||(material.every(x=>x.p[1]==='b')&&new Set(material.map(x=>(row(x.i)+col(x.i))%2)).size===1))return {end:true,label:'Draw · insufficient material'};
 return {end:false,inCheck,label:inCheck?'Check':'In progress'};
}
function notation(s,m,next){const p=s.b[m.from][1];if(m.castle)return (m.castle==='K'?'O-O':'O-O-O')+(check(next)?legal(next).length?'+':'#':'');const cap=!!s.b[m.to]||m.ep;let dis='';if(p!=='p'){const siblings=legal(s).filter(a=>a.from!==m.from&&a.to===m.to&&s.b[a.from]===s.b[m.from]);if(siblings.length)dis=siblings.every(a=>col(a.from)!==col(m.from))?files[col(m.from)]:siblings.every(a=>row(a.from)!==row(m.from))?String(8-row(m.from)):name(m.from);}
 return (p==='p'?(cap?files[col(m.from)]:''):p.toUpperCase()+dis)+(cap?'x':'')+name(m.to)+(m.promotion?'='+m.promotion.toUpperCase():'')+(check(next)?legal(next).length?'+':'#':'');}
function rookie(s){const moves=legal(s);if(!moves.length)return null;const scored=moves.map(m=>{const target=s.b[m.to],p=s.b[m.from],next=apply(s,m);const center=7-Math.abs(row(m.to)-3.5)-Math.abs(col(m.to)-3.5);let score=(target?values[target[1]]:m.ep?100:0)*.75 +center*12+(m.promotion?values[m.promotion]*.8:0)+(m.castle?65:0)+(p[1]==='n'||p[1]==='b'?(row(m.from)===0||row(m.from)===7?30:0):0);if(attacked(next,m.to,next.turn))score-=values[p[1]]*.48;if(check(next)){score+=25;if(!legal(next).length)score+=100000;}return {m,score:score+Math.random()*160};});scored.sort((a,b)=>b.score-a.score);return Math.random()<.30?moves[Math.floor(Math.random()*moves.length)]:scored[0].m;}
return {initial,legal,apply,check,status,key,rookie,notation,name,opp,values};
})();
if(typeof module!=='undefined')module.exports=Chess;
