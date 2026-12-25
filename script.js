(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const clamp = (x, a=0, b=1) => Math.min(b, Math.max(a, x));
  const mix = (a,b,t) => a+(b-a)*t;
  const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const opening=$('#opening'), flower=$('#sunflower'), envelope=$('.envelope'), progress=$('#progressBar');
  const endCopy=$('.flower-ending');
  const openingCopy=$('.flower-opening');
  const coast=$('#coast'), flowerCanvas=$('#flowerScene');
  const stage=(el)=>clamp(-el.getBoundingClientRect().top/Math.max(1,el.offsetHeight-el.firstElementChild.offsetHeight));
  let p=0,f=0, targetP=0,targetF=0, activeCoast=true, activeFlower=false;
  function updateTargets(){
    targetP=stage(opening); targetF=stage(flower);
    const docHeight=document.documentElement.scrollHeight-innerHeight;
    progress.style.width=(100*clamp(scrollY/Math.max(1,docHeight)))+'%';
    const a=opening.getBoundingClientRect(), b=flower.getBoundingClientRect();
    activeCoast=a.bottom>0&&a.top<innerHeight;activeFlower=b.top<innerHeight&&b.bottom>0;
  }
  function applyScroll(){
    const a=reduce.matches?targetP:mix(p,targetP,.13);
    const b=reduce.matches?targetF:mix(f,targetF,.13);
    p=Math.abs(a-targetP)<.0008?targetP:a; f=Math.abs(b-targetF)<.0008?targetF:b;
    const flap=smooth(.03,.45,p),letter=smooth(.32,.94,p);
    opening.style.setProperty('--p',p.toFixed(4));
    envelope.style.setProperty('--flap',flap.toFixed(4));
    envelope.style.setProperty('--letter',letter.toFixed(4));
    envelope.classList.toggle('is-open',flap>.49);
    const end=smooth(.84,.97,f);
    flower.style.setProperty('--fade-out',smooth(.70,.81,f).toFixed(4));
    flower.style.setProperty('--end',end.toFixed(4));
    endCopy.classList.toggle('visible',end>.8);
    endCopy.inert=end<.8;
    endCopy.setAttribute('aria-hidden',end<.8?'true':'false');
    openingCopy.setAttribute('aria-hidden',end>.8?'true':'false');
    $('.envelope-button').setAttribute('aria-expanded',p>.75?'true':'false');
  }
  function toLetter(){ $('#letter').scrollIntoView({behavior:reduce.matches?'auto':'smooth'}); }
  $('#envelopeButton').addEventListener('click',()=>{window.scrollTo({top:opening.offsetTop+opening.offsetHeight-opening.firstElementChild.offsetHeight,behavior:reduce.matches?'auto':'smooth'});if(p>.8)toLetter();});
  $('#openScroll').addEventListener('click',()=>window.scrollTo({top:opening.offsetTop+opening.offsetHeight-opening.firstElementChild.offsetHeight,behavior:reduce.matches?'auto':'smooth'}));
  $('#replay').addEventListener('click',()=>window.scrollTo({top:0,behavior:reduce.matches?'auto':'smooth'}));
  addEventListener('scroll',updateTargets,{passive:true});addEventListener('resize',()=>{fit(coast);fit(flowerCanvas);updateTargets()},{passive:true});

  // Everything in the scenery is drawn locally: solid toy-brick geometry, distant waves, and warm light.
  const seeded=(n)=>{let x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
  const palette=(a,b,t)=>'rgb('+a.map((v,i)=>Math.round(mix(v,b[i],t))).join(',')+')';
  function fit(c){
    const r=c.getBoundingClientRect(), dpr=Math.min(devicePixelRatio||1,r.width<760?1.5:2);
    c.width=Math.round(r.width*dpr);c.height=Math.round(r.height*dpr);
    c._w=r.width;c._h=r.height;c._dpr=dpr;
  }
  function ctxFor(c){let x=c.getContext('2d');x.setTransform(c._dpr,0,0,c._dpr,0,0);return x;}
  function poly(ctx,pts,fill,stroke){ctx.beginPath();for(let i=0;i<pts.length;i++)i?ctx.lineTo(...pts[i]):ctx.moveTo(...pts[i]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
  function ellipse(ctx,x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
  function rr(ctx,x,y,w,h,r,fill){ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(r,w/2,h/2));ctx.fillStyle=fill;ctx.fill();}
  function linear(ctx,x1,y1,x2,y2,stops){let g=ctx.createLinearGradient(x1,y1,x2,y2);stops.forEach(([n,c])=>g.addColorStop(n,c));return g;}
  function radial(ctx,x,y,r,stops){let g=ctx.createRadialGradient(x,y,0,x,y,Math.max(1,r));stops.forEach(([n,c])=>g.addColorStop(n,c));return g;}
  function stud(ctx,x,y,rx,ry,c,side){
    ellipse(ctx,x,y+ry*.75,rx,ry,side);
    ellipse(ctx,x,y,rx,ry,c);
    ctx.strokeStyle='rgba(255,255,255,.2)';ctx.lineWidth=.8;ctx.beginPath();ctx.ellipse(x,y,rx*.93,ry*.87,0,Math.PI,Math.PI*1.78);ctx.stroke();
  }
  function brick(ctx,x,y,w,d,h,top,front,side,studs=0){
    // Isometric play-brick with a raised rectangular top and visible front/right faces.
    const dx=d*.75,dy=d*.33;
    poly(ctx,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],front);
    poly(ctx,[[x+w,y],[x+w+dx,y-dy],[x+w+dx,y-dy+h],[x+w,y+h]],side);
    poly(ctx,[[x,y],[x+dx,y-dy],[x+w+dx,y-dy],[x+w,y]],top);
    if(studs){for(let j=0;j<studs;j++){let sx=x+(j+.5)*w/studs+dx*.42;stud(ctx,sx,y-dy*.48,Math.min(w/studs*.29,d*.20),d*.11,top,front)}}
    ctx.strokeStyle='rgba(255,255,255,.13)';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w+dx,y-dy);ctx.stroke();
  }
  function drawClouds(ctx,w,h,bright,time){
    for(let i=0;i<8;i++){
      const x=(seeded(i+100)*1.25-.15)*w+Math.sin(time*.00008+i)*w*.009;
      const y=(.06+seeded(i+107)*.24)*h;
      const r=(.1+seeded(i+112)*.15)*w;
      ctx.save();ctx.translate(x,y);ctx.scale(1,.17);
      ctx.fillStyle=radial(ctx,0,0,r,[[0,bright?'rgba(255,233,193,.31)':'rgba(224,226,217,.23)'],[.6,bright?'rgba(255,239,213,.14)':'rgba(182,193,192,.13)'],[1,'rgba(255,255,255,0)']]);ctx.fillRect(-r,-r,r*2,r*2);ctx.restore();
    }
  }
  function drawSea(ctx,w,h,horizon,t,warm,sunX){
    const seaTop=palette([75,111,125],[143,149,123],warm),seaBottom=palette([25,54,67],[66,108,113],warm);
    ctx.fillStyle=linear(ctx,0,horizon,0,h,[[0,seaTop],[.65,palette([47,80,93],[91,126,126],warm)],[1,seaBottom]]);ctx.fillRect(0,horizon,w,h-horizon);
    if(warm>.03){
      ctx.save();ctx.globalAlpha=.34*warm;ctx.fillStyle=linear(ctx,0,horizon,0,h,[[0,'rgba(255,226,137,.6)'],[1,'rgba(232,180,89,0)']]);poly(ctx,[[sunX-w*.008,horizon],[sunX+w*.008,horizon],[sunX+w*.15,h],[sunX-w*.19,h]],ctx.fillStyle);ctx.restore();
    }
    const rows=21;
    for(let row=0;row<rows;row++){
      const v=(row+1)/rows,y=horizon+(h-horizon)*Math.pow(v,1.8);
      let lens=16+v*88, count=Math.floor(w/lens)+4;
      for(let j=0;j<count;j++){
        const num=row*157+j; const ww=lens*(.35+seeded(num+3)*.65);
        const x=(j-1)*lens+seeded(num+1)*lens*.6+Math.sin(t*.00065+row*.36+j)*v*5;
        let color=warm>.05?palette([153,174,181],[239,211,149],warm*.8):'#9bbfc8';
        let glow=warm*Math.max(0,1-Math.abs(x-sunX)/(20+w*v*.19));
        ctx.globalAlpha=.07+seeded(num+8)*.21+glow*.42;
        poly(ctx,[[x,y],[x+ww,y-.7],[x+ww+3+v*10,y+1+v*3],[x+3,y+1+v*3]],glow>.22?'#f8dd93':color);
      }
    }ctx.globalAlpha=1;
  }
  function distantLand(ctx,w,h,y,bright){
    const col=bright?'#697c73':'#58717a';
    ctx.fillStyle=col; ctx.beginPath();ctx.moveTo(0,y);
    for(let i=0;i<=26;i++){let x=i*w/26,amp=(.2+.8*Math.abs(i-13)/13)*h*.032;ctx.lineTo(x,y-amp*(.4+seeded(i+49)));}
    ctx.lineTo(w,y+4);ctx.lineTo(0,y+4);ctx.fill();
    ctx.fillStyle=bright?'#b6b99544':'#bed3d43d';ctx.fillRect(0,y,w,1);
  }
  function lighthouse(ctx,x,y,s){
    // Beacon and small coast cottage in a tiny interlocking-brick harbor.
    brick(ctx,x-31*s,y+8*s,83*s,39*s,10*s,'#938c75','#665f53','#6e6f61',4);
    brick(ctx,x+5*s,y-1*s,25*s,19*s,9*s,'#ddd0ad','#b4a894','#989c91',2);
    for(let i=0;i<4;i++){const colors=i===2?['#b97d61','#9f6150','#835c51']:['#e1d8bb','#c1bba7','#a5ab9e'];brick(ctx,x+8*s,y-(i+1)*13*s,19*s,12*s,13*s,...colors,0)}
    brick(ctx,x+4*s,y-60*s,27*s,18*s,10*s,'#e1d8b8','#d0bea1','#a89b88',0);
    brick(ctx,x+8*s,y-72*s,19*s,14*s,12*s,'#d7c08d','#d5a65f','#a77647',0);
    poly(ctx,[[x+2*s,y-72*s],[x+18*s,y-87*s],[x+43*s,y-78*s],[x+32*s,y-72*s]],'#754c42');
    poly(ctx,[[x+2*s,y-72*s],[x+18*s,y-87*s],[x+34*s,y-72*s]],'#ae7665');
    ctx.fillStyle=radial(ctx,x+20*s,y-66*s,24*s,[[0,'#ffe8a06b'],[1,'#ffe8a000']]);ctx.fillRect(x-4*s,y-90*s,48*s,48*s);
  }
  function coastDraw(t){
    const w=coast._w,h=coast._h;if(!w||!h)return;const ctx=ctxFor(coast),mob=w<760;
    const hy=h*.51;
    ctx.fillStyle=linear(ctx,0,0,0,hy,[[0,'#516873'],[.48,'#81949a'],[.83,'#b3b6b0'],[1,'#dec8a5']]);ctx.fillRect(0,0,w,h);
    const lx=w*.76,ly=h*.33;
    ctx.fillStyle=radial(ctx,lx,ly,Math.max(w,h)*.42,[[0,'rgba(237,215,179,.26)'],[1,'rgba(237,215,179,0)']]);ctx.fillRect(0,0,w,hy);
    drawClouds(ctx,w,h,false,t);
    distantLand(ctx,w,h,hy,false);drawSea(ctx,w,h,hy,t,.09,lx);
    // Harbor silhouette with small rectangular breakwater stones.
    const q=Math.min(w/900,h/540), start=w*(mob?.74:.82);
    for(let i=0;i<11;i++){let k=i*12*q,x=start+k,y=hy+8*q+k*.18;brick(ctx,x,y,22*q,24*q,7*q,'#8e9386','#626d69','#536562',1)}
    lighthouse(ctx,start+36*q,hy+18*q,q*.94);
    // The few foreground blocks act as a tactile miniature coastline.
    const y0=h*.91, scale=Math.max(.65,Math.min(h/760,w/960));
    for(let i=0;i<18;i++){
      const bw=(48+seeded(i+44)*76)*scale,x=w*.55+i*60*scale,y=y0+i*5*scale+seeded(i+11)*18;
      brick(ctx,x,y,bw,52*scale,17*scale,'#8a9b97','#536969','#52656a',2);
    }
    // A very fine, deterministic mist/grain.
    ctx.globalAlpha=.06;for(let i=0;i<750;i++){ctx.fillStyle=i%2?'#fff5db':'#102838';ctx.fillRect(seeded(i+3000)*w,seeded(i+6000)*h,1.1,1.1)}ctx.globalAlpha=1;
  }
  function leaf(ctx,x,y,len,angle,scale){
    ctx.save();ctx.translate(x,y);ctx.rotate(angle);
    const L=len*scale;
    // Curved, chamfered molded wedge, with a bright molded ridge.
    poly(ctx,[[0,0],[L*.25,-L*.20],[L*.72,-L*.25],[L,-L*.04],[L*.72,L*.18],[L*.29,L*.16]],'#315d46');
    poly(ctx,[[0,-L*.045],[L*.25,-L*.24],[L*.72,-L*.29],[L,-L*.08],[L*.72,L*.09],[L*.29,L*.11]],linear(ctx,0,-L*.25,0,L*.15,[[0,'#7c9d4e'],[.45,'#57853f'],[1,'#3b7045']]));
    ctx.strokeStyle='#a1b76a88';ctx.lineWidth=Math.max(1,L*.014);ctx.beginPath();ctx.moveTo(L*.08,-L*.04);ctx.lineTo(L*.83,-L*.075);ctx.stroke();
    for(let i=0;i<2;i++)stud(ctx,L*(.35+.25*i),-L*.08,L*.095,L*.046,'#6a984e','#3f6b3f');
    ctx.restore();
  }
  function petal(ctx,angle,r,unfold,index,back){
    ctx.save();ctx.rotate(angle);
    const inner=r*.49, outer=r*(.61+.62*unfold), width=r*(.12+.095*unfold);
    let offset=back?0:r*.10;
    const top=back?['#e1ad37','#d09b2a','#a9711d']:['#ffdf67','#f4bd36','#d58e20'];
    // Petal thickness and a beveled top: each petal reads as a separate building piece.
    poly(ctx,[[inner,-width*.30+offset],[outer-r*.11,-width*.78+offset],[outer+ r*.017,offset],[outer-r*.11,width*.81+offset],[inner,width*.33+offset]],back?'#946523':'#b77a21');
    const g=linear(ctx,inner,-width,outer,width,[[0,top[2]],[.44,top[1]],[1,top[0]]]);
    poly(ctx,[[inner,-width*.30],[outer-r*.14,-width*.82],[outer-r*.045,-width*.67],[outer,0],[outer-r*.045,width*.67],[outer-r*.14,width*.82],[inner,width*.33]],g);
    poly(ctx,[[inner,-width*.30],[outer-r*.14,-width*.82],[outer-r*.045,-width*.67],[outer,0],[outer-r*.19,-width*.18]],'rgba(255,240,148,.22)');
    poly(ctx,[[inner,width*.33],[outer-r*.14,width*.82],[outer-r*.045,width*.67],[outer,0],[outer-r*.19,width*.18]],'rgba(127,75,13,.13)');
    if(unfold>.35&&!back){stud(ctx,outer-r*.27,0,r*.073,r*.07,'#f9ce54','#c99326')}
    ctx.restore();
  }
  function flowerDraw(t){
    const w=flowerCanvas._w,h=flowerCanvas._h;if(!w||!h)return;
    const ctx=ctxFor(flowerCanvas),mobile=w<760;
    const bloom=smooth(.05,.70,f), turn=smooth(.30,.93,f), warmth=smooth(.04,1,f);
    const hy=h*(mobile?.67:.57);
    const sx=mix(w*(mobile?.17:.48),w*(mobile?.88:.91),turn),sy=mix(h*(mobile?.45:.36),h*(mobile?.34:.17),turn)-Math.sin(turn*Math.PI)*h*.07;
    ctx.fillStyle=linear(ctx,0,0,0,hy,[[0,palette([78,105,119],[133,162,165],warmth)],[.7,palette([122,143,148],[224,186,121],warmth)],[1,palette([177,175,155],[245,211,149],warmth)]]);ctx.fillRect(0,0,w,h);
    const sr=Math.min(w*.085,h*.105)*(1+.12*warmth);
    ctx.fillStyle=radial(ctx,sx,sy,sr*3.2,[[0,'rgba(255,245,191,.52)'],[.35,'rgba(255,229,150,.30)'],[1,'rgba(255,211,113,0)']]);ctx.fillRect(sx-sr*3.2,sy-sr*3.2,sr*6.4,sr*6.4);
    drawClouds(ctx,w,h,true,t);
    ellipse(ctx,sx,sy,sr,sr,linear(ctx,sx,sy-sr,sx,sy+sr,[[0,'#fff6b8'],[1,'#f8cf79']]));
    distantLand(ctx,w,h,hy,true);drawSea(ctx,w,h,hy,t,.25+.75*warmth,sx);
    // Island: toy-brick base, raised soil, little grass tiles, warm cast shadow.
    const cx=w*(mobile?.50:.72),baseY=h*(mobile?.91:.88),r=Math.min(w*(mobile?.198:.125),h*(mobile?.136:.178));
    const soilW=r*2.7,soilD=r*.80;
    ctx.fillStyle=radial(ctx,cx,baseY+r*.31,soilW*.9,[[0,'#203c3b75'],[1,'#203c3b00']]);
    ctx.save();ctx.translate(cx,baseY+r*.2);ctx.scale(1,.23);ctx.fillRect(-soilW,-soilW,soilW*2,soilW*2);ctx.restore();
    brick(ctx,cx-soilW*.57,baseY+soilD*.28,soilW,soilD,r*.25,'#8d8061','#675b4b','#534f43',0);
    brick(ctx,cx-soilW*.57,baseY+soilD*.02,soilW,soilD,r*.22,'#697d4a','#4c653d','#3e5840',0);
    for(let i=0;i<6;i++)for(let j=0;j<2;j++)stud(ctx,cx-soilW*.49+i*soilW*.175+j*soilD*.18,baseY-soilD*.1-j*soilD*.16,r*.095,r*.050,'#83a05f','#4e7246');
    // Stem is a gently bent series of molded pieces.
    const stemH=Math.min(h*(mobile?.31:.46),r*3.2),lean=mix(-r*.37,r*.66,turn),sx0=cx,sy0=baseY-r*.12;
    const headX=cx+lean,headY=sy0-stemH;
    const stemAt=(u)=>[sx0+lean*u*u,sy0-stemH*u];
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(sx0,sy0);ctx.quadraticCurveTo(sx0,sy0-stemH*.51,headX,headY);
    ctx.lineWidth=r*.16;ctx.strokeStyle='#264b38';ctx.stroke();
    ctx.beginPath();ctx.moveTo(sx0-r*.015,sy0);ctx.quadraticCurveTo(sx0-r*.015,sy0-stemH*.51,headX-r*.015,headY);ctx.lineWidth=r*.112;ctx.strokeStyle='#5e8e49';ctx.stroke();
    ctx.beginPath();ctx.moveTo(sx0-r*.044,sy0);ctx.quadraticCurveTo(sx0-r*.044,sy0-stemH*.51,headX-r*.044,headY);ctx.lineWidth=r*.035;ctx.strokeStyle='#9eb969';ctx.stroke();
    for(let i=1;i<8;i++){const [x,y]=stemAt(i/9);ellipse(ctx,x,y,r*.084,r*.026,'#355e41');ellipse(ctx,x,y-r*.014,r*.084,r*.020,'#83a35b')}
    let [lx,ly]=stemAt(.31);leaf(ctx,lx,ly,r*1.12,-2.62,.76+.24*bloom);
    [lx,ly]=stemAt(.53);leaf(ctx,lx,ly,r*1.22,-.49,.74+.26*bloom);
    // The disk's plane is perpendicular to a normal that points toward the sun.
    // Foreshortening along the normal and visible extrusion give the head a real side profile.
    const facing=Math.atan2(sy-headY,sx-headX);
    const nx=Math.cos(facing),ny=Math.sin(facing);
    const sideOn=mix(.40,.30,turn)+Math.sin(Math.PI*turn)*.34;
    const thickness=r*(.16+.10*bloom);
    const faceOrigin=(depth)=>{
      ctx.translate(headX+nx*depth,headY+ny*depth);
      ctx.rotate(facing);ctx.scale(sideOn,1);ctx.rotate(-facing);
    };
    // A green molded cup and dark petal backs sit between the stem and the sunny face.
    ctx.save();faceOrigin(-thickness*.64);
    ellipse(ctx,0,0,r*.66,r*.66,linear(ctx,-r,-r,r,r,[[0,'#74974c'],[1,'#365841']]));
    for(let i=0;i<12;i++)petal(ctx,i*Math.PI/6+Math.PI/12,r*.87,bloom*.92,i,true);
    ctx.restore();
    // Stacked silhouettes show the thickness of the pieces from this turning angle.
    for(let j=1;j<=4;j++){
      ctx.save();faceOrigin(mix(-thickness*.45,thickness*.65,j/4));
      for(let i=0;i<12;i++)petal(ctx,i*Math.PI/6,r,bloom,i,true);
      ellipse(ctx,0,0,r*.56,r*.56,'#775028');
      ctx.restore();
    }
    ctx.save();faceOrigin(thickness*.83);
    for(let i=0;i<12;i++)petal(ctx,i*Math.PI/6+Math.PI/12,r*.89,bloom*.9,i,true);
    for(let i=0;i<12;i++)petal(ctx,i*Math.PI/6,r,bloom,i,false);
    const cr=r*(.47+.05*bloom);
    ellipse(ctx,0,0,cr*1.05,cr*1.05,'#704d2a');
    ellipse(ctx,0,0,cr,cr,linear(ctx,-cr,-cr,cr,cr,[[0,'#92643a'],[.45,'#72502d'],[1,'#46301d']]));
    ctx.strokeStyle='#e7ae4c';ctx.lineWidth=r*.046;ctx.beginPath();ctx.arc(0,0,cr*.96,0,Math.PI*2);ctx.stroke();
    // Molded seed studs remain visible at an oblique angle.
    for(let i=0;i<44;i++){
      const a=i*2.39996323,dist=cr*.83*Math.sqrt((i+.5)/44),x=Math.cos(a)*dist,y=Math.sin(a)*dist,ss=r*.046;
      const shade=i%3===0?'#b08046':i%3===1?'#977044':'#80603d';
      stud(ctx,x,y,ss,ss*.91,shade,'#4e341f');
    }
    ctx.restore();
    // Subtle warm motes, made only of light and not confetti.
    if(!reduce.matches)for(let i=0;i<12;i++){
      const x=w*(.46+seeded(i+13)*.53),y=h*(.25+seeded(i+143)*.58)+Math.sin(t*.0007+i)*8;
      ctx.globalAlpha=(.07+.22*seeded(i+233))*warmth;ellipse(ctx,x,y,1.3,1.3,'#fff0ae');
    }ctx.globalAlpha=1;
  }
  fit(coast);fit(flowerCanvas);updateTargets();p=targetP;f=targetF;applyScroll();
  let lastDraw=-Infinity;
  function frame(t){applyScroll();if(t-lastDraw>=30){lastDraw=t;const sceneTime=reduce.matches?0:t;if(activeCoast)coastDraw(sceneTime);if(activeFlower)flowerDraw(sceneTime);}requestAnimationFrame(frame)}
  requestAnimationFrame(frame);
})();
