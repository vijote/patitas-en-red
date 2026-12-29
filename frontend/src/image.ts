/** Fotos por aviso (menos tráfico: pocas y livianas). */
export const MAX_PHOTOS = 3;
const MAX_SIDE = 1280; // lado mayor en píxeles
const QUALITY = 0.78;

/**
 * Achica y comprime una foto en el celular antes de subirla:
 * una foto de 4 MB queda en ~100-200 KB.
 */
export async function compressImage(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff'; // fondo para PNG con transparencia
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return new Promise((ok, fail) =>
    canvas.toBlob((b) => (b ? ok(b) : fail(new Error('toBlob'))), 'image/jpeg', QUALITY),
  );
}
