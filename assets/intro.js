(()=>{
'use strict';
if(window.IMTransition)return;
const root=document.documentElement,overlay=document.querySelector('#intro-overlay'),mark=overlay?.querySelector('.intro-mark');
if(!overlay||!mark)return;
const dim=overlay.querySelector('.intro-dim');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const softEnabled=!!document.querySelector('link[href="/assets/transition.css"]');
const routes=new Set(['/','/artists/','/music/','/contacts/','/blog/']);
const normalize=p=>p.replace(/\/index\.html$/,'/') .replace(/\/?$/,'/');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const nextFrame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
function makeScope(){
  const controller=new AbortController(),timers=new Set(),frames=new Set();
  const guard=fn=>(...args)=>{if(!controller.signal.aborted)return fn(...args)};
  return {
    guard,
    on(target,type,fn,opts){target.addEventListener(type,fn,{...(typeof opts==='boolean'?{capture:opts}:opts),signal:controller.signal});},
    timeout(fn,ms,...args){const id=setTimeout(()=>{timers.delete(id);guard(fn)(...args)},ms);timers.add(id);return id;},
    clearTimeout(id){clearTimeout(id);timers.delete(id)},
    frame(fn){const id=requestAnimationFrame(t=>{frames.delete(id);guard(fn)(t)});frames.add(id);return id},
    dispose(){controller.abort();timers.forEach(clearTimeout);frames.forEach(cancelAnimationFrame);timers.clear();frames.clear()}
  };
}
// Keep the static mark underneath the front-facing 3D frame during the
// handoff. Fading both layers simultaneously exposes the dark background.
const handoffStyle=document.createElement('style');
handoffStyle.textContent=`
html.intro-playing .intro-mark,html.intro-outgoing #intro-overlay{animation:none!important}
/* Animate the dim layer itself, independently of the logo and page styles. */
html #intro-overlay .intro-dim{opacity:1;transition:opacity .65s ease-in-out!important;will-change:opacity}
html.intro-undocking #intro-overlay .intro-dim{opacity:0;transition:none!important}
html.intro-docking #intro-overlay .intro-dim{opacity:0;transition:opacity 1.2s cubic-bezier(.42,0,.25,1)!important}
html.intro-model-ready .intro-mark img{transition:none!important}
html.intro-model-ready.intro-docking .intro-mark img{opacity:1!important}
html.intro-model-ready.intro-docking .intro-mark canvas{opacity:0;transition:opacity .48s ease .32s}
html.intro-model-ready.intro-outgoing .intro-mark img{opacity:1!important}
html.intro-model-ready.intro-outgoing.intro-spin-visible .intro-mark img{opacity:0!important}
html.intro-model-ready.intro-outgoing:not(.intro-undocking) .intro-mark canvas{opacity:1;transition:opacity .22s ease .18s}
html.intro-model-ready.intro-outgoing.intro-undocking .intro-mark canvas{opacity:0;transition:none}
`;
document.head.append(handoffStyle);
const app=window.IMTransition={scope:makeScope(),spin:null};
root.classList.add('intro-playing');
let busy=true,activeURL=location.href,transitionSpin=null;
function dockCoordinates(){
  const target=document.querySelector('.hero-logo');
  if(!target)return;
  const rect=target.getBoundingClientRect();
  // The mark's untransformed position is the viewport centre.
  mark.style.setProperty('--dock-x',(rect.left+rect.width/2-innerWidth/2)+'px');
  mark.style.setProperty('--dock-y',(rect.top+rect.height/2-innerHeight/2)+'px');
  mark.style.setProperty('--dock-scale',String(rect.width/(mark.offsetWidth||150)));
}
function resetClasses(){root.classList.remove('intro-playing','intro-docking','intro-outgoing','intro-undocking','intro-spin-visible');root.classList.add('intro-done')}
// Decode the actual visible hero image before removing the opaque overlay.
function waitForImage(img){
  if(img.complete)return img.naturalWidth&&img.decode?img.decode().catch(()=>{}):Promise.resolve();
  if(img.decode)return img.decode().catch(()=>{});
  return new Promise(resolve=>{
    img.addEventListener('load',resolve,{once:true});
    img.addEventListener('error',resolve,{once:true});
  });
}
async function waitForVisibleContent(){
  const hero=document.querySelector('.scene.active');
  const main=document.querySelector('main');
  const area=hero||main;
  const images=new Set();
  if(area){
    for(const img of area.querySelectorAll('img')){
      const r=img.getBoundingClientRect();
      if(hero||(r.width&&r.height&&r.bottom>0&&r.top<innerHeight)){
        if(img.loading==='lazy')img.loading='eager';
        images.add(img);
      }
    }
  }
  // The desktop hero also has a CSS background; decode it even when the
  // image element is hidden on a particular viewport.
  if(hero){
    for(const back of hero.querySelectorAll('.back')){
      const url=getComputedStyle(back).backgroundImage.match(/url\(["']?(.+?)["']?\)/)?.[1];
      if(url&&!Array.from(images).some(img=>img.src===url||img.currentSrc===url)){
        const img=new Image();img.src=url;images.add(img);
      }
    }
  }
  // A broken or stalled image must not trap visitors on the loading screen.
  await Promise.race([Promise.allSettled([...Array.from(images,waitForImage),document.fonts?.ready||Promise.resolve()]),pause(6500)]);
  await nextFrame();
}
async function finishBackgroundFade(){
  if(!dim){await pause(1250);return}
  await new Promise(resolve=>{
    const done=()=>{clearTimeout(timer);dim.removeEventListener('transitionend',end);resolve()};
    const end=e=>{if(e.target===dim&&e.propertyName==='opacity')done()};
    const timer=setTimeout(done,1350);
    dim.addEventListener('transitionend',end);
  });
}
async function reveal(initial=false){
  if(reduced.matches){resetClasses();busy=false;return}
  // If the model/CDN is slow, use a stable static fallback for this entrance.
  if(initial&&!app.spin)for(let i=0;i<20&&!app.spin;i++)await pause(75);
  if(initial)transitionSpin=app.spin;
  const contentReady=waitForVisibleContent();
  if(transitionSpin){if(initial){transitionSpin.prepare();root.classList.add('intro-outgoing');await pause(430);root.classList.add('intro-spin-visible');}transitionSpin.start();await contentReady;await Promise.race([transitionSpin.front(initial?350:100),pause(2800)]);transitionSpin.stop();}
  await contentReady;
  await nextFrame();
  dockCoordinates();
  root.classList.remove('intro-outgoing','intro-undocking','intro-done','intro-spin-visible');
  root.classList.add('intro-playing','intro-docking');
  await finishBackgroundFade();
  resetClasses();app.spin?.stop();busy=false;
}
async function cover(){
  dockCoordinates();
  root.classList.remove('intro-done','intro-docking');
  root.classList.add('intro-playing','intro-outgoing','intro-undocking');
  await nextFrame();
  transitionSpin=app.spin;
  transitionSpin?.prepare();
  root.classList.remove('intro-undocking');
  await pause(430);
  if(transitionSpin){root.classList.add('intro-spin-visible');transitionSpin.start();}
  await pause(270);
}
const pageScripts=new Set(['/assets/concept.js','/assets/library-common.js','/assets/artist-concept.js','/assets/music-concept.js','/assets/contacts.js','/assets/data/library-data.js']);
function stylesheetURLs(doc,url){return [...doc.querySelectorAll('head link[rel="stylesheet"]')].map(l=>new URL(l.getAttribute('href'),url).href)}
async function syncStyles(doc,url){
  const wanted=stylesheetURLs(doc,url),existing=[...document.querySelectorAll('head link[rel="stylesheet"]')];
  // Preserve shared font sheets added by head.js.
  const stale=existing.filter(l=>new URL(l.href).origin===location.origin&&!wanted.includes(l.href));
  for(const href of wanted){
    if(existing.some(l=>l.href===href))continue;
    const link=document.createElement('link');link.rel='stylesheet';link.href=href;
    await new Promise((resolve,reject)=>{link.onload=resolve;link.onerror=()=>reject(new Error('Stylesheet unavailable'));document.head.append(link);setTimeout(()=>reject(new Error('Stylesheet timeout')),5000)});
  }
  stale.forEach(l=>l.remove());
}
function loadScript(src){
  return new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src=src+(src.endsWith('/library-data.js')?'':'?v=seamless1');script.async=false;
    script.onload=()=>{script.remove();resolve()};script.onerror=()=>{script.remove();reject(new Error('Script unavailable'))};document.body.append(script);
  });
}
async function swap(doc,url,push){
  const scripts=[...doc.querySelectorAll('body script[src]')].map(s=>new URL(s.getAttribute('src'),url).pathname).filter(s=>pageScripts.has(s));
  if(!scripts.length||!doc.querySelector('#intro-overlay')||!doc.querySelector('link[href="/assets/transition.css"]'))throw Error('Unsupported page');
  await syncStyles(doc,url);
  app.scope.dispose();app.scope=makeScope();
  // Keep the live overlay and WebGL canvas mounted in the same document.
  const children=[...doc.body.children].filter(n=>n.id!=='intro-overlay'&&n.tagName!=='SCRIPT');
  for(const n of [...document.body.children])if(n!==overlay)n.remove();
  document.body.className=doc.body.className;
  const transitionClasses=[...root.classList].filter(c=>c.startsWith('intro-'));
  root.className=doc.documentElement.className;
  root.classList.add(...transitionClasses);
  root.removeAttribute('style');
  document.title=doc.title;
  for(const m of [...document.head.querySelectorAll('meta[name="description"],meta[property^="og:"],meta[name^="twitter:"]')])m.remove();
  for(const m of doc.head.querySelectorAll('meta[name="description"],meta[property^="og:"],meta[name^="twitter:"]'))document.head.append(document.importNode(m,true));
  if(push)history.pushState({im:true},'',url);
  activeURL=location.href;
  for(const n of children)document.body.append(document.importNode(n,true));
  scrollTo(0,0);
  for(const src of scripts){
    if(src.endsWith('/library-data.js')&&typeof artists!=='undefined')continue;
    await loadScript(src);
  }
  await nextFrame();
}
async function navigate(url,push=true){
  if(busy){if(!push)location.reload();return}
  busy=true;
  if(reduced.matches){location.assign(url);return}
  try{
    const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),12000);
    const pending=fetch(url,{credentials:'same-origin',signal:controller.signal}).then(async r=>{if(!r.ok||new URL(r.url).origin!==location.origin)throw Error('Page unavailable');return {doc:new DOMParser().parseFromString(await r.text(),'text/html'),url:r.url}});
    // Attach rejection immediately while cover is animating.
    const ready=Promise.all([pending,cover()]);
    const [page]=await ready;clearTimeout(timeout);
    await swap(page.doc,page.url,push);
    await reveal();
  }catch(err){console.warn('Navigation fallback:',err);location.assign(url)}
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;
  const url=new URL(a.href,location.href);
  if(url.origin!==location.origin||url.hash||!routes.has(normalize(url.pathname))||!a.closest('.fixed-head,.nav-wrap,.closing-footer,.scene-copy'))return;
  if(reduced.matches||!softEnabled)return;
  e.preventDefault();
  if(busy||url.href===activeURL)return;
  navigate(url.href);
});
history.replaceState({...history.state,im:true},'',location.href);
addEventListener('popstate',()=>{if(softEnabled&&routes.has(normalize(location.pathname)))navigate(location.href,false);else location.reload()});
addEventListener('pageshow',e=>{if(e.persisted){resetClasses();app.spin?.stop();busy=false}});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>reveal(true),{once:true});else reveal(true);
})();
