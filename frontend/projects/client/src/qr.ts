import qrcode from 'qrcode-generator';

/** QR Code como caminho SVG, com a margem branca que os leitores exigem. */
export function buildQr(text: string): { viewBox: string; path: string } {
  const code = qrcode(0, 'M');
  code.addData(text);
  code.make();
  const size = code.getModuleCount();
  let path = '';
  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      if (code.isDark(row, column)) path += `M${column} ${row}h1v1h-1z`;
    }
  }
  return { viewBox: `-4 -4 ${size + 8} ${size + 8}`, path };
}
