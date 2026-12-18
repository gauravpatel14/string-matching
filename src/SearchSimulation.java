import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.function.BiFunction;

public final class SearchSimulation {
    private static final int[] SIZES = {1_000, 5_000, 20_000, 60_000, 120_000};
    private static final int WARMUPS = 5;
    private static final int TRIALS = 11;
    private static final List<Algorithm> ALGORITHMS = List.of(
        new Algorithm("Naive Search", NaiveSearch::search),
        new Algorithm("KMP", KmpSearch::search),
        new Algorithm("Rabin-Karp", RabinKarpSearch::search)
    );

    private static final class Algorithm {
        final String name;
        final BiFunction<String, String, List<Integer>> search;

        Algorithm(String name, BiFunction<String, String, List<Integer>> search) {
            this.name = name;
            this.search = search;
        }
    }

    private static List<Integer> reference(String text, String keyword) {
        List<Integer> positions = new ArrayList<>();
        if (keyword.isEmpty()) return positions;
        for (int i = text.indexOf(keyword); i >= 0; i = text.indexOf(keyword, i + 1)) {
            positions.add(i);
        }
        return positions;
    }

    private static void verify(Algorithm algorithm, List<Integer> actual, List<Integer> expected) {
        if (!actual.equals(expected)) {
            throw new AssertionError(algorithm.name + " expected " + expected + " but got " + actual);
        }
    }

    private static void showTest(String text, String keyword, List<Integer> expected) {
        System.err.printf("Text: \"%s\" | Keyword: \"%s\" | Expected: %s%n", text, keyword, expected);
        for (Algorithm algorithm : ALGORITHMS) {
            List<Integer> actual = algorithm.search.apply(text, keyword);
            verify(algorithm, actual, expected);
            System.err.printf("  %-12s %s PASS%n", algorithm.name, actual);
        }
    }

    private static void benchmark(String dataset, String sample, String keyword) {
        for (int size : SIZES) {
            String text = sample.repeat((size + sample.length() - 1) / sample.length()).substring(0, size);
            List<Integer> expected = reference(text, keyword);
            long[][] timings = new long[ALGORITHMS.size()][TRIALS];
            for (int round = -WARMUPS; round < TRIALS; round++) {
                for (int offset = 0; offset < ALGORITHMS.size(); offset++) {
                    int index = Math.floorMod(round + offset, ALGORITHMS.size());
                    Algorithm algorithm = ALGORITHMS.get(index);
                    long start = System.nanoTime();
                    List<Integer> result = algorithm.search.apply(text, keyword);
                    long elapsed = System.nanoTime() - start;
                    verify(algorithm, result, expected);
                    if (round >= 0) timings[index][round] = elapsed;
                }
            }
            for (int index = 0; index < ALGORITHMS.size(); index++) {
                Arrays.sort(timings[index]);
                double medianMs = timings[index][TRIALS / 2] / 1_000_000.0;
                System.out.printf(Locale.ROOT, "%s,%d,%d,%s,%.6f,%d,true%n",
                    dataset, size, keyword.length(), ALGORITHMS.get(index).name, medianMs, expected.size());
            }
        }
    }

    public static void main(String[] args) {
        if (args.length != 0 && args.length != 2) {
            throw new IllegalArgumentException("Usage: SearchSimulation [text keyword]");
        }

        showTest("2BHK 3BHK 2BHK", "2BHK", List.of(0, 10));
        showTest("LEVELLEVELLED", "LEVELLED", List.of(5));
        showTest("AAAAA", "AAA", List.of(0, 1, 2));
        showTest("AB", "ABC", List.of());
        showTest("ABC", "", List.of());
        showTest("aAa", "A", List.of(1));
        showTest("@\u0143", "AB", List.of());
        if (args.length == 2) showTest(args[0], args[1], reference(args[0], args[1]));

        System.err.printf("%nJava %s | %s %s | %d warm-ups, %d timed runs per condition%n",
            System.getProperty("java.version"), System.getProperty("os.name"),
            System.getProperty("os.arch"), WARMUPS, TRIALS);
        System.out.println("dataset,text_length,keyword_length,algorithm,median_total_ms,matches,verified");

        if (args.length == 2 && !args[0].isEmpty() && !args[1].isEmpty()) {
            benchmark("custom", args[0], args[1]);
        } else if (args.length == 0) {
            String listing = "Sunny 2BHK near the metro. Corner 3BHK with parking. Studio available. ";
            String longKeyword = "A".repeat(95) + "B";
            benchmark("listings", listing, "2BHK");
            benchmark("listings-control", listing, longKeyword);
            benchmark("repetitive", "A", longKeyword);
        } else {
            System.err.println("Custom benchmark requires nonempty text and keyword. Correctness tests still ran.");
        }
    }
}
