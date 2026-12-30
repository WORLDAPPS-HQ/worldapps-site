/* worldapps.app motion engine, shared by every page.
   LED field (one rAF loop), cursor glow, spotlight/tilt, app preview loops, scroll reveals, FAQ, home extras.
   Transform/opacity/canvas only. Loops pause off-screen or when the tab is hidden; reduced motion gets still frames. */
(function(){
  var d=document,de=d.documentElement,RM=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover: hover) and (pointer: fine)'),
      IO='IntersectionObserver'in window,each=function(s,f,r){[].forEach.call((r||d).querySelectorAll(s),f)};
  function onRM(f){RM.addEventListener?RM.addEventListener('change',f):RM.addListener(f)}
  var COL=[[80,208,138],[91,147,255],[242,98,158],[255,149,72]];

  /* ---------- LED field ----------
     .matrix[data-field]: "home" = one bloom over each of the four lineup cards with its icon;
     "0" | "1" | "2" | "3" = one app (Size Charts, Option Dots, Popups, Gift Cards): its bloom and icon at [data-glyph], the others a faint trace;
     "soft" = all three faint, no icons. */
  var box=d.querySelector('.matrix'),c=box&&box.querySelector('canvas'),x=c&&c.getContext&&c.getContext('2d',{alpha:false});
  if(x){
    var mode=box.dataset.field||'home',app=/^[0-3]$/.test(mode)?+mode:-1,soft=mode==='soft',
        cards=d.querySelectorAll('.card[data-led]'),slot=d.querySelector('[data-glyph]');
    if(mode==='home'&&cards.length<4)mode='soft',soft=true;
    if(app>=0&&!slot)app=-1,soft=true;
    /* [x, y, radius, colour, strength] per colour */
    var G=[[.18,.2,.2,COL[0],1],[.5,.14,.2,COL[1],1],[.82,.24,.19,COL[2],.95],[.86,.2,.17,COL[3],0]];
    if(soft)G.forEach(function(q){q[4]*=.42;q[2]*=1.15});
    var D=['.###.','#####','#####','#####','.###.'],dots=[],r,k;
    for(r=0;r<11;r++)dots.push('.................');
    var put=function(gx,gy){for(var i=0;i<5;i++)dots[gy+i]=dots[gy+i].slice(0,gx)+D[i]+dots[gy+i].slice(gx+5)};
    put(6,0);put(2,6);put(10,6);
    /* all four icons share one 17x11 box: ruler (lit bar with dark ticks from the top edge, like the app icon in reverse), three dots, popup window */
    var GL=[
      ['.................','.................','#################','##.#.#.#.#.#.#.##','####.###.###.####','########.########','#################','#################','#################','.................','.................'],
      dots,
      ['#############.#.#','##############.##','#############.#.#','.................','#################','#################','#################','#################','#################','#################','#################'],
      ['..##...##........','.#..#.#..#.......','..#######........','#####.###########','#####.###########','#####.###########','.................','#####.###########','#####.###########','#####.###########','#####.###########']];
    var cols,rows,cell,img,jit,sp,R,gl,raf=0,last=0,seen=true,tx=-99,ty=-99,px=-99,py=-99,pc=[150,170,200],rt,
        hv=[0,0,0,0],ht=[0,0,0,0];
    var h=function(i){i=Math.imul(i^(i>>>16),0x45d9f3b);i=Math.imul(i^(i>>>16),0x45d9f3b);return((i^(i>>>16))>>>0)/4294967296};
    var fade=function(fy){var f=fy<.3?1:Math.max(0,1-(fy-.3)/.62);return f*f};
    var size=function(){
      var w=box.clientWidth,hh=box.clientHeight,i,n,b=box.getBoundingClientRect();
      cell=w<640?6:8;cols=Math.ceil(w/cell);rows=Math.ceil(hh/cell);
      c.width=cols;c.height=rows;c.style.width=cols*cell+'px';c.style.height=rows*cell+'px';box.style.setProperty('--c',cell+'px');
      img=x.createImageData(cols,rows);
      jit=new Float32Array(cols*rows);for(i=0;i<jit.length;i++)jit[i]=.2+.8*Math.pow(h(i+7),.8);
      sp=[];n=Math.round(cols*rows*(soft?.0025:.0035));
      for(k=0;k<n;k++)sp.push([h(k*3+1)*cols|0,Math.pow(h(k*3+2),1.5)*rows*.62|0,h(k*3+3)*6.283,.5+h(k*5+9)*1.3,h(k*7+4)<.25?2+(h(k*11)*2|0):1,
        app>=0?(h(k*17+5)<.85?app:(app+1+(k&1))%3):mode==='home'?k%4:k%3,(.12+h(k*13)*.2)*(soft?.7:1)]);
      R=Math.max(cols,rows*1.3);gl=[null,null,null,null];
      if(mode==='home'){
        var hb=d.querySelector('.top').getBoundingClientRect().bottom-b.top,
            row=Math.abs(cards[0].getBoundingClientRect().top-cards[3].getBoundingClientRect().top)<4,gy=(hb+(w<640?150:200))/cell, /* icons sit ~150px lower than the header (owner 2026-12-11) */
            h1=d.querySelector('.hero h1'),lim=h1?(h1.getBoundingClientRect().top-b.top-48)/cell-6:1e9; /* but stay clear of the headline */
        gy=Math.max((hb+40)/cell+6,Math.min(gy,lim));
        for(i=0;i<4;i++){
          var q=cards[i].getBoundingClientRect(),cx=row?(q.left+q.width/2-b.left)/w:[.14,.38,.62,.86][i];
          G[i][0]=cx;G[i][1]=(gy+[2,-3,4,-1][i])/rows;G[i][2]=.165;G[i][4]=1;
          gl[i]=[Math.max(2,Math.min(cols-GL[i][0].length-2,Math.round(cx*cols-GL[i][0].length/2))),Math.round(gy-GL[i].length/2)]; /* same row for all four */
        }
      }else if(app>=0){
        var s=slot.getBoundingClientRect(),sx=(s.left+s.width/2-b.left)/w,sy=(s.top+s.height/2-b.top)/cell,o=app>2?[0,1]:[(app+1)%3,(app+2)%3],tr=sx>.5?[.05,.3]:[.04,.96];
        if(app>2)G[2][4]=0;
        G[app]=[sx,(sy+3)/rows,w<640?.34:.27,COL[app],1.2];
        G[o[0]]=[tr[0],.02,.13,COL[o[0]],.16];G[o[1]]=[tr[1],0,.13,COL[o[1]],.13];
        gl[app]=[Math.max(2,Math.min(cols-19,Math.round(sx*cols-8.5))),Math.round(sy-5.5)];
      }
    };
    var draw=function(t){
      var a=img.data,s=t*.001,gs=[],g,q,y,X,i,o,r,gr,b,e,dx,dy,L,f,k,rr,col;
      for(g=0;g<4;g++){q=G[g];rr=q[2]*R*(1+.25*hv[g]);
        gs.push([(q[0]+Math.sin(s*.11+g*2.1)*.035)*cols,(q[1]+Math.cos(s*.09+g*1.3)*.05)*rows,2/(rr*rr),q[3],q[4]*(1+.7*hv[g])])}
      for(y=0;y<rows;y++){
        f=fade(y/rows);
        for(X=0;X<cols;X++){
          r=gr=b=0;
          for(g=0;g<4;g++){q=gs[g];dx=X-q[0];dy=y-q[1];e=Math.exp(-(dx*dx+dy*dy)*q[2])*q[4];r+=e*q[3][0];gr+=e*q[3][1];b+=e*q[3][2]}
          i=y*cols+X;o=i*4;L=Math.max(r,gr,b);
          k=L>1?Math.round(Math.min(1,L/255)*jit[i]*f*7)/7*255/L*.36:0;
          a[o]=18+r*k;a[o+1]=18+gr*k;a[o+2]=20+b*k;a[o+3]=255;
        }
      }
      for(g=0;g<4;g++){ /* app icons in lit cells */
        if(!gl[g])continue;
        col=G[g][3];var P=GL[g],ox=gl[g][0],oy=gl[g][1],lv=.8+.35*hv[g];
        for(y=0;y<P.length;y++)for(X=0;X<P[y].length;X++){
          var cx=ox+X,cy=oy+y;if(cx<0||cx>=cols||cy<0||cy>=rows)continue;i=cy*cols+cx;o=i*4;
          if(P[y][X]!='#')continue; /* leave unlit cells as the field draws them: no dark box */
          L=lv*(.75+.25*jit[i])*Math.max(.9,fade(cy/rows)); /* icons keep their brightness lower in the field */
          a[o]=Math.max(a[o],18+col[0]*L);a[o+1]=Math.max(a[o+1],18+col[1]*L);a[o+2]=Math.max(a[o+2],20+col[2]*L);
        }
      }
      if(px>-50){ /* cursor glow: cells near the pointer light in the nearest bloom's colour */
        var gw=R*.055,k2=1/(gw*gw),rad=gw*2.2,y0=Math.max(0,py-rad|0),y1=Math.min(rows,py+rad+1|0),x0=Math.max(0,px-rad|0),x1=Math.min(cols,px+rad+1|0);
        for(y=y0;y<y1;y++){f=.3+.7*Math.sqrt(fade(y/rows));
          for(X=x0;X<x1;X++){dx=X-px;dy=y-py;e=Math.exp(-(dx*dx+dy*dy)*k2);if(e<.03)continue;
            i=y*cols+X;o=i*4;e=Math.round(e*jit[i]*f*6)/6*.9;
            a[o]+=pc[0]*e;a[o+1]+=pc[1]*e;a[o+2]+=pc[2]*e}}
      }
      for(g=0;g<sp.length;g++){ /* sparse specks */
        q=sp[g];e=Math.sin(s*q[3]+q[2]);e=q[6]+(e>.9?(e-.9)*7:0);col=COL[q[5]];
        for(k=0;k<q[4]&&q[1]+k<rows;k++){
          o=((q[1]+k)*cols+q[0])*4;L=e*Math.sqrt(fade((q[1]+k)/rows));
          a[o]=Math.max(a[o],18+(col[0]*.6+90)*L);a[o+1]=Math.max(a[o+1],18+(col[1]*.6+90)*L);a[o+2]=Math.max(a[o+2],20+(col[2]*.6+90)*L);
        }
      }
      x.putImageData(img,0,0);
    };
    var step=fine.matches?40:66;
    var frame=function(t){
      raf=requestAnimationFrame(frame);
      if(t-last<step)return;
      var dt=last?Math.min(t-last,100):step,ez=1-Math.exp(-dt/130);last=t;
      for(var g=0;g<4;g++)hv[g]+=(ht[g]-hv[g])*ez;
      var pd=0;
      if(tx>-50){
        px=px<-50?tx:px+(tx-px)*ez;py=py<-50?ty:py+(ty-py)*ez;
        var wt=[0,0,0,0],sw=0,j; /* blend toward the nearest (and strongest) bloom's colour */
        for(g=0;g<4;g++){var gx=G[g][0]*cols;wt[g]=Math.exp(-Math.pow((px-gx)/(cols*.12),2))*G[g][4];sw+=wt[g]}
        for(j=0;j<3;j++){var tc=0;for(g=0;g<4;g++)tc+=G[g][3][j]*wt[g]/(sw||1);pc[j]+=(tc-pc[j])*ez;pd=Math.max(pd,Math.abs(tc-pc[j]))}
      }else px=py=-99;
      if(!RM.matches){draw(t);return}
      /* reduced motion: the field stays on its still frame; only the cursor glow moves, with the same easing,
         and the loop stops once the glow has caught up with the pointer (owner 2026-12-15) */
      draw(5200);
      if(px<-50||(Math.abs(tx-px)+Math.abs(ty-py)<.05&&pd<1)){cancelAnimationFrame(raf);raf=0}
    };
    var kick=function(){if(RM.matches&&seen&&!d.hidden&&!raf)raf=requestAnimationFrame(frame)};
    var sync=function(){
      var vis=seen&&!d.hidden;
      if(vis&&!RM.matches&&!raf)raf=requestAnimationFrame(frame);
      if(!vis&&raf){cancelAnimationFrame(raf);raf=0}
      if(RM.matches){hv=ht.slice();if(!raf)draw(5200)} /* a running glow loop (kick) ends by itself */
    };
    each('[data-led]',function(el){var i=+el.dataset.led;
      var on=function(){ht[i]=1;if(RM.matches)sync()},off=function(){ht[i]=0;if(RM.matches)sync()};
      el.addEventListener('pointerenter',on);el.addEventListener('pointerleave',off);
      el.addEventListener('focusin',on);el.addEventListener('focusout',off)});
    if(app>=0){var pick=G[app][3];pc=pick.slice()}
    size();draw(RM.matches?5200:performance.now());box.classList.add('live');sync();
    d.addEventListener('visibilitychange',sync);onRM(sync);
    if(IO)new IntersectionObserver(function(en){seen=en[0].isIntersecting;sync()}).observe(box);
    var re=function(){size();draw(last||5200)};
    addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(re,150)});
    addEventListener('load',re);
    if(fine.matches){
      addEventListener('pointermove',function(e){var b=box.getBoundingClientRect();tx=(e.clientX-b.left)/cell;ty=(e.clientY-b.top)/cell;kick()},{passive:true});
      de.addEventListener('pointerleave',function(){tx=ty=-99;kick()});
    }
  }

  /* ---------- spotlight + small tilt on [data-spot] (fine pointers only) ---------- */
  if(fine.matches)each('[data-spot]',function(el){
    var t=el.classList.contains('tilt')?el:el.querySelector('.tilt');
    var at=function(e){var q=el.getBoundingClientRect(),mx=e.clientX-q.left,my=e.clientY-q.top;
      el.style.setProperty('--mx',mx+'px');el.style.setProperty('--my',my+'px');
      if(t&&!RM.matches){t.style.setProperty('--tx',(mx/q.width*2-1).toFixed(3));t.style.setProperty('--ty',(my/q.height*2-1).toFixed(3))}};
    el.addEventListener('pointerenter',function(e){
      if(el.classList.contains('in')||!el.classList.contains('rv')){el.classList.add('nt');at(e);el.offsetWidth;el.classList.remove('nt')}else at(e);
      el.classList.add('lit')});
    el.addEventListener('pointermove',at,{passive:true});
    el.addEventListener('pointerleave',function(){el.classList.remove('lit');if(t){t.style.setProperty('--tx',0);t.style.setProperty('--ty',0)}});
  });

  /* ---------- app scenes: each step = [state classes, ms, cursor target, press] ---------- */
  var SEQ={
    sc:[['',1300,[214,172]],['',750,'.btn'],['tap',650,0,1],['tap open',1300,[206,160]],['open cn',1900],
        ['open cn',650,'.o1'],['open cn u-in',1300,0,1],['open cn u-in',650,'.o2'],['open cn u-cm',900,0,1],
        ['open cn u-cm hl-on',1900,'.r2>span'],['open cn u-cm hl-on',650,'.o3'],['open cn u-mm hl-on',1700,0,1],['cn u-mm hl-on',1000,[214,172]]],
    od:[['c0',1300,'.d0'],['c0',650,'.d1'],['c1',1500,0,1],['c1',650,'.d2'],['c2',1500,0,1],['c2',650,'.d3'],['c2 sot',1700,0,1],
        ['c2 pat',1100,[150,64]],['c2 pat',650,'.d4'],['c4 pat',1600,0,1],['c4 pat heart',2000],['c4 pat star',2000],['c4 pat',900],
        ['c4 pat',650,'.d0'],['c0',900,0,1]],
    wp:[['',1100,[214,160]],['s-ab',1700],['s-ab',650,'.ab .x'],['',800,0,1],['s-p1 dim',2300,'.k1 .cta'],['s-p1 dim',650,'.k1 .x'],['dim',550,0,1],['',500],
        ['s-p2 dim',800,'.k2 .inp'],['s-p2 dim ty',1500],['s-p2 dim ty',650,'.k2 .cta'],['s-p2 dim ty ok',1500,0,1],['s-p2 dim ty ok',650,'.k2 .x'],['dim ty ok',550,0,1],['',500],
        ['s-p3 dim',1000,'.k3 .cta'],['s-p3 dim code',1900,0,1],['s-p3 dim code',650,'.k3 .x'],['code',900,0,1]],
    /* Popups page only: the same loop plus a corner box (after the bar) and a popup group swiped on a phone (at the end) */
    wp2:[['',1100,[214,160]],['s-ab',1700],['s-ab',650,'.ab .x'],['',700,0,1],
        ['s-cb',1900,'.pcb .cta'],['s-cb',650,'.pcb .x'],['',700,0,1],
        ['s-p1 dim',2300,'.k1 .cta'],['s-p1 dim',650,'.k1 .x'],['dim',550,0,1],['',500],
        ['s-p2 dim',800,'.k2 .inp'],['s-p2 dim ty',1500],['s-p2 dim ty',650,'.k2 .cta'],['s-p2 dim ty ok',1500,0,1],['s-p2 dim ty ok',650,'.k2 .x'],['dim ty ok',550,0,1],['',500],
        ['s-p3 dim',1000,'.k3 .cta'],['s-p3 dim code',1900,0,1],['s-p3 dim code',650,'.k3 .x'],['code',800,0,1],['',500],
        ['s-gp dim',1600,[148,74]],['s-gp dim g2 sw',1400,[102,74]],['s-gp dim g2',650,[148,74]],['s-gp dim g3 sw',1600,[102,74]],
        ['s-gp dim g3',650,'.pgp .ca'],['dim g3',550,0,1],['',600]],
    /* Gift Cards: design, amount and message fill the card in, then the recipient's gift page. gc2 (its own page) adds the send date and Copy Code. */
    gc:[['g1',1200,[214,172]],['g1',650,'.gc-s2'],['g2',1200,0,1],['g2',650,'.gc-s0'],['g0',1200,0,1],['g0',650,'.gc-a2'],['g0 a50',900,0,1],
        ['g0 a50',650,'.gc-f1'],['g0 a50 ty',2100,0,1],['g0 a50 ty',650,'.gc-b'],['g0 a50 ty',300,0,1],['g0 a50 ty rc',3000,[222,168]]],
    gc2:[['g1',1200,[214,172]],['g1',650,'.gc-s2'],['g2',1200,0,1],['g2',650,'.gc-s0'],['g0',1200,0,1],['g0',650,'.gc-a2'],['g0 a50',900,0,1],
        ['g0 a50',650,'.gc-f1'],['g0 a50 ty',2100,0,1],['g0 a50 ty',650,'.gc-f2'],['g0 a50 ty cal',900,0,1],['g0 a50 ty cal',650,'.gc-dy'],['g0 a50 ty cal dt',700,0,1],['g0 a50 ty dt',900],
        ['g0 a50 ty dt',650,'.gc-b'],['g0 a50 ty dt',300,0,1],['g0 a50 ty dt rc',2400,[222,168]],['g0 a50 ty dt rc',650,'.gc-cp'],['g0 a50 ty dt rc cp',1900,0,1]],
    /* Size Charts page only: Find My Size. Type height and weight, pick Female, Show My Size,
       S/M/L cards with fit bars, row M marked Your Size, form folds into the one-line summary */
    fms:[['',1100,[234,204]],['',650,'.fm-fh .fm-in'],['fs-fh',200,0,1],['fs-fh fs-h',900],
        ['fs-h',650,'.fm-fw .fm-in'],['fs-h fs-fw',200,0,1],['fs-h fs-fw fs-w',800],
        ['fs-h fs-w',650,'.fm-o1'],['fs-h fs-w fs-x',750,0,1],['fs-h fs-w fs-x',650,'.fm-go'],['fs-h fs-w fs-x fs-go',300,0,1],
        ['fs-h fs-w fs-x fs-res',1500,[234,204]],['fs-h fs-w fs-x fs-res fs-hl',1600],['fs-h fs-w fs-x fs-res fs-hl fs-fold',3000],['fs-sb sb1',1500,[236,214]],['fs-sb sb4',500],['fs-sb sb0',500],['fs-sb sb2',500],['fs-sb sb5',500],['fs-sb sb3',500],['fs-sb sb6',500],['fs-sb sb10',500],['fs-sb sb7',500],['fs-sb sb8',500],['fs-sb sb9',500],['fs-sb sb11',500],['fs-sb sb1',1200]],
    /* Option Dots page only: tap Sand on the card, open the card into its product page (Sand still picked),
       then tap Sage, Rose and Navy there; each tap switches the photo. The page folds back into the card. */
    ods:[['oc0',1200,[214,176]],['oc0',650,'.ods-cd .ods-d1'],['oc1',1300,0,1],['oc1',650,'.ods-cd .ods-ph'],
        ['oc1 pg',1500,0,1],['oc1 pg',650,'.ods-pg .ods-d2'],['oc2 pg',1400,0,1],['oc2 pg',650,'.ods-pg .ods-d3'],
        ['oc3 pg',1500,0,1],['oc3 pg',650,'.ods-pg .ods-d0'],['oc0 pg',1100,0,1],['oc0 pg shp sh18',200,[226,200]],['oc0 pg shp sh23',200],['oc0 pg shp sh26',200],['oc0 pg shp sh37',200],['oc0 pg shp sh3',200],['oc0 pg shp sh55',200],['oc0 pg shp sh38',200],['oc0 pg shp sh39',200],['oc0 pg shp sh9',200],['oc0 pg shp sh30',200],['oc0 pg shp sh12',200],['oc0 pg shp sh11',200],['oc0 pg shp sh25',200],['oc0 pg shp sh51',200],['oc0 pg shp sh44',200],['oc0 pg shp sh4',200],['oc0 pg shp sh52',200],['oc0 pg shp sh28',200],['oc0 pg shp sh33',200],['oc0 pg shp sh56',200],['oc0 pg shp sh27',200],['oc0 pg shp sh31',200],['oc0 pg shp sh46',200],['oc0 pg shp sh0',200],['oc0 pg shp sh42',200],['oc0 pg shp sh8',200],['oc0 pg shp sh45',200],['oc0 pg shp sh43',200],['oc0 pg shp sh17',200],['oc0 pg shp sh10',200],['oc0 pg shp sh14',200],['oc0 pg shp sh2',200],['oc0 pg shp sh40',200],['oc0 pg shp sh53',200],['oc0 pg shp sh22',200],['oc0 pg shp sh1',200],['oc0 pg shp sh16',200],['oc0 pg shp sh49',200],['oc0 pg shp sh34',200],['oc0 pg shp sh19',200],['oc0 pg shp sh5',200],['oc0 pg shp sh57',200],['oc0 pg shp sh15',200],['oc0 pg shp sh47',200],['oc0 pg shp sh7',200],['oc0 pg shp sh48',200],['oc0 pg shp sh6',200],['oc0 pg shp sh13',200],['oc0 pg shp sh54',200],['oc0 pg shp sh20',200],['oc0 pg shp sh29',200],['oc0 pg shp sh21',200],['oc0 pg shp sh50',200],['oc0 pg shp sh32',200],['oc0 pg shp sh41',200],['oc0 pg shp sh36',200],['oc0 pg shp sh35',200],['oc0 pg shp sh24',200],['oc0 pg',700],['oc0',1000,[214,176]]]
  };
  var STILL={sc:'open cn u-cm hl-on',od:'c1 pat',wp:'s-p1 dim',wp2:'s-p1 dim',fms:'fs-h fs-w fs-x fs-res fs-hl fs-fold',ods:'oc1 pg',gc:'g0 a50 ty',gc2:'g0 a50 ty dt'};
  each('[data-scene]',function(v){
    var n=v.dataset.scene,S=SEQ[n],ui=v.querySelector('.ui'),i=0,tm=0,on=0,seen=0,pt=0;
    if(!S||!ui)return;
    var at=function(s){if(typeof s!='string')return s;var el=ui.querySelector(s),w=el.offsetWidth,hh=el.offsetHeight,X=0,Y=0;
      while(el&&el!==ui){X+=el.offsetLeft;Y+=el.offsetTop;el=el.offsetParent}return[Math.round(X+w/2),Math.round(Y+hh/2)]};
    var set=function(s){v.className='vis'+(s[0]?' '+s[0]:'');
      if(s[2]){var p=at(s[2]);v.style.setProperty('--px',p[0]+'px');v.style.setProperty('--py',p[1]+'px')}
      if(s[3]){v.classList.add('press');clearTimeout(pt);pt=setTimeout(function(){v.classList.remove('press')},450)}};
    var go=function(){set(S[i]);tm=setTimeout(go,S[i][1]);i=(i+1)%S.length};
    var sync=function(){var run=seen&&!d.hidden&&!RM.matches;
      if(run&&!on){on=1;go()}else if(!run&&on){on=0;clearTimeout(tm)}
      if(RM.matches)v.className='vis still '+STILL[n]};
    v.className='vis '+S[0][0];
    if(IO)new IntersectionObserver(function(en){seen=en[0].isIntersecting;sync()},{threshold:.2}).observe(v);else{seen=1}
    d.addEventListener('visibilitychange',sync);onRM(sync);sync();
  });

  /* ---------- home principles: LED shop sign + small loops only when on screen ---------- */
  var bd=d.querySelector('.board');
  if(bd){
    var F=['.##..###..####.#..#','#..#.#..#.#....##.#','#..#.###..###..#.##','#..#.#....#....#..#','.##..#....####.#..#'],hs='';
    var mix=function(t){var A=COL[0],B=COL[1],C=COL[2],u=t<.5?t*2:(t-.5)*2,p=t<.5?A:B,q=t<.5?B:C;
      return'rgb('+p.map(function(z,j){return Math.round(z+(q[j]-z)*u)}).join(',')+')'};
    F.forEach(function(row){for(var X=0;X<19;X++)hs+=row[X]=='#'?'<i class="on" style="--x:'+X+';--lc:'+mix(X/18)+'"></i>':'<i></i>'});
    bd.innerHTML=hs;
  }
  if(d.querySelector('.fx')){
    d.addEventListener('visibilitychange',function(){de.classList.toggle('hid',d.hidden)});
    if(IO){var fo=new IntersectionObserver(function(en){en.forEach(function(e){e.target.classList.toggle('run',e.isIntersecting)})});
      each('.fx',function(f){fo.observe(f)})}
    else each('.fx',function(f){f.classList.add('run')});
  }

  /* ---------- before/after slider [data-ba] (Size Charts page): 1:1 drag, touch waits for a sideways move so vertical scroll still works ---------- */
  each('[data-ba]',function(f){
    var r=f.querySelector('input'),on=0,x0=0,y0=0,tch=0;
    var set=function(p){p=Math.max(0,Math.min(100,p));f.style.setProperty('--p',p.toFixed(2));if(r)r.value=Math.round(p)};
    var to=function(e){var q=f.getBoundingClientRect();set((e.clientX-q.left)/q.width*100)};
    var end=function(){on=0;tch=0;f.classList.remove('drag')};
    f.addEventListener('pointerdown',function(e){if(e.button)return;x0=e.clientX;y0=e.clientY;
      if(e.pointerType==='touch'){tch=1;return}
      on=1;f.classList.add('drag');try{f.setPointerCapture(e.pointerId)}catch(_){}to(e);e.preventDefault()});
    f.addEventListener('pointermove',function(e){
      if(tch&&!on){var dx=Math.abs(e.clientX-x0),dy=Math.abs(e.clientY-y0);
        if(dx>8&&dx>dy){on=1;f.classList.add('drag');try{f.setPointerCapture(e.pointerId)}catch(_){}}else if(dy>8){tch=0}}
      if(on)to(e)},{passive:true});
    f.addEventListener('pointerup',function(e){if(tch&&!on&&Math.abs(e.clientX-x0)<8&&Math.abs(e.clientY-y0)<8)to(e);end()});
    f.addEventListener('pointercancel',end);
    if(r)r.addEventListener('input',function(){set(+r.value)});
  });

  /* ---------- staggered reveals, once ---------- */
  var rv=d.querySelectorAll('.rv');
  if(IO&&!RM.matches){var ro=new IntersectionObserver(function(en){en.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');ro.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});
    [].forEach.call(rv,function(e){ro.observe(e)})}
  else [].forEach.call(rv,function(e){e.classList.add('in')});
  onRM(function(){[].forEach.call(rv,function(e){e.classList.add('in')})});

  /* ---------- home: word highlight on the principles statement ---------- */
  var st=d.querySelector('.state');
  if(st){
    var W=[],nw=-1,tk=0;
    (function split(el){[].slice.call(el.childNodes).forEach(function(nd){
      if(nd.nodeType===3){var f=d.createDocumentFragment();nd.textContent.split(/(\s+)/).forEach(function(p){
        if(!p)return;if(/^\s+$/.test(p)){f.appendChild(d.createTextNode(p));return}var s=d.createElement('span');s.className='w';s.textContent=p;W.push(s);f.appendChild(s)});
        el.replaceChild(f,nd)}else split(nd)})})(st);
    var upd=function(){tk=0;var r=st.getBoundingClientRect(),vh=innerHeight,a=vh*.85,b=vh*.45,
        t=Math.min(1,Math.max(0,(a-r.top)/Math.max(1,a-b+r.height))),
        kk=RM.matches||innerHeight+scrollY>=de.scrollHeight-2?W.length:Math.round(t*W.length);
      if(kk===nw)return;nw=kk;W.forEach(function(w,i){w.classList.toggle('on',i<kk)})};
    addEventListener('scroll',function(){if(!tk)tk=requestAnimationFrame(upd)},{passive:true});
    addEventListener('resize',upd);onRM(upd);upd();
  }

  /* ---------- FAQ: answer fades and slides in on open, out before close ---------- */
  each('.faq details',function(dt){
    var sm=dt.querySelector('summary'),body=dt.querySelector('p'),an=null;
    if(!sm||!body||!body.animate)return;
    sm.addEventListener('click',function(e){
      if(RM.matches)return;
      e.preventDefault();
      if(an){an.cancel();an=null}
      if(!dt.open){
        dt.open=true;
        an=body.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:320,easing:'cubic-bezier(.22,1,.36,1)'});
        an.onfinish=function(){an=null};
      }else{
        an=body.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-4px)'}],{duration:160,easing:'ease-in',fill:'forwards'});
        an.onfinish=function(){dt.open=false;an.cancel();an=null};
      }
    });
  });
  /* ---------- irregular LED cells behind each app preview (.vis) ----------
     Replaces the even CSS grid: cells keep the bloom from the top centre, but their brightness
     varies cell by cell and the edges dissolve unevenly, like the field at the top of the page.
     The cursor lights nearby cells in the app's colour. One static draw, redrawn only on pointer moves. */
  (function(){
    var hh=function(i){i=Math.imul(i^(i>>>16),0x45d9f3b);i=Math.imul(i^(i>>>16),0x45d9f3b);return((i^(i>>>16))>>>0)/4294967296};
    var all=[];
    /* every screenshot card shares one 24:17 frame; images far from that ratio sit inside it (.fit) on LED cells */
    each('.shot',function(s){
      if(s.classList.contains('ba'))return;
      var im=s.querySelector('img'),w=im&&+im.getAttribute('width'),h=im&&+im.getAttribute('height');
      if(w&&h&&(w/h<1.3||w/h>1.75))s.classList.add('fit');
    });
    each('.vis,.phone-stage,.shot.fit,.ft,.plan',function(v,n){
      var host=v.closest('[data-led],[data-spot]')||v,
          av=(getComputedStyle(v).getPropertyValue('--a')||'').match(/\d+/g),
          a=av&&av.length>=3?av.map(Number):(COL[+(v.closest('[data-led]')||{dataset:{}}).dataset.led||0]||COL[0]),
          cv=d.createElement('canvas'),g=cv.getContext&&cv.getContext('2d');
      if(!g)return;
      cv.className='vled';cv.setAttribute('aria-hidden','true');v.insertBefore(cv,v.firstChild);v.classList.add('has-vled');
      var cs=getComputedStyle(v),vk=parseFloat(cs.getPropertyValue('--vk'))||1,vh=parseFloat(cs.getPropertyValue('--vh'))||1,vr=parseFloat(cs.getPropertyValue('--vr'))||0,W=0,H=0,c=7,cols=0,rows=0,base=null,mx=0,my=0,on=false,q=0,seed=(n+1)*7919;
      var build=function(){
        var r=v.getBoundingClientRect();if(!r.width||!r.height)return;
        W=r.width;H=r.height;c=parseFloat(getComputedStyle(v).getPropertyValue('--c'))||7;
        var dpr=Math.min(2,window.devicePixelRatio||1);
        cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.width=W+'px';cv.style.height=H+'px';g.setTransform(dpr,0,0,dpr,0,0);
        cols=Math.ceil(W/c);rows=Math.ceil(H/c);base=new Float32Array(cols*rows);
        var vn=function(px,py){var x0=Math.floor(px),y0=Math.floor(py),fx=px-x0,fy=py-y0,
              l=function(a,b){return hh(seed*3+(a+97)*7919+(b+31)*104729)};
            fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
            return (l(x0,y0)*(1-fx)+l(x0+1,y0)*fx)*(1-fy)+(l(x0,y0+1)*(1-fx)+l(x0+1,y0+1)*fx)*fy};
        for(var y=0;y<rows;y++)for(var x=0;x<cols;x++){
          var i=y*cols+x,nx=(x+.5)/cols,ny=(y+.5)/rows,k=seed+i*31,
              blob=Math.exp(-(Math.pow((nx-.5)/.32,2)+Math.pow((ny-.4)/.5,2))),
              lf=vn(x/5.5,y/5.5),
              shape=blob*(.35+1.1*lf),
              edge=Math.max(0,Math.min(1,Math.min(nx,1-nx,ny,1-ny)/.16+(hh(k+3)-.5)*.8)),
              jit=.2+.8*Math.pow(hh(k+11),.9),
              val=shape*edge*jit;
          if(edge>.4&&hh(k+17)<.012)val=Math.max(val,.3+.35*hh(k+23)); /* sparse bright specks */
          if(val<.07)val=(shape*edge>.1&&hh(k+29)<.6)?-1:0; /* faint unlit cell inside the blob, nothing outside it */
          base[i]=val>0?Math.round(val*7)/7:val;
        }
        draw();
      };
      var draw=function(){
        q=0;if(!base)return;g.clearRect(0,0,W,H);
        var s=c-2,rad=vr?vr:Math.max(W,H)*.16,k2=1/(2*rad*rad);
        for(var y=0;y<rows;y++)for(var x=0;x<cols;x++){
          var i=y*cols+x,b=base[i];
          var lb=0;if(on){var dx=x*c+c/2-mx,dy=y*c+c/2-my,e=Math.exp(-(dx*dx+dy*dy)*k2);if(e>.04){var j=hh(seed+i*31+41);j=j<.22?.12:.3+.7*j;lb=Math.round(e*j*6)/6*.9}}
          if(lb>0){g.fillStyle='rgba('+a[0]+','+a[1]+','+a[2]+','+Math.min(.9,Math.max(b>0?(.06+b*.8)*vk:0,(.05+lb*.85)*vh))+')';g.fillRect(x*c+2,y*c+2,s,s);continue}
          if(b===-1){if(vk<.25)continue;g.fillStyle='rgba(255,255,255,.028)';g.fillRect(x*c+2,y*c+2,s,s);continue}
          if(b<.03)continue;
          g.fillStyle='rgba('+a[0]+','+a[1]+','+a[2]+','+Math.min(.9,.06+b*.8)*vk+')';
          g.fillRect(x*c+2,y*c+2,s,s);
        }
      };
      var ask=function(){if(!q)q=requestAnimationFrame(draw)};
      if(fine.matches&&host){
        host.addEventListener('pointermove',function(e){var r=v.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;on=true;ask()},{passive:true});
        host.addEventListener('pointerleave',function(){on=false;ask()});
      }
      all.push(build);build();
    });
    var t=0;addEventListener('resize',function(){clearTimeout(t);t=setTimeout(function(){all.forEach(function(f){f()})},150)});
    if(d.fonts&&d.fonts.ready)d.fonts.ready.then(function(){all.forEach(function(f){f()})});
  })();
})();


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

/* Silent product loops [data-loop]: loaded when near, played only on screen; reduced motion keeps the still until Play is pressed. */
(function(){
  var d=document,RM=matchMedia('(prefers-reduced-motion: reduce)'),IO='IntersectionObserver'in window;
  [].forEach.call(d.querySelectorAll('video[data-loop]'),function(v){
    var b=d.createElement('button'),seen=!IO,choice=null;
    b.type='button';b.className='loop-btn';
    b.innerHTML='<svg class="p0" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 1.500h3v11h-3zM8.500 1.500h3v11h-3z"/></svg><svg class="p1" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.200v11.600L12.500 7z"/></svg>';
    var wants=function(){return choice===null?!RM.matches:choice},
      sync=function(){
        if(RM.matches&&choice===null&&v.dataset.still)v.poster=v.dataset.still;
        b.setAttribute('aria-pressed',String(!wants()));b.setAttribute('aria-label',(wants()?'Pause':'Play')+' the animation');
        if(wants()&&seen&&!d.hidden){v.muted=true;var p=v.play();if(p)p.catch(function(){})}else v.pause()};
    b.addEventListener('click',function(){choice=!wants();sync()});
    v.after(b);
    if(IO)new IntersectionObserver(function(en){seen=en[0].isIntersecting;sync()},{threshold:.3}).observe(v);
    d.addEventListener('visibilitychange',sync);if(RM.addEventListener)RM.addEventListener('change',sync);sync();
  });
})();
