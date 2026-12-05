(()=>{
const scope=window.IMTransition?.scope||{
 on:(target,type,fn,opts)=>target.addEventListener(type,fn,opts),
 timeout:window.setTimeout.bind(window),clearTimeout:window.clearTimeout.bind(window),
 frame:window.requestAnimationFrame.bind(window),guard:fn=>fn
};
const setTimeout=scope.timeout,clearTimeout=scope.clearTimeout,requestAnimationFrame=scope.frame;
    document.getElementById('startTime').value = Date.now();

    var submitBtn = document.getElementById('submitBtn');
    var originalBtnText = submitBtn.textContent;
    var formStatus = document.getElementById('formStatus');
    var resetTimer = null;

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

    document.getElementById('contactForm').addEventListener('submit', function () {
      submitBtn.disabled = true;
      submitBtn.style.opacity = '0.6';
      submitBtn.style.cursor = 'default';
      submitBtn.innerHTML = '<span class="btn-spinner"></span> Изпращане...';
      formStatus.style.display = 'none';

      // Safety net: force a reset after 12 seconds no matter what, in case
      // the Worker's response never arrives at all (network failure, etc.)
      resetTimer = setTimeout(function () {
        resetButton();
        formStatus.textContent = 'Съобщението не бе изпратено (изтече времето на изчакване) - опитай отново или ни пиши директно на info@intermissionrec.com.';
        formStatus.style.color = '#e05a4e';
        formStatus.style.display = 'block';
      }, 12000);
    });

    // The Worker's response is a tiny page that posts the real result back
    // to us - this is how we know success vs failure, since we can't read
    // the iframe's content directly (it's a different domain).
    scope.on(window,'message', function (event) {
      if (event.origin !== 'https://mail.intermissionrec.com' || event.source !== document.getElementById('hidden_iframe').contentWindow || !event.data || event.data.type !== 'contactFormResult') return;

      resetButton();

      if (event.data.success) {
        document.getElementById('contactForm').reset();
        document.getElementById('startTime').value = Date.now();
        formStatus.textContent = 'Благодарим ти! Съобщението е изпратено.';
        formStatus.style.color = '';
        formStatus.style.display = 'block';
      } else {
        formStatus.textContent = 'Нещо се обърка: ' + (event.data.error || 'моля опитай отново') + ' - или пиши директно на info@intermissionrec.com.';
        formStatus.style.color = '#e05a4e';
        formStatus.style.display = 'block';
      }
    });
  
})();
