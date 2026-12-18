import assert from "node:assert/strict";
import {cpus, platform, arch} from "node:os";
import {algorithms, reference, measure} from "./algorithms.mjs";

const checks = [
  ["2BHK 3BHK 2BHK","2BHK",[0,10]],
  ["AAAAA","AAA",[0,1,2]], ["AB","ABC",[]], ["","A",[]], ["ABC","",[]],
  ["aAa","A",[1]], ["🚪🏠🚪","🚪",[0,4]],
  [String.fromCharCode(64,323),"AB",[]]
];
for (const [text,pattern,expected] of checks) {
  for (const a of algorithms) assert.deepEqual(a.search(text,pattern,a.prepare(pattern)),expected,a.name);
}
const listing = "Sunny 2BHK near the metro. Corner 3BHK with parking. Studio available next month. ";
const sizes = [1000,5000,20000,60000,120000];
const workloads = [
  ["listings",listing,"2BHK"],
  ["listings-control",listing,"A".repeat(95)+"B"],
  ["repetitive","A","A".repeat(95)+"B"]
];
for (const algorithm of algorithms) {
  for (const [,sample,pattern] of workloads) measure(algorithm,sample.repeat(2400).slice(0,120000),pattern,5);
}
console.error(`Node ${process.version} · ${platform()} ${arch()} · ${cpus()[0]?.model} · ${checks.length} correctness fixtures passed for all three methods`);
console.log("dataset,text_size,pattern_size,algorithm,setup_ms,search_ms,match_count,verified");
for (const [dataset,sample,pattern] of workloads) {
  for (const size of sizes) {
    const text = sample.repeat(Math.ceil(size/sample.length)).slice(0,size);
    const expected = reference(text,pattern);
    for (const algorithm of algorithms) {
      const result = measure(algorithm,text,pattern,11);
      assert.deepEqual(result.matches,expected,`${algorithm.id}: ${dataset} (${size})`);
      console.log([dataset,size,pattern.length,algorithm.id,
        algorithm.id === "naive" ? "" : result.setup.toFixed(6),
        result.search.toFixed(6),result.matches.length,true].join(","));
    }
  }
}
