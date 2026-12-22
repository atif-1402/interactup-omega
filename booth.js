/* Booth microphone, voice visualiser and replay. Audio never leaves the browser. */
(function(){
  var box=document.querySelector('.booth-console'),cv=document.getElementById('booth-canvas');
  if(!box||!cv)return;
  var g=cv.getContext('2d'),replay=document.getElementById('booth-replay'),player=document.getElementById('booth-audio'),
      result=document.getElementById('booth-result'),hint=box.querySelector('.booth-hint'),clock=document.getElementById('booth-clock');
  var AC=window.AudioContext||window.webkitAudioContext,ctx,analyser,stream,rec,freq,raf,url,live=false,level=0,frames=0,voiced=0,sparks=[],rings=[],last=0,N=96;
  function accent(){
    return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#5B35D5';
  }
  function tint(c,a){
    if(c.charAt(0)!=='#')return c;
    var h=c.slice(1);if(h.length===3)h=h.replace(/./g,function(x){return x+x});
    return 'rgba('+parseInt(h.slice(0,2),16)+','+parseInt(h.slice(2,4),16)+','+parseInt(h.slice(4,6),16)+','+a+')';
  }

  function release(){
    if(stream)stream.getTracks().forEach(function(t){t.stop()});
    if(ctx)ctx.close();
    stream=ctx=analyser=null;
  }
  window.boothMic={spike:function(){level=1.4;for(var i=0;i<5;i++)rings.push(20+i*22);for(i=0;i<60;i++){var a=i/60*6.283;sparks.push({x:cv.clientWidth/2,y:cv.clientHeight/2,vx:Math.cos(a)*(3+i%4),vy:Math.sin(a)*(3+i%3),life:1})}},prepare:function(){
    replay.hidden=true;player.pause();release();
    if(!AC||!navigator.mediaDevices){hint.textContent='This browser can’t use the mic here. The timer still works.';return Promise.resolve()}
    ctx=new AC();ctx.resume(); /* made during the tap so iPhones allow it */
    document.getElementById('booth-status').textContent='Allow your mic';
    return navigator.mediaDevices.getUserMedia({audio:true}).then(function(s){
      stream=s;analyser=ctx.createAnalyser();analyser.fftSize=512;analyser.smoothingTimeConstant=.7;
      ctx.createMediaStreamSource(s).connect(analyser);freq=new Uint8Array(analyser.frequencyBinCount);
      hint.textContent='Mic on. Your audio stays on this device.';
    }).catch(function(){release();hint.textContent='Mic is off or blocked, so only the timer is running. Allow the mic to see your voice.'});
  }};

  function draw(t){
    t=t||0;
    var d=Math.min(2,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;
    if(!w)return;
    if(cv.width!==Math.round(w*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
    var cx=w/2,cy=h/2,i,sum=0,ac=accent();
    if(analyser){analyser.getByteFrequencyData(freq);for(i=2;i<60;i++)sum+=freq[i];sum/=58*255;frames++;if(sum>.12)voiced++}
    level+=(Math.min(1,sum*1.8)-level)*.25;
    var R=h*(.17+level*.1);
    if(level>.22&&t-last>240){rings.push(R);last=t;for(i=0;i<6;i++){var a=Math.random()*6.28;sparks.push({x:cx+Math.cos(a)*R,y:cy+Math.sin(a)*R,vx:Math.cos(a)*(1+level*4),vy:Math.sin(a)*(1+level*2),life:1})}}
    rings=rings.filter(function(r){return r<w/2});
    g.lineWidth=2;
    rings.forEach(function(r,k){rings[k]=r+2.5;g.strokeStyle=tint(ac,Math.max(0,.45-r/w));g.beginPath();g.arc(cx,cy,r,0,6.29);g.stroke()});
    sparks=sparks.filter(function(s){s.x+=s.vx;s.y+=s.vy;s.life-=.02;g.fillStyle=tint(ac,Math.max(0,s.life));g.fillRect(s.x,s.y,3,3);return s.life>0});
    g.lineCap='round';g.lineWidth=2.5;
    for(i=0;i<N;i++){
      var m=i<N/2?i:N-1-i,v=Math.max(analyser?freq[2+m]/255:0,(.22+level*.75)*(.55+.45*Math.sin(t/(live?110:350)+i*(live?.55:.25)))),
          an=i/N*6.283-1.571,r1=R+7,r2=r1+3+v*(h/2-r1-4);
      g.strokeStyle=ac;g.globalAlpha=.35+v*.65;
      g.beginPath();g.moveTo(cx+Math.cos(an)*r1,cy+Math.sin(an)*r1);g.lineTo(cx+Math.cos(an)*r2,cy+Math.sin(an)*r2);g.stroke();
    }
    g.globalAlpha=1;
    var orb=g.createRadialGradient(cx-R*.3,cy-R*.3,2,cx,cy,R);
    orb.addColorStop(0,tint(ac,1));orb.addColorStop(.5,tint(ac,.7));orb.addColorStop(1,tint(ac,.35));
    g.fillStyle=orb;g.beginPath();g.arc(cx,cy,R,0,6.29);g.fill();
    if(live)raf=requestAnimationFrame(draw);
  }
  function begin(){
    live=true;frames=voiced=0;
    if(stream&&window.MediaRecorder){
      var parts=[];rec=new MediaRecorder(stream);
      rec.ondataavailable=function(e){parts.push(e.data)};
      rec.onstop=function(){
        if(!this.keep)return;
        if(url)URL.revokeObjectURL(url);
        url=URL.createObjectURL(new Blob(parts,{type:this.mimeType}));player.src=url;
        var pct=frames?Math.round(voiced/frames*100):0;
        result.textContent=pct<5?'We barely heard you. Check your mic and go again.':'You were speaking about '+pct+'% of the time. Listen back:';
        replay.hidden=false;
      };
      rec.start();
    }
    raf=requestAnimationFrame(draw);
  }
  function end(){
    live=false;cancelAnimationFrame(raf);
    if(rec&&rec.state!=='inactive'){rec.keep=clock.textContent==='0:00';rec.stop()}
    rec=null;release();level=0;sparks=[];rings=[];draw();
  }
  new MutationObserver(function(){
    var on=box.classList.contains('is-live');
    if(on&&!live)begin();else if(!on&&live)end();
  }).observe(box,{attributes:true,attributeFilter:['class']});
  document.getElementById('booth-new').addEventListener('click',function(){replay.hidden=true;player.pause()});
  addEventListener('resize',function(){if(!live)draw()});
  addEventListener('pagehide',release);
  draw();
})();
