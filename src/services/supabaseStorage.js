import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const BUCKET_NAME = "product-images";
const MAX_DIMENSION = 1200;
const WEBP_QUALITY = 0.82;

/**
 * Compresses and resizes an image file client-side to WebP (max 1200px)
 * so uploads stay lightweight without any paid CDN transforms.
 */
async function compressImageToWebP(file) {
  if (file.size < 100 * 1024 && file.type === "image/webp") return file;

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
        const scale = MAX_DIMENSION / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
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
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, "");
          resolve(new File([blob], `${baseName}.webp`, { type: "image/webp" }));
        },
        "image/webp",
        WEBP_QUALITY
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

/**
 * Compresses and uploads an image file to the Supabase Storage bucket 'product-images'
 * and retrieves the permanent public URL.
 */
export async function uploadProductImage(file) {
  if (!file) throw new Error("No file provided for upload.");

  const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
  if (!validTypes.includes(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
    throw new Error("Please upload a valid image file (.jpg, .png, or .webp).");
  }

  const optimizedFile = await compressImageToWebP(file);
  const sanitizedOriginal = optimizedFile.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const filePath = `${Date.now()}-${sanitizedOriginal}`;

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, optimizedFile, {
      cacheControl: "31536000",
      upsert: false,
      contentType: optimizedFile.type || undefined,
    });

  if (error) {
    console.error("Supabase Storage Upload Error:", error);
    throw new Error(error.message || "Failed to upload image to Supabase Storage.");
  }

  const { data: publicUrlData } = supabase.storage
    .from(BUCKET_NAME)
    .getPublicUrl(filePath);

  if (!publicUrlData?.publicUrl) {
    throw new Error("Failed to get public URL from Supabase Storage.");
  }

  return publicUrlData.publicUrl;
}
