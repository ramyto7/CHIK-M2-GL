import QRCode from "qrcode";

export function getTableMenuUrl(tableNumber: number, origin?: string): string {
  const base =
    origin ?? (typeof window !== "undefined" ? window.location.origin : "http://localhost:5173");
  return `${base.replace(/\/$/, "")}/menu?table=${tableNumber}`;
}

export async function generateTableQrDataUrl(
  tableNumber: number,
  origin?: string,
): Promise<string> {
  return createQrDataUrl(getTableMenuUrl(tableNumber, origin));
}

export function createQrDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    width: 512,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#2b211c",
      light: "#ffffff",
    },
  });
}

export async function downloadTableQrPng(tableNumber: number, origin?: string): Promise<void> {
  const dataUrl = await generateTableQrDataUrl(tableNumber, origin);
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `chik-table-${tableNumber}-qr.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
