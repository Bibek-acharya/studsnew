"use client";

/**
 * The PDF's pages drawn onto stacked canvases with pdf.js. Used instead of the browser's own
 * PDF viewer, whose toolbar (download, print, annotate) cannot be hidden in every
 * browser and would hand out the sample as a file.
 */
import React, { useEffect, useRef, useState } from "react";

export default function PdfPages({
  blob,
  zoom,
  onLoaded,
  onError,
}: {
  blob: Blob;
  /** Percent of the fitted width. */
  zoom: number;
  onLoaded: (pageCount: number) => void;
  onError: () => void;
}) {
  const [doc, setDoc] = useState<import("pdfjs-dist").PDFDocumentProxy | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: import("pdfjs-dist").PDFDocumentLoadingTask | null = null;
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL(
          "pdfjs-dist/build/pdf.worker.min.mjs",
          import.meta.url,
        ).toString();
        const data = new Uint8Array(await blob.arrayBuffer());
        loadingTask = pdfjs.getDocument({ data });
        const loaded = await loadingTask.promise;
        if (cancelled) return void loadingTask.destroy();
        setDoc(loaded);
        onLoaded(loaded.numPages);
      } catch (err) {
        console.error("PDF preview failed", err);
        if (!cancelled) onError();
      }
    })();
    return () => {
      cancelled = true;
      void loadingTask?.destroy();
    };
    // onLoaded/onError are stable setters in the caller.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blob]);

  return (
    <>
      {doc &&
        Array.from({ length: doc.numPages }, (_, i) => (
          <PdfSheet key={i} doc={doc} page={i + 1} zoom={zoom} />
        ))}
    </>
  );
}

function PdfSheet({
  doc,
  page,
  zoom,
}: {
  doc: import("pdfjs-dist").PDFDocumentProxy;
  page: number;
  zoom: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), {
      root: box.parentElement,
      rootMargin: "100% 0px",
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!canvas || !box) return;
    let task: import("pdfjs-dist").RenderTask | null = null;
    let cancelled = false;
    void doc.getPage(page).then((pg) => {
      if (cancelled) return;
      const base = pg.getViewport({ scale: 1 });
      // The design board's sheet is 620px wide, or whatever fits.
      const fit = Math.min(box.clientWidth - 56, 620) / base.width;
      const scale = Math.max(0.1, fit * (zoom / 100));
      const ratio = window.devicePixelRatio || 1;
      const viewport = pg.getViewport({ scale: scale * ratio });
      canvas.style.width = `${Math.floor(viewport.width / ratio)}px`;
      canvas.style.height = `${Math.floor(viewport.height / ratio)}px`;
      // Off-screen sheets keep their size but drop the bitmap, so long files stay light.
      canvas.width = near ? Math.floor(viewport.width) : 0;
      canvas.height = near ? Math.floor(viewport.height) : 0;
      if (!near) return;
      task = pg.render({ canvas, viewport });
      task.promise.catch(() => {
        /* a newer render replaced this one */
      });
    });
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, page, zoom, near]);

  return (
    <div ref={boxRef} data-page={page} className="w-full pt-7">
      <canvas
        ref={canvasRef}
        onContextMenu={(e) => e.preventDefault()}
        className="mx-auto block min-h-[200px] rounded bg-white shadow-[0_4px_18px_rgba(11,16,53,0.12)]"
      />
    </div>
  );
}
