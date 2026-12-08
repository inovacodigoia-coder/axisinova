import DOMPurify from 'dompurify';

/** An isolated document prevents the app/dialog's height from adding blank sheets. */
export async function prepararImpressaoLaudo(source: HTMLElement): Promise<HTMLIFrameElement> {
  const frame = document.createElement('iframe');
  frame.title = 'Impressão do laudo';
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:794px;height:1px;border:0;';
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  if (!doc) { frame.remove(); throw new Error('Não foi possível preparar a impressão do laudo.'); }
  doc.open();
  doc.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Laudo</title></head><body class="printing-laudo"><div id="laudo-print-root"></div></body></html>');
  doc.close();
  const root = doc.getElementById('laudo-print-root');
  if (!root) { frame.remove(); throw new Error('Não foi possível preparar a impressão do laudo.'); }
  root.innerHTML = DOMPurify.sanitize(source.innerHTML);
  const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map(node => {
    const clone = node.cloneNode(true) as HTMLElement;
    doc.head.appendChild(clone);
    return clone;
  });
  const css = doc.createElement('style');
  css.textContent = `
    @page { size: A4 portrait; margin: 0; }
    html, body { height: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; overflow: visible !important; }
    #laudo-print-root, #laudo-print-root > div, #laudo-print-root .laudo-print-wrapper {
      display: block !important; height: auto !important; min-height: 0 !important;
      margin: 0 !important; padding: 0 !important; gap: 0 !important;
    }
    #laudo-print-root .laudo-page {
      display: block !important; width: 210mm !important; min-height: 0 !important;
      height: auto !important; margin: 0 !important; padding: 12mm 12mm 8mm !important;
      box-shadow: none !important; overflow: visible !important;
      break-after: auto !important; page-break-after: auto !important;
    }
    #laudo-print-root .laudo-page + .laudo-page { break-before: page !important; page-break-before: always !important; }
    #laudo-print-root .laudo-footer, #laudo-print-root .exame-section { break-inside: avoid !important; page-break-inside: avoid !important; }
    #laudo-print-root .laudo-footer { break-before: avoid !important; }
    #laudo-print-root .laudo-body { flex: none !important; }
    .no-print { display: none !important; }
  `;
  doc.head.appendChild(css);
  await Promise.all(styles.filter(node => node.tagName === 'LINK').map(node => new Promise<void>(resolve => {
    const link = node as HTMLLinkElement;
    if (link.sheet) { resolve(); return; }
    link.addEventListener('load', () => resolve(), { once: true });
    link.addEventListener('error', () => resolve(), { once: true });
  })));
  await doc.fonts?.ready;
  await Promise.all(Array.from(doc.images).map(image => image.decode().catch(() => undefined)));
  return frame;
}

export async function imprimirLaudoBrowser(source: HTMLElement): Promise<void> {
  const frame = await prepararImpressaoLaudo(source);
  const win = frame.contentWindow;
  if (!win) { frame.remove(); throw new Error('Não foi possível abrir a impressão.'); }
  return new Promise<void>((resolve, reject) => {
    let done = false;
    const cleanup = () => {
      if (done) return;
      done = true;
      frame.remove();
      setTimeout(resolve, 300);
    };
    win.addEventListener('afterprint', cleanup, { once: true });
    requestAnimationFrame(() => {
      try { win.focus(); win.print(); setTimeout(cleanup, 1500); }
      catch (error) { frame.remove(); reject(error); }
    });
  });
}