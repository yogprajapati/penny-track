"use client";

import * as React from "react";
import { FileText, Loader2, Paperclip, X } from "lucide-react";
import { toast } from "sonner";

import { useUploadThing } from "@/lib/uploadthing-client";
import { Button } from "@/components/ui/button";

export function ReceiptUpload({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  const { startUpload, isUploading } = useUploadThing("receiptUploader", {
    onClientUploadComplete: (res) => {
      const url = res?.[0]?.ufsUrl;
      if (url) {
        onChange(url);
        toast.success("Receipt uploaded");
      }
    },
    onUploadError: (error) => {
      toast.error(error.message || "Couldn't upload receipt");
    },
  });

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      startUpload([file]);
    }
  }

  if (value) {
    return (
      <div className="border-input flex items-center gap-2 rounded-md border p-2 text-sm">
        <FileText className="text-muted-foreground size-4 shrink-0" />
        <a
          href={value}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 truncate hover:underline"
        >
          View receipt
        </a>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-6"
          onClick={() => onChange(null)}
          aria-label="Remove receipt"
        >
          <X className="size-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.pdf"
        className="hidden"
        onChange={handleFileChange}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isUploading}
        onClick={() => inputRef.current?.click()}
      >
        {isUploading ? <Loader2 className="animate-spin" /> : <Paperclip />}
        {isUploading ? "Uploading…" : "Attach receipt"}
      </Button>
    </div>
  );
}
