require("../scripts/use-typescript.cjs");
const {test}=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),crypto=require("node:crypto");
const {parseBomCsv}=require("../src/lib/csv");
const {loadProjectCardSummaries,loadProject}=require("../src/lib/projects");
const {loadUtilityPods}=require("../src/lib/platformData");
const {sumLines,isShellItem}=require("../src/lib/materials");
const {estimate,selectProjects,defaults,planQuery,readPlan}=require("../src/lib/planner");
const {findMatchingBomItem}=require("../src/lib/modelUtils");
const designs=loadProjectCardSummaries(),pods=loadUtilityPods();
const idx=require("../public/projects/catalog_index.json");
test("every public design appears once and both cost scopes tie to the index",()=>{
  assert.deepEqual(designs.map(p=>p.slug).sort(),fs.readdirSync("public/projects").filter(d=>fs.existsSync("public/projects/"+d+"/project.json")).sort());
  assert.equal(idx.length,designs.length);
  for(const d of designs){
    const project=loadProject(d.slug),ref=idx.find(i=>i.slug===d.slug);
    assert.equal(d.bomLineCount,project.meta.metrics.bom_line_count,d.slug);
    assert.equal(new Set(project.bom.map(b=>b.part_id)).size,d.bomLineCount);
    assert.equal(sumLines(project.bom,1),ref.turnkey_cost_usd??ref.shell_cost_usd,d.slug);
    assert.equal(sumLines(project.bom.filter(b=>isShellItem(b,d.slug)),1),ref.shell_cost_usd,d.slug);
    assert.equal(d.shellCostUsd,ref.shell_cost_usd);
    assert.equal(d.listedUsd,d.turnkeyCostUsd??d.shellCostUsd);
    assert.equal(d.proofStatus,ref.proof_status);
    assert.ok(d.proofTotal);
    assert.equal(d.proofPassed+d.proofFailed+d.proofWarned,d.proofTotal);
    assert.ok(!d.modelIssues.some(i=>i.includes("out of date")));
    assert.equal(d.buildTimeHours,project.meta.buildTimeHours);
  }
});
test("utility modules have accurate prices, vendors and real attachment points",()=>{
  assert.equal(pods.length,3);
  for(const p of pods){
    assert.equal(sumLines(p.bom,1),p.bom_summary.total_usd);
    assert.ok(p.bom[0].supplier);
    for(const s of p.compatible_shelters){
      assert.ok(p.snap_anchors[s]?.length&&designs.some(d=>s===d.slug));
    }
  }
});
test("handles quotes, line breaks, feet, credits, explicit zeros and repeated supplier codes",()=>{
  const data=parseBomCsv('sku,item,qty,unit_price_usd,ext_price_usd,cut_length_ft\n001,"Board, 2""",2,6,0,2.5\n001,"Another\nboard",0,6,-5,\nTOTAL,Total,,,1,');
  assert.equal(data.length,2);assert.equal(data[0].cut_length_in,"30");assert.equal(data[0].item_name,'Board, 2"');
  assert.equal(data[0].total_cost_usd,0);assert.equal(data[1].qty,0);assert.equal(data[1].total_cost_usd,-5);
  assert.notEqual(data[0].part_id,data[1].part_id);
  assert.equal(findMatchingBomItem("unmapped","glazing",data),null);
});
test("budget uses cents and applies a percentage only to materials",()=>{
  const item=designs.find(p=>p.slug==="rimshot-cantilever-observatory");
  const plan={...defaults(),scope:"listed",reserve:"10",extra:"1500",limit:"55987.55"};
  assert.deepEqual(estimate(item,plan),{materials:49534.14,margin:4953.41,total:55987.55,remaining:0});
  assert.equal(selectProjects([item],plan).results.length,1);
  assert.equal(selectProjects([item],{...plan,limit:"55987.54"}).over.length,1);
  assert.equal(selectProjects(designs,{...plan,limit:"0"}).results.length,0);
});
test("shareable filters, scope and comparison round trip",()=>{
  const p={...defaults(true),q:"12 × 16",limit:"",scope:"listed",compare:designs.slice(0,3).map(p=>p.slug),solo:true,area:"150",extra:"123.45"};
  assert.deepEqual(readPlan(planQuery(p,true),designs,true),p);
  assert.ok(selectProjects(designs,p).results.some(p=>p.slug==="terlingua-12x16-basecamp"));
  assert.equal(readPlan("compare=none,none&extra=-2",designs).extra,"");
  assert.ok(selectProjects(designs,{...defaults(),passed:true}).results.every(p=>p.proofStatus==="PASS"));
});
test("actual Three.js loader parses every published binary and computes finite bounds",async()=>{
  const {GLTFLoader}=await import("three/examples/jsm/loaders/GLTFLoader.js");
  const {Box3}=await import("three");
  for(const url of [...designs.map(p=>p.modelUrl),...pods.map(p=>p.glbUrl)]){
    const bytes=fs.readFileSync("public"+url.split("?")[0]);
    const g=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,"");
    const bounds=new Box3().setFromObject(g.scene);
    assert.ok(!bounds.isEmpty()&&[...bounds.min,...bounds.max].every(Number.isFinite),url);
  }
});
