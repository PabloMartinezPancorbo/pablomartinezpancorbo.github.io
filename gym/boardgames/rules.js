/* Independent rules engines for orthodox chess and English/American checkers. */
(function(root){
'use strict';
const WHITE=1, BLACK=-1, P=1,N=2,B=3,R=4,Q=5,K=6;
const row=i=>i>>3, col=i=>i&7, ix=(r,c)=>r*8+c, inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const diag=[[-1,-1],[-1,1],[1,-1],[1,1]], orth=[[-1,0],[1,0],[0,-1],[0,1]], knights=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
const sq=i=>'abcdefgh'[col(i)]+(8-row(i));
function state(game,b,turn=1,extra={}){return {game,b:Int8Array.from(b),turn,rights:0,ep:-1,quiet:0,ply:0,...extra};}
function initial(game){
 const b=new Int8Array(64);
 if(game==='chess'){b.set([-R,-N,-B,-Q,-K,-B,-N,-R],0);b.fill(-P,8,16);b.fill(P,48,56);b.set([R,N,B,Q,K,B,N,R],56);return state(game,b,WHITE,{rights:15});}
 if(game!=='checkers')throw Error('Unknown game');
 for(let i=0;i<64;i++)if((row(i)+col(i))%2){if(row(i)<3)b[i]=-1;if(row(i)>4)b[i]=1;}
 return state(game,b);
}
function attacked(b,i,by){
 if(i<0)return true;
 const r=row(i),c=col(i);
 for(const dc of [-1,1])if(inside(r+by,c+dc)&&b[ix(r+by,c+dc)]===by*P)return true;
 for(const [dr,dc] of knights)if(inside(r+dr,c+dc)&&b[ix(r+dr,c+dc)]===by*N)return true;
 for(const [dr,dc] of [...diag,...orth]){
  let rr=r+dr,cc=c+dc,d=1;
  while(inside(rr,cc)){const p=b[ix(rr,cc)];if(p){if(Math.sign(p)===by){const t=Math.abs(p);if(t===Q||(dr&&dc?t===B:t===R)||(d===1&&t===K))return true;}break;}rr+=dr;cc+=dc;d++;}
 }
 return false;
}
function inCheck(s,side=s.turn){return attacked(s.b,s.b.indexOf(side*K),-side);}
function chessPseudo(s){
 const a=[],b=s.b,t=s.turn;
 function add(from,to,extra={}){if(b[to]*t>0||Math.abs(b[to])===K)return; if(Math.abs(b[from])===P&&(row(to)===0||row(to)===7)){for(const promo of [Q,R,B,N])a.push({from,to,promo,...extra});}else a.push({from,to,...extra});}
 for(let i=0;i<64;i++){if(b[i]*t<=0)continue;const r=row(i),c=col(i),p=Math.abs(b[i]);
  if(p===P){const rr=r-t;if(!inside(rr,c))continue;const j=ix(rr,c);if(!b[j]){add(i,j);if(r===(t===1?6:1)&&!b[ix(r-2*t,c)])add(i,ix(r-2*t,c),{double:true});}
   for(const dc of [-1,1])if(inside(rr,c+dc)){const k=ix(rr,c+dc);if(b[k]*t<0)add(i,k);else if(k===s.ep&&!b[k]&&b[ix(r,c+dc)]===-t*P)add(i,k,{ep:true});}
  }else if(p===N||p===K){
   for(const [dr,dc] of p===N?knights:[...diag,...orth])if(inside(r+dr,c+dc))add(i,ix(r+dr,c+dc));
   const home=t===1?60:4,mask=t===1?1:4;
   if(p===K&&i===home&&!inCheck(s)){
    // Test the transit position with the king moved off its original square.
    for(const [bit,dir,rook] of [[mask,1,home+3],[mask*2,-1,home-4]])if((s.rights&bit)&&b[rook]===t*R&&!b[home+dir]&&!b[home+2*dir]&&(dir===1||!b[home-3])){
     const temp=b.slice();temp[home]=0;temp[home+dir]=t*K;
     if(!attacked(temp,home+dir,-t))add(i,home+2*dir,{castle:dir});
    }
   }
  }else{
   const dirs=p===B?diag:p===R?orth:[...diag,...orth];
   for(const [dr,dc] of dirs){let rr=r+dr,cc=c+dc;while(inside(rr,cc)){const j=ix(rr,cc);add(i,j);if(b[j])break;rr+=dr;cc+=dc;}}
  }
 }
 return a;
}
function chessApply(s,m){
 const b=s.b.slice(),t=s.turn,p=b[m.from],capture=b[m.to]!==0||!!m.ep;
 b[m.from]=0;b[m.to]=m.promo?t*m.promo:p;
 if(m.ep)b[m.to+t*8]=0;
 if(m.castle){const rook=m.castle===1?m.from+3:m.from-4;b[rook]=0;b[m.from+m.castle]=t*R;}
 let rights=s.rights;
 if(Math.abs(p)===K)rights&=t===1?~3:~12;
 for(const [i,bit] of [[63,1],[56,2],[7,4],[0,8]])if(m.from===i||m.to===i)rights&=~bit;
 return state('chess',b,-t,{rights,ep:m.double?(m.from+m.to)/2:-1,quiet:(Math.abs(p)===P||capture)?0:s.quiet+1,ply:s.ply+1});
}
function chessLegal(s){return chessPseudo(s).filter(m=>!inCheck(chessApply(s,m),s.turn));}
function checkersLegal(s){
 const t=s.turn,b=s.b,captures=[],simple=[];
 const dirs=p=>Math.abs(p)===2?diag:[[-t,-1],[-t,1]];
 function jumps(board,from,at,p,path,taken){
  let any=false;
  for(const [dr,dc] of dirs(p)){
   const r=row(at),c=col(at),rr=r+2*dr,cc=c+2*dc;
   if(!inside(rr,cc))continue;
   const mid=ix(r+dr,c+dc),to=ix(rr,cc);
   if(board[mid]*t>=0||board[to])continue;
   any=true;const next=board.slice();next[at]=0;next[mid]=0;next[to]=p;
   const pp=[...path,to],tt=[...taken,mid],promote=Math.abs(p)===1&&row(to)===(t===1?0:7);
   if(promote)captures.push({from,to,path:pp,taken:tt,promo:2});
   else jumps(next,from,to,p,pp,tt);
  }
  if(!any&&taken.length)captures.push({from,to:at,path,taken});
 }
 for(let i=0;i<64;i++)if(b[i]*t>0)jumps(b,i,i,b[i],[],[]);
 if(captures.length)return captures;
 for(let i=0;i<64;i++)if(b[i]*t>0)for(const [dr,dc] of dirs(b[i])){const r=row(i)+dr,c=col(i)+dc;if(inside(r,c)&&!b[ix(r,c)]){const to=ix(r,c);simple.push({from:i,to,path:[to],taken:[],promo:Math.abs(b[i])===1&&r===(t===1?0:7)?2:undefined});}}
 return simple;
}
function checkersApply(s,m){
 const b=s.b.slice(),p=b[m.from];b[m.from]=0;for(const i of m.taken)b[i]=0;b[m.to]=m.promo?s.turn*m.promo:p;
 return state('checkers',b,-s.turn,{ply:s.ply+1,quiet:m.taken.length||Math.abs(p)===1?0:s.quiet+1});
}
const legal=s=>s.game==='chess'?chessLegal(s):checkersLegal(s);
const apply=(s,m)=>s.game==='chess'?chessApply(s,m):checkersApply(s,m);
function key(s){
 // Only a legally available en-passant capture distinguishes repetition positions.
 let ep=-1;
 if(s.ep>=0&&s.game==='chess'){
  for(const m of chessPseudo(s))if(m.ep&&!inCheck(chessApply(s,m),s.turn)){ep=s.ep;break;}
 }
 return s.b.join(',')+'|'+s.turn+'|'+s.rights+'|'+ep;
}
function insufficient(s){
 const pieces=[];for(let i=0;i<64;i++)if(s.b[i]&&Math.abs(s.b[i])!==K)pieces.push([Math.abs(s.b[i]),i]);
 return pieces.length===0||(pieces.length===1&&[N,B].includes(pieces[0][0]))||(pieces.length>0&&pieces.every(([p,i])=>p===B&&(row(i)+col(i))%2===(row(pieces[0][1])+col(pieces[0][1]))%2));
}
function outcome(s,moves=legal(s),history=null){
 if(!moves.length)return s.game==='checkers'||inCheck(s)?{winner:-s.turn,reason:s.game==='chess'?'Checkmate':'No legal moves'}:{winner:0,reason:'Stalemate'};
 if(s.game==='chess'&&insufficient(s))return {winner:0,reason:'Insufficient material'};
 if(s.quiet>=(s.game==='chess'?100:80))return {winner:0,reason:'No-progress draw'};
 if(history&&(history.get(key(s))||0)>=3)return {winner:0,reason:'Threefold repetition'};
 return null;
}
function notation(s,m){
 if(s.game==='checkers')return [m.from,...m.path].map(sq).join(m.taken.length?'×':'–');
 if(m.castle)return m.castle===1?'O-O':'O-O-O';
 return sq(m.from)+(s.b[m.to]||m.ep?'×':'–')+sq(m.to)+(m.promo?'='+['','P','N','B','R','Q','K'][m.promo]:'');
}
class Game {
 constructor(game){this.reset(game);}
 reset(game=this.s.game){this.s=initial(game);this.history=new Map([[key(this.s),1]]);this.moves=legal(this.s);this.result=null;this.last=null;return this.s;}
 load(s){this.s=s;this.history=new Map([[key(s),1]]);this.moves=legal(s);this.result=outcome(s,this.moves,this.history);this.last=null;return s;}
 step(m){if(this.result||!this.moves.includes(m))throw Error('Illegal or terminal move');const label=notation(this.s,m);this.s=apply(this.s,m);const k=key(this.s);this.history.set(k,(this.history.get(k)||0)+1);this.moves=legal(this.s);this.result=outcome(this.s,this.moves,this.history);this.last=m;return {state:this.s,reward:this.result?this.result.winner:0,done:!!this.result,label};}
}
const api={WHITE,BLACK,P,N,B,R,Q,K,row,col,sq,state,initial,legal,apply,inCheck,attacked,key,outcome,notation,Game};
if(typeof module==='object'&&module.exports)module.exports=api;else root.BoardRules=api;
})(typeof globalThis!=='undefined'?globalThis:this);
