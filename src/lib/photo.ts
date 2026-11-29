/**
 * Valida una foto (JPG, PNG o WebP, máx. 10 MB), la reduce a `max` píxeles por lado y la
 * devuelve como data URL JPEG de menos de ~850 KB. Solo corre en el navegador.
 */
export async function preparePhoto(file: File, max = 1200): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Elige una imagen JPG, PNG o WebP.');
  if (file.size > 10 * 1024 * 1024) throw new Error('La foto debe pesar máximo 10 MB.');
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No pudimos preparar la foto. Inténtalo con otra imagen.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.65, 0.45]) {
      const photo = canvas.toDataURL('image/jpeg', quality);
      if (photo.length <= 850000) return photo;
    }
    throw new Error('La imagen tiene demasiado detalle. Prueba con una foto más pequeña.');
  } catch (error) {
    throw error instanceof Error && error.name !== 'EncodingError' ? error : new Error('No pudimos leer esa imagen. Prueba con otra foto.');
  } finally { URL.revokeObjectURL(url); }
}
