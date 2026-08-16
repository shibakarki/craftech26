import { Helmet } from "react-helmet-async";
import ChestInventoryGrid, { InventorySlot } from "@/components/minecraft/ChestInventoryGrid";
import SchematicBlockViewer from "@/components/minecraft/SchematicBlockViewer";

const slots: InventorySlot[] = [
  { kind: "item", id: "diamond_sword", count: 1 },
  { kind: "item", id: "water_bucket", count: 1 },
  { kind: "item", id: "diamond", count: 64 },
  { kind: "block", id: "grass_block", count: 32 },
  { kind: "block", id: "oak_log", top: "oak_log_top", side: "oak_log", count: 16 },
  { kind: "block", id: "stone", count: 64 },
  { kind: "item", id: "apple", count: 12 },
  { kind: "item", id: "bread", count: 8 },
  { kind: "empty" },
];

export default function McAssetsDemo() {
  return (
    <div className="container mx-auto max-w-5xl space-y-10 p-6">
      <Helmet>
        <title>Minecraft Asset Renderer Demo</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <header>
        <h1 className="text-3xl font-bold">Minecraft Asset Renderer</h1>
        <p className="text-muted-foreground">
          Demo: chest inventory, CSS isometric blocks, and Three.js dynamic blocks.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Chest Inventory</h2>
        <ChestInventoryGrid slots={slots} rows={3} slotSize={48} />
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Slab (Three.js)</h2>
        <SchematicBlockViewer mode="slab" slabTexture="stone" />
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Water (Three.js, animated)</h2>
        <SchematicBlockViewer mode="water" waterLevel={6} />
      </section>
    </div>
  );
}