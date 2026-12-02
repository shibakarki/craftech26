import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

test("crafted schematic metadata is never treated as executable content", () => {
  const source = readFileSync("public/mc-toolkit/js/schematic.js", "utf8");
  const start = source.indexOf("function populateInfo() {");
  const end = source.indexOf("\nfunction populateBlocks()", start);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  const nodes: { textContent: string; id?: string }[] = [];
  const attack = '<span onmouseover="globalThis.compromised=true"><img src=x onerror="globalThis.compromised=true">';
  const context = {
    M: { fmt: "schem", sx: 1, sy: 1, sz: 1, solid: 1, quads: 6,
      palette: [{ n: "stone" }], counts: [1], meta: { name: attack, author: attack } },
    fmtN: String, isAirName: () => false, window: {},
    document: { createElement: () => ({ textContent: "" }) },
    $: () => ({ replaceChildren: () => { nodes.length = 0; },
      append: (...children: typeof nodes) => nodes.push(...children),
      set innerHTML(_value: string) { throw new Error("Unsafe markup insertion"); } }),
    compromised: false,
  };
  runInNewContext(`${source.slice(start, end)}; populateInfo();`, context);
  expect(context.compromised).toBe(false);
  expect(nodes.filter((node) => node.textContent === attack)).toHaveLength(2);
  expect(nodes.find((node) => node.id === "sv-statQuads")?.textContent).toBe("6");
});