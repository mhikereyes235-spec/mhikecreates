/* ============ PAGE ROUTING (Home / Photo / Video / Design) ============ */
const pages = document.querySelectorAll('.page');
const navLinks = document.querySelectorAll('[data-page]');
const header = document.getElementById('siteHeader');
const nav = document.getElementById('nav');
const menuToggle = document.getElementById('menuToggle');

function showPage(id, pushHash = true) {
  if (!document.getElementById(id)) id = 'home';
  pages.forEach(p => p.classList.toggle('active', p.id === id));
  navLinks.forEach(a => a.classList.toggle('active', a.dataset.page === id && id !== 'home'));
  document.body.classList.toggle('on-home', id === 'home');
  if (pushHash && location.hash !== '#' + id) history.pushState(null, '', '#' + id);
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  closeMenu();
  updateHeader();
}

navLinks.forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    showPage(a.dataset.page);
  });
});

window.addEventListener('popstate', () => showPage(location.hash.slice(1) || 'home', false));

/* ============ HEADER BEHAVIOR ============ */
function updateHeader() {
  header.classList.toggle('scrolled', window.scrollY > 40);
}
window.addEventListener('scroll', updateHeader, { passive: true });

function closeMenu() {
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}
menuToggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});

/* ============ MISSING IMAGE PLACEHOLDERS ============ */
// If an image file isn't in /images yet, show a neat gray placeholder instead of a broken icon.
document.querySelectorAll('.gallery img, .design-grid img').forEach(img => {
  const fig = img.closest('figure');
  const markMissing = () => {
    fig.classList.add('missing');
    fig.dataset.label = (img.alt || 'IMAGE').toUpperCase();
    img.removeAttribute('data-lightbox');
  };
  img.addEventListener('error', markMissing);
  if (img.complete && img.naturalWidth === 0) markMissing();
});
document.querySelectorAll('.hero-photo, .about-photo img').forEach(img => {
  img.addEventListener('error', () => (img.style.display = 'none'));
});

/* ============ LIGHTBOX (photos + designs) ============ */
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
let group = [];
let index = 0;

function openLightbox(img) {
  const container = img.closest('.page');
  group = [...container.querySelectorAll('img[data-lightbox]')];
  index = group.indexOf(img);
  setLightbox();
  lightbox.classList.add('open');
  lightbox.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function setLightbox() {
  lightboxImg.src = group[index].src;
  lightboxImg.alt = group[index].alt;
}
function step(dir) {
  index = (index + dir + group.length) % group.length;
  setLightbox();
}
function closeLightbox() {
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

document.addEventListener('click', e => {
  const img = e.target.closest('img[data-lightbox]');
  if (img) openLightbox(img);
});
lightbox.querySelector('.modal-close').addEventListener('click', closeLightbox);
lightbox.querySelector('.prev').addEventListener('click', () => step(-1));
lightbox.querySelector('.next').addEventListener('click', () => step(1));
lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });

/* ============ VIDEO MODAL ============ */
const videoModal = document.getElementById('videoModal');
const videoWrap = document.getElementById('videoWrap');

function toEmbed(url) {
  // YouTube
  let m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/);
  if (m) return `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0`;
  // Google Drive
  m = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (m) return `https://drive.google.com/file/d/${m[1]}/preview`;
  // Vimeo
  m = url.match(/vimeo\.com\/(\d+)/);
  if (m) return `https://player.vimeo.com/video/${m[1]}?autoplay=1`;
  return null;
}

function openVideo(src, vertical) {
  videoWrap.innerHTML = '';
  videoWrap.classList.toggle('vertical', vertical);
  const embed = toEmbed(src);

  if (embed) {
    const f = document.createElement('iframe');
    f.src = embed;
    f.allow = 'autoplay; fullscreen; picture-in-picture';
    f.allowFullscreen = true;
    videoWrap.appendChild(f);
  } else {
    const v = document.createElement('video');
    v.src = src;
    v.controls = true;
    v.autoplay = true;
    v.playsInline = true;
    v.addEventListener('error', () => {
      videoWrap.innerHTML = '<div class="video-msg">VIDEO FILE NOT FOUND<br>Add it to the /videos folder</div>';
    });
    videoWrap.appendChild(v);
  }
  videoModal.classList.add('open');
  videoModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function closeVideo() {
  videoModal.classList.remove('open');
  videoModal.setAttribute('aria-hidden', 'true');
  videoWrap.innerHTML = ''; // stops playback
  document.body.style.overflow = '';
}

document.querySelectorAll('.video-card').forEach(card => {
  card.addEventListener('click', () => {
    const src = card.dataset.video;
    if (!src) return;
    openVideo(src, !card.classList.contains('landscape'));
  });
});
videoModal.querySelector('.modal-close').addEventListener('click', closeVideo);
videoModal.addEventListener('click', e => { if (e.target === videoModal) closeVideo(); });

/* ============ HOVER-TO-PLAY PREVIEWS ============ */
// Each video tile plays (muted, looping) only while the cursor is on it.
// Click still opens the full player with sound.
document.querySelectorAll('.video-card').forEach(card => {
  const src = card.dataset.video;
  if (!src || toEmbed(src)) return; // YouTube/Vimeo/Drive links can't preview on hover

  const v = document.createElement('video');
  v.src = src + '#t=0.1';        // shows the first frame as the thumbnail
  v.muted = true;
  v.loop = true;
  v.playsInline = true;
  v.preload = 'metadata';
  v.setAttribute('aria-hidden', 'true');
  v.addEventListener('error', () => v.remove()); // file missing: keep the gray tile
  card.prepend(v);

  card.addEventListener('mouseenter', () => {
    if (!v.isConnected) return;
    card.classList.add('playing');
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  });
  card.addEventListener('mouseleave', () => {
    if (!v.isConnected) return;
    card.classList.remove('playing');
    v.pause();
    v.currentTime = 0.1;
  });
});

/* ============ KEYBOARD ============ */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeLightbox(); closeVideo(); closeMenu(); }
  if (lightbox.classList.contains('open')) {
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  }
});

/* ============ OPENING ANIMATION ============ */
(function () {
  const intro = document.getElementById('intro');
  const logo = document.getElementById('introLogo');
  if (!intro) return;

  const finish = () => {
    if (intro.classList.contains('done')) return;
    intro.classList.add('done');                    // slides up
    document.body.classList.remove('intro-active'); // starts the hero animation
    setTimeout(() => intro.remove(), 1100);
  };

  // Respect "reduce motion": skip the intro entirely
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    intro.remove();
    document.body.classList.remove('intro-active');
    return;
  }

  // Split the logo into letters so they rise one by one
  const text = logo.textContent;
  logo.textContent = '';
  [...text].forEach((ch, i) => {
    const s = document.createElement('span');
    s.textContent = ch;
    s.style.setProperty('--i', i);
    logo.appendChild(s);
  });

  // Open after the minimum time AND once the page has loaded
  const minTime = new Promise(r => setTimeout(r, 2300));
  const loaded = new Promise(r =>
    document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true })
  );
  Promise.all([minTime, loaded]).then(finish);

  // Safety net + click to skip
  setTimeout(finish, 6000);
  intro.addEventListener('click', finish);
})();

/* ============ INIT ============ */
document.getElementById('year').textContent = new Date().getFullYear();
showPage(location.hash.slice(1) || 'home', false);
