export function compressImageToJpeg(
  file: File,
  callback: (dataUrl: string) => void,
  options: { maxWidth?: number; quality?: number } = {},
) {
  const { maxWidth = 1080, quality = 0.8 } = options;
  const reader = new FileReader();
  reader.readAsDataURL(file);
  reader.onload = (e: ProgressEvent<FileReader>) => {
    const result = e.target?.result;
    if (typeof result !== "string") return;
    const img = new Image();
    img.src = result;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const scale = maxWidth / img.width;
      canvas.width = maxWidth;
      canvas.height = img.height * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      callback(canvas.toDataURL("image/jpeg", quality));
    };
  };
}
