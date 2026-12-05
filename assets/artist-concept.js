(()=>{
const scope=window.IMTransition?.scope||{
 on:(target,type,fn,opts)=>target.addEventListener(type,fn,opts),
 timeout:window.setTimeout.bind(window),clearTimeout:window.clearTimeout.bind(window),
 frame:window.requestAnimationFrame.bind(window),guard:fn=>fn
};
const setTimeout=scope.timeout,clearTimeout=scope.clearTimeout,requestAnimationFrame=scope.frame;
(()=>{
const page=document.querySelector('.library-main').dataset.page,dialog=document.getElementById('detail'),content=document.getElementById('detail-content'),backdrop=dialog.querySelector('.detail-backdrop'),back=dialog.querySelector('.detail-back');
let stack=[],lastFocus=null,closeTimer,expanding=false,profilePortrait=null;
const portraitTarget=()=>({left:(innerWidth>919?innerWidth*.55:0)+'px',top:'0px',width:(innerWidth>919?innerWidth*.45:innerWidth)+'px',height:(innerWidth>919?innerHeight:innerHeight*.44)+'px'});
const smallScreen=matchMedia('(max-width:919px)');
const positionFor=a=>smallScreen.matches && a.photoXM!=null ? a.photoXM+'% '+a.photoYM+'%' : a.position||'50% 50%';
const rosterPosition=a=>a.photoX!=null?positionFor(a):'50% '+(a.position||'50% 50%').split(' ')[1];
function artistMark(a,cls){const n=a.logo?img(a.logo,a.name,cls):element('span',cls+' wordmark-fallback',a.name);
 const w=smallScreen.matches?a.logoMaxWidthM:a.logoMaxWidth,h=smallScreen.matches?a.logoMaxHeightM:a.logoMaxHeight;
 if(+w>0)n.style.width=w+'px';if(+h>0)n.style.maxHeight=h+'px';return n;}
function cropPortrait(n,a){const zoom=Number(smallScreen.matches?a.photoZoomM:a.photoZoom)||100;n.style.objectPosition=rosterPosition(a);n.style.setProperty('--artist-zoom',zoom/100);n.style.transformOrigin=rosterPosition(a);}

const socialIcons={"instagram": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"2\" width=\"20\" height=\"20\" rx=\"5\"></rect><circle cx=\"12\" cy=\"12\" r=\"5\"></circle><circle cx=\"17.5\" cy=\"6.5\" r=\"1\" fill=\"currentColor\" stroke=\"none\"></circle></svg>", "youtube": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"2\" y=\"5\" width=\"20\" height=\"14\" rx=\"4\"/><polygon points=\"10,9 16,12 10,15\" fill=\"currentColor\" stroke=\"none\"/></svg>", "facebook": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 3h-2a4 4 0 0 0-4 4v3H7v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h3z\"/></svg>", "soundcloud": "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M2 15v3M5 13v5M8 11v7M11 9v9M14 8v8h6a3 3 0 0 0 0-6 4 4 0 0 0-7.5-1.5\"/></svg>"};
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
function element(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n}
function img(src,alt,cls){const n=element('img',cls);n.src=src;n.alt=alt;n.draggable=false;return n}
function link(url,label,cls='lib-glass'){const a=element('a',cls,label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function record(r){const button=element('button','library-record');button.type='button';button.append(img(r.cover,r.title),element('strong','',r.title),element('span','',r.artist));button.onclick=()=>open({type:'release',data:r});return button}
function render(item){
 content.replaceChildren();back.hidden=true;
 const d=item.data;backdrop.style.backgroundImage='url("'+(item.type==='artist'?d.portrait:d.cover)+'")';
 dialog.classList.toggle('artist-view',item.type==='artist');
 if(item.type==='artist'){
  backdrop.style.backgroundImage='none';
  if(profilePortrait){profilePortrait.hidden=false;profilePortrait.style.objectPosition=positionFor(d);}
  const layout=element('div','cinematic-profile'),identity=element('div','cinematic-identity');
  const heading=element('h1','visually-hidden',d.name);heading.id='detail-title';
  const logo=artistMark(d,'artist-detail-logo'),social=element('div','detail-social');
  Object.entries(d.social).forEach(([name,url])=>{const a=link(url,'','artist-social-icon');a.setAttribute('aria-label',name);a.title=name;a.innerHTML=socialIcons[name.toLowerCase()]||'';if(!a.innerHTML)a.textContent=name==='Twitter'?'𝕏':name;social.append(a)});
  identity.append(heading,logo,social);
  const section=element('section','cinematic-discography'),bar=element('div','discography-heading'),controls=element('div','discography-controls'),grid=element('div','cinematic-records');
  const records=releases.filter(r=>r.mainArtist===d.name&&!r.notReleased);records.forEach(r=>grid.append(record(r)));
  for(const [symbol,direction,label] of [['‹',-1,'Предишни'],['›',1,'Следващи']]){const b=element('button','lib-glass',symbol);b.type='button';b.setAttribute('aria-label',label);b.onclick=()=>grid.scrollBy({left:direction*grid.clientWidth*.7,behavior:reduce.matches?'instant':'smooth'});controls.append(b)}
  if(records.length>1)bar.append(element('h2','','Последни издания'),controls);else bar.append(element('h2','','Последни издания'));
  section.append(bar,grid);layout.append(identity,section);content.append(layout);
 }else{
  if(profilePortrait)profilePortrait.hidden=true;backdrop.style.backgroundPosition='center';
  const layout=element('div','detail-music'),info=element('div'),heading=element('h1','',d.title);heading.id='detail-title';
  const platforms=element('div','platforms');d.platforms.forEach(p=>platforms.append(link(p.url,p.label+' ↗')));
  info.append(heading,element('p','detail-artist-name',d.artist),platforms,link(d.url,'Страница на изданието','detail-original'));layout.append(img(d.cover,d.title,'detail-cover'),info);content.append(layout);
 }
 dialog.scrollTop=0;
}
function open(item){clearTimeout(closeTimer);if(!dialog.open){lastFocus=document.activeElement;stack=[];dialog.showModal();document.body.classList.add('detail-open');requestAnimationFrame(()=>dialog.classList.add('visible'))}stack.push(item);render(item);dialog.querySelector('.detail-close').focus({preventScroll:true})}
function close(){
 if(expanding)return;
 if(!reduce.matches&&stack.length===1&&stack[0].type==='artist'&&lastFocus?.classList.contains('roster-card')&&profilePortrait){
  expanding=true;const tile=lastFocus,rect=tile.getBoundingClientRect();
  dialog.classList.add('portrait-leaving');profilePortrait.style.objectPosition=tile.querySelector('.portrait').style.objectPosition;
  Object.assign(profilePortrait.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
  closeTimer=setTimeout(()=>{dialog.close();dialog.classList.remove('visible','portrait-leaving');profilePortrait.remove();profilePortrait=null;document.body.classList.remove('detail-open');stack=[];tile.focus({preventScroll:true});expanding=false},600);return;
 }
 dialog.classList.remove('visible');clearTimeout(closeTimer);closeTimer=setTimeout(()=>{dialog.close();profilePortrait?.remove();profilePortrait=null;document.body.classList.remove('detail-open');stack=[];lastFocus?.focus({preventScroll:true})},reduce.matches?0:500)}
back.onclick=()=>{if(stack.length>1){stack.pop();render(stack[stack.length-1]);dialog.querySelector('.detail-close').focus()}else close()};
dialog.querySelector('.detail-close').onclick=()=>{if(stack.length>1){stack.pop();render(stack[stack.length-1]);dialog.querySelector('.detail-close').focus()}else close()};dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
if(page==='artists'){
 const roster=document.getElementById('roster');roster.style.setProperty('--artist-count',Math.max(1,artists.length));artists.forEach(a=>{
   const b=element('button','roster-card');b.type='button';b.setAttribute('aria-label',a.name);
   const portrait=img(a.portrait,a.name,'portrait');cropPortrait(portrait,a);
   b.append(portrait,artistMark(a,'roster-logo'),element('span','roster-action lib-glass','↗'));
   b.onclick=()=>{
    if(expanding||dialog.open)return;expanding=true;b.focus({preventScroll:true});
    const rect=b.getBoundingClientRect();profilePortrait=portrait.cloneNode();profilePortrait.className='profile-moving-portrait';
    Object.assign(profilePortrait.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',objectPosition:rosterPosition(a)});
    dialog.append(profilePortrait);dialog.classList.add('portrait-entering');open({type:'artist',data:a});
    profilePortrait.style.objectPosition=rosterPosition(a);void profilePortrait.offsetWidth;
    const move=()=>{Object.assign(profilePortrait.style,portraitTarget(),{objectPosition:positionFor(a)});dialog.classList.remove('portrait-entering');};
    if(reduce.matches){move();expanding=false;}else{setTimeout(move,190);setTimeout(()=>{expanding=false},775)}
   };roster.append(b)
 });
 scope.on(window,'resize',()=>{if(profilePortrait&&dialog.open&&!expanding)Object.assign(profilePortrait.style,portraitTarget())});

}else{
 let filter='Всички';const grid=document.getElementById('release-grid'),filters=document.getElementById('filters'),search=document.getElementById('search-releases');
 function refresh(){const q=search.value.trim().toLowerCase();const list=releases.filter(r=>(filter==='Всички'||r.mainArtist===filter)&&(!q||(r.title+' '+r.artist).toLowerCase().includes(q)));grid.replaceChildren(...list.map(record));document.getElementById('no-releases').hidden=!!list.length;[...filters.children].forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===filter)))}
 ['Всички',...artists.map(a=>a.name)].forEach(name=>{const b=element('button','lib-glass',name);b.type='button';b.onclick=()=>{filter=name;refresh()};filters.append(b)});search.addEventListener('input',refresh);refresh();
}
})();

})();
