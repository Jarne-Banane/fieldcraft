// Run with Node 22.18+ using node --test tests/catalog.test.mjs
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { parseBomCsv } from "../src/lib/csv.ts";
import { conceptImage, designs } from "../src/lib/designs.ts";
import { findMatchingBomItem, modelLayer } from "../src/lib/modelUtils.ts";

for (const slug of Object.keys(designs)) {
  test(slug, async () => {
    const folder = "public/projects/" + slug;
    assert.ok(existsSync("public" + conceptImage(slug)));
    const bom = parseBomCsv(readFileSync(folder + "/bom.csv", "utf8"));
    assert.ok(bom.length > 0);
    assert.equal(new Set(bom.map(item => item.part_id)).size, bom.length);
    assert.equal(findMatchingBomItem("unknown", "unmapped", bom), null);

    // Compare the header read at build time with Three's runtime mesh names.
    // GLTFLoader renames nodes that share geometry or contain several materials.
    const bytes = readFileSync(folder + "/model.glb");
    const doc = JSON.parse(bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)));
    const expected = new Set();
    for (const node of doc.nodes) {
      if (node.mesh === undefined) continue;
      for (const primitive of doc.meshes[node.mesh].primitives) {
        const mat = doc.materials[primitive.material];
        expected.add(modelLayer(slug, node.name, mat.name, node.extras?.layer));
      }
    }
    const {scene} = await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, "");
    const actual = new Set();
    scene.traverse(mesh => {
      if (mesh.isMesh) actual.add(modelLayer(slug, mesh.name, mesh.material.name, mesh.userData.layer));
    });
    assert.deepEqual(actual, expected);
    assert.ok(actual.has("foundation"));
    assert.ok(actual.size >= 3);
  });
}

test("the same galvanized material can be a roof or a wall", () => {
  assert.equal(modelLayer("chihuahuan-12x24-outpost", "", "pbr_galv"), "roofing");
  assert.equal(modelLayer("bigbend-24x32-hacienda", "", "pbr_galv"), "siding");
});
