import { test, expect } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = readFileSync("public/mc-toolkit/js/schematic.js", "utf8");
const start = source.indexOf("async function openFile(file) {");
const end = source.indexOf("\nfileIn.addEventListener", start);
if (start < 0 || end < start) throw new Error("File loading entry point missing");
const loader = source.slice(start, source.indexOf("\nasync function openSample", start));

test("empty file selections do not start loading or report errors", async () => {
  let starts = 0;
  let errors = 0;
  const context = { busy: () => { starts++; }, console: { error: () => { errors++; } },
    idle: () => {}, toast: () => { errors++; } };
  await runInNewContext(`${loader}; Promise.all([openFile(null), openFile(undefined), openFile({})]);`, context);
  expect(starts).toBe(0);
  expect(errors).toBe(0);
});

test("a selected schematic reaches rendering with its filename and metadata", async () => {
  const model = { meta: { name: "" } };
  let received: unknown;
  let label = "";
  const context = { busy: () => {}, nextFrame: async () => {},
    file: { name: "farm.schem", arrayBuffer: async () => new ArrayBuffer(1) },
    parseSchematic: async () => model,
    loadModel: async (value: unknown, name: string) => { received = value; label = name; },
    console: { error: (e: unknown) => { throw e; } }, idle: () => {}, toast: () => {} };
  await runInNewContext(`${loader}; openFile(file);`, context);
  expect(received).toBe(model);
  expect(label).toBe("farm.schem");
  expect(model.meta.name).toBe("farm");
});