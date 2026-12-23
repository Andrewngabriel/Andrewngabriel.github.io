(function () {
  'use strict';

  var root = document.querySelector('[data-portfolio]');
  var dataElement = document.getElementById('portfolio-data');
  if (!root || !dataElement) return;

  var items = JSON.parse(dataElement.textContent);
  var total = items.length;
  var base = root.dataset.base || '/';
  var siteTitle = root.dataset.siteTitle || 'Andrew Gabriel';
  var homeTitle = root.dataset.homeTitle || document.title;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  var light = root.querySelector('.ambient').getContext('2d');
  var lightTimer;
  var plates = Array.from(root.querySelectorAll('[data-plate]'));
  var railItems = Array.from(root.querySelectorAll('[data-rail-item]'));
  var indexRows = Array.from(root.querySelectorAll('[data-index-row]'));
  var brand = root.querySelector('main [data-brand]');
  var openLinks = Array.from(root.querySelectorAll('[data-open]'));
  var baseLayers = Array.from(root.querySelectorAll('[data-base-layer]'));
  var countElement = root.querySelector('[data-count]');
  var kindElement = root.querySelector('[data-kind]');
  var creditElement = root.querySelector('[data-credit]');
  var clockElement = root.querySelector('[data-clock]');
  var sheets = {
    index: root.querySelector('[data-sheet="index"]'),
    info: root.querySelector('[data-sheet="info"]')
  };
  var template = document.getElementById('portfolio-project-template');
  var article = root.querySelector('[data-project-page]');
  var main = root.querySelector('#main');

  var current = Number(root.dataset.current) || 0;
  var panel = null;
  var projectOpen = !!article;
  var opener = null;
  var closeTimer = 0;
  var pendingSelection = null;

  function pad(number) { return (number < 10 ? '0' : '') + number; }
  function wrap(index) { return ((index % total) + total) % total; }
  function isPlainClick(event) { return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey; }

  // Keep the outgoing frame still until its card has cleared the stack.
  function play(video) {
    if (reducedMotion.matches) return;
    var promise = video.play();
    if (promise && promise.catch) promise.catch(function () {});
  }
  function makeVideo(item) {
    var video = document.createElement('video');
    video.className = 'pv';
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    video.preload = 'auto';
    video.poster = item.cover;
    video.addEventListener('playing', function () {
      video.classList.add('is-playing');
    }, { once: true });
    video.src = item.video;
    return video;
  }

  // Blend samples over time to soften abrupt changes in the footage.
  function sampleLight() {
    var plate = plates[current];
    var video = plate.querySelector('video');
    var source = video && video.readyState >= 2 ? video : plate.querySelector('img');
    if (source === video || source.naturalWidth) {
      light.globalAlpha = .24;
      light.drawImage(source, 0, 0, light.canvas.width, light.canvas.height);
    }
    if (video && !video.paused) lightTimer = setTimeout(sampleLight, 100);
  }

  function syncMedia() {
    clearTimeout(lightTimer);
    var active = !document.hidden && !panel && !reducedMotion.matches;
    var surface = projectOpen ? article.querySelector('[data-slot="hero"]') : plates[current];
    if (active && !surface.querySelector('video')) surface.appendChild(makeVideo(items[current]));
    root.querySelectorAll('video.pv').forEach(function (video) {
      if (active && video.parentElement === surface) play(video);
      else video.pause();
    });
    if (active && !projectOpen && light) sampleLight();
  }
  document.addEventListener('visibilitychange', syncMedia);
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', syncMedia);

  // Cards: the front card faces forward, the rest recede in a stack.
  function plateStyle(distance) {
    if (distance === 0) return { transform: 'translate3d(0,0,0) rotateX(0deg)', opacity: 1, z: 20 };
    if (distance === total - 1) return { transform: 'translate3d(0,18%,120px) rotateX(-96deg)', opacity: 0, z: 21 };
    if (distance > 4) return { transform: 'translate3d(0,-50%,-1500px) rotateX(40deg)', opacity: 0, z: 20 - distance };
    return { transform: 'translate3d(0,' + (distance * -9) + '%,' + (distance * -300) + 'px) rotateX(' + (distance * 8) + 'deg)', opacity: 1 - distance * 0.22, z: 20 - distance };
  }
  function loadCover(index, priority) {
    var image = plates[index].querySelector('img');
    if (image.complete && image.naturalWidth) return image;
    if (priority) image.fetchPriority = 'high';
    if (!image.hasAttribute('src')) {
      image.onload = function () { delete image.dataset.cover; };
      image.onerror = function () { image.removeAttribute('src'); };
      image.src = image.dataset.cover;
    }
    return image;
  }

  function renderPlates() {
    plates.forEach(function (plate, index) {
      var distance = (index - current + total) % total;
      if (!projectOpen && (distance <= 4 || distance === total - 1)) loadCover(index, distance === 0);
      var style = plateStyle(distance);
      plate.style.transform = style.transform;
      plate.style.opacity = style.opacity;
      plate.style.zIndex = style.z;
      plate.classList.toggle('is-receding', distance === 1 && plate.classList.contains('is-front'));
      plate.classList.toggle('is-leaving', distance === total - 1);
      plate.classList.toggle('is-front', distance === 0);
      var video = plate.querySelector('video');
      if (!video) return;
      if (distance === 0) {
        clearTimeout(video.releaseTimer);
        video.releaseTimer = null;
      } else if (!video.releaseTimer) {
        video.pause();
        if (reducedMotion.matches) video.remove();
        else video.releaseTimer = setTimeout(function () { video.remove(); }, 560);
      }
    });
  }

  var brands = document.getElementById('portfolio-brands').content;
  function setBrand(element, item) {
    if (element.dataset.brand === item.slug) return;
    var source = brands.querySelector('[data-brand="' + item.slug + '"]');
    element.dataset.brand = item.slug;
    element.replaceChildren(...source.cloneNode(true).childNodes);
  }

  function render() {
    var item = items[current];
    document.documentElement.style.setProperty('--hue', item.hue);
    renderPlates();
    railItems.forEach(function (link, index) {
      link.classList.toggle('is-current', index === current);
      [link, indexRows[index]].forEach(function (entry) {
        if (index === current) entry.setAttribute('aria-current', 'true');
        else entry.removeAttribute('aria-current');
      });
    });
    countElement.textContent = pad(current + 1);
    kindElement.textContent = item.kind;
    creditElement.textContent = item.credit;
    setBrand(brand, item);
    openLinks.forEach(function (link) { link.setAttribute('href', item.url); });
  }

  function selectProject(next) {
    if (next === current) { closePanel(); return; }
    current = next;
    closePanel();
    render();
    if (projectOpen) {
      fillProject();
      syncProjectChrome();
    }
    syncMedia();
  }

  // Keep the current card visible until an uncached selection is ready.
  function go(index) {
    var next = wrap(index);
    pendingSelection = null;
    if (projectOpen || next === current) {
      selectProject(next);
      return;
    }
    var image = loadCover(next, true);
    if (image.complete && image.naturalWidth) {
      selectProject(next);
      return;
    }
    var selection = { index: next };
    pendingSelection = selection;
    image.decode().then(function () {
      if (pendingSelection !== selection) return;
      pendingSelection = null;
      selectProject(next);
    }, function () {
      if (pendingSelection === selection) pendingSelection = null;
    });
  }

  function stepProject(direction) {
    go((pendingSelection ? pendingSelection.index : current) + direction);
  }

  // Layers: the project page and the sheets take over the screen, so the page behind goes inert.
  function lockBase(locked) {
    baseLayers.forEach(function (layer) {
      if (locked) layer.setAttribute('inert', ''); else layer.removeAttribute('inert');
    });
  }

  function openSheet(name) {
    pendingSelection = null;
    var sheet = sheets[name];
    if (!sheet || projectOpen || panel === name) return;
    closePanel();
    opener = document.activeElement;
    sheet.classList.remove('closing');
    sheet.inert = false;
    sheet.hidden = false;
    sheet.scrollTop = 0;
    panel = name;
    lockBase(true);
    syncMedia();
    if (name === 'info') updateClock();
    var close = sheet.querySelector('[data-close-sheet]');
    if (close) close.focus({ preventScroll: true });
  }
  function closePanel() {
    if (!panel) return;
    pendingSelection = null;
    var sheet = sheets[panel];
    sheet.inert = true;
    sheet.classList.add('closing');
    function finish() {
      if (!sheet.classList.contains('closing')) return;
      sheet.hidden = true;
      sheet.classList.remove('closing');
    }
    var exit = sheet.getAnimations().find(function (animation) {
      return animation.animationName === 'closep';
    });
    if (exit) exit.finished.then(finish, finish);
    else finish();
    panel = null;
    syncMedia();
    lockBase(false);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
    opener = null;
  }

  // Project page
  function slotOf(name) { return article.querySelector('[data-slot="' + name + '"]'); }

  function fillProject() {
    var item = items[current];
    var next = items[wrap(current + 1)];
    slotOf('no').textContent = pad(current + 1) + ' / ' + total;
    var cover = slotOf('cover');
    cover.setAttribute('src', item.cover);
    cover.setAttribute('width', '1280');
    cover.setAttribute('height', '720');
    setBrand(article.querySelector('[data-brand]'), item);
    slotOf('text').textContent = item.text;
    slotOf('kind').textContent = item.kind;
    slotOf('credit-label').textContent = item.creditLabel;
    slotOf('credit').textContent = item.credit.replace(/^With /, '');
    slotOf('stack').textContent = item.stack;
    slotOf('stack-wrap').hidden = !item.stack;
    var live = slotOf('live');
    var archived = slotOf('archived');
    if (item.href) {
      slotOf('link-label').textContent = item.linkLabel;
      live.setAttribute('href', item.href);
      live.hidden = false;
      archived.hidden = true;
    } else {
      live.removeAttribute('href');
      live.hidden = true;
      archived.hidden = false;
    }
    slotOf('part').textContent = item.part;
    slotOf('part-wrap').hidden = !item.part;
    var shots = slotOf('shots');
    var shown = Array.from(shots.querySelectorAll('img')).map(function (image) { return image.getAttribute('src'); }).join('|');
    if (shown !== item.shots.join('|')) {
      shots.textContent = '';
      item.shots.forEach(function (source) {
        var image = document.createElement('img');
        image.src = source;
        image.alt = '';
        image.loading = 'lazy';
        image.decoding = 'async';
        shots.appendChild(image);
      });
    }
    shots.hidden = !item.shots.length;
    slotOf('next-name').textContent = next.name;
    article.querySelector('[data-next-project]').setAttribute('href', next.url);
    var hero = slotOf('hero');
    var video = hero.querySelector('video');
    if (video) video.remove();
  }

  function syncProjectChrome() {
    document.title = items[current].name + ' | ' + siteTitle;
    history.replaceState(history.state, '', items[current].url);
  }

  function bindArticle() {
    article.querySelector('[data-close]').addEventListener('click', function (event) {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      requestCloseProject();
    });
    article.querySelector('[data-next-project]').addEventListener('click', function (event) {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      nextProject();
    });
  }

  function openProject(push) {
    pendingSelection = null;
    if (panel) closePanel();
    clearTimeout(closeTimer);
    if (!article) {
      article = template.content.firstElementChild.cloneNode(true);
      root.appendChild(article);
      bindArticle();
    }
    opener = document.activeElement;
    article.hidden = false;
    article.classList.remove('closing');
    article.scrollTop = 0;
    projectOpen = true;
    fillProject();
    syncMedia();
    lockBase(true);
    document.title = items[current].name + ' | ' + siteTitle;
    if (push) history.pushState({ portfolio: 'project' }, '', items[current].url);
    article.querySelector('[data-close]').focus({ preventScroll: true });
  }

  function closeProject() {
    if (!projectOpen) return;
    projectOpen = false;
    renderPlates();
    syncMedia();
    document.title = homeTitle;
    lockBase(false);
    var finished = article;
    function finish() {
      if (projectOpen) return;
      finished.hidden = true;
      finished.classList.remove('closing');
      var video = finished.querySelector('video');
      if (video) video.remove();
      if (opener && opener.focus) opener.focus({ preventScroll: true });
      else if (main) main.focus({ preventScroll: true });
      opener = null;
    }
    if (reducedMotion.matches) {
      finish();
    } else {
      finished.classList.add('closing');
      closeTimer = setTimeout(finish, 640);
    }
  }

  // A project opened from the carousel has a history entry to go back to; one loaded directly does not.
  function requestCloseProject() {
    if (history.state && history.state.portfolio === 'project') {
      history.back();
    } else {
      history.pushState({ portfolio: 'home' }, '', base);
      closeProject();
    }
  }

  function nextProject() {
    var inner = article.querySelector('[data-proj-in]');
    var swapped = inner.classList.contains('sw1');
    inner.classList.toggle('sw1', !swapped);
    inner.classList.toggle('sw0', swapped);
    go(current + 1);
    article.scrollTop = 0;
  }

  window.addEventListener('popstate', function () {
    pendingSelection = null;
    var match = location.pathname.match(/\/work\/([^/]+)\/?$/);
    var index = match ? items.findIndex(function (item) { return item.slug === match[1]; }) : -1;
    if (index >= 0) {
      if (index !== current) selectProject(index);
      if (!projectOpen) openProject(false);
    } else {
      closeProject();
      closePanel();
    }
  });

  // Clicks
  root.addEventListener('click', function (event) {
    var target = event.target.closest('[data-open-sheet], [data-close-sheet], [data-prev], [data-next], [data-open], [data-rail-item], [data-index-row]');
    if (!target || !root.contains(target)) return;
    if (target.hasAttribute('data-open-sheet')) { openSheet(target.getAttribute('data-open-sheet')); return; }
    if (target.hasAttribute('data-close-sheet')) { closePanel(); return; }
    if (target.hasAttribute('data-prev')) { stepProject(-1); return; }
    if (target.hasAttribute('data-next')) { stepProject(1); return; }
    if (!isPlainClick(event)) return;
    event.preventDefault();
    if (target.hasAttribute('data-open')) openProject(true);
    else if (target.hasAttribute('data-rail-item')) go(railItems.indexOf(target));
    else if (target.hasAttribute('data-index-row')) go(Number(target.getAttribute('data-index-row')));
  });

  // Keyboard
  document.addEventListener('keydown', function (event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape') {
      if (projectOpen) { event.preventDefault(); requestCloseProject(); }
      else if (panel) { event.preventDefault(); closePanel(); }
      return;
    }
    if (projectOpen || panel) return;
    var target = event.target;
    if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') { event.preventDefault(); stepProject(-1); }
    else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') { event.preventDefault(); stepProject(1); }
  });

  // Wheel and swipe
  var lastWheel = 0;
  root.addEventListener('wheel', function (event) {
    if (panel || projectOpen || Math.abs(event.deltaY) < 12) return;
    var now = Date.now();
    if (now - lastWheel < 700) return;
    lastWheel = now;
    stepProject(event.deltaY > 0 ? 1 : -1);
  }, { passive: true });

  var touchStart = null;
  root.addEventListener('touchstart', function (event) {
    touchStart = !panel && !projectOpen && event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  root.addEventListener('touchcancel', function () {
    touchStart = null;
  }, { passive: true });
  root.addEventListener('touchend', function (event) {
    var start = touchStart;
    touchStart = null;
    if (!start || panel || projectOpen || event.touches.length) return;
    var end = event.changedTouches[0];
    var dx = start.clientX - end.clientX;
    var dy = start.clientY - end.clientY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) stepProject(dx > 0 ? 1 : -1);
  }, { passive: true });

  function updateClock() {
    clockElement.textContent = new Date().toLocaleTimeString('en-US', {
      timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit'
    });
  }

  // Start. The cards are placed without a transition so they do not fly in on load.
  root.classList.add('is-static');
  if (article) {
    bindArticle();
    lockBase(true);
    fillProject();
    article.querySelector('[data-close]').focus({ preventScroll: true });
  }
  render();
  syncMedia();
  updateClock();
  setInterval(updateClock, 30000);
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { root.classList.remove('is-static'); });
  });
  if (location.hash === '#info') openSheet('info');
  window.addEventListener('hashchange', function () {
    if (location.hash === '#info') openSheet('info');
  });
})();
