import { CSSProperties } from "react";
import { mcItemTexture } from "@/lib/mcAssets";
import IsometricCssBlock from "./IsometricCssBlock";

export type InventorySlot =
  | { kind: "empty" }
  | { kind: "item"; id: string; count?: number; label?: string }
  | {
      kind: "block";
      id: string;
      count?: number;
      label?: string;
      top?: string;
      side?: string;
    };

export interface ChestInventoryGridProps {
  /** Flat list of slots; will be padded/truncated to rows*9. */
  slots: InventorySlot[];
  /** Number of rows. Default 3 (single chest). */
  rows?: number;
  /** Slot size in px. */
  slotSize?: number;
  className?: string;
}

const COLS = 9;

const slotBase: CSSProperties = {
  // Classic Minecraft slot palette
  background: "#8b8b8b",
  borderTop: "2px solid #373737",
  borderLeft: "2px solid #373737",
  borderRight: "2px solid #ffffff",
  borderBottom: "2px solid #ffffff",
  position: "relative",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

export function ChestInventoryGrid({
  slots,
  rows = 3,
  slotSize = 48,
  className,
}: ChestInventoryGridProps) {
  const total = rows * COLS;
  const padded: InventorySlot[] = [...slots];
  while (padded.length < total) padded.push({ kind: "empty" });
  padded.length = total;

  const innerSize = Math.floor(slotSize * 0.75);

  return (
    <div
      className={className}
      style={{
        display: "inline-block",
        padding: 8,
        background: "#c6c6c6",
        border: "4px solid #555",
        boxShadow: "inset -2px -2px 0 #373737, inset 2px 2px 0 #fefefe",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${COLS}, ${slotSize}px)`,
          gridAutoRows: `${slotSize}px`,
          gap: 2,
        }}
      >
        {padded.map((slot, i) => (
          <div key={i} style={{ ...slotBase, width: slotSize, height: slotSize }}>
            {slot.kind === "item" && (
              <img
                src={mcItemTexture(slot.id)}
                alt={slot.label ?? slot.id}
                width={innerSize}
                height={innerSize}
                style={{ imageRendering: "pixelated" }}
                draggable={false}
              />
            )}
            {slot.kind === "block" && (
              <IsometricCssBlock
                block={slot.id}
                top={slot.top}
                left={slot.side}
                right={slot.side}
                size={innerSize}
              />
            )}
            {slot.kind !== "empty" && (slot.count ?? 0) > 1 && (
              <span
                style={{
                  position: "absolute",
                  right: 2,
                  bottom: -2,
                  color: "#fff",
                  fontFamily: "monospace",
                  fontSize: Math.floor(slotSize * 0.34),
                  fontWeight: 700,
                  textShadow: "1px 1px 0 #3f3f3f",
                  lineHeight: 1,
                  pointerEvents: "none",
                }}
              >
                {slot.count}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default ChestInventoryGrid;