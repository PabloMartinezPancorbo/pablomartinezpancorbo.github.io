'use strict';

// Original hand-drawn sprite maps and deterministic scenery. Presentation only.
// Like Lead for All and Super Coin Picker, '.' is transparent and letters are inks.
(function (root) {
  const C={k:'#17243b',K:'#302a46',w:'#fff5d4',W:'#ffffff',g:'#4d983e',G:'#286646',h:'#a9df65',H:'#d8ef91',r:'#e34e49',R:'#9f3045',o:'#f8a74b',y:'#ffe078',b:'#4c83c3',B:'#2d487e',c:'#82d9e7',C:'#bdf4ed',p:'#9d65ad',P:'#573f78',s:'#f3bd83',S:'#b77b57',a:'#d0c2a0',A:'#887c86',m:'#667b91',M:'#3c526b'};
  const maps={
    apple:['.....g......','....gh......','...gg.......','..RRk.RR....','.RrrRrrrrR..','.rrwrrrrrrR.','RrwwrrrrrrR.','RrrrrrrrrrR.','RrrrrrrrrR..','.RrrrrrrR...','..RRRRRR....','............'],
    head:['............','..kkkkkk....','.khhhgggkk..','khhhgggghgk.','khhgggkgWgk.','kgggggkkWgkk','kggggggggggk','kGgggggggGk.','kGGggggGkk..','.kGGGGGk....','..kkkkk.....','............'],
    explorer:['....kkkk....','...koooak...','..kooyyyak..','..kkkkkkkk..','...ksWksk...','...ksssSk...','..krrRRkk...','.kbbrrbbkk..','.kbBbbBbk...','..kBBkBBk...','..kS...Sk...','.kkk...kkk..'],
    gate:['...kkkkkk...','..kyyyyyyk..','.kyowwwoyk..','.kyoCCCoyk..','kyoCccCcooyk','kyocWcccooyk','kyoccCccooyk','kyocccCcooyk','kyocCcccooyk','kyooooooooyk','kkkkkkkkkkkk','............'],
    alien0:['....kkkk....','..kkppppkk..','.kpppPPpppk.','kpppccccpppk','kppcWccWcppk','kppccccccppk','.kPPppppPPk.','..kPooooPk..','.kPk....kPk.','kPPk....kPPk','............','............'],
    alien1:['.....kk.....','....khhk....','..kkggggkk..','.kghgggghgk.','kggkggggkggk','kggWggggWggk','kggggggggggk','.kGghhhgGk..','..kGGGGGk...','.kk..kk..kk.','............','............'],
    alien2:['............','..kk....kk..','.kbbkkkkbbk.','kbbcbbbbcbbk','kbcWbbbbWcbk','kbbccccccbbk','.kbbbbbbbbk.','..kBByyBBk..','.kBkkBBkkBk.','kBk..kk..kBk','............','............'],
    ship:['.....kk.....','....kCck....','....kCck....','...kbCcbk...','...kbbbbk...','.kkbBbbBbkk.','kcbBbbbbBcck','kcbBWWbbBcck','kBBBBBBBBBBk','.kkkkkkkkkk.','...oy..yo...','....y..y....'],
    ball:['....kk......','..kkwwkk....','.kwWwwyok...','.kwWwyyok...','kwWwyyyook..','kwyyyyooRk..','.kyyoooRk...','.koooRRRk...','..kkkkkk....','............','............','............']
  };
  const sprites=new Map(), backs=new WeakMap(), wallLayers=new WeakMap();
  const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const px=(c,x,y,w,h,color)=>{if(w<=0||h<=0)return;c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  const hash=(x,y)=>((x*73856093^y*19349663)>>>0)%101;
  function sprite(name,rotation=0){
    const key=name+':'+rotation;if(sprites.has(key))return sprites.get(key);
    const rows=maps[name], n=12, cv=make(n,n), c=cv.getContext('2d');
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const col=C[rows[y][x]];if(!col)continue;
      let a=x,b=y;for(let i=0;i<rotation;i++){const t=a;a=n-1-b;b=t;}
      px(c,a,b,1,1,col);
    }
    sprites.set(key,cv);return cv;
  }
  function stamp(c,name,x,y,w=12,h=w,rotation=0){
    c.imageSmoothingEnabled=false;c.drawImage(sprite(name,rotation),Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
  }
  function cached(c,key,build){
    const cv=c.canvas,w=cv.width,h=cv.height;let old=backs.get(cv);
    if(!old||old.key!==key||old.w!==w||old.h!==h){const img=make(w,h);build(img.getContext('2d'),w,h);old={key,w,h,img};backs.set(cv,old);}
    c.imageSmoothingEnabled=false;c.drawImage(old.img,0,0);
  }
  function snake(c,game,n){
    const t=c.canvas.width/n;
    cached(c,'orchard',(q,w,h)=>{
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const a=x*t,b=y*t,v=hash(x,y);
        px(q,a,b,t,t,(x+y)%2?'#b1d77a':'#bbdf85');
        if(v<37){px(q,a+3,b+3,1,3,'#91bf66');px(q,a+4,b+4,1,1,'#91bf66');px(q,a+7,b+9,2,1,'#d4eda0');}
        if(v>94){px(q,a+8,b+3,2,1,'#e5efa7');px(q,a+9,b+2,1,3,'#e5efa7');}
      }
      for(let x=0;x<w;x+=6){px(q,x,0,3,1,'#72994d');px(q,x,h-1,3,1,'#72994d');}
      for(let y=0;y<h;y+=6){px(q,0,y,1,3,'#72994d');px(q,w-1,y,1,3,'#72994d');}
    });
    if(game.food)stamp(c,'apple',game.food.x*t,game.food.y*t,t,t);
    const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
    const adjacent=(p,q,dx,dy)=>q&&((p.x+dx+n)%n===q.x)&&((p.y+dy+n)%n===q.y);
    for(let i=game.snake.length-1;i>=1;i--){
      const p=game.snake[i],x=p.x*t,y=p.y*t;
      const conn=dirs.map(([dx,dy])=>adjacent(p,game.snake[i-1],dx,dy)||adjacent(p,game.snake[i+1],dx,dy));
      const rect=(a,b,w,h,col)=>px(c,x+a*t/12,y+b*t/12,w*t/12,h*t/12,col);
      // Outline, then body fill across neighbouring tile boundaries.
      const shape=(col,inset)=>{rect(2+inset,2+inset,8-2*inset,8-2*inset,col);
        if(conn[0])rect(6,2+inset,6,8-2*inset,col);
        if(conn[1])rect(2+inset,6,8-2*inset,6,col);
        if(conn[2])rect(0,2+inset,6,8-2*inset,col);
        if(conn[3])rect(2+inset,0,8-2*inset,6,col);};
      shape(C.k,0);shape(C.G,1);rect(3,3,6,4,C.g);rect(4,3,3,1,C.h);rect(7,7,2,1,C.g);
    }
    const p=game.snake[0],rot={RIGHT:0,DOWN:1,LEFT:2,UP:3}[game.dir]||0;
    stamp(c,'head',p.x*t,p.y*t,t,t,rot);
    if(!game.alive){px(c,p.x*t,p.y*t,t,1,C.r);px(c,p.x*t,p.y*t,1,t,C.r);px(c,(p.x+1)*t-1,p.y*t,1,t,C.r);px(c,p.x*t,(p.y+1)*t-1,t,1,C.r);}
  }
  function mazeFloor(c,maze){
    const t=c.canvas.width/maze.w;
    cached(c,maze,(q)=>{
      for(let y=0;y<maze.h;y++)for(let x=0;x<maze.w;x++){
        const a=x*t,b=y*t,v=hash(x,y);
        px(q,a,b,t,t,(x+y)%2?'#d2bd93':'#dfcba2');
        px(q,a,b,t,1,'#e9d8b3');px(q,a,b+t-1,t,1,'#baa47f');
        if(v<40){px(q,a+3,b+4,2,1,'#c3ad89');px(q,a+7,b+8,1,1,'#bcaa8c');}
      }
    });
  }
  function mazeWalls(c,maze){
    const target=c, w=c.canvas.width,h=c.canvas.height;
    let old=wallLayers.get(maze);
    if(old&&old.width===w&&old.height===h){target.drawImage(old,0,0);return;}
    const layer=make(w,h);c=layer.getContext('2d');
    const t=w/maze.w, wall=(x,y)=>x>=0&&y>=0&&x<maze.w&&y<maze.h&&maze.tiles[y*maze.w+x];
    for(let y=0;y<maze.h;y++)for(let x=0;x<maze.w;x++)if(wall(x,y)){
      const a=x*t,b=y*t;
      px(c,a,b,t,t,'#46516c');px(c,a,b,t,1,'#27384f');
      px(c,a+1,b+1,t-2,3,'#9ba7b6');px(c,a+1,b+4,t-2,1,'#788aa0');
      px(c,a+1,b+5,t-2,t-6,'#63768d');
      px(c,a,b+8,t,1,'#3e506a');px(c,a+(x+y)%2*5+3,b+5,1,3,'#3e506a');
      if(!wall(x-1,y))px(c,a,b,1,t,'#26374f');
      if(!wall(x+1,y))px(c,a+t-1,b,1,t,'#26374f');
      if(!wall(x,y+1)){px(c,a,b+t-3,t,2,'#34435d');px(c,a,b+t-1,t,1,'#26334b');}
      if(hash(x,y)>89){px(c,a+3,b+2,3,1,'#729a83');px(c,a+4,b+3,1,1,'#729a83');}
    }
    wallLayers.set(maze,layer);target.drawImage(layer,0,0);
  }
  function mazeActors(c,maze,pos){
    const t=c.canvas.width/maze.w,a=maze.start.x*t,b=maze.start.y*t;
    px(c,a+1,b+1,t-2,t-2,'#648d81');px(c,a+2,b+2,t-4,t-4,'#9dd0b1');
    px(c,a+4,b+4,t-8,t-8,'#648d81');
    stamp(c,'gate',maze.exit.x*t,maze.exit.y*t,t,t);
    stamp(c,'explorer',pos.x*t,pos.y*t,t,t);
  }
  function pong(c,W,H,paddle,l,r,bx,by){
    const sx=c.canvas.width/W,sy=c.canvas.height/H;
    cached(c,'arena',(q,w,h)=>{
      px(q,0,0,w,h,'#243652');
      for(let y=0;y<h;y+=8)px(q,0,y,w,4,'#293e5c');
      for(let x=0;x<w;x+=12){px(q,x,0,8,2,'#6a93ad');px(q,x,h-2,8,2,'#6a93ad');px(q,x+2,1,1,1,'#a0d5df');px(q,x+2,h-2,1,1,'#a0d5df');}
      px(q,0,3,w,1,'#7bc6d6');px(q,0,h-4,w,1,'#7bc6d6');
      for(let y=8;y<h-5;y+=9)px(q,w/2-1,y,2,4,'#819aaf');
      const rr=Math.round(h*.22),cx=w/2,cy=h/2;
      for(let y=-rr;y<=rr;y++){const x=Math.round(Math.sqrt(rr*rr-y*y));px(q,cx-x,cy+y,1,1,'#496882');px(q,cx+x,cy+y,1,1,'#496882');}
      for(let y=12;y<h-12;y+=12){px(q,3,y,2,5,'#755b85');px(q,w-5,y,2,5,'#347f95');}
      // Corner markers, not physical obstacles.
      for(const x of [9,w-15])for(const y of [7,h-10])px(q,x,y,6,2,'#4f7088');
    });
    const bat=(x,y,light,mid,dark)=>{
      const a=Math.round(x*sx+sx*.18),b=Math.round(y*sy+1),w=Math.max(5,Math.round(sx*.65)),h=Math.round(paddle*sy-2);
      px(c,a,b,w,h,C.k);px(c,a+1,b+1,w-2,h-2,mid);px(c,a+1,b+2,1,h-4,light);px(c,a+w-2,b+2,1,h-4,dark);
      for(let j=5;j<h-3;j+=6)px(c,a+2,b+j,w-4,1,dark);
      px(c,a+2,b+2,w-4,2,light);px(c,a+2,b+h-4,w-4,2,light);
    };
    bat(0,l,'#ffc3a3','#d65b79','#933e70');bat(W-1,r,'#a9eff5','#459fbf','#2c688e');
    const d=Math.max(10,Math.round(Math.min(sx,sy)*1.1));stamp(c,'ball',(bx+.5)*sx-d*.42,(by+.5)*sy-d*.375,d,d);
  }
  function invaders(c,env,W,H){
    const sx=c.canvas.width/W,sy=c.canvas.height/H;
    cached(c,'orbit',(q,w,h)=>{
      const bands=['#11162f','#161d3b','#1d2548','#253352'];
      bands.forEach((col,i)=>px(q,0,Math.floor(h*i/4),w,Math.ceil(h/4),col));
      for(let i=0;i<105;i++){const x=hash(i,31)*w/101,y=hash(i,79)*h/101;px(q,x,y,1,1,i%7===0?'#a5bdd0':'#52617e');}
      const cx=Math.round(w*.78),cy=Math.round(h*.48),r=Math.round(w*.24);
      for(let j=-r;j<=r;j++){const k=Math.floor(Math.sqrt(r*r-j*j));px(q,cx-k,cy+j,2*k+1,1,j<-r*.35?'#36425e':j<0?'#303c57':j<r*.4?'#293650':'#25304a');}
      for(let j=-r+2;j<r-2;j++){
        const k=Math.floor(Math.sqrt(r*r-j*j));
        const stripe=Math.floor((j+Math.sin(j*.25)*2)/6);
        if(stripe%3===0)px(q,cx-k+2,cy+j,Math.max(1,k*2-3),1,'#384760');
        if(j<-r*.2)px(q,cx-k+1,cy+j,1,1,'#52617a');
      }
      // Sparse crater pixels clipped to the planet silhouette.
      for(let i=0;i<22;i++){const x=(hash(i,91)/100-.5)*r*1.6,y=(hash(i,63)/100-.5)*r*1.6;
        if(x*x+y*y<r*r*.72){px(q,cx+x,cy+y,3,1,'#26334b');px(q,cx+x+1,cy+y+1,1,1,'#45536b');}}
      const ground=Math.round(h-sy);
      px(q,0,ground,w,1,'#60748c');px(q,0,ground+1,w,sy-1,'#202d44');
      for(let x=0;x<w;x+=12){px(q,x,ground+sy-3,8,1,'#3d5c70');px(q,x+2,ground+sy-2,2,1,'#466c82');}
    });
    for(const a of env.alienCells()){
      const name='alien'+(a.r%3);stamp(c,name,a.x*sx,a.y*sy,sx,sy);
      if(env.tick%4<2)px(c,a.x*sx+sx*.43,a.y*sy+sy*.51,2,1,C.w);
    }
    for(const b of env.bombs){const x=(b.x+.5)*sx,y=b.y*sy;px(c,x-1,y+1,3,sy-2,C.R);px(c,x,y+2,1,sy-4,C.o);}
    if(env.bullet){const b=env.bullet,x=(b.x+.5)*sx,y=b.y*sy;px(c,x-1,y+1,3,sy-2,C.b);px(c,x,y+1,1,sy-2,C.C);}
    stamp(c,'ship',env.player*sx,(H-1)*sy,sx,sy);
  }
  root.GymArt={snake,mazeFloor,mazeWalls,mazeActors,pong,invaders};
})(window);
