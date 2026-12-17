/**
 * Foto de celular costuma passar de 4 MB (o limite do servidor) e deixa o site lento.
 * Reduz para no máximo 1600 px de lado e JPEG 85 %, respeitando a orientação do EXIF.
 * Se algo falhar, devolve o arquivo original.
 */
export async function prepararImagem(arquivo: File, lado = 1600): Promise<File> {
  if (!arquivo.type.startsWith('image/') || arquivo.type === 'image/gif' || arquivo.type === 'image/svg+xml') return arquivo
  try {
    const bmp = await createImageBitmap(arquivo, { imageOrientation: 'from-image' })
    const escala = Math.min(1, lado / Math.max(bmp.width, bmp.height))
    if (escala === 1 && arquivo.size < 1_500_000) { bmp.close(); return arquivo }
    const w = Math.round(bmp.width * escala), h = Math.round(bmp.height * escala)
    const cv = document.createElement('canvas')
    cv.width = w; cv.height = h
    const cx = cv.getContext('2d')
    if (!cx) { bmp.close(); return arquivo }
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h)
    cx.drawImage(bmp, 0, 0, w, h)
    bmp.close()
    const blob: Blob | null = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85))
    if (!blob || blob.size >= arquivo.size) return arquivo
    return new File([blob], arquivo.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
  } catch {
    return arquivo
  }
}
