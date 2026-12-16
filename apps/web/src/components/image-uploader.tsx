"use client";

import { useState } from "react";
import { trpc } from "@/trpc/client";
import { Camera, X, Loader2 } from "lucide-react";

interface ImageUploaderProps {
  folder?: "products" | "evidence" | "avatars" | "lost-found";
  maxImages?: number;
  value: string[];
  onChange: (urls: string[]) => void;
}

export function ImageUploader({
  folder = "products",
  maxImages = 5,
  value = [],
  onChange,
}: ImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const getSignatureMutation = trpc.upload.getSignature.useMutation();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (value.length + files.length > maxImages) {
      setUploadError(`You can upload a maximum of ${maxImages} images.`);
      return;
    }

    setIsUploading(true);
    setUploadError(null);

    const uploadedUrls: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      try {
        const sig = await getSignatureMutation.mutateAsync({ folder });
        if (sig && sig.apiKey && sig.cloudName && sig.cloudName !== "estud-cdn") {
          const formData = new FormData();
          formData.append("file", file);
          formData.append("api_key", sig.apiKey);
          formData.append("timestamp", sig.timestamp.toString());
          formData.append("signature", sig.signature);
          formData.append("folder", sig.folder);

          const res = await fetch(
            `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`,
            {
              method: "POST",
              body: formData,
            }
          );

          if (res.ok) {
            const data = await res.json();
            uploadedUrls.push(data.secure_url);
            continue;
          }
        }
      } catch {
        // Fall back gracefully to client data URL
      }

      if (file.size > 1_100_000) {
        setUploadError(`"${file.name}" is larger than 1.1 MB and could not be uploaded. Please choose a smaller image.`);
        continue;
      }

      const base64Url = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      uploadedUrls.push(base64Url);
    }

    onChange([...value, ...uploadedUrls]);
    setIsUploading(false);
  };

  const handleRemoveImage = (indexToRemove: number) => {
    onChange(value.filter((_, idx) => idx !== indexToRemove));
  };

  return (
    <div className="space-y-3">
      {/* Clean Soft Upload Zone with Signature Circular Orange Camera CTA */}
      <div className="relative flex flex-col items-center justify-center rounded-2xl bg-[#F3F5F9] border border-dashed border-slate-300/80 p-5 transition-all hover:border-[#F97316]/60 hover:bg-orange-50/30">
        <input
          type="file"
          accept="image/*"
          multiple
          disabled={isUploading || value.length >= maxImages}
          onChange={handleFileChange}
          className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />

        <div className="flex flex-col items-center justify-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F97316] text-white shadow-md shadow-orange-500/30 transition-transform group-hover:scale-105">
            {isUploading ? (
              <Loader2 className="h-5 w-5 animate-spin text-white" />
            ) : (
              <Camera className="h-5 w-5" />
            )}
          </div>
          <div className="mt-2.5 text-xs font-semibold text-slate-800">
            {isUploading ? "Uploading photos..." : "Add Photo"}
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Tap or drop PNG/JPG (up to {maxImages})
          </p>
        </div>
      </div>

      {uploadError && (
        <div className="text-xs text-rose-600 font-medium">{uploadError}</div>
      )}

      {/* Preview Grid */}
      {value.length > 0 && (
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
          {value.map((url, idx) => (
            <div
              key={idx}
              className="group relative aspect-square overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
            >
              <img
                src={url}
                alt={`Upload preview ${idx + 1}`}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemoveImage(idx)}
                aria-label="Remove image"
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/75 text-white backdrop-blur transition hover:bg-rose-600 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
              {idx === 0 ? (
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-[#F97316] px-2 py-0.5 text-[9px] font-bold text-white shadow-xs">
                  Cover
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    const reordered = [url, ...value.filter((_, i) => i !== idx)];
                    onChange(reordered);
                  }}
                  className="absolute bottom-1.5 left-1.5 opacity-90 group-hover:opacity-100 transition rounded-full bg-slate-900/70 hover:bg-[#F97316] px-2 py-0.5 text-[9px] font-medium text-white shadow-xs cursor-pointer"
                >
                  Set Cover
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
