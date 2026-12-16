// Small enhancements. The page works without this file.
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
        await navigator.share({ title: 'Remry', text: 'Remry: AI memory you can browse and manage', url: LINK });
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
    const tail = ' Works with Claude desktop, Cowork and Claude Code.';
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
      send.innerHTML = '<span class="btn-label">Send it to my computer</span><span class="btn-sub">Mac or Windows · free</span>';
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
    if (window.matchMedia('(max-width: 640px)').matches) video.poster = '/images/demo-poster-m.webp?v=ae71a0f7';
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
