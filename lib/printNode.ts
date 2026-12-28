/** Opens a clean page holding only this element, ready to print or save as PDF. */
export function printNode(node: HTMLElement) {
  const win = window.open("", "_blank");
  if (!win) return;
  document.querySelectorAll('style, link[rel="stylesheet"]').forEach((el) => win.document.head.appendChild(el.cloneNode(true)));
  const copy = node.cloneNode(true) as HTMLElement;
  copy.hidden = false;
  win.document.body.appendChild(copy);
  win.document.body.className = "p-6";
  setTimeout(() => win.print(), 500);
}
