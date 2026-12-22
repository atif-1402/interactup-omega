/* Cue card, curveball drama, WhatsApp builders, goal filter */
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Curveball */
  var box=$('.booth-console'),had=false;
  new MutationObserver(function(){
    var has=box.classList.contains('has-curveball');
    if(has&&!had){
      if(window.boothMic&&boothMic.spike)boothMic.spike();
      if(navigator.vibrate)navigator.vibrate([80,50,140]);
      var s=document.createElement('div');s.className='twist';s.textContent='Curveball!';s.setAttribute('aria-hidden','true');box.appendChild(s);setTimeout(function(){s.remove()},1300);
      if(!calm&&box.animate){var f=[];for(var i=0;i<12;i++){var a=14*(1-i/12)*(i%2?1:-1);f.push({transform:'translate('+a+'px,'+(-a/2)+'px) rotate('+a/12+'deg)'})}f.push({transform:'none'});box.animate(f,{duration:600})}
    }
    had=has;
  }).observe(box,{attributes:true,attributeFilter:['class']});

  /* Cue card */
  var card=$('#cue'),status=$('#booth-status');
  new MutationObserver(function(){card.hidden=status.textContent!=="Time's up"}).observe(status,{childList:true});
  function wrapLines(g,text,maxW){
    var lines=[],line='';
    String(text).split(/\s+/).forEach(function(w){
      if(!w)return;
      var test=line?line+' '+w:w;
      if(line&&g.measureText(test).width>maxW){lines.push(line);line=w}else line=test;
    });
    lines.push(line);
    return lines;
  }
  /* Shrinks the text until it fits, then clips whole lines with an ellipsis. Returns the next free baseline. */
  function fitText(g,text,x,y,maxW,maxY,size,minSize,lhRatio){
    var lines,lh;
    for(;;){
      g.font='800 '+size+'px Jakarta, sans-serif';
      lines=wrapLines(g,text,maxW);lh=Math.round(size*lhRatio);
      if(y+(lines.length-1)*lh<=maxY||size<=minSize)break;
      size-=2;
    }
    var maxLines=Math.max(1,Math.floor((maxY-y)/lh)+1);
    if(lines.length>maxLines){
      lines=lines.slice(0,maxLines);
      var last=lines[maxLines-1];
      while(last.length&&g.measureText(last+'…').width>maxW)last=last.slice(0,-1);
      lines[maxLines-1]=last.replace(/\s+$/,'')+'…';
    }
    lines.forEach(function(l,i){g.fillText(l,x,y+i*lh)});
    return y+lines.length*lh;
  }
  function makeCard(){
    var c=document.createElement('canvas'),g=c.getContext('2d');c.width=1080;c.height=1350;
    var cs=getComputedStyle(document.documentElement),tok=function(n,fb){return (cs.getPropertyValue(n)||'').trim()||fb};
    var bg=tok('--bg','#0F0E13'),ink=tok('--ink','#F3F1F8'),muted=tok('--muted','#B3ADC2'),ac=tok('--accent','#A78BFA');
    var tint=function(a){var h=ac.replace('#','');if(h.length===3)h=h.replace(/./g,function(x){return x+x});
      return 'rgba('+parseInt(h.slice(0,2),16)+','+parseInt(h.slice(2,4),16)+','+parseInt(h.slice(4,6),16)+','+a+')'};
    g.fillStyle=bg;g.fillRect(0,0,1080,1350);
    g.fillStyle=ac;g.fillRect(0,0,1080,24);g.font='800 48px Jakarta, sans-serif';g.fillText('InteractUp',90,130);
    g.fillStyle=muted;g.font='600 34px Jakarta, sans-serif';g.fillText('My 30-second topic',90,250);
    g.fillStyle=ink;var y=fitText(g,$('#topic-text').textContent,90,340,900,720,70,36,1.23)+46;
    g.fillStyle=ac;g.font='600 34px Jakarta, sans-serif';g.fillText('Then came the curveball',90,y);
    g.fillStyle=ac;fitText(g,$('#curveball-text').textContent,90,y+54,900,1015,54,26,1.3);
    for(var i=0;i<45;i++){var h=20+Math.abs(Math.sin(i*.7)*Math.cos(i*.23))*130;g.fillStyle=i%2?ac:tint(.45);g.fillRect(90+i*20,1120-h/2,10,h)}
    g.fillStyle=ink;g.font='800 40px Jakarta, sans-serif';g.fillText('Your turn. Can you do 30 seconds?',90,1270);
    var full=location.href.split(/[?#]/)[0].replace(/\/index\.html?$/,'/'),url=full;
    g.fillStyle=muted;g.font='600 28px Jakarta, sans-serif';
    while(url.length&&g.measureText(url).width>900)url=url.slice(0,-1);
    if(url!==full)url=url.replace(/\s+$/,'')+'…';
    g.fillText(url,90,1314);
    return new Promise(function(r){c.toBlob(r,'image/png')});
  }
  var ready=document.fonts?document.fonts.load('800 40px Jakarta'):Promise.resolve();
  function save(blob){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='interactup-cue-card.png';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},2000)}
  $('#cue-save').onclick=function(){ready.then(makeCard).then(save)};
  var share=$('#cue-share');
  if(navigator.canShare&&navigator.canShare({files:[new File([''],'a.png',{type:'image/png'})]})){
    share.hidden=false;
    share.onclick=function(){ready.then(makeCard).then(function(b){return navigator.share({files:[new File([b],'interactup-cue-card.png',{type:'image/png'})],text:'I just took the InteractUp 30-second challenge.'})}).catch(function(){})};
  }
  var del=$('#take-delete');
  del.onclick=function(){var p=$('#booth-audio');p.pause();p.removeAttribute('src');p.load();$('#booth-replay').hidden=true};

  /* WhatsApp builders */
  $$('.builder').forEach(function(f){
    var link=$('.send',f),out=$('.preview',f),err=$('.err',f),college=f.id==='pitch';
    function v(n){var e=f.elements[n];return e?e.value.trim():''}
    function picks(){return $$('input[type=checkbox]:checked',f).map(function(i){return i.value})}
    function update(){
      var p=picks(),m='Hi InteractUp! I’m '+(v('name')||'[your name]')+(college?', '+(v('role')||'a student')+' at '+(v('org')||'[your college]'):' from '+(v('org')||'[your company]'))+(v('city')?' in '+v('city'):'')+'.';
      m+=college?' We’d like to start a College Chapter'+(v('size')?' (about '+v('size')+' interested students)':'')+'.':' We’d like to collaborate.';
      if(p.length)m+='\n\nInterested in: '+p.join(', ')+'.';
      if(v('note'))m+='\n\n'+v('note');
      out.textContent=m;link.href='https://wa.me/918383848516?text='+encodeURIComponent(m);
    }
    f.addEventListener('input',function(){err.textContent='';update()});
    f.addEventListener('submit',function(e){e.preventDefault()});
    link.addEventListener('click',function(e){
      var miss=!v('name')||!v('org')?'Add your name and '+(college?'college':'company')+' first.':!picks().length?'Pick at least one option first.':'';
      if(miss){e.preventDefault();err.textContent=miss}
    });
    update();
  });

  /* Goal filter */
  var goals={'Fluency and weekend sessions':'speak','Connect Circle':'friends speak','Theatre Group':'speak friends','InspireTalk':'career lead','InteractUp International':'speak lead friends','Core Student Community':'speak career','InteractUp Professionals':'career','Valuations, AI and Strategy':'startup career','Live Projects':'career','LinkedIn Personal Branding':'career','Blueprint Syndicate':'startup','Start-Up Group':'startup','InteractUp Social':'lead friends'};
  var all=$$('.feature article,.index li'),res=$('#matches'),count=$('#match-count');
  $$('.goal').forEach(function(b){b.onclick=function(){
    $$('.goal').forEach(function(x){x.setAttribute('aria-pressed',String(x===b))});
    res.textContent='';var n=0;
    all.forEach(function(el){var t=$('h3',el).textContent;if((goals[t]||'').indexOf(b.dataset.goal)<0)return;
      var a=document.createElement('article'),i=$('img',el);a.style.animationDelay=(n++*70)+'ms';
      var img=new Image();img.src=i.getAttribute('src').replace(/(-s)?\.webp/,'-s.webp');img.alt='';
      var d=document.createElement('div'),h=document.createElement('h3'),p=document.createElement('p');h.textContent=t;p.textContent=$('p',el).textContent;d.append(h,p);a.append(img,d);res.appendChild(a)});
    count.textContent=n+' initiatives match this goal';
  }});
})();
