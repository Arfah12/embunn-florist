function cleanEnv(val?: string): string {
  return (val || "").trim().replace(/^["']|["']$/g, "");
}

export const isCloudinaryConfigured = Boolean(
  cleanEnv(process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME) &&
    cleanEnv(process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET)
);

/**
 * Compress an image file cleanly on the client using HTML5 Canvas
 * so free-tier storage (Cloudinary / localStorage demo) stays ultra light & fast!
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1280,
  quality = 0.78
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca fail gambar."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Fail bukan gambar yang sah."));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else resolve(file);
          },
          "image/webp",
          quality
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal menukar gambar."));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

/**
 * Uploads compressed image to Cloudinary Free Unsigned Preset when configured,
 * or falls back seamlessly to a tiny compressed WebP Data URL in Demo Mode.
 */
export async function uploadImageAsset(
  file: File,
  folder: "products" | "banners" | "receipts" | "settings" = "products"
): Promise<{ url: string; mode: "cloudinary" | "local"; sizeKb: number }> {
  const maxDim = folder === "receipts" ? 960 : 1280;
  const quality = folder === "receipts" ? 0.7 : 0.8;
  const compressed = await compressImageFile(file, maxDim, quality);
  const sizeKb = Math.max(1, Math.round(compressed.size / 1024));

  const cloudName = cleanEnv(process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME);
  const uploadPreset = cleanEnv(
    process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
  );

  if (cloudName && uploadPreset) {
    const formData = new FormData();
    formData.append("file", compressed, `${folder}-${Date.now()}.webp`);
    formData.append("upload_preset", uploadPreset);
    formData.append("folder", `embunn-florist/${folder}`);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      {
        method: "POST",
        body: formData,
      }
    );

    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = await res.json();
        if (errJson?.error?.message) detail = errJson.error.message;
      } catch {
        // ignore parse error
      }
      throw new Error(
        `Muat naik ke Cloudinary gagal (${detail}). Semak Cloud Name & Unsigned Upload Preset di Vercel.`
      );
    }
    const data = await res.json();
    return { url: data.secure_url as string, mode: "cloudinary", sizeKb };
  }

  // Fallback for Demo Mode (no Cloudinary keys yet) — compress extra gently for localStorage
  const demoCompressed =
    compressed.size > 160_000
      ? await compressImageFile(file, 720, 0.65)
      : compressed;
  const url = await blobToDataUrl(demoCompressed);
  return {
    url,
    mode: "local",
    sizeKb: Math.max(1, Math.round(demoCompressed.size / 1024)),
  };
}
