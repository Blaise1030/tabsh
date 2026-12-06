// A native listener on the element itself, as a ref: `ref={listen('click', h)}`.
// Solid delegates `onClick`, `onKeyDown` and the other bubbling events to the
// page root, so their handlers run after any native listener on an ancestor.
// A handler that has to act first, like one that stops a click inside a
// clickable card from reaching the card, listens on its own element instead.
export function listen<K extends keyof HTMLElementEventMap>(
  type: K,
  handler: (e: HTMLElementEventMap[K]) => unknown,
  options?: AddEventListenerOptions,
): (el: HTMLElement) => void {
  return (el) => el.addEventListener(type, handler as EventListener, options);
}
