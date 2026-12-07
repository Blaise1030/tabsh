import { applySettings, current, onApply, saveSetting } from '../settings/settings.ts';

// The divider between the board and its drawer: the same drag, as a share of
// the page's width, saved as `drawerWidth`; a click halves the page.
export function initDrawerDivider(): void {
  const stage = document.getElementById('stage') as HTMLElement;
  const divider = document.getElementById('drawer-divider') as HTMLElement;
  let frac: number | null = null;
  let startX = 0;
  let moved = false;
  // The stage has no box while the split is showing (it is display:contents,
  // so the terminal can be a full-height column). Measure the board and the
  // terminal instead. --drawer-width lives on the document: the body's grid
  // reads it, and the stage is not an ancestor of the body.
  const widthAt = (x: number) => {
    const board = document.getElementById('board') as HTMLElement;
    const frame = document.getElementById('frame') as HTMLElement;
    const left = board.getBoundingClientRect().left;
    const right = frame.getBoundingClientRect().right;
    const width = right - left;
    return Math.min(0.85, Math.max(0.25, width > 0 ? (right - x) / width : 0.5));
  };
  const setWidth = (frac: number) => document.documentElement.style.setProperty('--drawer-width', String(frac));
  divider.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    divider.setPointerCapture(e.pointerId);
    stage.classList.add('dragging');
    startX = e.clientX;
    moved = false;
    frac = widthAt(e.clientX);
  });
  divider.addEventListener('pointermove', (e) => {
    if (frac === null) return;
    if (!moved && Math.abs(e.clientX - startX) < 4) return;
    moved = true;
    frac = widthAt(e.clientX);
    setWidth(frac); // the terminal refits through its ResizeObserver
  });
  const end = (e: PointerEvent) => {
    if (frac === null) return;
    const v = frac;
    frac = null;
    stage.classList.remove('dragging');
    if (e.type === 'pointerup') saveSetting('drawerWidth', moved ? v : 0.5);
    else applySettings(current.saved);
  };
  divider.addEventListener('pointerup', end);
  divider.addEventListener('pointercancel', end);
  divider.title = 'Drag to resize, click to split equally';
  onApply((s) => setWidth(s.drawerWidth));
}
