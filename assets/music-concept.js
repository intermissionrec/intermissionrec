(()=>{
const scope=window.IMTransition?.scope||{
 on:(target,type,fn,opts)=>target.addEventListener(type,fn,opts),
 timeout:window.setTimeout.bind(window),clearTimeout:window.clearTimeout.bind(window),
 frame:window.requestAnimationFrame.bind(window),guard:fn=>fn
};
const setTimeout=scope.timeout,clearTimeout=scope.clearTimeout,requestAnimationFrame=scope.frame;
(()=>{
const viewport=document.getElementById('music-viewport'),dialog=document.getElementById('detail'),content=document.getElementById('detail-content'),backdrop=dialog.querySelector('.detail-backdrop'),footer=document.querySelector('.closing-footer'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const phoneLayout=matchMedia('(max-width:919.98px)');
let chapter=0,locked=false,lastFocus=null,closeTimer,lastWheel=-Infinity;
const sections=[];
const scrollIndicator=document.createElement('div');scrollIndicator.className='im-scroll-indicator';scrollIndicator.setAttribute('aria-hidden','true');scrollIndicator.append(document.createElement('span'));viewport.append(scrollIndicator);
function updateIndicator(index,count){scrollIndicator.hidden=count<2;scrollIndicator.style.setProperty('--scroll-count',count);scrollIndicator.style.setProperty('--scroll-index',index)}

function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n}
function image(src,alt,cls){const n=el('img',cls);n.src=src;n.alt=alt;n.draggable=false;return n}
function button(cls,text,fn){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b}
function releaseCard(r,tile=false){const b=button(tile?'music-tile':'library-record','',()=>openRelease(r,b));b.setAttribute('aria-label',r.title+' — '+r.artist);b.append(image(r.cover,r.title));if(tile)b.append(el('span','tile-label',r.title));else b.append(el('strong','',r.title),el('span','',r.artist));return b}
function scene(cls){const n=el('article','scene music-chapter '+cls);n.dataset.scene=sections.length;sections.push(n);viewport.append(n);return n}
const latest=(typeof latestReleases!=='undefined'?latestReleases:releases).filter(r=>!r.notReleased).slice(0,10),first=scene('latest-shelf'),shelf=el('div','release-gallery-layout'),rail=el('div','release-gallery-grid');
const layers=latest.map((r,i)=>{const layer=el('div','shelf-background'+(i===0?' current':''));layer.style.backgroundImage='url("'+r.cover+'")';first.append(layer);return layer});
function highlight(i){layers.forEach((layer,j)=>layer.classList.toggle('current',i===j))}
latest.forEach((r,i)=>{const card=releaseCard(r,true),label=card.querySelector('.tile-label');label.replaceChildren(el('strong','',r.title),el('span','',r.artist));card.addEventListener('mouseenter',()=>highlight(i));card.addEventListener('focus',()=>highlight(i));rail.append(card)});
shelf.append(el('h1','chapter-heading','Последни издания'),rail);first.append(shelf);
artists.forEach((artist,i)=>{
 const records=releases.filter(r=>r.mainArtist===artist.name&&!r.notReleased),n=scene('artist-catalogue'+(i===1?' mirrored':'')),portrait=el('div','catalogue-portrait'),info=el('div','artist-catalogue-content');
 portrait.style.backgroundImage='url("'+artist.portrait+'")';const mobile=matchMedia('(max-width:919px)').matches;
 portrait.style.backgroundPosition=mobile&&artist.photoXM!=null?artist.photoXM+'% '+artist.photoYM+'%':artist.position||'50% 50%';portrait.style.setProperty('--artist-zoom',(Number(mobile?artist.photoZoomM:artist.photoZoom)||100)/100);
 const logoWrap=el('div','catalogue-logo-slot');const mark=artist.logo?image(artist.logo,artist.name,'catalogue-logo'):el('span','catalogue-logo wordmark-fallback',artist.name);const w=mobile?artist.logoMaxWidthM:artist.logoMaxWidth,h=mobile?artist.logoMaxHeightM:artist.logoMaxHeight;if(+w>0)mark.style.width=w+'px';if(+h>0)mark.style.maxHeight=h+'px';logoWrap.append(mark);info.append(logoWrap);
 const g=el('div','catalogue-grid');records.forEach(r=>g.append(releaseCard(r)));info.append(g);n.append(portrait,info);
});
function render(){updateIndicator(chapter,sections.length);sections.forEach((n,i)=>{n.classList.toggle('active',i===chapter);n.inert=i!==chapter||locked});footer.classList.toggle('is-current',chapter===sections.length-1&&!locked);footer.inert=chapter!==sections.length-1||locked}
function blocked(){return dialog.open||document.body.classList.contains('nav-open')||document.body.classList.contains('newsletter-open')||document.documentElement.classList.contains('intro-playing')}
function go(i){if(blocked()||locked||i<0||i>=sections.length||i===chapter)return;const old=chapter;locked=true;chapter=i;viewport.dataset.vertical=i>old?'down':'up';viewport.classList.add('chapter-moving');sections[old].classList.add('chapter-exit');sections[i].classList.add('chapter-enter');if(phoneLayout.matches)sections[i].scrollTop=i>old?0:sections[i].scrollHeight;render();setTimeout(()=>{viewport.classList.remove('chapter-moving');sections.forEach(s=>s.classList.remove('chapter-enter','chapter-exit'));locked=false;render()},reduce.matches?0:850)}
function canScroll(n,dir){return n&&n.scrollHeight>n.clientHeight+2&&(dir>0?n.scrollTop+n.clientHeight<n.scrollHeight-2:n.scrollTop>2)}
scope.on(window,'wheel',e=>{if(e.ctrlKey||blocked()||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return;const dir=Math.sign(e.deltaY),g=e.target.closest?.('.catalogue-grid'),n=phoneLayout.matches?sections[chapter]:null;const now=performance.now(),fresh=now-lastWheel>95;lastWheel=now;if(!locked&&(canScroll(g,dir)||canScroll(n,dir)))return;e.preventDefault();if(!locked&&fresh)go(chapter+dir)},{passive:false});
let touch=null;
scope.on(viewport,'touchstart',e=>{const t=e.touches[0],n=sections[chapter];touch=e.touches.length===1&&!blocked()&&!locked?{x:t.clientX,y:t.clientY,up:!canScroll(n,-1),down:!canScroll(n,1),fired:false}:null},{passive:true});
function swipe(e,t){if(!touch||touch.fired||blocked()||locked)return;const dy=touch.y-t.clientY,dx=t.clientX-touch.x,dir=Math.sign(dy);if(Math.abs(dy)<5||Math.abs(dy)<Math.abs(dx)*1.15)return;if(phoneLayout.matches&&!(dir>0?touch.down:touch.up))return;if(e.cancelable)e.preventDefault();if(Math.abs(dy)<24)return;touch.fired=true;go(chapter+dir)}
scope.on(viewport,'touchmove',e=>{if(e.touches.length===1)swipe(e,e.touches[0])},{passive:false});
scope.on(viewport,'touchend',e=>{if(touch)swipe(e,e.changedTouches[0]);touch=null},{passive:false});
scope.on(viewport,'touchcancel',()=>{touch=null},{passive:true});
scope.on(window,'keydown',e=>{if(blocked()||e.target.matches('input,textarea'))return;const directions={ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1};if(e.key in directions){if(phoneLayout.matches&&canScroll(sections[chapter],directions[e.key]))return;e.preventDefault();go(chapter+directions[e.key])}});
let movingCover=null,sourceCover=null,coverAnimation=null,closing=false;
function openRelease(r,card){
 if(dialog.open||closing)return;
 clearTimeout(closeTimer);lastFocus=card;sourceCover=card.querySelector('img');
 const start=sourceCover.getBoundingClientRect();
 content.replaceChildren();backdrop.style.backgroundImage='url("'+r.cover+'")';
 const layout=el('div','detail-music release-cinematic'),info=el('div','release-info'),heading=el('h1','',r.title);heading.id='detail-title';
 const platforms=el('div','platforms');r.platforms.forEach(p=>{const a=el('a','lib-glass',p.label);a.href=p.url;a.target='_blank';a.rel='noopener noreferrer';platforms.append(a)});
 const target=sourceCover.cloneNode();target.className='detail-cover release-cover-target';info.append(heading,el('p','detail-artist-name',r.artist),platforms);layout.append(info,target);content.append(layout);
 dialog.classList.add('release-transition');dialog.showModal();document.body.classList.add('detail-open');
 dialog.scrollTop=0;movingCover=sourceCover.cloneNode();movingCover.className='release-moving-cover';movingCover.alt='';movingCover.setAttribute('aria-hidden','true');dialog.append(movingCover);
 const end=target.getBoundingClientRect();Object.assign(movingCover.style,{left:start.left+'px',top:start.top+'px',width:start.width+'px',height:start.height+'px'});
 dialog.classList.add('visible');dialog.querySelector('.detail-close').focus({preventScroll:true});
 const duration=reduce.matches?0:650;
 coverAnimation=movingCover.animate([{left:start.left+'px',top:start.top+'px',width:start.width+'px',height:start.height+'px'},{left:end.left+'px',top:end.top+'px',width:end.width+'px',height:end.height+'px'}],{duration,delay:reduce.matches?0:120,fill:'forwards',easing:'cubic-bezier(.22,.8,.2,1)'});
 coverAnimation.finished.then(()=>{if(!closing&&dialog.open){target.style.visibility='visible';movingCover?.remove();movingCover=null;dialog.classList.add('release-revealed')}}).catch(()=>{});
}
function close(){
 if(!dialog.open||closing)return;closing=true;clearTimeout(closeTimer);
 const target=content.querySelector('.release-cover-target'),from=(movingCover||target).getBoundingClientRect(),to=sourceCover?.getBoundingClientRect();
 coverAnimation?.cancel();movingCover?.remove();
 movingCover=sourceCover.cloneNode();movingCover.className='release-moving-cover';movingCover.alt='';movingCover.setAttribute('aria-hidden','true');dialog.append(movingCover);target.style.visibility='hidden';
 dialog.classList.remove('release-revealed');dialog.classList.add('release-leaving');
 const duration=reduce.matches?0:580;
 if(to)coverAnimation=movingCover.animate([{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px'},{left:to.left+'px',top:to.top+'px',width:to.width+'px',height:to.height+'px'}],{duration,fill:'forwards',easing:'cubic-bezier(.3,.1,.2,1)'});
 closeTimer=setTimeout(()=>{dialog.close();dialog.classList.remove('visible','release-transition','release-leaving');movingCover?.remove();movingCover=null;document.body.classList.remove('detail-open');lastFocus?.focus({preventScroll:true});closing=false},duration+30);
}
scope.on(phoneLayout,'change',()=>{chapter=0;render()});dialog.querySelector('.detail-close').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close()});render();
})();

})();
