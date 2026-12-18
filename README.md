# String Matching

An academic case study comparing Naive Search, Knuth-Morris-Pratt (KMP), and Rabin-Karp string matching. The Java simulation checks the algorithms and compares their running times. The static website explains and demonstrates the algorithms.

## Project structure

- `src/` — Java implementations and benchmark simulation
- `benchmarks/` — saved Java benchmark results
- `Website/` — static demonstration, animations, and downloadable examples
- `Deliverables/` — report PDFs, evidence screenshots, presentation, and submission package
- `out/` — local compiled Java files, excluded from Git

The website and deliverables intentionally include downloadable copies of selected examples and evidence files.

## Run the Java project

From the project root, with Java 17 or later:

```sh
mkdir -p out
javac -encoding UTF-8 -d out src/*.java
java -cp out NaiveSearch
java -cp out KmpSearch
java -cp out RabinKarpSearch
java -cp out SearchSimulation
```

The simulation prints correctness results to standard error and a benchmark CSV to standard output. To save new results:

```sh
java -cp out SearchSimulation > benchmarks/benchmark.csv
java -cp out SearchSimulation "2BHK 3BHK 2BHK" "2BHK" > benchmarks/custom-benchmark.csv
```

## Run the website

With Python 3 installed, start a local server from the root:

```sh
python3 -m http.server 8000 --directory Website
```

Open http://localhost:8000 in a browser. The website uses native browser modules and needs no package installation.
