// Small enhancements. The page works without this file.

// A heading's words, without its Pro tag, on one line.
const headingText = (h) => {
  if (!h) return '';
  const c = h.cloneNode(true);
  c.querySelectorAll('.pro-tag').forEach((t) => t.remove());
  return c.textContent.replace(/\s+/g, ' ').trim();
};
(() => {
  const MAC = 'https://github.com/remry-ai/remry/releases/latest/download/Remry-macos-arm64.dmg';
  const WIN = 'https://github.com/remry-ai/remry/releases/latest/download/Remry-windows-x64-setup.exe';

  // Point the hero's Download button at the visitor's platform.
  const platform = () => {
    const p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
    const ua = navigator.userAgent || '';
    if (/android|iphone|ipad|ipod/i.test(ua) || (/Mac/.test(p) && navigator.maxTouchPoints > 1)) return 'mobile';
    if (/win/i.test(p) || /Windows/.test(ua)) return 'windows';
    if (/mac/i.test(p) || /Macintosh/.test(ua)) return 'mac';
    return 'other';
  };

  // The phone's share sheet, so people can send remry.ai to themselves (email, notes, AirDrop).
  // Without it, copy the link and say so. Nothing is collected or sent anywhere by the site.
  const LINK = 'https://remry.ai/';
  const sendLink = async (button, status) => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Remry', text: 'Remry: local AI memory you can browse and manage', url: LINK });
      } catch { /* closed the share sheet */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(LINK);
      button.querySelector('.btn-sub').textContent = 'Link copied';
      status.textContent = 'Link copied: remry.ai. Paste it somewhere you’ll see it on your computer.';
    } catch {
      status.textContent = 'Open remry.ai on your Mac or Windows computer to download it.';
    }
  };

  const primary = document.getElementById('download-primary');
  const alt = document.getElementById('download-alt');
  const kind = platform();
  if (primary && alt) {
    const label = primary.querySelector('.btn-label');
    const sub = primary.querySelector('.btn-sub');
    const tail = ' Works best with Claude desktop, Cowork and Claude Code.';
    if (kind === 'windows') {
      primary.href = WIN;
      primary.dataset.platform = 'windows';
      label.textContent = 'Download for Windows';
      sub.textContent = 'x64 · free';
      alt.innerHTML = `Also for <a href="${MAC}" data-track="download-hero-alt" data-platform="mac">Mac (Apple silicon)</a>.${tail}`;
    } else if (kind === 'mobile') {
      // Phones can't run it: offer to send the link to the visitor's computer, however they like.
      // A <button>, since it doesn't go anywhere; the click handler below tracks it.
      const send = document.createElement('button');
      send.type = 'button';
      send.id = primary.id;
      send.className = primary.className;
      send.dataset.track = 'send-to-computer';
      send.innerHTML = '<span class="btn-label">Send a link to download later</span><span class="btn-sub">Mac or Windows · free</span>';
      primary.replaceWith(send);
      alt.textContent = 'Remry runs on your computer. Send yourself the link, or follow along and install it later.';
      alt.setAttribute('aria-live', 'polite');
      send.addEventListener('click', () => sendLink(send, alt));
    } else if (kind === 'other') {
      // Linux can't run it: send them to the section with both installers.
      primary.href = '#get-started';
      primary.dataset.platform = '';
      label.textContent = 'Get it for Mac or Windows';
      sub.textContent = 'Free';
      alt.textContent = 'Remry runs on Apple silicon Macs and Windows (x64).';
    }
  }

  // The demo loops silently; honour reduced motion and offer a pause button.
  const video = document.getElementById('demo-video');
  const toggle = document.getElementById('demo-toggle');
  if (video && toggle) {
    toggle.hidden = false;
    // Phones get the demo recorded at phone width (its <source> has a media query); match its poster.
    if (window.matchMedia('(max-width: 640px)').matches) video.poster = '/images/demo-poster-m.webp?v=a0c5cc2b';
    const sync = () => {
      const paused = video.paused;
      toggle.textContent = paused ? 'Play' : 'Pause';
      toggle.setAttribute('aria-pressed', String(paused));
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.removeAttribute('autoplay');
      video.pause();
    }
    toggle.addEventListener('click', () => (video.paused ? video.play() : video.pause()));

    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    sync();
  }

  // Analytics events: anything with data-track. `remryTrack` is defined in analytics.js.
  document.addEventListener('click', (e) => {
    const el = e.target instanceof Element && e.target.closest('a[data-track], button[data-track]');
    if (el && window.remryTrack) window.remryTrack(el.dataset.track, el.dataset.platform ? { platform: el.dataset.platform } : {});
  });
  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (form instanceof HTMLFormElement && form.dataset.track && window.remryTrack) window.remryTrack(form.dataset.track);
  });
})();

// "Follow along" links jump to the footer signup and put the cursor in the email box.
(() => {
  const email = document.getElementById('email');
  if (!email) return;
  const focusEmail = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('subscribe').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    email.focus({ preventScroll: true });
  };
  document.querySelectorAll('a[href="#subscribe"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      history.replaceState(null, '', '#subscribe');
      focusEmail();
    }),
  );
  // A shared link to remry.ai/#subscribe lands on the form too.
  if (location.hash === '#subscribe') {
    // After the browser's own jump to the anchor, which would otherwise win.
    const later = () => setTimeout(focusEmail, 50);
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later);
  }
})();

// "How it works" swipes sideways on phones (styles.css): dots under it show which step is
// in view, and tapping one scrolls to it. Hidden on wider screens, where all four show.
(() => {
  const list = document.querySelector('.points');
  if (!list) return;
  const cards = [...list.children];
  const dots = document.createElement('div');
  dots.className = 'points-dots';
  const buttons = cards.map((card, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Step ${i + 1}: ${headingText(card.querySelector('h3'))}`);
    b.addEventListener('click', () => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      list.scrollTo({ left: card.offsetLeft - list.firstElementChild.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
    });
    dots.append(b);
    return b;
  });
  list.after(dots);

  // The card whose left edge is nearest the row's; the last one once the row is scrolled to its end.
  const update = () => {
    const atEnd = list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
    const start = list.scrollLeft + list.firstElementChild.offsetLeft;
    let current = 0;
    cards.forEach((c, i) => { if (Math.abs(c.offsetLeft - start) < Math.abs(cards[current].offsetLeft - start)) current = i; });
    if (atEnd) current = cards.length - 1;
    buttons.forEach((b, i) => b.setAttribute('aria-current', String(i === current)));
  };
  let queued = false;
  list.addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  }, { passive: true });
  update();
})();

// Screenshots open in a carousel: tapping any one shows them all full size, starting with it.
// Arrows, swipes and the keyboard move between them; Escape, the close button or the backdrop
// closes it. Without this script the links still open each image on its own.
(() => {
  const links = [...document.querySelectorAll('a.zoom')];
  if (!links.length || !window.HTMLDialogElement) return;

  const slides = links.map((link) => {
    const pic = link.querySelector('picture').cloneNode(true);
    pic.querySelectorAll('source:not([media])').forEach((s) => s.setAttribute('sizes', 'min(1600px, 94vw)'));
    const img = pic.querySelector('img');
    img.removeAttribute('loading');
    const title = headingText(link.closest('li, article, figure')?.querySelector('h3'));
    return { pic, title, alt: img.alt };
  });

  const dialog = document.createElement('dialog');
  dialog.className = 'viewer';
  dialog.setAttribute('aria-label', 'Screenshots');
  dialog.innerHTML = `
    <div class="viewer-top">
      <p class="viewer-count" aria-live="polite"></p>
      <button type="button" class="viewer-close" aria-label="Close">×</button>
    </div>
    <div class="viewer-stage"></div>
    <p class="viewer-caption"><strong></strong> <span></span></p>
    <button type="button" class="viewer-nav viewer-prev" aria-label="Previous screenshot">‹</button>
    <button type="button" class="viewer-nav viewer-next" aria-label="Next screenshot">›</button>`;
  document.body.append(dialog);

  const stage = dialog.querySelector('.viewer-stage');
  const count = dialog.querySelector('.viewer-count');
  const capTitle = dialog.querySelector('.viewer-caption strong');
  const capAlt = dialog.querySelector('.viewer-caption span');
  let index = 0;

  const show = (i) => {
    index = (i + slides.length) % slides.length;
    const s = slides[index];
    stage.replaceChildren(s.pic);
    count.textContent = `${index + 1} / ${slides.length}`;
    capTitle.textContent = s.title;
    capAlt.textContent = s.alt;
  };

  links.forEach((link, i) => link.addEventListener('click', (e) => {
    e.preventDefault();
    show(i);
    dialog.showModal();
    if (window.remryTrack) window.remryTrack('screenshot-open', { screenshot: slides[i].title });
  }));

  dialog.querySelector('.viewer-close').addEventListener('click', () => dialog.close());
  dialog.querySelector('.viewer-prev').addEventListener('click', () => show(index - 1));
  dialog.querySelector('.viewer-next').addEventListener('click', () => show(index + 1));
  // A click on the backdrop (the dialog itself, outside its children) closes it.
  dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target === stage) dialog.close(); });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
  });

  // Swipe left or right on touch screens.
  let startX = null;
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') startX = e.clientX; });
  stage.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener('pointercancel', () => { startX = null; });

  // Stop the page scrolling behind it.
  dialog.addEventListener('close', () => document.documentElement.classList.remove('viewer-open'));
  links.forEach((link) => link.addEventListener('click', () => document.documentElement.classList.add('viewer-open')));
})();
