"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Download, ExternalLink, X } from "lucide-react";

import { PdfPages } from "@/components/PdfPages";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Text } from "@/components/ui/text";
import { canEmbedPdf, downloadPdf, fetchPdf, getPdfViewUrl, isDrivePreview } from "@/lib/pdf";

type PdfDocument = { link: string; viewUrl: string; title: string };

/** Abre o PDF no visualizador; um link que não é PDF abre num novo separador. */
type OpenPdf = (link: string, title?: string) => void;

const PdfViewerContext = createContext<OpenPdf | null>(null);

export const usePdfViewer = () => {
  const openPdf = useContext(PdfViewerContext);
  if (!openPdf) throw new Error("usePdfViewer must be used within PdfViewerProvider");

  return openPdf;
};

const PdfFrame: React.FC<{ pdf: PdfDocument }> = ({ pdf }) => {
  const isDrive = isDrivePreview(pdf.viewUrl);
  const isEmbeddable = isDrive || canEmbedPdf();
  const [source, setSource] = useState(isDrive ? pdf.viewUrl : "");

  // Como blob, o PDF mostra-se mesmo que o servidor proiba ser embutido.
  useEffect(() => {
    if (isDrive || !isEmbeddable) return;

    const controller = new AbortController();
    let blobUrl = "";

    fetchPdf(pdf.viewUrl, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;

        blobUrl = URL.createObjectURL(blob);
        setSource(blobUrl);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSource(pdf.viewUrl);
      });

    return () => {
      controller.abort();
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [pdf.viewUrl, isDrive, isEmbeddable]);

  if (!isEmbeddable) {
    return (
      <PdfPages
        url={pdf.viewUrl}
        fallback={
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
            <Text className="text-[14px] leading-5">
              Não foi possível mostrar o documento aqui. Abra-o num novo separador ou descarregue-o.
            </Text>
          </div>
        }
      />
    );
  }

  if (!source) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <Text className="text-[14px] leading-5">A carregar documento…</Text>
      </div>
    );
  }

  return <iframe src={source} title={pdf.title} className="w-full flex-1 border-0 bg-rede-white" />;
};

const getAnchorTitle = (anchor: HTMLAnchorElement) => anchor.dataset.pdfTitle || anchor.textContent?.trim();

export const PdfViewerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [pdf, setPdf] = useState<PdfDocument | null>(null);
  const close = useCallback(() => setPdf(null), []);

  const openPdf = useCallback<OpenPdf>((link, title) => {
    const viewUrl = getPdfViewUrl(link);

    if (viewUrl) {
      setPdf({ link, viewUrl, title: title || "Documento" });
    } else {
      window.open(link, "_blank", "noopener,noreferrer");
    }
  }, []);

  // Qualquer link para um PDF, em qualquer página (rodapé, textos do painel...),
  // abre no visualizador. Ctrl/Cmd+clique continua a abrir num separador.
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as Element | null)?.closest?.("a");
      if (!anchor?.href || anchor.hasAttribute("download") || "pdfNative" in anchor.dataset) return;
      if (!getPdfViewUrl(anchor.href)) return;

      event.preventDefault();
      openPdf(anchor.href, getAnchorTitle(anchor));
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [openPdf]);

  return (
    <PdfViewerContext.Provider value={openPdf}>
      {children}

      <Modal
        open={Boolean(pdf)}
        onClose={close}
        className="p-2 sm:p-6"
        wrapperClassName="max-w-6xl"
        closeButtonClassName="!hidden"
        panelClassName="flex h-[calc(100dvh-1rem)] max-h-none flex-col overflow-hidden rounded-none border-[1.3px] border-rede-white/20 p-0 sm:h-[90vh]"
      >
        {pdf && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rede-white/20 px-4 py-3">
              <Text className="min-w-0 flex-1 truncate text-[16px] leading-6 font-semibold">{pdf.title}</Text>

              <div className="flex shrink-0 items-center gap-1">
                {!isDrivePreview(pdf.viewUrl) && (
                  <button
                    type="button"
                    aria-label="Descarregar"
                    title="Descarregar"
                    onClick={() => void downloadPdf(pdf.link, pdf.title)}
                    className="inline-flex size-11 items-center justify-center rounded-full border-[1.3px] border-rede-white text-rede-white transition-colors hover:bg-rede-white hover:text-rede-surface"
                  >
                    <Download width={14} height={14} aria-hidden="true" />
                  </button>
                )}
                <a
                  href={pdf.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-pdf-native=""
                  aria-label="Abrir num novo separador"
                  title="Abrir num novo separador"
                  className="inline-flex size-11 items-center justify-center rounded-full border-[1.3px] border-rede-white text-rede-white transition-colors hover:bg-rede-white hover:text-rede-surface"
                >
                  <ExternalLink width={14} height={14} aria-hidden="true" />
                </a>
                <Button
                  variant="primary"
                  className="!p-0 size-11"
                  aria-label="Fechar"
                  title="Fechar"
                  onClick={close}
                >
                  <X width={14} height={14} aria-hidden="true" />
                </Button>
              </div>
            </div>

            <PdfFrame key={pdf.viewUrl} pdf={pdf} />
          </>
        )}
      </Modal>
    </PdfViewerContext.Provider>
  );
};
