/**
 * The QR code on My code, as one SVG path so a phone draws it in a single
 * shape instead of hundreds of views. The code holds the patient's address
 * and nothing else, which is exactly what the clinic app reads.
 */
import makeQrCode from "qrcode-generator";

export interface QrShape {
  /** Modules per side, without the quiet zone. */
  size: number;
  /** One `M x y h1 v1 h-1z` square per dark module, in module units. */
  path: string;
  dark: number;
}

/** Encodes `text` with error correction M (15%), enough for a phone screen with glare. */
export function qrShape(text: string): QrShape {
  const code = makeQrCode(0, "M");
  code.addData(text, "Byte");
  code.make();
  const size = code.getModuleCount();
  const squares: string[] = [];
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (code.isDark(row, col)) squares.push(`M${col} ${row}h1v1h-1z`);
    }
  }
  return { size, path: squares.join(""), dark: squares.length };
}
