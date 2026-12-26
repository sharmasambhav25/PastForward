/* ============================== THE KEYS ==============================
   Every button on the site is a hi-fi key (THE KEYS in style.css). This holds a key down while a finger or the mouse is on
   it, and for at least KEY_MIN ms, because a quick tap is over before the eye has seen it move. One pair of listeners on the
   document serves every button, including the ones drawn later. */
const KEY_SEL = '.btn,.cta-shop,.card__add,.ag__quick,.ag__head,.chip,.vchip,.pill,.pao__add,.addon__b,.wset__add,.boffer__cta,.bw__addb,.bnudge,.stab,.fmt button,.pdpb,.home-bundles__deal,.adrop__btn,.cratebar__go,.anyalbum,.reach__a,'
  + '.iconbtn,.pdp__zoom,.zoom__x,.ask__x,.hrail__nav button,.crate__arrow,.fmts__arr,.wafab,.qty button,.acc button';
const KEY_MIN = 140;
function initKeys() {
  let held = null, since = 0;
  const release = now => { if (!held) return; const k = held, left = now ? 0 : KEY_MIN - (performance.now() - since); held = null;
    if (left > 0) setTimeout(() => { if (held !== k) k.classList.remove('is-down'); }, left); else k.classList.remove('is-down'); };
  const press = k => { release(true); held = k; since = performance.now(); k.classList.add('is-down'); };
  document.addEventListener('pointerdown', e => {
    if (e.button || !e.target.closest) return;
    const k = e.target.closest(KEY_SEL); if (!k || k.disabled) return;
    press(k); Sound.tick();
  }, { capture: true, passive: true });
  document.addEventListener('pointerup', () => release(), { capture: true, passive: true });
  document.addEventListener('pointercancel', () => release(true), { capture: true, passive: true });   // the finger turned out to be scrolling
  addEventListener('blur', () => release(true));
  // Enter and Space press the key too
  document.addEventListener('keydown', e => { if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return; const k = e.target.matches && e.target.matches(KEY_SEL) && !e.target.disabled ? e.target : null; if (k) press(k); }, true);
  document.addEventListener('keyup', () => release(), true);
  // the light on the metal follows the mouse
  if (window.matchMedia('(hover:hover)').matches) document.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || !e.target.closest) return;
    const k = e.target.closest('.btn,.cta-shop'); if (k) k.style.setProperty('--mx', Math.round(e.clientX - k.getBoundingClientRect().left) + 'px');
  }, { passive: true });
}
