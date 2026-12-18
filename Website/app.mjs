import {algorithms, measure, reference} from "./algorithms.mjs";

const page = document.querySelector("#page");
const names = {naive:"Naive Search",kmp:"KMP",rk:"Rabin–Karp",compare:"Comparison",animations:"Animations"};
const icons = {naive:"≡",kmp:"⇥",rk:"#",compare:"▥",animations:"▶"};
const content = {
  naive:{
    intro:"Try matching at each possible starting position. On a mismatch, move one position forward and try again.",
    cost:["O(1)","O(nm)","O(1)"],
    steps:"For each possible start in text\n  Compare characters from left to right\n  If every character matches, record start",
    fit:"A simple baseline for small documents and short keywords.",
    limit:"Repeated letters may cause the same characters to be compared many times."
  },
  kmp:{
    intro:"Build a prefix table to reuse characters that already matched. The text index never moves backward.",
    cost:["O(m)","O(n)","O(m)"],
    steps:"Build the longest proper prefix/suffix table\nScan text from left to right\n  On mismatch, fall back using the table\n  On a full match, record start and reuse its prefix",
    fit:"Long or repetitive documents where predictable linear runtime matters.",
    limit:"For short searches, the cost of building the prefix table can matter."
  },
  rk:{
    intro:"Compare the numeric fingerprint, or hash, of each window. When hashes agree, verify the actual characters.",
    cost:["O(m)","O(nm)","O(1)"],
    steps:"Hash the pattern and the first text window\nFor each window\n  If hashes match, verify the characters\n  Roll the hash to include the next character",
    fit:"Useful when few windows share the pattern hash. The approach also extends to multiple patterns of the same length.",
    limit:"Frequent matches or hash collisions increase character verification work."
  }
};
const sizes = [1000, 5000, 20000, 60000, 120000];
const timing = ms => ms === 0 ? "<0.001 ms" : ms.toFixed(3) + " ms";
const same = (a,b) => a.length === b.length && a.every((value,index) => value === b[index]);
const pause = () => new Promise(resolve => setTimeout(resolve, 0));
let view = 0;

function heading(id, label, intro) {
  return `<div class="hero-icon" aria-hidden="true">${icons[id]}</div>
    <div class="eyebrow">${label}</div><h1>${names[id]}</h1><p class="lede">${intro}</p>`;
}
function lesson(id) {
  const {intro,cost,steps,fit,limit} = content[id];
  page.innerHTML = heading(id,"String matching",intro) +
    `<div class="metrics">${["Pattern setup","Worst-case search","Extra space"].map((label,i) =>
      `<div class="metric"><span>${label}</span><strong>${cost[i]}</strong></div>`).join("")}</div>
    <p class="muted">n = text length · m = pattern length · extra space excludes output.</p>
    <section class="card"><h2>Walk through a match</h2>
      <p>Text <code>ABABA</code> · Pattern <code>ABA</code></p>
      <div class="example" id="tiles"></div><p class="status" id="step" aria-live="polite"></p>
      <button id="next" type="button" class="secondary">Next position</button></section>
    <div class="grid"><section class="card"><h2>When it fits</h2><p>${fit}</p></section>
    <section class="card"><h2>Trade-off</h2><p>${limit}</p></section></div>
    <details><summary>Pseudocode</summary><pre>${steps}</pre></details>`;
  let start = 0;
  const draw = () => {
    const text = "ABABA";
    const candidate = text.slice(start,start + 3);
    const matched = candidate === "ABA";
    document.querySelector("#tiles").innerHTML = [...text].map((char,i) =>
      `<div class="tile ${i >= start && i < start+3 ? "match" : ""}"><small>${i}</small>${char}</div>`).join("");
    const explanation = {
      naive:["Compare A, B, A. Record 0.","B ≠ A. Move to the next start.","Compare A, B, A. Record 2."],
      kmp:["Record 0. The last A is also a prefix, so keep it.","KMP skips this start because it already knows the suffix starts with A.","Reuse that A, match B then A, and record 2."],
      rk:["Hash equals the pattern hash. Verify ABA and record 0.","Roll to BAB. Its hash differs, so skip verification.","Roll to ABA. Verify the equal hash and record 2."]
    };
    document.querySelector("#step").textContent = `Start ${start} · ${candidate} · ${matched ? "Match" : "No match"}. ${explanation[id][start]}`;
  };
  if (id === "rk") {
    const section = document.createElement("section");
    section.className = "card";
    section.innerHTML = '<h2>Rabin–Karp in Java</h2><p>A rolling hash identifies candidate windows. Verify the actual text whenever the hashes match.</p><p><a href="RabinKarpSearch.java" download>Download RabinKarpSearch.java</a></p><pre><code>javac RabinKarpSearch.java &amp;&amp; java RabinKarpSearch</code></pre>';
    page.append(section);
  }
  document.querySelector("#next").onclick = () => { start = (start + 1) % 3; draw(); };
  draw();
}

function row(name, setup, search, rest) {
  return `<tr><th scope="row">${name}</th><td>${setup}</td><td>${search}</td><td>${rest}</td></tr>`;
}
function table(headers, rows) {
  return `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
}

function chart(canvas, points) {
  const width = canvas.clientWidth, height = canvas.clientHeight, scale = devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale,scale);
  const left = 47, top = 28, bottom = height - 44, right = width - 24;
  const max = Math.max(.001,...points.flatMap(p=>p.results.map(r=>r.search)));
  const x = size => left + Math.log(size / sizes[0]) / Math.log(sizes.at(-1) / sizes[0]) * (right-left);
  const y = time => bottom - time / max * (bottom-top);
  ctx.font = "12px system-ui";
  ctx.fillStyle = "#62675f";
  ctx.fillText("Search time (ms)", 0, 15);
  for(let tick=0;tick<=4;tick++) {
    const time = max*tick/4;
    ctx.strokeStyle = "#e7e8e1";
    ctx.beginPath(); ctx.moveTo(left,y(time)); ctx.lineTo(right,y(time)); ctx.stroke();
    ctx.fillText(time.toFixed(time < 1 ? 2 : 1),0,y(time)+4);
  }
  ctx.textAlign = "center";
  sizes.forEach(size=>ctx.fillText(size/1000+"k",x(size),bottom+17));
  ctx.fillText("Text length (characters, log scale)",(left+right)/2,height-5);
  algorithms.forEach((algorithm,index)=>{
    ctx.strokeStyle = ctx.fillStyle = algorithm.color;
    ctx.lineWidth=2;
    ctx.beginPath();
    points.forEach((p,i)=>{ctx[i ? "lineTo" : "moveTo"](x(p.size),y(p.results[index].search));});
    ctx.stroke();
    points.forEach(p=>{
      ctx.beginPath();ctx.arc(x(p.size),y(p.results[index].search),3,0,2*Math.PI);ctx.fill();
    });
  });
}
const benchmarks = {};
function comparison() {
  page.innerHTML = heading("compare","Benchmark","Run all three algorithms on the same input to compare measured timings and verify match positions.") +
    `<section class="card"><h2>Complexity at a glance</h2>${table(["Algorithm","Pattern setup","Worst-case search","Extra space"],
      algorithms.map(({id,name})=>row(name,...content[id].cost)))}
      <p class="muted">n = text length · m = pattern length · extra space excludes output. Rabin–Karp search is O(n + m) when verification work is negligible.</p></section>
    <section class="card"><h2>Run a benchmark</h2>
      <div class="actions"><label for="dataset">Dataset</label><select id="dataset"><option value="normal">Property listings</option><option value="repeat">Repeated characters</option></select><button id="run">Run benchmark</button></div>
      <p class="status" role="status" id="bench-status"></p><div id="bench"></div></section>
    <div class="grid"><section class="card"><h2>Which one should I use?</h2><p><strong>Naive</strong> is a simple baseline for small inputs. <strong>KMP</strong> gives predictable scan time on repetitive text. <strong>Rabin–Karp</strong> can fit workloads with few hash candidates.</p></section>
    <section class="card"><h2>How to read the chart</h2><p>The fastest algorithm can vary with the device and input. Compare search and setup times separately. Timings exclude file loading.</p></section></div>`;
  const select = document.querySelector("#dataset");
  const run = document.querySelector("#run");
  const status = document.querySelector("#bench-status");
  const area = document.querySelector("#bench");
  function show() {
    const points = benchmarks[select.value];
    status.textContent = points ? "All match positions verified against a separate reference search." : "Five sizes · median of five runs per algorithm.";
    if (!points) {area.replaceChildren();return;}
    const last = points.at(-1);
    const best = Math.min(...last.results.map(r=>r.search));
    const winners = algorithms.filter((_,i)=>last.results[i].search===best).map(a=>a.name).join(", ");
    area.innerHTML = `<p>Lowest measured search time at ${last.size.toLocaleString()} characters · <strong>${winners}</strong> (${best ? timing(best) : "below timer resolution"}).</p>
      <div class="legend">${algorithms.map(a=>`<span style="--series:${a.color}">${a.name}</span>`).join("")}</div>
      <canvas role="img" aria-label="Measured search timing by document size. The timing table contains the chart data."></canvas>
      <details><summary>Timing table</summary>${table(["Size / algorithm","Setup","Search","Matches"],
        points.flatMap(p=>p.results.map((r,i)=>row(p.size.toLocaleString()+" · "+algorithms[i].name,
          i ? timing(r.setup) : "—",timing(r.search),r.matches.length))))}</details>`;
    const canvas = area.querySelector("canvas");
    chart(canvas,points);
    resizeChart = () => chart(canvas,points);
  }
  select.onchange = show;
  run.onclick = async () => {
    const session = view;
    run.disabled = select.disabled = true;
    area.replaceChildren();
    const repetitive = select.value === "repeat";
    const pattern = repetitive ? "A".repeat(95)+"B" : "2BHK";
    const listing = "Sunny 2BHK near the metro. Corner 3BHK with parking. Studio available next month. ";
    const points = [];
    try {
      for (const size of sizes) {
        if (session !== view) return;
        status.textContent = "Measuring "+size.toLocaleString()+" characters…";
        await pause();
        if (session !== view) return;
        const text = repetitive ? "A".repeat(size) : listing.repeat(Math.ceil(size/listing.length)).slice(0,size);
        const expected = reference(text,pattern);
        const results = algorithms.map(a=>measure(a,text,pattern));
        if (!results.every(r=>same(r.matches,expected))) throw Error("Algorithms returned different match positions.");
        points.push({size,results});
      }
      benchmarks[select.value] = points;
      show();
    } catch (error) {
      status.textContent = error.message;
    } finally {
      run.disabled = select.disabled = false;
    }
  };
  show();
}

let resizeChart = null;
function render() {
  view++;
  resizeChart = null;
  const requested = location.hash.slice(1);
  if (["design", "source", "report", "slides"].includes(requested)) {
    location.replace("deliverables.html#" + requested);
    return;
  }
  const id = Object.hasOwn(names,requested) ? requested : "naive";
  document.querySelector("#crumb").textContent = names[id];
  document.querySelectorAll("nav a").forEach(link=>{
    if (link.hash === "#"+id) link.setAttribute("aria-current","page");
    else link.removeAttribute("aria-current");
  });
  if (id === "animations") {
    page.innerHTML = heading(id,"Step-by-step walkthroughs","Step through Naive Search, KMP and Rabin–Karp at your own pace.") +
      '<p><a href="animations.html">Open full-page animation</a></p><iframe class="animation-frame" src="animations.html" title="Interactive algorithm animations"></iframe>';
  } else if (id === "compare") comparison();
  else lesson(id);
}
window.addEventListener("resize",()=>resizeChart?.());
window.addEventListener("hashchange",render);
render();
