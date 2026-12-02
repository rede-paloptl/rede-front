/** Link de ficheiro do Google Drive, que só se pode embutir em /preview. */
const DRIVE_FILE = /^\/file\/d\/([^/]+)/;

const parseUrl = (value: string) => {
  try {
    return new URL(value, window.location.href);
  } catch {
    return null;
  }
};

/**
 * Endereço com que o documento se pode ver dentro do site, ou null quando não
 * é um PDF (ou o browser o recusaria, como http dentro de https).
 */
export const getPdfViewUrl = (link: string): string | null => {
  const url = parseUrl(link);

  if (!url || !/^https?:$/.test(url.protocol)) return null;
  if (url.protocol === "http:" && window.location.protocol === "https:") return null;

  if (url.hostname === "drive.google.com") {
    const id = DRIVE_FILE.exec(url.pathname)?.[1];
    return id ? `https://drive.google.com/file/d/${id}/preview` : null;
  }

  return url.pathname.toLowerCase().endsWith(".pdf") ? url.href : null;
};

/** Google Drive: já é uma página com leitor próprio, não um ficheiro PDF. */
export const isDrivePreview = (url: string) => url.startsWith("https://drive.google.com/");

/** "Edição de Fevereiro" -> "edicao-de-fevereiro.pdf" */
export const getPdfFilename = (title?: string) => {
  const slug = (title ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `${slug || "documento"}.pdf`;
};

/** O PDF como blob; lança se o pedido falhar (CORS) ou se não for um PDF. */
export const fetchPdf = async (link: string, signal?: AbortSignal) => {
  const response = await fetch(link, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const blob = await response.blob();
  if (!blob.type.includes("pdf")) throw new Error("Not a PDF");

  return blob;
};

/**
 * O PDF vive noutro dominio (R2), onde o atributo `download` e ignorado:
 * descarrega-se como blob. Se o pedido falhar (CORS, link externo que nao e
 * PDF), abre num novo separador.
 */
export const downloadPdf = async (link: string, title?: string) => {
  try {
    const url = URL.createObjectURL(await fetchPdf(link));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = getPdfFilename(title);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  } catch {
    window.open(link, "_blank", "noopener,noreferrer");
  }
};

/**
 * Se o browser mostra PDFs dentro de uma página. O Android não mostra e o iOS
 * só mostra a primeira página: aí as páginas são desenhadas com o pdf.js.
 */
export const canEmbedPdf = () => {
  const { userAgent, maxTouchPoints } = navigator;
  const isIOS = /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes("Macintosh") && maxTouchPoints > 1);

  return navigator.pdfViewerEnabled !== false && !isIOS;
};
