import { Soundscape } from './audio.js';
import { CanvasStage } from './canvas-stage.js';

const sound = new Soundscape();
const stage = new CanvasStage(document.getElementById('stage-canvas'));

const body = document.body;
const soundToggleBtn = document.getElementById('sound-toggle');
const brushThumb = document.getElementById('brush-thumb');
const scenes = Array.from(document.querySelectorAll('[data-scene]'));
const tiltTargets = Array.from(document.querySelectorAll('.tilt-target'));
const crimsonOverlay = document.getElementById('crimson-pulse');
const bloodDrip = document.getElementById('blood-drip');
const newspaper = document.getElementById('newspaper');
const tearControl = document.getElementById('tear-control');
const gunshotWord = document.getElementById('gunshot-word');
const replayBtn = document.getElementById('replay-btn');

let activeScene = 0;
let gunshotFired = false;
let lastScrollY = window.scrollY;
const firedEffects = new Set();

/* ---------- 1. Santioni 4-Bar Adaptive Audio Toggle ---------- */
function syncSoundUI(isOn) {
  soundToggleBtn.setAttribute('aria-pressed', String(isOn));
}

soundToggleBtn.addEventListener('click', async () => {
  if (sound.enabled) {
    sound.disable();
    syncSoundUI(false);
  } else {
    await sound.enable();
    syncSoundUI(true);
    sound.setScene(activeScene || 1);
  }
});

/* ---------- 2. Cursor-Reactive 3D Perspective Tilt (Santioni .tilt) ---------- */
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
  window.addEventListener(
    'pointermove',
    (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      const rx = (-ny * 1.4).toFixed(2);
      const ry = (nx * 1.6).toFixed(2);
      tiltTargets.forEach((el) => {
        el.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      });
    },
    { passive: true }
  );
}

/* ---------- 3. Custom Crimson Brushstroke Scrollbar + Velocity ---------- */
let scrollTicking = false;
window.addEventListener(
  'scroll',
  () => {
    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    stage.pushScrollVelocity(dy);

    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const pct = maxScroll > 0 ? Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100)) : 0;
      brushThumb.style.height = `${pct}%`;
      scrollTicking = false;
    });
  },
  { passive: true }
);

/* ---------- 4. Scene Tracking ---------- */
function setActiveScene(sceneNum) {
  if (sceneNum === activeScene) return;
  activeScene = sceneNum;
  body.dataset.activeScene = String(sceneNum);

  const audioScene = sceneNum === 0 ? 1 : sceneNum;
  sound.setScene(audioScene);
  stage.setScene(sceneNum);
}

const sceneObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        setActiveScene(Number(entry.target.dataset.scene));
      }
    });
  },
  { rootMargin: '-38% 0px -38% 0px', threshold: 0 }
);

scenes.forEach((s) => sceneObserver.observe(s));

/* ---------- 5. Scroll-Driven Animation Fallback ---------- */
const supportsSDA = CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
if (!supportsSDA && !prefersReducedMotion) {
  document.getElementById('story').classList.add('scroll-fallback');
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add('is-inview');
      });
    },
    { threshold: 0.14 }
  );
  document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));
}

/* ---------- 6. Narrative Choreography Triggers ---------- */
const effectObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const effect = entry.target.dataset.effect;
      if (!effect) return;

      if (effect === 'blood-taste' && !firedEffects.has('blood-taste')) {
        firedEffects.add('blood-taste');
        crimsonOverlay.classList.add('is-pulsing');
        sound.triggerBloodPulse();
        setTimeout(() => crimsonOverlay.classList.remove('is-pulsing'), 1400);
      }

      if (effect === 'crows-swell') {
        sound.startCrows(1650, 0.15);
      }

      if (effect === 'chess-clack' && !firedEffects.has('chess-clack')) {
        firedEffects.add('chess-clack');
        sound.playChessClack();
      }

      if (effect === 'tinnitus-build') {
        sound.triggerTinnitus();
      }

      if (effect === 'forest-wake') {
        bloodDrip.classList.add('is-flowing');
      }

      if (effect === 'gunshot' && !gunshotFired) {
        triggerGunshotFinale();
      }
    });
  },
  { rootMargin: '-28% 0px -28% 0px', threshold: 0.1 }
);

document.querySelectorAll('[data-effect]').forEach((el) => effectObserver.observe(el));

/* ---------- 7. Interactive HandUI Tether + Broadsheet Newspaper Tear ---------- */
function tearNewspaper() {
  if (newspaper.classList.contains('is-torn')) return;
  newspaper.classList.add('is-torn');
  if (tearControl) tearControl.classList.add('is-used');
  sound.playPaperTear();
}

newspaper.addEventListener('click', tearNewspaper);
newspaper.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    tearNewspaper();
  }
});

if (tearControl) {
  tearControl.addEventListener('click', tearNewspaper);
  tearControl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      tearNewspaper();
    }
  });
}

/* ---------- 8. Gunshot Blackout Finale ---------- */
function triggerGunshotFinale() {
  gunshotFired = true;
  gunshotWord.classList.add('is-visible');

  setTimeout(() => {
    sound.playGunshotAndSilence();
    body.classList.add('is-blackout');

    setTimeout(() => {
      body.classList.add('show-colophon');
    }, 2400);
  }, 1350);
}

replayBtn.addEventListener('click', () => {
  gunshotFired = false;
  firedEffects.clear();
  body.classList.remove('is-blackout', 'show-colophon');
  crimsonOverlay.classList.remove('is-pulsing');
  bloodDrip.classList.remove('is-flowing');
  gunshotWord.classList.remove('is-visible');
  newspaper.classList.remove('is-torn');
  if (tearControl) tearControl.classList.remove('is-used');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  setActiveScene(0);
});
