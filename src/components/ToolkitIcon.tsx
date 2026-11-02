import { useEffect, useRef, useState, type CSSProperties } from "react";
import { loadToolkit, toolkitKey } from "@/lib/mcToolkit";
import IsometricBlockIcon from "./IsometricBlockIcon";

interface Props { blockId: string; size?: number; className?: string }

// Item / block icon rendered by the MC Toolkit (flat sprite, isometric cube or shaped block).
// Falls back to the legacy icon when the toolkit has no entry for the id.
const ToolkitIcon = ({ blockId, size = 40, className = "" }: Props) => {
  const ref = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFallback(false);
    loadToolkit()
      .then((MC) => {
        if (cancelled || !ref.current) return;
        const asset = MC.byKey.get(toolkitKey(blockId));
        if (!asset || asset.status === "missing") { setFallback(true); return; }
        const node = MC.makeIcon(asset);
        node.style.width = "100%";
        ref.current.replaceChildren(node);
      })
      .catch(() => !cancelled && setFallback(true));
    return () => { cancelled = true; };
  }, [blockId]);

  if (fallback) return <IsometricBlockIcon blockId={blockId} size={size} className={className} />;

  const style = {
    width: size, height: size,
    "--font-pixel": "'VT323', 'Courier New', monospace",
  } as CSSProperties;
  return <div ref={ref} className={`inline-block shrink-0 ${className}`} style={style} aria-hidden="true" />;
};

export default ToolkitIcon;
