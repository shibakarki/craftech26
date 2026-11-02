import { useMemo, useState } from "react";
import { Boxes, LayoutGrid, List } from "lucide-react";
import ToolkitIcon from "./ToolkitIcon";

export interface ViewerItem { id: string; name: string; qty: number; stack: number }

const fmtStacks = (qty: number, stack: number) => {
  if (stack <= 1) return `${qty}`;
  const s = Math.floor(qty / stack), r = qty % stack;
  return s ? `${s}×${stack}${r ? ` + ${r}` : ""}` : `${r}`;
};

// Materials of the loaded schematic: Minecraft chest-style slot grid, or a plain list.
const ViewerMaterials = ({ items, blocks }: { items: ViewerItem[]; blocks: number }) => {
  const [mode, setMode] = useState<"chest" | "list">("chest");

  // Chest view splits each item into real stacks, one slot per stack.
  const slots = useMemo(() => {
    const out: { id: string; name: string; n: number }[] = [];
    for (const it of items) {
      let left = it.qty;
      const size = Math.max(1, it.stack);
      while (left > 0 && out.length < 2000) { const n = Math.min(size, left); out.push({ id: it.id, name: it.name, n }); left -= n; }
    }
    return out;
  }, [items]);

  return (
    <section className="rounded-2xl border border-border/60 bg-card p-4 shadow-lg">
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Boxes className="h-4 w-4 text-primary" />
        <h2 className="font-semibold">Materials</h2>
        <span className="text-xs text-muted-foreground">{items.length} types · {blocks.toLocaleString()} blocks</span>
        <div className="ml-auto flex rounded-full border border-border/60 p-0.5">
          {(["chest", "list"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} aria-pressed={mode === m}
              className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium ${mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
              {m === "chest" ? <LayoutGrid className="h-3.5 w-3.5" /> : <List className="h-3.5 w-3.5" />}
              {m === "chest" ? "Chest" : "List"}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6 text-center">Open a schematic to see its materials.</p>
      ) : mode === "chest" ? (
        <div className="overflow-x-auto">
          <div className="mc-chest inline-grid grid-cols-9 gap-[2px] p-2 rounded-md">
            {slots.map((s, i) => (
              <div key={i} title={`${s.name} × ${s.n}`} className="mc-slot relative h-10 w-10 sm:h-12 sm:w-12 flex items-center justify-center">
                <ToolkitIcon blockId={s.id} size={32} />
                {s.n > 1 && <span className="mc-count absolute bottom-0 right-0.5 text-sm leading-none">{s.n}</span>}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-border/50 max-h-[420px] overflow-y-auto">
          {items.map((it) => (
            <li key={it.id} className="flex items-center gap-3 py-2">
              <ToolkitIcon blockId={it.id} size={28} />
              <span className="flex-1 min-w-0 truncate text-sm">{it.name}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{fmtStacks(it.qty, it.stack)}</span>
              <span className="w-14 text-right text-sm font-semibold tabular-nums">{it.qty.toLocaleString()}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default ViewerMaterials;
