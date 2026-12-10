// Shrinks a picture in the browser before upload, so photos stay small and load fast.
// It crops the centre to a square and saves it as a 256 x 256 JPEG (usually 10–30 KB).

const SIZE = 256;
const MAX_INPUT_BYTES = 15 * 1024 * 1024; // refuse files over 15 MB before even opening them

const loadImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file couldn't be opened as a picture. Try a JPG or PNG."));
    };
    img.src = url;
  });

export async function resizePhoto(file) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Choose a picture file (JPG, PNG or WebP).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('That picture is over 15 MB. Choose a smaller one.');
  }

  const img = await loadImage(file);
  const side = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = (img.naturalWidth - side) / 2;
  const sy = (img.naturalHeight - side) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; // transparent PNGs get a white background
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE);

  return canvas.toDataURL('image/jpeg', 0.82);
}
