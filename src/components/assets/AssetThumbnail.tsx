import { useState } from "react";
import { Box } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface Props {
  src: string | null;
  alt: string;
  className?: string;
  imageClassName?: string;
  eager?: boolean;
}

function ThumbnailImage({ src, alt, imageClassName, eager }: Omit<Props, "className">) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground" role="img" aria-label={alt}>
        <Box className="h-8 w-8" aria-hidden="true" />
        {failed && <span className="text-xs">Preview unavailable</span>}
      </div>
    );
  }

  return (
    <>
      {!loaded && <Skeleton className="absolute inset-0 rounded-none" />}
      <img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={cn("absolute inset-0 h-full w-full object-contain motion-safe:transition-opacity", loaded ? "opacity-100" : "opacity-0", imageClassName)}
      />
    </>
  );
}

export default function AssetThumbnail({ className, ...props }: Props) {
  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-muted", className)}>
      <ThumbnailImage key={props.src} {...props} />
    </div>
  );
}