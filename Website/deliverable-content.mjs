import {algorithmCode, benchmarkCode, summary} from "./deliverable-evidence.mjs";

const ms = (dataset,algorithm) => Number(summary.find(r=>r.dataset===dataset && r.algorithm===algorithm).search_ms).toFixed(3);
const heading = text => ({kind:"heading", text});
const paragraph = text => ({kind:"paragraph", text});
const code = text => ({kind:"code", text});
const table = summary.map(r => [
  r.dataset.padEnd(17),r.algorithm.padEnd(6),r.pattern_size.padStart(3),
  (r.setup_ms || "—").padStart(8),Number(r.search_ms).toFixed(3).padStart(8),r.match_count.padStart(7)
].join("  ")).join("\n");

export {summary};

export const javaCode = "import java.util.ArrayList;\nimport java.util.List;\n\npublic final class StringSearch {\n    private static final long BASE = 257;\n    private static final long MOD = 65_521;\n\n    public static List<Integer> naive(String text, String keyword) {\n        List<Integer> matches = new ArrayList<>();\n        int m = keyword.length();\n        if (m == 0) return matches;\n        for (int start = 0; start <= text.length() - m; start++) {\n            int j = 0;\n            while (j < m && text.charAt(start + j) == keyword.charAt(j)) j++;\n            if (j == m) matches.add(start);\n        }\n        return matches;\n    }\n\n    private static int[] buildLps(String keyword) {\n        int[] lps = new int[keyword.length()];\n        for (int i = 1, len = 0; i < keyword.length(); i++) {\n            while (len > 0 && keyword.charAt(i) != keyword.charAt(len)) {\n                len = lps[len - 1];\n            }\n            if (keyword.charAt(i) == keyword.charAt(len)) len++;\n            lps[i] = len;\n        }\n        return lps;\n    }\n\n    public static List<Integer> kmp(String text, String keyword) {\n        List<Integer> matches = new ArrayList<>();\n        int m = keyword.length();\n        if (m == 0 || m > text.length()) return matches;\n        int[] lps = buildLps(keyword);\n        for (int i = 0, j = 0; i < text.length(); i++) {\n            while (j > 0 && text.charAt(i) != keyword.charAt(j)) {\n                j = lps[j - 1];\n            }\n            if (text.charAt(i) == keyword.charAt(j)) j++;\n            if (j == m) {\n                matches.add(i - m + 1);\n                j = lps[j - 1];\n            }\n        }\n        return matches;\n    }\n\n    public static List<Integer> rabinKarp(String text, String keyword) {\n        List<Integer> matches = new ArrayList<>();\n        int m = keyword.length();\n        if (m == 0 || m > text.length()) return matches;\n\n        long target = 0, window = 0, power = 1;\n        for (int j = 0; j < m; j++) {\n            target = (target * BASE + keyword.charAt(j)) % MOD;\n            window = (window * BASE + text.charAt(j)) % MOD;\n            if (j + 1 < m) power = power * BASE % MOD;\n        }\n\n        for (int start = 0; start <= text.length() - m; start++) {\n            if (target == window && text.startsWith(keyword, start)) matches.add(start);\n            if (start + m < text.length()) {\n                long outgoing = text.charAt(start) * power;\n                long remainder = Math.floorMod(window - outgoing, MOD);\n                window = (remainder * BASE + text.charAt(start + m)) % MOD;\n            }\n        }\n        return matches;\n    }\n\n    private static void check(String text, String keyword, List<Integer> expected) {\n        if (!naive(text, keyword).equals(expected)\n                || !kmp(text, keyword).equals(expected)\n                || !rabinKarp(text, keyword).equals(expected)) {\n            throw new AssertionError(\"Wrong match positions for keyword: \" + keyword);\n        }\n    }\n\n    public static void main(String[] args) {\n        check(\"2BHK 3BHK 2BHK\", \"2BHK\", List.of(0, 10));\n        check(\"AAAAA\", \"AAA\", List.of(0, 1, 2));\n        check(\"AB\", \"ABC\", List.of());\n        check(\"\", \"A\", List.of());\n        check(\"ABC\", \"\", List.of());\n        check(\"aAa\", \"A\", List.of(1));\n        check(\"🚪🏠🚪\", \"🚪\", List.of(0, 4));\n        check(\"@\\u0143\", \"AB\", List.of());\n        System.out.println(\"All eight cases passed for all three algorithms.\");\n    }\n}\n";

export const content = {
  design: [
    heading("Problem and objective"),
    paragraph("A digital property archive needs to find every exact occurrence of a keyword in a long document. This case study compares Naive Search, Knuth–Morris–Pratt (KMP) and Rabin–Karp for correctness, preprocessing cost, search time and scalability."),
    heading("Input, output and constraints"),
    paragraph("Input consists of a document string and a keyword string. Output is an ascending list of zero-based match starts, including overlapping matches. Matching is case-sensitive. JavaScript offsets count UTF-16 code units. An empty keyword or a keyword longer than the text returns an empty list."),
    code('Text      "2BHK 3BHK 2BHK"\nKeyword   "2BHK"\nOutput    [0, 10]'),
    heading("Naive Search"),
    paragraph("Try each valid start from 0 through n − m. Compare the keyword against the text one character at a time. Stop at the first mismatch. Record the start if all m characters match. Move one position forward even after a match so overlaps are included."),
    code("FOR each start in 0 through n − m\n    j ← 0\n    WHILE j < m and text[start + j] = keyword[j]\n        j ← j + 1\n    IF j = m\n        append start"),
    paragraph("Every possible start is visited, and an index is recorded exactly when all characters match. There is no preprocessing. Worst-case search is O((n − m + 1) × m), commonly written O(nm). Extra space is O(1) excluding results."),
    heading("Knuth–Morris–Pratt"),
    paragraph("Build an LPS table. Each entry stores the longest proper prefix that is also a suffix for the keyword prefix ending at that index. After a mismatch the LPS entry tells the search how much of the matched text can be reused."),
    code("BUILD LPS for keyword\nSCAN the text from left to right\n    While j > 0 and the current characters differ, set j ← LPS[j − 1]\n    If the current characters match, advance j\n    If j = m, record the match and set j ← LPS[j − 1]"),
    paragraph("A valid overlap must be a suffix of the characters already matched and a prefix of the keyword. LPS selects the longest such candidate without moving the text index back. Setup is O(m), search is O(n), and the LPS table uses O(m) extra space."),
    heading("Rabin–Karp"),
    paragraph("Hash the keyword and the first m-character window. Slide the text window by one character, removing the outgoing contribution and adding the incoming character. Verify actual characters whenever the hashes agree."),
    code("COMPUTE keyword hash and first window hash\nFOR each window\n    IF hashes agree and text starts with keyword here\n        append window start\n    UPDATE the rolling hash for the next window"),
    paragraph("Equal strings produce equal hashes. Verifying the actual characters rejects collisions. Setup is O(m). Search is O(n + m) when verification work is small, and can rise to O(nm) when many windows require full verification. Extra space is O(1) excluding results."),
    heading("Data structures"),
    paragraph("All three methods use strings for indexed access and append match starts to an output array. KMP adds a Uint32Array for LPS values. Rabin–Karp keeps only the window hash, pattern hash and outgoing-character multiplier. With k matches, the output uses O(k) space.")
  ],
  source: [
    heading("Implementation and how to run it"),
    paragraph("The live lab and the reproducible benchmark use the same JavaScript algorithms. Download algorithms.mjs and benchmark.mjs from this page, put them in the same folder, and run the command below with Node.js. Results go to the CSV and correctness assertions run before the timing sweep."),
    code("node benchmark.mjs > benchmark-results.csv"),
    heading("Correctness fixtures"),
    code('Text                     Keyword   Expected\n2BHK 3BHK 2BHK            2BHK      [0, 10]\nAAAAA                    AAA       [0, 1, 2]\nAB                       ABC       []\n<empty text>             A         []\nABC                      <empty>   []\naAa                      A         [1]\n🚪🏠🚪                   🚪         [0, 4]\nU+0040 followed by U+0143 AB        [] (hash collision)'),
    paragraph("All eight fixtures passed for all three algorithms. The benchmark also compares every measured output against a separate indexOf reference that advances by one position after a match to include overlaps."),
    heading("Algorithm source · algorithms.mjs"),
    code(algorithmCode.trim()),
    heading("Benchmark and tests · benchmark.mjs"),
    code(benchmarkCode.trim())
  ],
  report: [
    heading("1. Objective"),
    paragraph("The experiment tests whether the three exact-search implementations return identical match indices, how runtime changes with document size, and which algorithm fits each workload."),
    heading("2. Experimental setup"),
    paragraph("Measured with Node v24.14.0 on macOS arm64, Apple M4. Text lengths were 1,000, 5,000, 20,000, 60,000 and 120,000 UTF-16 units. Each algorithm ran five warm-up repetitions for each workload and eleven timed trials per condition. The median setup and median search time were recorded in milliseconds. Text generation and correctness checks were outside the timed operation."),
    heading("3. Datasets and controls"),
    paragraph("Listings repeats a fixed property-listing sentence and searches for 2BHK. Listings-control uses the same listing text and a 96-character pattern consisting of 95 A characters and one B. Repetitive uses only A characters with that same long pattern. Comparing the last two controls for keyword length and match count."),
    heading("4. Results at 120,000 characters"),
    code("Dataset            Algo      m  Setup ms Search ms Matches\n" + table),
    paragraph("All 45 rows in the downloadable CSV passed the reference comparison. The on-page chart uses the largest input from each workload and a common time scale."),
    heading("5. Performance comparison"),
    paragraph("On the property listings with the short keyword, Naive was fastest at " + ms("listings","naive") + " ms. With the same long keyword on listings-control and repetitive text, Naive rose from " + ms("listings-control","naive") + " ms to " + ms("repetitive","naive") + " ms. The repeated A characters allow many comparisons before the final B fails."),
    paragraph("On the repetitive input, KMP took " + ms("repetitive","kmp") + " ms and Rabin–Karp took " + ms("repetitive","rk") + " ms. Rabin–Karp was fastest on that measured input. Its rolling hash ruled out windows with little verification work."),
    heading("6. Recommendation and limitations"),
    paragraph("Choose KMP when the archive needs predictable worst-case search time across unknown documents. Use Naive as a baseline for short keywords and small inputs. Consider Rabin–Karp when hash candidates are uncommon, and keep the equality check to handle collisions."),
    paragraph("These are synthetic datasets on one machine and one JavaScript runtime. Setup times are very small and can vary between runs. The case study covers exact, case-sensitive matching in memory. Real archives may need file extraction, Unicode normalization or streaming, which were outside the timed search."),
    heading("Reproduce the benchmark"),
    paragraph("Download both .mjs files from Source & Tests and run them in the same folder. The CSV includes the datasets, sizes, setup and search medians, match counts and verification status."),
    code("node benchmark.mjs > benchmark-results.csv")
  ],
  slides: [
    heading("Slide 1 · Searching a digital archive"),
    paragraph("Goal: find every exact occurrence of a keyword in a long document. The sample text “2BHK 3BHK 2BHK” returns [0, 10]. The experiment measures correctness, setup time and search time."),
    heading("Slide 2 · Three approaches"),
    paragraph("Naive checks each valid start. KMP uses an LPS table to reuse partial matches. Rabin–Karp moves a rolling hash over the text and checks the actual characters when hashes agree."),
    paragraph("Worst-case search: Naive O(nm), KMP O(n), Rabin–Karp O(nm). KMP also has O(m) setup and an O(m) LPS table."),
    heading("Slide 3 · Measured evidence"),
    paragraph("At 120,000 characters on repetitive text, Naive took " + ms("repetitive","naive") + " ms, KMP took " + ms("repetitive","kmp") + " ms, and Rabin–Karp took " + ms("repetitive","rk") + " ms. All three agreed on the match positions. Open Benchmark Report to show the chart during the presentation."),
    heading("Slide 4 · Recommendation"),
    paragraph("Use KMP for predictable worst-case behaviour on unknown documents. Naive was fastest on this run for short-keyword listings. Rabin–Karp was fastest on the measured repeated-character dataset. Its verification step remains important when hashes collide."),
    heading("Viva discussion"),
    paragraph("Why can a hash match fail the character check? How does KMP preserve overlapping matches? Why did the repeated-character experiment keep the same long pattern in its control condition?")
  ]
};
