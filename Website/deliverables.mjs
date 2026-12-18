import {content, javaCode, summary} from "./deliverable-content.mjs";
import {downloadPdf} from "./report-pdf.mjs";

export const deliverables = {
  design: {
    title: "Algorithm Design",
    description: "Document the problem, inputs and outputs, pseudocode, and complexity.",
    draft: `Problem definition
Long documents mein keyword ke saare exact, case-sensitive matches find karne hain.

Input and output
Input: document text aur keyword.
Output: zero-based starting indices. Overlapping matches include karo.

Pseudocode and correctness
Naive Search:
KMP:
Rabin–Karp:

Complexity and data structures
Har method ki setup time, search time aur extra space explain karo.`
  },
  source: {
    title: "Source & Tests",
    description: "Keep source links, expected outputs, and correctness checks together.",
    draft: `Source code and run instructions
Language/runtime:
Source link:
Run command:

Correctness tests
Text: 2BHK 3BHK 2BHK | Keyword: 2BHK | Expected: [0, 10]
Text: AAAAA | Keyword: AAA | Expected: [0, 1, 2]
Text: AB | Keyword: ABC | Expected: []

Actual outputs
Record whether each algorithm matched the expected positions.

Assumptions and limitations
Record the empty-keyword policy, case sensitivity and index format.`
  },
  report: {
    title: "Benchmark Report",
    description: "Draft the 5–7 page report and attach screenshots of timing tables or charts.",
    draft: `1. Problem and objective
Explain the search task and what the benchmark compares.

2. Algorithms and complexity
Summarize Naive Search, KMP and Rabin–Karp.

3. Reproduction steps
Record runtime version, machine, data generator, sizes, pattern lengths and repeat count.

4. Results
Record median setup and search times. Attach labelled graph screenshots below.

5. Performance comparison
Compare measured timings for normal and repeated-character inputs.

6. Recommendation and limitations
Recommend an algorithm using measured evidence. Explain the limits of your datasets and timing method.`
  },
  slides: {
    title: "Presentation",
    description: "Edit the four-slide presentation and keep its links and screenshots together.",
    draft: `Slide 1 · Scenario and objective
What does the archive need to search?

Slide 2 · Three algorithms
Summarize each algorithm and its complexity.

Slide 3 · Experimental evidence
Show the timing graph and state your measured findings.

Slide 4 · Recommendation
Explain which algorithm you would use and why. Add links to the design, source, tests and benchmark report.`
  }
};


const documentLinks = {
  source: '<div class="actions document-links"><a href="algorithms.mjs" download>Download algorithm source</a><a href="benchmark.mjs" download>Download benchmark script</a><a href="StringSearch.java" download>Download Java source</a><a href="RabinKarpSearch.java" download>Download standalone Rabin–Karp Java</a></div>',
  report: '<div class="actions document-links"><a href="benchmark-results.csv" download>Download results CSV</a><a href="#source">Rerun instructions</a><a href="index.html#compare">Live comparison</a></div>',
  slides: '<div class="actions document-links"><a href="#design">Algorithm Design</a><a href="#source">Source &amp; Tests</a><a href="#report">Benchmark Report</a></div>'
};

const sourceEvidence = [
  ["naive-code.png","Naive Search Java implementation"],
  ["naive-output.png","Naive Search terminal output · [0, 10]"],
  ["kmp-code.png","KMP Java implementation and LPS table"],
  ["kmp-output.png","KMP terminal output · [2], [0, 10], [0, 1, 2]"]
];

function sourceEvidenceGallery() {
  const section = document.createElement("section");
  section.className = "card";
  section.innerHTML = `<h2>Java code and test screenshots</h2><div class="attachments">
    ${sourceEvidence.map(([path,label]) => `<figure><a href="${path}" target="_blank" rel="noopener">
      <img src="${path}" alt="${label}" loading="lazy"></a><figcaption>${label}</figcaption></figure>`).join("")}
    </div>`;
  return section;
}

function benchmarkFigure() {
  const figure = document.createElement("section");
  figure.className = "card evidence-chart";
  const groups = [
    ["listings","Property listings · 4-character keyword"],
    ["listings-control","Property listings · 96-character keyword"],
    ["repetitive","Repeated characters · 96-character keyword"]
  ];
  const names = {naive:"Naive Search", kmp:"KMP", rk:"Rabin–Karp"};
  const max = Math.ceil(Math.max(...summary.map(row => Number(row.search_ms))) / 10) * 10;
  figure.innerHTML = `<h2>Median search time at 120,000 characters</h2>
    <p class="muted">Milliseconds · common linear scale from 0 to ${max} ms</p>
    ${groups.map(([id,label]) => `<div class="chart-group"><h3>${label}</h3>
      ${summary.filter(row => row.dataset === id).map(row => `<div class="evidence-row">
        <span>${names[row.algorithm]}</span>
        <span class="evidence-track" aria-hidden="true"><span class="evidence-bar ${row.algorithm}"
          style="width:${Number(row.search_ms) / max * 100}%"></span></span>
        <strong>${Number(row.search_ms).toFixed(3)} ms</strong>
      </div>`).join("")}</div>`).join("")}`;
  return figure;
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("string-search-lab-deliverables", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("drafts");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

let database;
async function transact(mode, operation) {
  database ??= openDatabase().catch(error => { database = undefined; throw error; });
  const db = await database;
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("drafts", mode);
    const request = operation(transaction.objectStore("drafts"));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

const drafts = new Map();
function loadDraft(id, content) {
  if (!drafts.has(id)) {
    drafts.set(id, transact("readonly", store => store.get(id))
      .then(record => ({record:record ?? {text:content, images:[]}, persistent:true}))
      .catch(() => ({record:{text:content, images:[]}, persistent:false})));
  }
  return drafts.get(id);
}

export async function renderDeliverable(page, id) {
  const item = deliverables[id];
  const section = document.createElement("div");
  section.className = "deliverable";
  section.innerHTML = `
    <div class="hero-icon" aria-hidden="true">▤</div>
    <div class="eyebrow">Case Study Deliverables</div>
    <h1>${item.title}</h1><p class="lede">${item.description}</p>
    <div class="deliverable-tools">
      <button type="button" class="download" disabled>Download PDF</button>
      <p class="status" role="status">Loading draft…</p>
    </div>
    ${documentLinks[id] ?? ""}
    <section class="card document-card">
      <p class="muted">Click any heading, paragraph, or code block to edit it.</p>
      <div class="document-body" aria-label="Editable document"></div>
      <div class="actions document-actions">
        <button type="button" class="secondary" data-add="paragraph" disabled>Add paragraph</button>
        <button type="button" class="secondary" data-add="heading" disabled>Add heading</button>
        <button type="button" class="secondary" data-add="code" disabled>Add code</button>
      </div>
    </section>
    <section class="card">
      <h2>Screenshots</h2>
      <label for="draft-images">Add screenshots</label>
      <input id="draft-images" type="file" accept="image/png,image/jpeg,image/webp" multiple disabled>
      <p class="muted">PNG, JPG or WebP. Up to 10 images per tab and 8 MB per image.</p>
      <div class="attachments"></div>
    </section>`;
  page.replaceChildren(section);
  if (id === "report") section.querySelector(".document-card").after(benchmarkFigure());
  if (id === "source") section.querySelector(".document-card").before(sourceEvidenceGallery());

  const {record, persistent} = await loadDraft(id,item.draft);
  if (!section.isConnected) return;
  const editor = section.querySelector(".document-body");
  const picker = section.querySelector("input");
  const status = section.querySelector(".status");
  const attachments = section.querySelector(".attachments");
  const download = section.querySelector(".download");
  const saved = "Saved in this browser.";
  const unsaved = "Browser storage unavailable. Download the PDF before closing this page.";
  let revision = 0;

  async function save() {
    const current = ++revision;
    status.textContent = "Saving…";
    try {
      await transact("readwrite", store => store.put(record,id));
      if (revision === current) status.textContent = saved;
    } catch {
      if (revision === current) status.textContent = unsaved;
    }
  }

  function showImages() {
    attachments.replaceChildren();
    for (const screenshot of record.images) {
      const figure = document.createElement("figure");
      const image = document.createElement("img");
      const url = URL.createObjectURL(screenshot.file);
      const release = () => URL.revokeObjectURL(url);
      image.onload = image.onerror = release;
      image.src = url;
      image.alt = screenshot.name;
      const caption = document.createElement("figcaption");
      const name = document.createElement("span");
      name.textContent = screenshot.name;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "secondary";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label","Remove " + screenshot.name);
      remove.onclick = () => {
        record.images = record.images.filter(image => image.id !== screenshot.id);
        figure.remove();
        void save();
      };
      caption.append(name,remove);
      figure.append(image,caption);
      attachments.append(figure);
    }
  }

  if (!record.blocks) {
    record.blocks = content[id].map(block => ({...block}));
    if (record.text && record.text !== item.draft) {
      record.blocks.push({kind:"heading", text:"Your earlier draft"}, {kind:"paragraph", text:record.text});
    }
    delete record.text;
  }

  if (id === "source" && !record.javaAdded) {
    record.blocks.push(
      {kind:"heading", text:"Java version · Naive, KMP and Rabin–Karp"},
      {kind:"paragraph", text:"Runnable Java 11+ version with eight correctness cases. The site benchmark timings refer to the JavaScript implementation."},
      {kind:"code", text:"javac -encoding UTF-8 StringSearch.java\njava StringSearch"},
      {kind:"code", text:javaCode.trim()}
    );
    record.javaAdded = true;
  }

  function addBlock(block) {
    const tag = {heading:"h2", paragraph:"p", code:"pre"}[block.kind];
    const element = document.createElement(tag);
    element.className = "editable-block";
    element.contentEditable = "plaintext-only";
    element.setAttribute("role","textbox");
    element.setAttribute("aria-multiline","true");
    element.setAttribute("aria-label", "Edit " + block.kind);
    element.dataset.placeholder = {heading:"Heading", paragraph:"Write a paragraph…", code:"Paste or type code…"}[block.kind];
    element.textContent = block.text;
    element.oninput = () => {
      block.text = element.innerText;
      void save();
    };
    const row = document.createElement("div");
    row.className = "block-row";
    const tools = document.createElement("div");
    tools.className = "block-tools";
    const actions = [
      ["Move up", () => move(-1)],
      ["Move down", () => move(1)],
      ["Remove block", () => {
        const index = record.blocks.indexOf(block);
        record.blocks.splice(index,1);
        const next = row.nextElementSibling ?? row.previousElementSibling;
        row.remove();
        (next?.querySelector(".editable-block") ?? section.querySelector("[data-add]")).focus();
        removed = {block,index};
        undo.hidden = false;
        void save();
      }]
    ];
    for (const [label, action] of actions) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "secondary";
      button.textContent = label;
      button.onclick = action;
      tools.append(button);
    }
    function move(direction) {
      const index = record.blocks.indexOf(block);
      const target = index + direction;
      if (target < 0 || target >= record.blocks.length) return;
      const sibling = direction < 0 ? row.previousElementSibling : row.nextElementSibling;
      [record.blocks[index],record.blocks[target]] = [record.blocks[target],record.blocks[index]];
      if (direction < 0) sibling.before(row);
      else sibling.after(row);
      element.focus();
      void save();
    }
    row.append(element,tools);
    editor.append(row);
    return element;
  }

  let removed;
  const undo = document.createElement("button");
  undo.type = "button";
  undo.className = "secondary";
  undo.textContent = "Undo remove";
  undo.hidden = true;
  undo.onclick = () => {
    const {block,index} = removed;
    const next = editor.children[index];
    record.blocks.splice(index,0,block);
    const element = addBlock(block);
    if (next) next.before(element.parentElement);
    element.focus();
    undo.hidden = true;
    void save();
  };
  section.querySelector(".document-actions").append(undo);
  record.blocks.forEach(addBlock);
  for (const button of section.querySelectorAll("[data-add]")) {
    button.disabled = false;
    button.onclick = () => {
      const block = {kind:button.dataset.add, text:""};
      record.blocks.push(block);
      addBlock(block).focus();
      void save();
    };
  }

  picker.disabled = download.disabled = false;
  status.textContent = persistent ? "Edits and screenshots stay in this browser." : unsaved;
  showImages();
  picker.onchange = async () => {
    const files = [...picker.files];
    picker.value = "";
    picker.disabled = true;
    const rejected = [];
    for (const file of files) {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 8 * 1024 * 1024 || record.images.length >= 10) {
        rejected.push(file.name);
        continue;
      }
      try {
        const bitmap = await createImageBitmap(file);
        bitmap.close();
        record.images.push({id:crypto.randomUUID(), name:file.name, file});
      } catch {
        rejected.push(file.name);
      }
    }
    showImages();
    if (files.length > rejected.length) await save();
    if (rejected.length) status.textContent += " Could not add: " + rejected.join(", ") + ". Check format, image size and count.";
    picker.disabled = false;
  };

  download.onclick = async () => {
    download.disabled = true;
    status.textContent = "Preparing PDF…";
    try {
      await downloadPdf(item.title, record.blocks.map(block => block.text).join("\n\n"), [...record.images]);
      status.textContent = "PDF download started.";
    } catch {
      status.textContent = "Could not export the PDF. Try removing a screenshot and exporting again.";
    } finally {
      download.disabled = false;
    }
  };
}
