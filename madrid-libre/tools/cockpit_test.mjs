// Optional test using Three.js 0.170.0 (the same version as index.html).
import assert from 'node:assert/strict';
import * as T from 'three';
import { Cockpit } from '../js/cockpit.js';
const context=new Proxy({}, {get(o,k){return o[k]||(()=>{});},set(o,k,v){o[k]=v;return true}});
const btn={hidden:true,attributes:{},setAttribute(k,v){this.attributes[k]=v}};
globalThis.document={createElement:()=>({getContext:()=>context}),getElementById:()=>btn};
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,16/9,.12,9000),g=new T.Group(),b=new T.Group();scene.add(g);g.add(b);b.add(new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial()));
g.position.set(12,2,-4);g.rotation.y=.4;
const c={g,b,s:{L:4.15,W:1.78,h:1.47,g:[-2,-1.35,.2,1.12],wz:[1.3,-1.28]},type:'hatch',color:'#245c78',v:12,vx:0,vz:12,st:.32,bat:.78,yaw:.4};
const G={scene,pl:{car:c},onb:{},drv:{limit:50,belt:true,lamp:1},fwd:new T.Vector3(),tr:s=>s,now:0,hour:15,night:0,wx:{rain:0},people:{},me:{skin:'#c69b7a'}},view={yaw:0,pitch:.2,d:5,idle:0};
const co=new Cockpit(G);assert.ok(co.toggle(view));for(let i=0;i<30;i++)assert.ok(co.camera(cam,view,1/60));
assert.ok(cam.position.distanceTo(b.localToWorld(new T.Vector3(...Object.values(co.layout.eye))))<1e-6);assert.ok(G.fwd.dot(new T.Vector3(Math.sin(.4),0,Math.cos(.4)))>.97);
assert.ok(co.wheel.rotation.z<0);assert.ok(co.cluster.tex.version>1);assert.ok(co.root.children.length<30,'static cabin should be batched');
assert.ok(co.begin());assert.equal(b.visible,false);assert.equal(co.root.visible,true);co.end();assert.equal(b.visible,true);assert.equal(co.root.visible,false);
c.st=-.48;co.look(120,-30);for(let i=0;i<30;i++)co.camera(cam,view,1/60);assert.ok(co.wheel.rotation.z>0);assert.ok(G.fwd.x<.4);
G.px={lens:true};assert.equal(co.begin(),false);G.px=null;assert.equal(co.toggle(view),true);assert.equal(co.on,false);assert.equal(btn.attributes['aria-pressed'],'false');
assert.ok(co.toggle(view));G.pl.pass=true;assert.equal(co.camera(cam,view,.016),false);assert.equal(co.on,false);assert.equal(b.visible,true);co.dispose();assert.equal(co.root,null);
console.log('Pass: real Three.js cockpit geometry, car-local eye, steering and look, batching, visibility restoration, photo exclusion, passenger and disposal guards.');
