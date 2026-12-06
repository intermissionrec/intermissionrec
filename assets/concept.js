(()=>{
const scope=window.IMTransition?.scope||{
 on:(target,type,fn,opts)=>target.addEventListener(type,fn,opts),
 timeout:window.setTimeout.bind(window),clearTimeout:window.clearTimeout.bind(window),
 frame:window.requestAnimationFrame.bind(window),guard:fn=>fn
};
const setTimeout=scope.timeout,clearTimeout=scope.clearTimeout,requestAnimationFrame=scope.frame;
const scenes=[...document.querySelectorAll('.scene')],buttons=[...document.querySelectorAll('[data-go]')],viewport=document.querySelector('.viewport');
const featureCount=scenes.filter(s=>s.matches('article[data-scene="0"],article[data-scene="1"],article[data-scene="2"]')).length;
let chapter=0,slide=0,locked=false,verticalTimer,lastWheel=-Infinity;
const scrollIndicator=document.createElement('div');scrollIndicator.className='im-scroll-indicator';scrollIndicator.setAttribute('aria-hidden','true');scrollIndicator.append(document.createElement('span'));viewport.append(scrollIndicator);
function updateIndicator(index,count){scrollIndicator.hidden=count<2;scrollIndicator.style.setProperty('--scroll-count',count);scrollIndicator.style.setProperty('--scroll-index',index)}

const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function sceneIndex(c){return c===0?slide:c+featureCount-1}
function clearVertical(){clearTimeout(verticalTimer);viewport.classList.remove('chapter-moving');scenes.forEach(s=>s.classList.remove('chapter-enter','chapter-exit'))}
function render(){const activeIndex=sceneIndex(chapter);viewport.dataset.chapter=chapter;updateIndicator(chapter,4);scenes.forEach((s,j)=>{s.classList.toggle('active',j===activeIndex);s.inert=j!==activeIndex||locked});buttons.forEach((b,j)=>{b.classList.toggle('current',j===slide);b.setAttribute('aria-pressed',j===slide)});}

function go(i){if(document.body.classList.contains('nav-open')||document.body.classList.contains('newsletter-open')||document.activeElement?.matches('input,textarea')||document.documentElement.classList.contains('intro-playing')||locked||i===chapter||i<0||i>3)return;const old=sceneIndex(chapter),direction=i>chapter?'down':'up';clearMotion();clearVertical();locked=true;chapter=i;viewport.dataset.vertical=direction;viewport.classList.add('chapter-moving');scenes[old].classList.add('chapter-exit');scenes[sceneIndex(chapter)].classList.add('chapter-enter');render();verticalTimer=setTimeout(()=>{clearVertical();locked=false;render()},reducedMotion.matches?0:850)}
scope.on(window,'wheel',e=>{if(e.ctrlKey||document.body.classList.contains('nav-open')||document.body.classList.contains('newsletter-open'))return;if(document.documentElement.classList.contains('intro-playing')){e.preventDefault();return;}if(!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;e.preventDefault();const now=performance.now(),fresh=now-lastWheel>95;lastWheel=now;if(locked||!fresh)return;go(chapter+Math.sign(e.deltaY))},{passive:false});
let touch=null;
function touchBlocked(){return locked||document.body.classList.contains('nav-open')||document.body.classList.contains('newsletter-open')||document.documentElement.classList.contains('intro-playing')}
scope.on(viewport,'touchstart',e=>{const t=e.touches[0];touch=e.touches.length===1&&!touchBlocked()?{id:t.identifier,x:t.clientX,y:t.clientY,interactive:!!e.target.closest('input,textarea,select'),fired:false}:null},{passive:true});
scope.on(viewport,'touchmove',e=>{
 if(!touch||touch.fired||touch.interactive||touchBlocked()||e.touches.length!==1)return;
 const t=e.touches[0],dx=t.clientX-touch.x,dy=touch.y-t.clientY;
 if(Math.abs(dy)>=24&&Math.abs(dy)>Math.abs(dx)*1.15){if(e.cancelable)e.preventDefault();touch.fired=true;go(chapter+Math.sign(dy))}
},{passive:false});
scope.on(viewport,'touchend',e=>{if(!touch)return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=touch.y-t.clientY;if(!touch.fired&&!touch.interactive&&!touchBlocked()){if(Math.abs(dy)>=24&&Math.abs(dy)>Math.abs(dx)*1.15)go(chapter+Math.sign(dy));else if(chapter===0&&Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)&&!e.target.closest('button,a,input'))select(slide+(dx<0?1:-1),dx<0?'forward':'back')}touch=null},{passive:true});
scope.on(viewport,'touchcancel',()=>{touch=null},{passive:true});
scope.on(window,'keydown',e=>{if(e.target.matches('input,textarea,button,a'))return;const keys={ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1};if(e.key in keys){e.preventDefault();go(chapter+keys[e.key])}else if(e.key==='Home'||e.key==='End'){e.preventDefault();go(e.key==='Home'?0:3)}});
let motionTimer;function clearMotion(){clearTimeout(motionTimer);viewport.classList.remove('carousel-moving');scenes.forEach(s=>s.classList.remove('carousel-enter','carousel-exit'))}function select(i,direction){const target=(i+featureCount)%featureCount;if(target===slide||chapter!==0||locked)return;clearVertical();clearMotion();const old=slide;slide=target;viewport.dataset.direction=direction||(target>old?'forward':'back');viewport.classList.add('carousel-moving');scenes[old].classList.add('carousel-exit');scenes[target].classList.add('carousel-enter');render();motionTimer=setTimeout(clearMotion,reducedMotion.matches?0:800)}buttons.forEach((b,i)=>b.addEventListener('click',()=>select(i)));if(featureCount<2){document.querySelector('.carousel-arrows').hidden=true;document.querySelector('.chapter-nav').hidden=true}
document.querySelector('.prev').onclick=()=>select(slide-1,"back");document.querySelector('.following').onclick=()=>select(slide+1,"forward");scope.on(window,'resize',render);scope.on(document,'keydown',e=>{if(document.body.classList.contains('nav-open')||document.body.classList.contains('newsletter-open'))return;if(chapter===0&&e.key==='ArrowLeft')select(slide-1,'back');if(chapter===0&&e.key==='ArrowRight')select(slide+1,'forward')});render();const toggle=document.querySelector('.mobile-nav-toggle'),navWrap=document.querySelector('.nav-wrap'),backdrop=document.querySelector('.mobile-nav-backdrop'),mobile=matchMedia('(max-width:919.98px)');
const toggleHome=toggle.parentElement,navHome=navWrap.parentElement,backdropHome=backdrop.parentElement;
function setMenu(open){
  open=open&&mobile.matches;
  // Keep the menu and backdrop mounted at viewport level on mobile.
  // Returning them to the glass header would interrupt exit transitions.
  if(mobile.matches){
    if(navWrap.parentElement!==document.body){
      document.body.append(backdrop,navWrap);
      void navWrap.offsetWidth;
    }
  }else{
    navHome.append(navWrap);backdropHome.append(backdrop);
  }
  document.body.classList.toggle('nav-open',open);
  toggle.setAttribute('aria-expanded',String(open));
  navWrap.classList.toggle('is-open',open);
  backdrop.classList.toggle('is-open',open);
  if(open){document.body.append(toggle);toggle.focus({preventScroll:true});}
  else if(toggle.parentElement!==toggleHome){toggleHome.append(toggle);}
  navWrap.inert=mobile.matches&&!open;
}
toggle.addEventListener('click',()=>setMenu(!document.body.classList.contains('nav-open')));
backdrop.addEventListener('click',()=>setMenu(false));
navWrap.addEventListener('click',e=>{if(!e.target.closest('a')&&e.target===navWrap)setMenu(false)});
scope.on(mobile,'change',()=>setMenu(false));setMenu(false);
scope.on(document,'keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('nav-open')){setMenu(false);toggle.focus({preventScroll:true})}});

const gallery=document.querySelector('.release-gallery'),covers=[...gallery.querySelectorAll('.release-cover')],dots=[...document.querySelectorAll('[data-release-dot]')],releaseMeta=document.querySelector('.release-meta'),listen=document.querySelector('.release-listen'),catalogue=document.querySelector('.catalogue');let focusedRelease=0;
const releaseAmbient=catalogue.querySelector('.release-ambient');
const ambientArt=covers.map((cover,index)=>{
  const layer=document.createElement('div');
  layer.className='release-ambient-art'+(index===0?' is-current':'');
  layer.style.backgroundImage='url("'+cover.querySelector('img').src+'")';
  releaseAmbient.appendChild(layer);
  return layer;
});
releaseAmbient.setAttribute('aria-hidden','true');
function focusRelease(index){focusedRelease=(index+covers.length)%covers.length;const current=covers[focusedRelease];ambientArt.forEach((layer,i)=>layer.classList.toggle('is-current',i===focusedRelease));catalogue.style.setProperty('--record-color',current.dataset.color);const size=current.offsetWidth||Math.min(innerHeight*.36,innerWidth*.28,360);covers.forEach((cover,i)=>{let offset=(i-focusedRelease+covers.length)%covers.length;if(offset>covers.length/2)offset-=covers.length;let n=Math.abs(offset);let visible=n<=2;cover.classList.toggle('visible',visible);cover.classList.toggle('selected',n===0);cover.style.setProperty('--x',(Math.sign(offset)*size*(n===0?0:n===1?.83:n===2?1.49:2.2))+'px');cover.style.setProperty('--scale',n===0?1:n===1?.79:n===2?.61:.5);cover.style.setProperty('--opacity',n===0?1:n===1?.86:n===2?.45:0);cover.style.setProperty('--brightness',n===0?1:n===1?.72:.5);cover.style.setProperty('--blur',n<=1?'0px':'1px');cover.style.setProperty('--layer',5-n);cover.tabIndex=visible?0:-1;cover.setAttribute('aria-pressed',n===0)});dots.forEach((dot,i)=>{dot.classList.toggle('current',i===focusedRelease);dot.setAttribute('aria-pressed',i===focusedRelease)});releaseMeta.querySelector('h2').textContent=current.dataset.title;releaseMeta.querySelector('p').textContent=current.dataset.artist;listen.href=current.dataset.link;releaseMeta.classList.remove('refresh');void releaseMeta.offsetWidth;releaseMeta.classList.add('refresh')}
covers.forEach((cover,i)=>cover.addEventListener('click',()=>{if(i!==focusedRelease)focusRelease(i)}));dots.forEach((dot,i)=>dot.addEventListener('click',()=>{if(i!==focusedRelease)focusRelease(i)}));document.querySelector('.release-prev').onclick=()=>focusRelease(focusedRelease-1);document.querySelector('.release-next').onclick=()=>focusRelease(focusedRelease+1);scope.on(document,'keydown',e=>{if(chapter!==1||document.body.classList.contains('nav-open')||document.body.classList.contains('newsletter-open'))return;if(e.key==='ArrowLeft'){e.preventDefault();focusRelease(focusedRelease-1)}else if(e.key==='ArrowRight'){e.preventDefault();focusRelease(focusedRelease+1)}});let touchStart=0;gallery.addEventListener('touchstart',e=>touchStart=e.changedTouches[0].clientX,{passive:true});gallery.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-touchStart;if(Math.abs(dx)>45)focusRelease(focusedRelease+(dx<0?1:-1))},{passive:true});scope.on(window,'resize',()=>focusRelease(focusedRelease));focusRelease(0);
const newsletterOverlay=document.getElementById('newsletterModalOverlay'),newsletterTrigger=document.querySelector('.closing-newsletter'),newsletterClose=document.getElementById('newsletterModalCloseBtn');
function setNewsletter(open){
  newsletterOverlay.style.display=open?'flex':'none';
  document.body.classList.toggle('newsletter-open',open);
  document.querySelector('.journey').inert=open;
  document.querySelector('.fixed-head').inert=open;
  if(open){document.getElementById('newsletterStartTime').value=Date.now();newsletterOverlay.querySelector('input[type=email]').focus({preventScroll:true});}
  else newsletterTrigger.focus({preventScroll:true});
}
newsletterTrigger.addEventListener('click',()=>setNewsletter(true));
newsletterClose.addEventListener('click',()=>setNewsletter(false));
newsletterOverlay.addEventListener('click',e=>{if(e.target===newsletterOverlay)setNewsletter(false)});
newsletterOverlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();setNewsletter(false)}else if(e.key==='Tab'){const items=[...newsletterOverlay.querySelectorAll('button:not(:disabled),input[type=email]')];const first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
document.querySelector('.closing-year').textContent='© INTER(MISSION) '+new Date().getFullYear();

function setupNewsletterForm(config) {
  const form = document.getElementById(config.formId);
  if (!form) return;

  const startTimeField = document.getElementById(config.startTimeId);
  const submitBtn = document.getElementById(config.submitBtnId);
  const status = document.getElementById(config.statusId);
  const iframe = document.getElementById(config.iframeId);
  const originalBtnText = submitBtn.textContent;
  let resetTimer = null;

  startTimeField.value = Date.now();

  function resetButton() {
    submitBtn.disabled = false;
    submitBtn.style.opacity = '1';
    submitBtn.style.cursor = 'pointer';
    submitBtn.textContent = originalBtnText;
    if (resetTimer) {
      clearTimeout(resetTimer);
      resetTimer = null;
    }
  }

  form.addEventListener('submit', () => {
    submitBtn.disabled = true;
    submitBtn.style.opacity = '0.6';
    submitBtn.style.cursor = 'default';
    submitBtn.textContent = '...';
    status.style.display = 'none';

    // Safety net: force a reset after 12 seconds no matter what, in
    // case the Worker's response never arrives at all.
    resetTimer = setTimeout(() => {
      resetButton();
      status.textContent = 'Нещо се обърка - опитай отново.';
      status.style.color = '#e05a4e';
      status.style.display = 'block';
    }, 12000);
  });

  scope.on(window,'message', (event) => {
    if (!event.data || event.data.type !== 'newsletterSubscribeResult') return;
    // Only react if this message actually came from THIS form's own
    // hidden iframe - with two independent newsletter forms possibly
    // present on the same page (footer modal + homepage section),
    // submitting one shouldn't reset/show status on the other.
    if (event.source !== iframe.contentWindow || event.origin !== 'https://mail.intermissionrec.com') return;

    resetButton();

    if (event.data.success) {
      form.reset();
      startTimeField.value = Date.now();
      status.textContent = 'Провери имейла си, за да потвърдиш абонамента!';
      status.style.color = '';
      status.style.display = 'block';
    } else {
      status.textContent = 'Нещо се обърка: ' + (event.data.error || 'моля опитай отново');
      status.style.color = '#e05a4e';
      status.style.display = 'block';
    }
  });
}


setupNewsletterForm({formId:'homeNewsletterForm',startTimeId:'homeNewsletterStartTime',submitBtnId:'homeNewsletterSubmitBtn',statusId:'homeNewsletterStatus',iframeId:'home_newsletter_hidden_iframe'});
setupNewsletterForm({formId:'newsletterForm',startTimeId:'newsletterStartTime',submitBtnId:'newsletterSubmitBtn',statusId:'newsletterStatus',iframeId:'newsletter_hidden_iframe'});

// Reserve the same space for the title and description on every feature,
// so differing text lengths never shift the other rows during a slide.
function alignFeatureCopy(){
  const root=document.documentElement;
  root.style.removeProperty('--hero-title-height');
  root.style.removeProperty('--hero-description-height');
  const featureScenes=scenes.slice(0,featureCount);
  for(const [selector,variable] of [['h1','--hero-title-height'],['.description','--hero-description-height']]){
    const height=Math.max(...featureScenes.map(scene=>scene.querySelector(selector).offsetHeight));
    root.style.setProperty(variable,height+'px');
  }
}
alignFeatureCopy();
scope.on(window,'resize',alignFeatureCopy);
document.fonts?.ready.then(scope.guard(alignFeatureCopy));

})();
