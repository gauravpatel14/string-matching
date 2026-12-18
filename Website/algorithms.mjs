export const algorithms = [
  {id:"naive", name:"Naive Search", color:"#8b551c", prepare:()=>null, search:naive},
  {id:"kmp", name:"KMP", color:"#245940", prepare:prefixTable, search:kmp},
  {id:"rk", name:"Rabin–Karp", color:"#445ca4", prepare:patternHash, search:rabinKarp}
];

function naive(text, pattern) {
  const matches = [];
  for (let start = 0; pattern.length && start <= text.length - pattern.length; start++) {
    let j = 0;
    while (j < pattern.length && text[start + j] === pattern[j]) j++;
    if (j === pattern.length) matches.push(start);
  }
  return matches;
}

function prefixTable(pattern) {
  const prefix = new Uint32Array(pattern.length);
  for (let i = 1, j = 0; i < pattern.length; i++) {
    while (j && pattern[i] !== pattern[j]) j = prefix[j - 1];
    if (pattern[i] === pattern[j]) j++;
    prefix[i] = j;
  }
  return prefix;
}

function kmp(text, pattern, prefix) {
  const matches = [];
  if (!pattern.length) return matches;
  for (let i = 0, j = 0; i < text.length; i++) {
    while (j && text[i] !== pattern[j]) j = prefix[j - 1];
    if (text[i] === pattern[j]) j++;
    if (j === pattern.length) {
      matches.push(i - j + 1);
      j = prefix[j - 1];
    }
  }
  return matches;
}

const BASE = 257;
const MOD = 65521;
function patternHash(pattern) {
  let hash = 0, power = 1;
  for (let i = 0; i < pattern.length; i++) {
    hash = (hash * BASE + pattern.charCodeAt(i)) % MOD;
    if (i) power = power * BASE % MOD;
  }
  return {hash, power};
}

function rabinKarp(text, pattern, {hash, power}) {
  const matches = [];
  const m = pattern.length;
  if (!m || m > text.length) return matches;
  let window = 0;
  for (let i = 0; i < m; i++) window = (window * BASE + text.charCodeAt(i)) % MOD;
  for (let start = 0; start <= text.length - m; start++) {
    if (window === hash && text.startsWith(pattern, start)) matches.push(start);
    if (start + m < text.length) {
      const removed = (window - text.charCodeAt(start) * power) % MOD;
      window = ((removed + MOD) * BASE + text.charCodeAt(start + m)) % MOD;
    }
  }
  return matches;
}

export function reference(text, pattern) {
  const matches = [];
  if (!pattern.length) return matches;
  for (let i = text.indexOf(pattern); i !== -1; i = text.indexOf(pattern, i + 1)) matches.push(i);
  return matches;
}

export function measure(algorithm, text, pattern, repeats = 5) {
  const setup = [], search = [];
  let matches;
  for (let run = 0; run < repeats; run++) {
    const start = performance.now();
    const state = algorithm.prepare(pattern);
    const ready = performance.now();
    matches = algorithm.search(text, pattern, state);
    search.push(performance.now() - ready);
    setup.push(algorithm.id === "naive" ? 0 : ready - start);
  }
  const median = values => values.sort((a,b) => a-b)[Math.floor(values.length / 2)];
  return {matches, setup:median(setup), search:median(search)};
}
