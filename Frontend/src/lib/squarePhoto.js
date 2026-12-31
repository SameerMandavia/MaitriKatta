const SIDE = 800; // the largest plate, on a sharp screen

/**
 * Cuts the middle square out of a photo and shrinks it. Phone photos are several megabytes, more than the server
 * takes, and are shown on round plates anyway. A file the browser cannot read goes to the server as it is, which
 * then says what is wrong with it.
 */
export async function squarePhoto(file) {
  try {
    const image = await createImageBitmap(file);
    const cut = Math.min(image.width, image.height);
    const side = Math.min(cut, SIDE);
    const canvas = document.createElement('canvas');
    canvas.width = side;
    canvas.height = side;
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff'; // a JPG has no transparency
    context.fillRect(0, 0, side, side);
    context.drawImage(image, (image.width - cut) / 2, (image.height - cut) / 2, cut, cut, 0, 0, side, side);
    image.close();
    const save = (type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));
    const small = await save('image/webp', 0.8);
    // Safari cannot write WebP and makes a much larger PNG instead
    return (small?.type === 'image/webp' ? small : await save('image/jpeg', 0.82)) ?? file;
  } catch {
    return file;
  }
}
