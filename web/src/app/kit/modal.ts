// Whether a modal has the page: a native `<dialog>` shown, or one of the
// kit's dialogs open (the palette). The page's own shortcuts wait meanwhile.
export function modalOpen(): boolean {
  return !!document.querySelector('dialog[open], [data-slot="dialog-content"][data-open]:not([data-open="false"])');
}
