// Makes a square copy of a photo, small enough to load at once. Drawing it again also leaves out
// what the camera wrote into the file, such as where it was taken.
export const shrinkImage = async (file, size) => {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
  canvas
    .getContext("2d")
    .drawImage(image, (image.width - side) / 2, (image.height - side) / 4, side, side, 0, 0, size, size);
  image.close();
  const toBlob = (type) => new Promise((done) => canvas.toBlob(done, type, 0.85));
  const webp = await toBlob("image/webp");
  const blob = webp?.type === "image/webp" ? webp : await toBlob("image/jpeg"); // Safari can't write WebP
  if (!blob) throw new Error("image");
  return blob;
};
