
/* BSW variant 02: LED cells inside "all three." and the loops of the three panels.
   The letters are filled by a tiny canvas, one pixel per cell, scaled up with pixelated rendering under a
   grid of page-coloured lines. Cells vary in brightness; near the pointer they light in the colour of the
   app third the pointer is over. Cells power on once, left to right, when the heading first shows. */
(function(){
  var d=document,sec=d.querySelector('.bsw-02');if(!sec)return;
  var RM=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)'),IO='IntersectionObserver'in window;

  /* panel loops run only while on screen and the tab is visible */
  var runs=sec.querySelectorAll('[data-bsw-run]');
  if(IO){var ro=new IntersectionObserver(function(en){en.forEach(function(e){e.target.classList.toggle('run',e.isIntersecting&&!d.hidden)})});
    [].forEach.call(runs,function(r){ro.observe(r)})}
  else [].forEach.call(runs,function(r){r.classList.add('run')});
  d.addEventListener('visibilitychange',function(){if(d.hidden)[].forEach.call(runs,function(r){r.classList.remove('run')});else if(IO)[].forEach.call(runs,function(r){ro.unobserve(r);ro.observe(r)})});

  /* LED letters */
  var el=sec.querySelector('.l2'),cv=d.createElement('canvas'),g=cv.getContext&&cv.getContext('2d');
  if(!el||!g)return;
  var COL=[[80,208,138],[91,147,255],[242,98,158]],INK=[226,226,230];
  var h=function(i){i=Math.imul(i^(i>>>16),0x45d9f3b);i=Math.imul(i^(i>>>16),0x45d9f3b);return((i^(i>>>16))>>>0)/4294967296};
  var c=7,cols=0,rows=0,base,jit,img,raf=0,
      tx=0,ty=0,px=0,py=0,amp=0,at=0,col=[255,255,255],tc=col.slice(),
      on=RM.matches?1:0,onT=0,powered=RM.matches,last=0;
  var size=function(){
    var r=el.getBoundingClientRect();if(!r.width)return;
    c=parseFloat(getComputedStyle(el).getPropertyValue('--c'))||7;
    cols=Math.ceil(r.width/c);rows=Math.ceil(r.height/c);
    cv.width=cols;cv.height=rows;img=g.createImageData(cols,rows);
    base=new Float32Array(cols*rows);jit=new Float32Array(cols*rows);
    for(var i=0;i<base.length;i++){
      var v=.7+.3*Math.pow(h(i*7+3),.5);   /* uneven brightness, never dark: the word stays legible */
      if(h(i*13+5)<.04)v=.5;                  /* a few dim cells */
      base[i]=Math.round(v*6)/6;jit[i]=.25+.75*h(i*11+1);
    }
    el.style.setProperty('--cw',cols*c+'px');el.style.setProperty('--ch',rows*c+'px');
    draw();
  };
  var draw=function(){
    if(!img)return;
    var a=img.data,R=Math.max(6,cols*.11),k2=1/(2*R*R),x,y,i,o,b,e,dx,dy,lit,p;
    for(y=0;y<rows;y++)for(x=0;x<cols;x++){
      i=y*cols+x;o=i*4;b=base[i];
      /* power-on sweep: a cell is on once the sweep has passed it (with a little scatter) */
      p=on>=1?1:Math.max(0,Math.min(1,(on*1.35-x/cols-jit[i]*.25)*6));
      b=.16+(b-.16)*p;
      lit=0;
      if(amp>.01){dx=x-px;dy=(y-py)*1.15;e=Math.exp(-(dx*dx+dy*dy)*k2);
        if(e>.05){lit=Math.round(e*(.35+.65*jit[i])*5)/5*amp}}
      a[o]=Math.min(255,INK[0]*b*(1-lit)+tc[0]*lit+40*lit);
      a[o+1]=Math.min(255,INK[1]*b*(1-lit)+tc[1]*lit+40*lit);
      a[o+2]=Math.min(255,INK[2]*b*(1-lit)+tc[2]*lit+40*lit);
      a[o+3]=255;
    }
    g.putImageData(img,0,0);
    el.style.setProperty('--cells','url('+cv.toDataURL()+')');
  };
  var frame=function(t){
    var dt=last?Math.min(t-last,64):16,ez=1-Math.exp(-dt/110),busy=false;last=t;
    if(!powered){on=Math.min(1,(t-onT)/1100);if(on>=1)powered=true;busy=true}
    var na=amp+(at-amp)*ez;if(Math.abs(at-na)>.005)busy=true;amp=Math.abs(at-na)<.005?at:na;
    px+=(tx-px)*ez*1.4;py+=(ty-py)*ez*1.4;if(Math.abs(tx-px)+Math.abs(ty-py)>.05)busy=true;
    for(var j=0;j<3;j++){tc[j]+=(col[j]-tc[j])*ez;if(Math.abs(col[j]-tc[j])>1)busy=true}
    draw();
    raf=busy?requestAnimationFrame(frame):0;
  };
  var kick=function(){if(!raf){last=0;raf=requestAnimationFrame(frame)}};
  size();
  if(!RM.matches){
    if(IO){var so=new IntersectionObserver(function(en){if(en[0].isIntersecting){so.disconnect();onT=performance.now();kick()}},{threshold:.6});so.observe(el)}
    else{on=1;powered=true;draw()}
  }
  if(fine.matches){
    sec.addEventListener('pointermove',function(e){
      if(RM.matches)return;
      var r=el.getBoundingClientRect(),fx=(e.clientX-r.left)/r.width;
      tx=(e.clientX-r.left)/c;ty=(e.clientY-r.top)/c;
      var near=e.clientY>r.top-24&&e.clientY<r.bottom+24&&e.clientX>r.left-24&&e.clientX<r.right+24;
      if(at===0&&near){px=tx;py=ty}
      at=near?1:0;
      col=COL[fx<.36?0:fx<.68?1:2];
      kick();
    },{passive:true});
    sec.addEventListener('pointerleave',function(){at=0;kick()});
  }
  var rt=0;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(size,150)});
  if(d.fonts&&d.fonts.ready)d.fonts.ready.then(size);
  addEventListener('load',size);
  (RM.addEventListener?RM.addEventListener.bind(RM,'change'):RM.addListener.bind(RM))(function(){if(RM.matches){on=1;powered=true;amp=at=0;draw()}});
})();
