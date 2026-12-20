"use client";

/**
 * One PDF page drawn onto a canvas with pdf.js. Used instead of the browser's own
 * PDF viewer, whose toolbar (download, print, annotate) cannot be hidden in every
 * browser and would hand out the sample as a file.
 */
import React, { useEffect, useRef, useState } from "react";

export default function PdfPage({
  blob,
  page,
  zoom,
  onLoaded,
  onError,
}: {
  blob: Blob;
  page: number;
  /** Percent of the fitted width. */
  zoom: number;
  onLoaded: (pageCount: number) => void;
  onError: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    if (!doc || !canvas || !box) return;
    let task: import("pdfjs-dist").RenderTask | null = null;
    let cancelled = false;
    void doc.getPage(Math.min(Math.max(1, page), doc.numPages)).then((pg) => {
      if (cancelled) return;
      const base = pg.getViewport({ scale: 1 });
      const fit = (box.clientWidth - 32) / base.width;
      const scale = Math.max(0.1, fit * (zoom / 100));
      const ratio = window.devicePixelRatio || 1;
      const viewport = pg.getViewport({ scale: scale * ratio });
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${Math.floor(viewport.width / ratio)}px`;
      canvas.style.height = `${Math.floor(viewport.height / ratio)}px`;
      task = pg.render({ canvas, viewport });
      task.promise.catch(() => {
        /* a newer render replaced this one */
      });
    });
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, page, zoom]);

  return (
    <div ref={boxRef} className="h-full w-full overflow-auto">
      <canvas
        ref={canvasRef}
        onContextMenu={(e) => e.preventDefault()}
        className="mx-auto my-4 block bg-white shadow-[0_2px_12px_rgba(11,16,53,0.15)]"
      />
    </div>
  );
}
