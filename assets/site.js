(function () {
  'use strict';

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-marquee]').forEach(function (marquee) {
    var track = marquee.querySelector('.brand-track');
    var viewport = marquee.querySelector('.brand-window');
    var button = marquee.querySelector('.marquee-toggle');
    var copy = marquee.querySelector('.brand-roster').cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    copy.setAttribute('inert', '');
    copy.setAttribute('data-marquee-copy', '');
    track.appendChild(copy);
    var paused = false;
    function setPaused(value) {
      paused = value;
      marquee.dataset.paused = String(paused);
      button.setAttribute('aria-pressed', String(paused));
      button.textContent = paused ? 'Resume slider' : 'Pause slider';
    }
    function setMotion() {
      var enabled = !reducedMotion.matches;
      copy.hidden = !enabled;
      button.hidden = !enabled;
      marquee.classList.toggle('is-animated', enabled);
      viewport.scrollLeft = 0;
    }
    button.addEventListener('click', function () { setPaused(!paused); });
    viewport.addEventListener('focus', function () { setPaused(true); });
    if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', setMotion);
    setPaused(false);
    setMotion();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        marquee.dataset.visible = String(entries[0].isIntersecting);
      }).observe(marquee);
    }
  });
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    var pending = [];
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.remove('reveal-pending');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px 40px 0px' });
    document.querySelectorAll('[data-reveal]').forEach(function (element) {
      if (element.getBoundingClientRect().top > window.innerHeight) {
        pending.push(element);
        revealObserver.observe(element);
        element.classList.add('reveal-pending');
      }
    });
    function revealAll() {
      pending.forEach(function (element) { element.classList.remove('reveal-pending'); });
      revealObserver.disconnect();
    }
    if (reducedMotion.addEventListener) {
      reducedMotion.addEventListener('change', function (event) { if (event.matches) revealAll(); });
    }
    // Keyboard navigation must never focus a visually hidden element.
    document.addEventListener('focusin', function (event) {
      var parent = event.target.closest('[data-reveal]');
      if (parent) parent.classList.remove('reveal-pending');
    });
    window.addEventListener('beforeprint', revealAll);
  }

  document.querySelectorAll('[data-gallery]').forEach(function (gallery) {
    var controls = gallery.querySelector('.gallery__controls');
    if (!controls) return;
    var panels = gallery.querySelectorAll('[data-gallery-panel]');
    var buttons = controls.querySelectorAll('button');
    buttons.forEach(function (button, index) {
      button.addEventListener('click', function () {
        panels.forEach(function (panel, panelIndex) { panel.hidden = panelIndex !== index; });
        buttons.forEach(function (item, buttonIndex) { item.setAttribute('aria-pressed', String(buttonIndex === index)); });
      });
    });
    panels.forEach(function (panel, index) { panel.hidden = index !== 0; });
    controls.hidden = false;
  });

  document.querySelectorAll('[data-contact-form]').forEach(function (form) {
    var button = form.querySelector('[type=submit]');
    var label = button.querySelector('span');
    var status = form.querySelector('.form-status');
    var busy = false;
    var resetTimer;
    function resetFormState() {
      clearTimeout(resetTimer);
      busy = false;
      button.removeAttribute('aria-disabled');
      label.textContent = 'Send message';
      status.hidden = true;
    }
    // Use a native POST: delivery and CAPTCHA are handled by FormSubmit.
    // This state means navigation started, never that email was delivered.
    form.addEventListener('submit', function (event) {
      if (busy) { event.preventDefault(); return; }
      busy = true;
      button.setAttribute('aria-disabled', 'true');
      label.textContent = 'One moment…';
      status.hidden = false;
      resetTimer = setTimeout(resetFormState, 12000);
    });
    window.addEventListener('pageshow', resetFormState);
  });
  var menu = document.querySelector('[data-section-nav]');
  if (menu) {
    var links = Array.from(menu.querySelectorAll('[data-section]'));
    var indicator = menu.querySelector('.nav-indicator');
    var activeLink = menu.querySelector('[aria-current]');
    var hoveredLink = null;
    var focusedLink = null;
    var contactLink = document.querySelector('.nav-contact');
    function positionIndicator() {
      var target = hoveredLink || focusedLink || activeLink;
      indicator.style.opacity = target ? '1' : '0';
      if (!target) return;
      indicator.style.width = target.getBoundingClientRect().width + 'px';
      indicator.style.transform = 'translateX(' + (target.getBoundingClientRect().left - menu.getBoundingClientRect().left) + 'px)';
    }
    function setActive(id) {
      activeLink = null;
      links.forEach(function (link) {
        var current = link.dataset.section === id;
        if (current) { link.setAttribute('aria-current', 'location'); activeLink = link; }
        else link.removeAttribute('aria-current');
      });
      if (contactLink) {
        if (id === 'contact') contactLink.setAttribute('aria-current', 'location');
        else contactLink.removeAttribute('aria-current');
      }
      positionIndicator();
    }
    links.forEach(function (link) {
      link.addEventListener('pointerenter', function (event) { if (event.pointerType !== 'touch') { hoveredLink = link; positionIndicator(); } });
      link.addEventListener('focus', function () { focusedLink = link.matches(':focus-visible') ? link : null; positionIndicator(); });
      link.addEventListener('blur', function () { focusedLink = null; positionIndicator(); });
    });
    menu.addEventListener('pointerleave', function () { hoveredLink = null; positionIndicator(); });
    var work = document.getElementById('work');
    var openSource = document.getElementById('open-source');
    var about = document.getElementById('about');
    var contact = document.getElementById('contact');
    function updateSection() {
      if (!work) { positionIndicator(); return; }
      var line = document.querySelector('.site-header').getBoundingClientRect().bottom + 36;
      var id = '';
      if (work.getBoundingClientRect().top <= line) id = 'work';
      if (openSource && openSource.getBoundingClientRect().top <= line && openSource.getBoundingClientRect().bottom > line) id = 'open-source';
      if (about && about.getBoundingClientRect().top <= line) id = 'about';
      if (contact && (contact.getBoundingClientRect().top <= line || (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2 && contact.getBoundingClientRect().top < window.innerHeight))) id = 'contact';
      setActive(id);
    }
    var navFrame = 0;
    function scheduleNav() {
      if (navFrame) return;
      navFrame = requestAnimationFrame(function () { navFrame = 0; updateSection(); });
    }
    window.addEventListener('scroll', scheduleNav, { passive: true });
    window.addEventListener('resize', scheduleNav);
    window.addEventListener('hashchange', scheduleNav);
    window.addEventListener('pageshow', scheduleNav);
    if ('ResizeObserver' in window) new ResizeObserver(scheduleNav).observe(menu);
    menu.classList.add('has-indicator');
    updateSection();
  }

  // A small CSS 3D interaction: no render loop or graphics-library download.
  var signature = document.querySelector('[data-signature]');
  if (signature) {
    var tiltFrame = 0;
    signature.addEventListener('pointermove', function (event) {
      if (reducedMotion.matches || event.pointerType !== 'mouse') return;
      var bounds = signature.getBoundingClientRect();
      var x = (event.clientX - bounds.left) / bounds.width - .5;
      var y = (event.clientY - bounds.top) / bounds.height - .5;
      cancelAnimationFrame(tiltFrame);
      tiltFrame = requestAnimationFrame(function () {
        signature.style.setProperty('--tilt-x', (-y * 14) + 'deg');
        signature.style.setProperty('--tilt-y', (x * 18) + 'deg');
      });
    });
    function resetTilt() {
      cancelAnimationFrame(tiltFrame);
      signature.style.setProperty('--tilt-x', '0deg');
      signature.style.setProperty('--tilt-y', '0deg');
    }
    signature.addEventListener('pointerleave', resetTilt);
    if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', resetTilt);
  }
})();
