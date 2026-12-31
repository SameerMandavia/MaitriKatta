const SIDE = 1000;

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
    context.fillStyle = '#fff'; // JPG has no transparency
    context.fillRect(0, 0, side, side);
    context.drawImage(image, (image.width - cut) / 2, (image.height - cut) / 2, cut, cut, 0, 0, side, side);
    image.close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
}
