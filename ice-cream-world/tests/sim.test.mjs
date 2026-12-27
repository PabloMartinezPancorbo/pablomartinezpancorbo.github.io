import {ATTEMPTS,simulate as S,DEFAULT,ORDERS,REPAIRS,fixed,CONTROLS} from '../js/sim.js';import a from 'node:assert';
const st=(c,k,o,m)=>S(c,k,m||{},o||{}).status;
for(const k of['scoop','swirl','popsicle','menu','restock'])a.equal(st({},k),200,k);
a.equal(st({},'paella'),404);const m={};S({},'menu',m);const h=S({s3:false},'menu',m);a(h.hit&&h.ok&&!h.hops.some(x=>x.at=='s3'));
const T=[[{dns:false},'scoop','DNS error'],[{s3:false},'menu',403],[{s3:false},'scoop',200],[{igw:false},'scoop',504],[{igw:false},'menu',200],[{albSg:false},'popsicle',504],[{albCert:false},'scoop',502],[{reg:false},'scoop',503],[{reg:false},'popsicle',200],[{naclIn:false},'swirl',504],[{naclOut:false},'swirl',504],[{naclIn:false,naclOut:false,appSg:'none'},'popsicle',200],[{appSg:'none'},'scoop',504],[{appA:false},'scoop',200],[{appA:false,appB:false},'scoop',502],[{azA:false},'scoop',200],[{azA:false,appB:false},'scoop',502],[{lambda:false},'popsicle',502],[{lambda:false},'scoop',200],[{nat:false},'restock','Timeout'],[{nat:false},'scoop',200],[{igw:false},'restock','Timeout']];
for(const[c,k,s]of T)a.equal(st(c,k),s,JSON.stringify(c)+k);
a.equal(st({viewer:'only'},'scoop',{http:1}),403);a.equal(st({viewer:'redirect'},'scoop',{http:1}),200);a(S({viewer:'allow'},'scoop',{},{http:1}).warn);a(S({appSg:'world'},'scoop').warn);
a.equal(S({appA:false},'scoop').zone,'b');a.equal(S({azA:false},'scoop').zone,'b');
for(const r of REPAIRS){a(!fixed(r,{...DEFAULT,...r.cfg}),r.id);a(fixed(r,DEFAULT),r.id);const s=S({...DEFAULT,...r.cfg},r.order);a(s.fix in r.cfg,r.id+s.fix)}
a(!fixed(REPAIRS[3],{...DEFAULT,appSg:'world'}));
// refused at every level: each one stops where it should and says who refused it, the rule, the reason, what the sender notices and what would help
const W={postcard:['cf',403],cupboard:['s3',403],skip:['alb','Timeout'],fake:['alb',502],side:['nacl','Timeout'],stranger:['sg','Timeout'],smuggle:['nacl','Timeout'],pistachio:['ec2',422]};a.deepEqual(Object.keys(W),Object.keys(ATTEMPTS));
const full=(q,k)=>{for(const f of['who','say','rule','because','hears','yes'])a(q?.[f],k+' '+f);a(q.say.length<75,k+' too long for the sign')};
for(const k in W){const s=S({},k),h=s.hops.find(x=>x.no);a.equal(h.at,W[k][0],k);a(!h.ok,k);a.equal(s.status,W[k][1],k);full(s.no,k);full(h.no,k);a(!s.ok)}
a.equal(S({appSg:'world'},'stranger').status,200);a(S({appSg:'world'},'stranger').warn);
// what was ordered is what is delivered
for(const[k,i]of[['scoop','mint and lemon scoop'],['swirl','chocolate swirl'],['popsicle','choc bar']]){const s=S({},k,{},{item:i,query:'?x=1'}),p=Object.fromEntries(s.hops.at(-1).pk);a.equal(p.Ordered,i);a.equal(p.Delivered,i);a(s.sees.includes(i))}
// all settings combined: never crashes, failure always explained
let n=0;const ids=CONTROLS.map(c=>c[0]);for(let i=0;i<40000;i++){const c={};for(const q of CONTROLS)c[q[0]]=q[4]?q[4][Math.random()*q[4].length|0][0]:Math.random()<.75;for(const k in ORDERS){const s=S(c,k,{},{http:Math.random()<.3});a(s.hops.length&&s.why);if(!s.ok){full(s.no,k);a(s.hops.some(h=>h.no),k)}if(!s.ok&&!s.fine)a(ids.includes(s.fix));if(s.ok)a(s.hops.every(h=>h.ok));n++}}
console.log('ok',n);
