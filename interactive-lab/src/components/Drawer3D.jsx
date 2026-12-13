import {useEffect, useRef} from 'react';
import {locale, t} from '../lib/i18n.js';
import {stopAudio} from '../shared/audio.js';

// In-page 3D mouth inspector drawer: iframe to lab.html?embed=1, draggable
// header + 8-direction resize (ported from starter.js).
export default function Drawer3D({request, onClose}) {
  const drawerRef = useRef(null);
  const frameRef = useRef(null);
  const stateRef = useRef({soundKey: 'ipa:i', viewMode: 'cutaway', pending: null});

  const player = () => {
    try { return frameRef.current?.contentWindow?.teachingPlayer || null; }
    catch { return null; }
  };

  useEffect(() => {
    if (!request) return;
    stopAudio();
    const state = stateRef.current;
    state.soundKey = request.soundKey;
    const frame = frameRef.current;
    const run = (slow = false) => {
      const p = player();
      if (p?.ready) { p.selectSound(request.soundKey); p.play(slow, slow ? 0.55 : 1); }
      else state.pending = {soundKey: request.soundKey, slow};
    };
    if (!frame.getAttribute('src')) {
      state.pending = {soundKey: request.soundKey, slow: false};
      frame.src = `./lab.html?embed=1&ui-lang=${encodeURIComponent(locale)}`;
      frame.addEventListener('load', () => {
        const onReady = () => {
          if (state.pending) {
            const job = state.pending;
            state.pending = null;
            const p = player();
            p?.selectSound(job.soundKey);
            p?.play(job.slow, job.slow ? 0.55 : 1);
          }
        };
        try {
          if (player()?.ready) onReady();
          else frame.contentWindow?.addEventListener('teaching-model-ready', onReady, {once: true});
        } catch { /* ignore aborted error frames */ }
      }, {once: true});
    } else {
      run(false);
    }
  }, [request]);

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!drawer) return;
    const MIN_W = 320, MIN_H = 300, PAD = 8;
    const clamp = () => {
      if (drawer.hidden || !drawer.style.left) return;
      const vw = window.innerWidth, vh = window.innerHeight;
      const maxW = Math.max(MIN_W, vw - PAD * 2), maxH = Math.max(MIN_H, vh - PAD * 2);
      const rect = drawer.getBoundingClientRect();
      const w = Math.min(Math.max(rect.width, MIN_W), maxW);
      const h = Math.min(Math.max(rect.height, MIN_H), maxH);
      drawer.style.width = `${Math.round(w)}px`;
      drawer.style.height = `${Math.round(h)}px`;
      drawer.style.left = `${Math.round(Math.min(Math.max(rect.left, PAD), Math.max(PAD, vw - PAD - w)))}px`;
      drawer.style.top = `${Math.round(Math.min(Math.max(rect.top, PAD), Math.max(PAD, vh - PAD - h)))}px`;
      drawer.style.right = 'auto';
      drawer.style.bottom = 'auto';
    };
    const freeze = rect => {
      drawer.style.left = `${Math.round(rect.left)}px`;
      drawer.style.top = `${Math.round(rect.top)}px`;
      drawer.style.width = `${Math.round(rect.width)}px`;
      drawer.style.height = `${Math.round(rect.height)}px`;
      drawer.style.right = 'auto';
      drawer.style.bottom = 'auto';
    };
    const cleanups = [];
    drawer.querySelectorAll('.drawer-resize-handle').forEach(handle => {
      const onDown = e => {
        if (e.button !== 0) return;
        e.preventDefault();
        const dir = handle.dataset.resize || '';
        const startX = e.clientX, startY = e.clientY;
        const rect = drawer.getBoundingClientRect();
        freeze(rect);
        const frame = frameRef.current;
        if (frame) {
          const f = frame.getBoundingClientRect();
          frame.style.width = `${Math.round(f.width)}px`;
          frame.style.height = `${Math.round(f.height)}px`;
        }
        drawer.classList.add('is-resizing');
        handle.setPointerCapture?.(e.pointerId);
        const onMove = ev => {
          const dx = ev.clientX - startX, dy = ev.clientY - startY;
          const vw = window.innerWidth, vh = window.innerHeight;
          let l = rect.left, tp = rect.top, w = rect.width, h = rect.height;
          if (dir.includes('e')) w = Math.min(Math.max(rect.width + dx, MIN_W), vw - PAD - rect.left);
          if (dir.includes('w')) { w = Math.min(Math.max(rect.width - dx, MIN_W), rect.right - PAD); l = rect.right - w; }
          if (dir.includes('s')) h = Math.min(Math.max(rect.height + dy, MIN_H), vh - PAD - rect.top);
          if (dir.includes('n')) { h = Math.min(Math.max(rect.height - dy, MIN_H), rect.bottom - PAD); tp = rect.bottom - h; }
          drawer.style.left = `${Math.round(l)}px`;
          drawer.style.top = `${Math.round(tp)}px`;
          drawer.style.width = `${Math.round(w)}px`;
          drawer.style.height = `${Math.round(h)}px`;
        };
        const onUp = ev => {
          drawer.classList.remove('is-resizing');
          if (frame) { frame.style.width = ''; frame.style.height = ''; }
          handle.releasePointerCapture?.(ev.pointerId);
          handle.removeEventListener('pointermove', onMove);
          handle.removeEventListener('pointerup', onUp);
          handle.removeEventListener('pointercancel', onUp);
        };
        handle.addEventListener('pointermove', onMove);
        handle.addEventListener('pointerup', onUp);
        handle.addEventListener('pointercancel', onUp);
      };
      handle.addEventListener('pointerdown', onDown);
      cleanups.push(() => handle.removeEventListener('pointerdown', onDown));
    });
    const head = drawer.querySelector('.drawer-3d-head');
    const onHeadDown = e => {
      if (e.button !== 0 || e.target.closest('button, a')) return;
      e.preventDefault();
      const startX = e.clientX, startY = e.clientY;
      const rect = drawer.getBoundingClientRect();
      freeze(rect);
      drawer.classList.add('is-dragging');
      head.setPointerCapture?.(e.pointerId);
      const onMove = ev => {
        const vw = window.innerWidth, vh = window.innerHeight;
        drawer.style.left = `${Math.round(Math.min(Math.max(rect.left + ev.clientX - startX, PAD), Math.max(PAD, vw - PAD - rect.width)))}px`;
        drawer.style.top = `${Math.round(Math.min(Math.max(rect.top + ev.clientY - startY, PAD), Math.max(PAD, vh - PAD - rect.height)))}px`;
      };
      const onUp = ev => {
        drawer.classList.remove('is-dragging');
        head.releasePointerCapture?.(ev.pointerId);
        head.removeEventListener('pointermove', onMove);
        head.removeEventListener('pointerup', onUp);
        head.removeEventListener('pointercancel', onUp);
      };
      head.addEventListener('pointermove', onMove);
      head.addEventListener('pointerup', onUp);
      head.addEventListener('pointercancel', onUp);
    };
    head?.addEventListener('pointerdown', onHeadDown);
    cleanups.push(() => head?.removeEventListener('pointerdown', onHeadDown));
    window.addEventListener('resize', clamp);
    cleanups.push(() => window.removeEventListener('resize', clamp));
    return () => cleanups.forEach(fn => fn());
  }, []);

  const state = stateRef.current;
  return (
    <aside id="starter-3d-drawer" className="starter-3d-drawer" aria-label={t('同屏三维口型透视窗')}
      hidden={!request} ref={drawerRef}>
      {['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se'].map(dir => (
        <div key={dir} className={`drawer-resize-handle is-${dir}`} data-resize={dir} aria-hidden="true" />
      ))}
      <div className="drawer-3d-head">
        <div>
          <span className="live-dot" />
          <strong id="drawer-3d-title">{request?.label || '/iː/ see'}</strong>
        </div>
        <div className="drawer-3d-top-btns">
          <a id="drawer-3d-full" href={`./lab.html?sound=${encodeURIComponent(request?.soundKey || 'ipa:i')}`}>{t('全屏 ↗')}</a>
          <button type="button" id="drawer-3d-close" aria-label={t('关闭三维窗口')}
            onClick={() => { player()?.pause(); onClose(); }}>✕</button>
        </div>
      </div>
      <div className="drawer-3d-viewport">
        <iframe id="starter-3d-frame" title={t('同屏三维发音演示')} allow="autoplay" ref={frameRef} />
      </div>
      <p id="drawer-3d-cue" className="drawer-3d-cue">{request?.cue || ''}</p>
      <div className="drawer-3d-actions">
        <button type="button" id="drawer-play-normal" className="primary"
          onClick={() => { const p = player(); if (p?.ready) { p.selectSound(state.soundKey); p.play(false, 1); } }}>
          ▶ {t('1× 正常')}
        </button>
        <button type="button" id="drawer-play-slow" className="secondary-action"
          onClick={() => { const p = player(); if (p?.ready) { state.viewMode = 'cutaway'; p.setViewMode('cutaway'); p.selectSound(state.soundKey); p.play(true, 0.55); } }}>
          🐢 {t('0.55× 慢放')}
        </button>
        <button type="button" id="drawer-toggle-view"
          onClick={() => { state.viewMode = state.viewMode === 'cutaway' ? 'front' : 'cutaway'; player()?.setViewMode(state.viewMode); }}>
          {t('剖面 ⇄ 正面')}
        </button>
      </div>
    </aside>
  );
}
