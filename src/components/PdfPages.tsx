"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, PDFPageProxy, RenderTask } from "pdfjs-dist";
import { ZoomIn, ZoomOut } from "lucide-react";

import { Text } from "@/components/ui/text";
import { fetchPdf } from "@/lib/pdf";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;
// O iOS recusa canvas muito grandes: a resolução desce antes de lá chegar.
const MAX_CANVAS_PIXELS = 8_000_000;

// Versão "legacy": a outra exige browsers muito recentes. Só é descarregada
// quando alguém abre um PDF num telemóvel.
const loadPdfJs = async () => {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();

  return pdfjs;
};

type PdfPageProps = {
  document: PDFDocumentProxy;
  pageNumber: number;
  width: number;
  /** Altura/largura da primeira página, até se conhecer a desta. */
  defaultRatio: number;
};

/** Uma página, desenhada só enquanto está perto do ecrã. */
const PdfPage: React.FC<PdfPageProps> = ({ document, pageNumber, width, defaultRatio }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isNear, setIsNear] = useState(false);
  const [ratio, setRatio] = useState(defaultRatio);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(([entry]) => setIsNear(entry.isIntersecting), { rootMargin: "400px 0px" });
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!isNear || !canvas) return;

    let isCurrent = true;
    let task: RenderTask | undefined;

    const render = (page: PDFPageProxy) => {
      const base = page.getViewport({ scale: 1 });
      const pageRatio = base.height / base.width;
      const density = Math.min(
        window.devicePixelRatio || 1,
        Math.sqrt(MAX_CANVAS_PIXELS / (width * width * pageRatio)),
      );
      const viewport = page.getViewport({ scale: (width * density) / base.width });

      setRatio(pageRatio);
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      task = page.render({ canvas, viewport });

      return task.promise;
    };

    document
      .getPage(pageNumber)
      .then((page) => (isCurrent ? render(page) : undefined))
      .catch((error: unknown) => {
        // Sair da página a meio cancela o desenho: não é um erro.
        if (isCurrent) console.error("PDF page failed to render", error);
      });

    return () => {
      isCurrent = false;
      task?.cancel();
      // Liberta a memória das páginas que já saíram do ecrã.
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [document, pageNumber, width, isNear]);

  return (
    <div
      ref={containerRef}
      className="mx-auto mb-2 bg-rede-white last:mb-0"
      style={{ width, height: width * ratio }}
    >
      <canvas ref={canvasRef} role="img" aria-label={`Página ${pageNumber}`} className="block h-full w-full" />
    </div>
  );
};

type PdfPagesProps = {
  url: string;
  /** Mostrado se o documento não puder ser lido aqui. */
  fallback: React.ReactNode;
};

/** Leitor de PDF para browsers que não os mostram dentro de uma página. */
export const PdfPages: React.FC<PdfPagesProps> = ({ url, fallback }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<{ document: PDFDocumentProxy; ratio: number } | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);
  const [zoom, setZoom] = useState(MIN_ZOOM);

  useEffect(() => {
    const controller = new AbortController();
    let destroy: (() => Promise<void>) | undefined;

    const load = async () => {
      const [pdfjs, blob] = await Promise.all([loadPdfJs(), fetchPdf(url, controller.signal)]);
      const data = new Uint8Array(await blob.arrayBuffer());
      if (controller.signal.aborted) return;

      const task = pdfjs.getDocument({ data });
      destroy = () => task.destroy();

      const document = await task.promise;
      const { width, height } = (await document.getPage(1)).getViewport({ scale: 1 });
      if (!controller.signal.aborted) setLoaded({ document, ratio: height / width });
    };

    load().catch((error: unknown) => {
      if (controller.signal.aborted) return;

      console.error("PDF failed to load", error);
      setHasFailed(true);
    });

    return () => {
      controller.abort();
      void destroy?.();
    };
  }, [url]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => setContainerWidth(container.clientWidth));
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  if (hasFailed) return fallback;

  const pageWidth = Math.floor(containerWidth * zoom);

  return (
    <div className="relative min-h-0 flex-1">
      <div ref={scrollRef} className="h-full overflow-auto overscroll-contain bg-rede-bg">
        {loaded && pageWidth > 0 ? (
          Array.from({ length: loaded.document.numPages }, (_, index) => (
            <PdfPage
              key={index}
              document={loaded.document}
              pageNumber={index + 1}
              width={pageWidth}
              defaultRatio={loaded.ratio}
            />
          ))
        ) : (
          <Text className="p-6 text-center text-[14px] leading-5">A carregar documento…</Text>
        )}
      </div>

      {loaded && (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border-[1.3px] border-rede-white/30 bg-rede-surface p-1 shadow-xl">
          <button
            type="button"
            aria-label="Diminuir"
            disabled={zoom <= MIN_ZOOM}
            onClick={() => setZoom((current) => Math.max(current - ZOOM_STEP, MIN_ZOOM))}
            className="inline-flex size-11 items-center justify-center rounded-full text-rede-white disabled:opacity-40"
          >
            <ZoomOut width={18} height={18} aria-hidden="true" />
          </button>
          <span className="w-12 text-center text-[12px] font-medium tabular-nums text-rede-white">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="Aumentar"
            disabled={zoom >= MAX_ZOOM}
            onClick={() => setZoom((current) => Math.min(current + ZOOM_STEP, MAX_ZOOM))}
            className="inline-flex size-11 items-center justify-center rounded-full text-rede-white disabled:opacity-40"
          >
            <ZoomIn width={18} height={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
