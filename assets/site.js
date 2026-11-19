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
    var pending = Array.from(document.querySelectorAll('[data-reveal]')).filter(function (element) {
      return element.getBoundingClientRect().top > window.innerHeight;
    });
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.remove('reveal-pending');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px 40px 0px' });
    pending.forEach(function (element) {
      element.classList.add('reveal-pending');
      revealObserver.observe(element);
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
        panels.forEach(function (panel, panelIndex) {
          var selected = panelIndex === index;
          panel.hidden = !selected;
          panel.classList.toggle('is-selected', selected);
        });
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
    var activeSection = null;
    var hoveredLink = null;
    var focusedLink = null;
    var contactLink = document.querySelector('.nav-contact');
    function positionIndicator() {
      var target = hoveredLink || focusedLink || activeLink;
      if (!target) { indicator.style.opacity = '0'; return; }
      var bounds = target.getBoundingClientRect();
      var offset = bounds.left - menu.getBoundingClientRect().left;
      indicator.style.opacity = '1';
      indicator.style.width = bounds.width + 'px';
      indicator.style.transform = 'translateX(' + offset + 'px)';
    }
    function setActive(id) {
      if (id === activeSection) return false;
      activeSection = id;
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
      return true;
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
    var header = document.querySelector('.site-header');
    function updateSection() {
      if (!work) return false;
      var line = header.getBoundingClientRect().bottom + 36;
      var id = '';
      if (work.getBoundingClientRect().top <= line) id = 'work';
      var openSourceBounds = openSource && openSource.getBoundingClientRect();
      if (openSourceBounds && openSourceBounds.top <= line && openSourceBounds.bottom > line) id = 'open-source';
      if (about && about.getBoundingClientRect().top <= line) id = 'about';
      var contactBounds = contact && contact.getBoundingClientRect();
      if (contactBounds && (contactBounds.top <= line || (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2 && contactBounds.top < window.innerHeight))) id = 'contact';
      return setActive(id);
    }
    var navFrame = 0;
    var resizePending = true;
    function scheduleNav() {
      if (navFrame) return;
      navFrame = requestAnimationFrame(function () {
        navFrame = 0;
        var sectionChanged = updateSection();
        if (sectionChanged || resizePending) {
          resizePending = false;
          positionIndicator();
        }
      });
    }
    function scheduleResize() {
      resizePending = true;
      scheduleNav();
    }
    window.addEventListener('scroll', scheduleNav, { passive: true });
    window.addEventListener('resize', scheduleResize);
    window.addEventListener('hashchange', scheduleNav);
    window.addEventListener('pageshow', scheduleResize);
    if ('ResizeObserver' in window) new ResizeObserver(scheduleResize).observe(menu);
    menu.classList.add('has-indicator');
    scheduleNav();
  }

  function initWordmark() {
    var logo = document.querySelector('[data-wordmark]');
    if (!logo) return;

    var art = logo.querySelector('.wordmark__art');
    var toggle = logo.parentElement.querySelector('[data-wordmark-motion]');
    var status = logo.parentElement.querySelector('[data-wordmark-motion-status]');
    var desktop = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
    var touch = window.matchMedia('(any-pointer: coarse)');
    var Orientation = window.DeviceOrientationEvent;
    var pointer;
    var frame = 0;
    var previousScroll = window.scrollY;
    var scrollTilt = 0;
    var scrollTimer;
    var motionEnabled = false;
    var neutral;
    var tiltX = 0;
    var tiltY = 0;
    var motionTimer;
    var statusTimer;

    function clamp(value) { return Math.max(-1, Math.min(1, value)); }

    function render() {
      frame = 0;
      var x = tiltX;
      var y = tiltY;
      if (pointer) {
        var bounds = logo.getBoundingClientRect();
        x = clamp((pointer.clientX - bounds.left) / bounds.width * 2 - 1);
        y = clamp((pointer.clientY - bounds.top) / bounds.height * 2 - 1);
      }
      art.style.setProperty('--wordmark-pitch', (-y * 22 + scrollTilt * 15).toFixed(1) + 'deg');
      art.style.setProperty('--wordmark-yaw', (x * 26 + scrollTilt * 12).toFixed(1) + 'deg');
      art.style.setProperty('--wordmark-bank', (x * 5 - scrollTilt * 4).toFixed(1) + 'deg');
      art.style.setProperty('--wordmark-glint-x', Math.round(50 + x * 44 + scrollTilt * 12) + '%');
      art.style.setProperty('--wordmark-glint-y', Math.round(50 + y * 35) + '%');
      art.style.setProperty('--wordmark-light', Math.min(.78, Math.hypot(x,y) * .65 + Math.abs(scrollTilt) * .52).toFixed(2));
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(render);
    }

    function resetScroll() {
      clearTimeout(scrollTimer);
      scrollTilt = 0;
      schedule();
    }

    logo.addEventListener('pointermove', function (event) {
      if (reducedMotion.matches || event.pointerType === 'touch') return;
      pointer = event;
      schedule();
    }, { passive: true });
    logo.addEventListener('pointerleave', function () {
      pointer = null;
      schedule();
    });
    window.addEventListener('scroll', function () {
      var delta = window.scrollY - previousScroll;
      previousScroll = window.scrollY;
      if (!delta || !desktop.matches || reducedMotion.matches) return;
      scrollTilt = clamp(delta / 36);
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(resetScroll, 150);
      schedule();
    }, { passive: true });

    function showStatus(message) {
      clearTimeout(statusTimer);
      status.textContent = message;
      if (message) statusTimer = setTimeout(function () { status.textContent = ''; }, 3800);
    }

    function onOrientation(event) {
      if (!Number.isFinite(event.beta) || !Number.isFinite(event.gamma)) return;
      clearTimeout(motionTimer);
      var angle = window.screen.orientation ? window.screen.orientation.angle : (window.orientation || 0);
      // Calibrate to the way the visitor is holding their phone, including after rotation.
      if (!neutral || neutral.angle !== angle) neutral = { beta: event.beta, gamma: event.gamma, angle: angle };
      var beta = ((event.beta - neutral.beta + 540) % 360 - 180) / 24;
      var gamma = (event.gamma - neutral.gamma) / 24;
      var radians = angle * Math.PI / 180;
      var x = Math.round(clamp(gamma * Math.cos(radians) + beta * Math.sin(radians)) * 20) / 20;
      var y = Math.round(clamp(beta * Math.cos(radians) - gamma * Math.sin(radians)) * 20) / 20;
      if (x === tiltX && y === tiltY) return;
      tiltX = x;
      tiltY = y;
      schedule();
    }

    function syncSensor() {
      window.removeEventListener('deviceorientation', onOrientation);
      clearTimeout(motionTimer);
      neutral = null;
      tiltX = tiltY = 0;
      schedule();
      if (!motionEnabled || document.hidden) return;
      window.addEventListener('deviceorientation', onOrientation, { passive: true });
      motionTimer = setTimeout(function () {
        setMotion(false);
        showStatus('Phone motion is unavailable.');
      }, 2500);
    }

    function setMotion(enabled) {
      motionEnabled = enabled;
      toggle.setAttribute('aria-pressed', String(enabled));
      syncSensor();
    }

    function updateControl() {
      toggle.hidden = reducedMotion.matches || !touch.matches || !window.isSecureContext || !Orientation;
      if (toggle.hidden && motionEnabled) setMotion(false);
      if (reducedMotion.matches) {
        pointer = null;
        resetScroll();
        showStatus('');
      }
    }

    toggle.addEventListener('click', async function () {
      showStatus('');
      if (motionEnabled) { setMotion(false); return; }
      toggle.disabled = true;
      try {
        if (typeof Orientation.requestPermission === 'function' && await Orientation.requestPermission() !== 'granted') {
          showStatus('Motion access was declined.');
          return;
        }
        if (!toggle.hidden) setMotion(true);
      } catch (error) {
        showStatus('Phone motion is unavailable.');
      } finally {
        toggle.disabled = false;
      }
    });
    document.addEventListener('visibilitychange', function () {
      pointer = null;
      previousScroll = window.scrollY;
      resetScroll();
      if (motionEnabled) syncSensor();
    });
    if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', updateControl);
    if (touch.addEventListener) touch.addEventListener('change', updateControl);
    updateControl();
  }
  initWordmark();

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
