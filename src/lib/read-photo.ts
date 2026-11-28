const MAX_FILE = 12_000_000;
const MAX_DATA = 380_000;

export async function readPhotoFile(file: File) {
  if (file.type && !file.type.startsWith("image/")) {
    throw new Error("Choose a photo.");
  }
  if (file.size > MAX_FILE) throw new Error("That photo is too large.");

  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("That photo could not be read.");

  try {
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("That photo could not be read.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    let quality = 0.72;
    let url = canvas.toDataURL("image/jpeg", quality);
    while (url.length > MAX_DATA && quality > 0.42) {
      quality = Math.round((quality - 0.1) * 100) / 100;
      url = canvas.toDataURL("image/jpeg", quality);
    }
    if (!url.startsWith("data:image/jpeg;base64,") || url.length > 400_000) {
      throw new Error("That photo is too large. Try a smaller one.");
    }
    return url;
  } finally {
    bitmap.close();
  }
}
