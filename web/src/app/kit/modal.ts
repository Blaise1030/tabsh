// Whether a modal has the page: a native `<dialog>` shown, or one of the
// kit's dialogs open (`besides` names one that doesn't count, like the
// palette itself). The page's own shortcuts wait meanwhile.
export function modalOpen(besides = ''): boolean {
  const kit = `[data-slot="dialog-content"][data-open]:not([data-open="false"])${besides ? `:not(${besides})` : ''}`;
  return !!document.querySelector(`dialog[open], ${kit}`);
}
