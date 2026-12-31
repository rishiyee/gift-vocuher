"use client";

import Image from "next/image";
import { Check, ImagePlus, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Button } from "@/components/ui/button";
import { isVoucherCustomCoverImage, voucherCoverOptions } from "@/lib/voucher";

const acceptedFormats = ["image/jpeg", "image/png", "image/webp"];
const maxUploadBytes = 20 * 1024 * 1024;

async function readCover(file: File): Promise<string> {
  if (!acceptedFormats.includes(file.type) || file.size > maxUploadBytes) {
    throw new Error("Choose a JPEG, PNG, or WebP image up to 20 MB.");
  }

  const url = URL.createObjectURL(file);
  try {
    const image = new window.Image();
    image.src = url;
    await image.decode();

    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { alpha: false });
    if (!context || !image.naturalWidth || !image.naturalHeight) {
      throw new Error("This image could not be opened. Try another file.");
    }
    const longestEdge = Math.max(image.naturalWidth, image.naturalHeight);
    for (const edge of [1440, 1080, 800]) {
      const scale = Math.min(1, edge / longestEdge);
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = "#151e19";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      const cover = canvas.toDataURL("image/jpeg", .86);
      if (isVoucherCustomCoverImage(cover)) return cover;
    }
    throw new Error("This image could not be resized for the voucher. Try another file.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function VoucherCoverField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => { request.current++; }, []);

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const current = ++request.current;
    setLoading(true);
    setError("");
    try {
      const cover = await readCover(file);
      if (request.current === current) onChange(cover);
    } catch (error) {
      if (request.current === current) {
        setError(error instanceof Error && error.name !== "EncodingError"
          ? error.message
          : "This image could not be opened. Try another file.");
      }
    } finally {
      if (request.current === current) setLoading(false);
    }
  }

  const custom = isVoucherCustomCoverImage(value);

  function choosePreset(preset: string) {
    request.current++;
    setLoading(false);
    setError("");
    onChange(preset);
  }
  return (
    <section className="grid gap-3 border-t border-border pt-4" aria-label="Voucher cover image">
      <div>
        <h2 className="text-sm font-semibold">Cover image</h2>
        <p className="mt-1 text-xs text-muted-foreground">Choose a photo for the top of the voucher. It will be cropped to a square.</p>
      </div>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Chembarathi cover photos">
        {voucherCoverOptions.map((option) => {
          const selected = !custom && value === option.value;
          return (
            <button
              key={option.src}
              type="button"
              aria-pressed={selected}
              aria-label={option.label}
              className={`min-w-0 rounded-lg border p-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${selected ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground"}`}
              onClick={() => choosePreset(option.value)}
            >
              <span className="relative block aspect-square overflow-hidden rounded-md bg-muted">
                <Image src={option.src} alt="" fill sizes="112px" className="object-cover" unoptimized />
                {selected && <span className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check aria-hidden="true" className="size-3.5" /></span>}
              </span>
              <span className="mt-1.5 block text-[11px] font-medium leading-tight">{option.label}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-3">
        {custom && <div className="relative aspect-square w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
          <Image src={value} alt="Custom cover preview" fill sizes="80px" className="object-cover" unoptimized />
        </div>}
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInput}
            type="file"
            hidden
            accept={acceptedFormats.join(",")}
            aria-label="Choose a voucher cover image"
            onChange={chooseFile}
          />
          <Button type="button" variant="outline" size="sm" disabled={loading} aria-busy={loading} onClick={() => fileInput.current?.click()}>
            {loading ? <LoaderCircle className="motion-safe:animate-spin" /> : <ImagePlus />}
            {loading ? "Preparing image…" : custom ? "Change image" : "Upload image"}
          </Button>
          {custom && <Button type="button" variant="ghost" size="sm" disabled={loading} onClick={() => choosePreset("")}>Use default</Button>}
        </div>
      </div>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
    </section>
  );
}
