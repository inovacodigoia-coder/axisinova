/** Measure at the printed A4 width, outside the preview's zoom and dialog. */
export function medirDivisoesLaudo(root: HTMLElement): number[][] {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;visibility:hidden;pointer-events:none;';
  document.body.appendChild(host);
  try {
    return Array.from(root.querySelectorAll<HTMLElement>('.laudo-page')).map(page => {
      const source = page.querySelector('.laudo-body');
      const blocks = source ? Array.from(source.children) : [];
      if (!blocks.length) return [0];
      const counts: number[] = [];
      let start = 0;
      while (start < blocks.length) {
        const clone = page.cloneNode(true) as HTMLElement;
        clone.style.setProperty('min-height', '0', 'important');
        clone.style.setProperty('height', 'auto', 'important');
        clone.style.setProperty('zoom', '1');
        const body = clone.querySelector('.laudo-body');
        if (!body) return [blocks.length];
        body.replaceChildren(...blocks.slice(start).map(block => block.cloneNode(true)));
        host.replaceChildren(clone);
        // A small rounding allowance is reserved inside the physical sheet.
        const width = clone.getBoundingClientRect().width;
        if (width <= 0) return [blocks.length];
        const limit = width * 297 / 210 - 2;
        while (body.children.length > 1 && clone.getBoundingClientRect().height > limit) {
          body.lastElementChild?.remove();
        }
        counts.push(body.children.length);
        start += body.children.length;
      }
      return counts;
    });
  } finally {
    host.remove();
  }
}