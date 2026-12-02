import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import AssetThumbnail from "./AssetThumbnail";

export default function AssetGallery({ images, name }: { images: string[]; name: string }) {
  const gallery = [...new Set(images)];
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const previewButton = useRef<HTMLButtonElement>(null);
  const active = gallery[index] ?? gallery[0] ?? null;
  const move = (step: number) => setIndex((current) => (current + step + gallery.length) % gallery.length);

  return (
    <div className="space-y-3">
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-border">
        <AssetThumbnail src={active} alt={`${name} preview ${index + 1}`} eager />
        {active && <Button ref={previewButton} variant="secondary" size="icon" className="absolute bottom-3 right-3 rounded-full" onClick={() => setOpen(true)} aria-label="Enlarge preview" title="Enlarge preview"><Maximize2 /></Button>}
      </div>
      {gallery.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Asset previews">
          {gallery.map((url, position) => (
            <Button key={url} variant="outline" className={`h-16 w-24 shrink-0 overflow-hidden rounded-lg p-0 ${position === index ? "ring-2 ring-ring ring-inset" : ""}`} onClick={() => setIndex(position)} aria-label={`Show preview ${position + 1}`} aria-pressed={position === index}>
              <AssetThumbnail src={url} alt={`${name} preview ${position + 1}`} />
            </Button>
          ))}
        </div>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-6xl p-4 sm:p-6" onCloseAutoFocus={(event) => { event.preventDefault(); previewButton.current?.focus(); }} onKeyDown={(event) => {
          if (gallery.length < 2) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}>
          <DialogTitle className="pr-8 break-words">{name}</DialogTitle>
          <DialogDescription className="sr-only">Asset preview gallery</DialogDescription>
          <AssetThumbnail src={active} alt={`${name} preview ${index + 1}`} eager className="aspect-video h-auto max-h-[65vh] rounded-lg" />
          {gallery.length > 1 && (
            <div className="flex items-center justify-center gap-4">
              <Button variant="outline" size="icon" onClick={() => move(-1)} aria-label="Previous preview" title="Previous preview"><ChevronLeft /></Button>
              <span className="text-sm text-muted-foreground tabular-nums">{index + 1} / {gallery.length}</span>
              <Button variant="outline" size="icon" onClick={() => move(1)} aria-label="Next preview" title="Next preview"><ChevronRight /></Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}