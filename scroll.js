(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!('IntersectionObserver' in window))return;
  var root=document.documentElement;root.classList.add('anim');
  var bar=document.body.appendChild(document.createElement('div'));bar.className='progress';
  var els=document.querySelectorAll('[data-scroll]'),queued=false;
  var photos=document.querySelectorAll('.scene-figure img,.index img,.zoom img,.campus .bg,.cta .bg');
  function parallax(vh){
    function pos(r){return Math.max(-1,Math.min(1,(r.top+r.height/2-vh/2)/((vh+r.height)/2)))}
    photos.forEach(function(el){var box=el.parentElement.getBoundingClientRect();if(!box.width||box.bottom<0||box.top>vh)return;
      var y=Math.max(-1,Math.min(1,(box.top+box.height/2-vh/2)/((vh+box.height)/2)));
      var room=el.classList.contains('bg')?.32:.085;
      el.style.translate='0 '+(-y*box.height*room).toFixed(1)+'px';
    });
  }
  function clamp(n){return Math.min(1,Math.max(0,n))}
  function update(){
    queued=false;var vh=innerHeight;
    bar.style.transform='scaleX('+clamp(scrollY/(root.scrollHeight-vh))+')';
    parallax(vh);
    els.forEach(function(el){
      var r=el.getBoundingClientRect();
      var p=el.classList.contains('marquee')?clamp((vh-r.top)/(vh+r.height)):clamp(-r.top/Math.max(1,r.height-vh));
      el.style.setProperty('--p',p.toFixed(4));
      if(el.classList.contains('hero'))el.style.setProperty('--z',clamp(p*1.5).toFixed(4));
    });
  }
  function queue(){if(!queued){queued=true;requestAnimationFrame(update)}}
  addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);update();
  document.querySelector('.feature').addEventListener('scroll',queue,{passive:true});
  document.addEventListener('click',queue);
  var grid=document.querySelector('.index'),tiles=grid.querySelectorAll('li');
  tiles.forEach(function(el,i){el.classList.add('rv');el.style.transitionDelay=(i%4)*100+'ms'});
  new IntersectionObserver(function(list,o){if(!list[0].isIntersecting)return;o.disconnect();tiles.forEach(function(el){el.classList.add('in')})},{threshold:.05}).observe(grid);
  if(matchMedia('(hover:hover)').matches)document.querySelectorAll('.index li,.feature article').forEach(function(el){
    el.addEventListener('pointermove',function(e){var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      el.style.setProperty('--axis',(-y).toFixed(2)+' '+x.toFixed(2)+' 0');el.style.setProperty('--tilt',(Math.hypot(x,y)*12).toFixed(1)+'deg')});
    el.addEventListener('pointerleave',function(){el.style.setProperty('--tilt','0deg')})});
  var io=new IntersectionObserver(function(list){list.forEach(function(e){
    if(!e.isIntersecting)return;io.unobserve(e.target);e.target.classList.add('in');
    var b=e.target.querySelector('b'),m=b&&b.textContent.match(/^([\d,]+)(\+?)$/);
    if(!m)return;var end=+m[1].replace(/,/g,''),t0;
    requestAnimationFrame(function step(t){t0=t0||t;var k=clamp((t-t0)/1200);
      b.textContent=Math.round(end*(1-Math.pow(1-k,3))).toLocaleString('en-US')+m[2];if(k<1)requestAnimationFrame(step)});
  })},{threshold:.15});
  document.querySelectorAll('.section-head,.stats li,.choice,.campus li,.faq details,.booth-console').forEach(function(el,i){
    el.classList.add('rv');el.style.transitionDelay=(i%4)*80+'ms';io.observe(el)});
})();
/* Pointer extras: mouse only, so phones pay nothing */
(function(){
  if(!matchMedia('(hover:hover) and (pointer:fine)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  document.querySelectorAll('.feature article,.index li').forEach(function(el){
    el.classList.add('tilt');
    el.addEventListener('pointermove',function(e){
      var r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      el.style.rotate=(-y).toFixed(2)+' '+x.toFixed(2)+' 0 '+(Math.hypot(x,y)*9).toFixed(1)+'deg';
    });
    el.addEventListener('pointerleave',function(){el.style.rotate=''});
  });
})();
/* Close the mobile menu after a choice; warm up the hidden picker photos */
(function(){
  var menu=document.querySelector('.menu');
  if(menu)document.addEventListener('click',function(e){if(!menu.contains(e.target)||e.target.closest('a'))menu.open=false});
  addEventListener('load',function(){document.querySelectorAll('.scene-panel[hidden] img').forEach(function(i){i.loading='eager'})});
})();

/* Load photos shortly before they are needed, including hidden tabs and the sideways rail */
(function(){
  function load(el){el.querySelectorAll('img[loading="lazy"]').forEach(function(i){i.loading='eager'})}
  if(!('IntersectionObserver' in window))return load(document);
  var io=new IntersectionObserver(function(list){list.forEach(function(e){if(e.isIntersecting){load(e.target);io.unobserve(e.target)}})},{rootMargin:'100% 0px'});
  document.querySelectorAll('main > section').forEach(function(s){io.observe(s)});
})();
/* Close the phone menu after choosing, tapping outside or pressing Escape */
(function(){
  var menu=document.querySelector('.menu');if(!menu)return;
  document.addEventListener('click',function(e){if(menu.open&&(!menu.contains(e.target)||e.target.closest('a')))menu.open=false});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')menu.open=false});
})();
document.querySelector('.index')&&document.querySelector('.index').addEventListener('scroll',function(){this.querySelectorAll('li.rv:not(.in)').forEach(function(l){var r=l.getBoundingClientRect();if(r.left<innerWidth)l.classList.add('in')})},{passive:true});
/* Theme change: a circle grows from the button with a loader, the theme swaps underneath, then it fades */
(function(){
  var btn=document.getElementById('theme-toggle'),pass=false,busy=false;
  if(!btn||!btn.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  btn.addEventListener('click',function(e){
    if(pass){pass=false;return}
    e.stopImmediatePropagation();if(busy)return;busy=true;
    var toLight=document.documentElement.getAttribute('data-theme')==='dark',r=btn.getBoundingClientRect(),
        at=' at '+(r.left+r.width/2)+'px '+(r.top+r.height/2)+'px)',o=document.createElement('div');
    o.className='theme-loader';o.setAttribute('aria-hidden','true');o.style.background=toLight?'#F6F5FA':'#0F0E13';
    o.innerHTML='<span><i></i><i></i><i></i><i></i><i></i></span>';document.body.appendChild(o);
    o.animate([{clipPath:'circle(0'+at},{clipPath:'circle(150%'+at}],{duration:450,easing:'ease-in',fill:'forwards'});
    setTimeout(function(){pass=true;btn.click()},480);
    setTimeout(function(){o.animate([{opacity:1},{opacity:0}],{duration:350,fill:'forwards'});setTimeout(function(){o.remove();busy=false},360)},900);
  },true);
})();
