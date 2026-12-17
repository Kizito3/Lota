"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useUploadProductImage } from "@/features/products/mutations";
import { showError } from "@/library/toast";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;

interface Props {
  businessId: string;
  /** The saved image address, or "" for none. */
  value: string;
  onChange: (url: string) => void;
}

/** Choose a photo, show it straight away, and upload it to storage in the background. */
const ImageUpload = ({ businessId, value, onChange }: Props) => {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const upload = useUploadProductImage();

  const shown = preview ?? (value || null);

  const choose = (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED.includes(file.type)) return showError("Choose a JPEG, PNG or WebP image.");
    if (file.size > MAX_BYTES) return showError("Choose an image under 2 MB.");

    setPreview(URL.createObjectURL(file));
    upload.mutate(
      { businessId, file },
      {
        onSuccess: (url) => onChange(url),
        onError: () => setPreview(null),
      },
    );
  };

  const remove = () => {
    setPreview(null);
    onChange("");
    if (input.current) input.current.value = "";
  };

  return (
    <div className="flex items-center gap-4">
      <div className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl border border-dashed bg-secondary text-muted-foreground">
        {shown ? (
          <Image src={shown} alt="Product photo preview" fill sizes="96px" unoptimized={!!preview} className="object-cover" />
        ) : (
          <ImagePlus className="size-7" aria-hidden="true" />
        )}
        {upload.isPending ? (
          <span className="absolute inset-0 grid place-items-center bg-background/70">
            <Loader2 className="size-6 animate-spin" aria-hidden="true" />
            <span className="sr-only">Uploading</span>
          </span>
        ) : null}
      </div>
      <div className="grid gap-2">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" disabled={upload.isPending} onClick={() => input.current?.click()}>
            {shown ? "Change photo" : "Add photo"}
          </Button>
          {shown ? (
            <Button type="button" variant="ghost" size="sm" disabled={upload.isPending} onClick={remove}>
              <X aria-hidden="true" />
              Remove
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">JPEG, PNG or WebP, up to 2 MB.</p>
        <input
          ref={input}
          type="file"
          accept={ACCEPTED.join(",")}
          className="sr-only"
          aria-label="Product photo"
          onChange={(event) => choose(event.target.files?.[0])}
        />
      </div>
    </div>
  );
};

export default ImageUpload;
