(()=>{
const scope=window.IMTransition?.scope||{
 on:(target,type,fn,opts)=>target.addEventListener(type,fn,opts),
 timeout:window.setTimeout.bind(window),clearTimeout:window.clearTimeout.bind(window),
 frame:window.requestAnimationFrame.bind(window),guard:fn=>fn
};
const setTimeout=scope.timeout,clearTimeout=scope.clearTimeout,requestAnimationFrame=scope.frame;
const toggle=document.querySelector('.mobile-nav-toggle'),navWrap=document.querySelector('.nav-wrap'),backdrop=document.querySelector('.mobile-nav-backdrop'),mobile=matchMedia('(max-width:919.98px)');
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


const newsletterOverlay=document.getElementById('newsletterModalOverlay'),newsletterTrigger=document.querySelector('.closing-newsletter'),newsletterClose=document.getElementById('newsletterModalCloseBtn');
function setNewsletter(open){
  newsletterOverlay.style.display=open?'flex':'none';
  document.body.classList.toggle('newsletter-open',open);
  document.querySelector('.library-main').inert=open;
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


setupNewsletterForm({formId:'newsletterForm',startTimeId:'newsletterStartTime',submitBtnId:'newsletterSubmitBtn',statusId:'newsletterStatus',iframeId:'newsletter_hidden_iframe'});


})();
