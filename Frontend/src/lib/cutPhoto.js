const SQUARE = { width: 800, height: 800 }; // the largest plate, on a sharp screen

/**
 * Cuts the middle out of a photo, in the shape of `size`, and shrinks it. Phone photos are several megabytes, more than
 * the server takes. A file the browser cannot read goes to the server as it is, which then says what is wrong with it.
 * `jpeg` is for pictures that other programs must be able to read.
 */
export async function cutPhoto(file, size = SQUARE, { jpeg = false } = {}) {
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(image.width / size.width, image.height / size.height);
    const [cutWidth, cutHeight] = [size.width * scale, size.height * scale];
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(Math.min(cutWidth, size.width));
    canvas.height = Math.round(Math.min(cutHeight, size.height));
    const context = canvas.getContext('2d');
    context.fillStyle = '#fff'; // a JPG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, (image.width - cutWidth) / 2, (image.height - cutHeight) / 2, cutWidth, cutHeight, 0, 0, canvas.width, canvas.height);
    image.close();
    const save = (type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));
    const small = jpeg ? null : await save('image/webp', 0.8);
    // Safari cannot write WebP and makes a much larger PNG instead
    return (small?.type === 'image/webp' ? small : await save('image/jpeg', 0.82)) ?? file;
  } catch {
    return file;
  }
}
