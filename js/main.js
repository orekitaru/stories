import { Soundscape } from './audio.js';
import { Atmosphere } from './atmosphere.js';

const sound = new Soundscape();
const atmosphere = new Atmosphere(document.getElementById('atmosphere-canvas'));

const body = document.body;
const titleGate = document.getElementById('title-gate');
const enterSoundBtn = document.getElementById('enter-sound-btn');
const enterSilentBtn = document.getElementById('enter-silent-btn');
const soundToggleBtn = document.getElementById('sound-toggle');
const soundToggleLabel = document.getElementById('sound-toggle-label');
const bands = Array.from(document.querySelectorAll('.band'));
const crimsonOverlay = document.getElementById('crimson-pulse');
const newspaper = document.getElementById('newspaper');
const gunshotWord = document.getElementById('gunshot-word');
const replayBtn = document.getElementById('replay-btn');

let activeScene = 0;
let gunshotFired = false;
const firedEffects = new Set();

function syncSoundUI(isOn) {
  soundToggleBtn.setAttribute('aria-pressed', String(isOn));
  soundToggleLabel.textContent = isOn ? 'SOUND: ON' : 'SOUND: OFF';
}

async function enterStory(withSound) {
  titleGate.classList.add('is-dismissed');
  body.classList.remove('is-locked');
  setActiveScene(1);

  if (withSound) {
    await sound.enable();
    syncSoundUI(true);
  } else {
    syncSoundUI(false);
  }
}

enterSoundBtn.addEventListener('click', () => enterStory(true));
enterSilentBtn.addEventListener('click', () => enterStory(false));

soundToggleBtn.addEventListener('click', async () => {
  if (sound.enabled) {
    sound.disable();
    syncSoundUI(false);
  } else {
    await sound.enable();
    syncSoundUI(true);
  }
});

function setActiveScene(sceneNum) {
  if (sceneNum === activeScene) return;
  activeScene = sceneNum;
  body.dataset.activeScene = String(sceneNum);

  if (sceneNum < 6) body.classList.remove('is-blurred');
  if (sceneNum < 7) crimsonOverlay.classList.remove('is-bleeding');

  sound.setScene(sceneNum);
  atmosphere.setScene(sceneNum);
}

const bandObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        setActiveScene(Number(entry.target.dataset.scene));
      }
    });
  },
  { rootMargin: '-35% 0px -35% 0px', threshold: 0 }
);

bands.forEach((band) => bandObserver.observe(band));

/* Scroll-Driven Animation Fallback */
const supportsSDA = CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

/* Narrative Choreography Triggers */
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
        sound.startCrows(1600, 0.14);
      }

      if (effect === 'chess-clack' && !firedEffects.has('chess-clack')) {
        firedEffects.add('chess-clack');
        sound.playChessClack();
      }

      if (effect === 'tinnitus-build') {
        body.classList.add('is-blurred');
        sound.triggerTinnitus();
      }

      if (effect === 'forest-wake') {
        body.classList.remove('is-blurred');
        crimsonOverlay.classList.add('is-bleeding');
      }

      if (effect === 'gunshot' && !gunshotFired) {
        triggerGunshotFinale();
      }
    });
  },
  { rootMargin: '-28% 0px -28% 0px', threshold: 0.1 }
);

document.querySelectorAll('[data-effect]').forEach((el) => effectObserver.observe(el));

/* Interactive Newspaper Tear */
function tearNewspaper() {
  if (newspaper.classList.contains('is-torn')) return;
  newspaper.classList.add('is-torn');
  sound.playPaperTear();
}

newspaper.addEventListener('click', tearNewspaper);
newspaper.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    tearNewspaper();
  }
});

/* Gunshot Finale */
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
  body.classList.remove('is-blackout', 'show-colophon', 'is-blurred');
  crimsonOverlay.classList.remove('is-bleeding', 'is-pulsing');
  gunshotWord.classList.remove('is-visible');
  newspaper.classList.remove('is-torn');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  setActiveScene(1);
});
