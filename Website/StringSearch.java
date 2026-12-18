import java.util.ArrayList;
import java.util.List;

public final class StringSearch {
    private static final long BASE = 257;
    private static final long MOD = 65_521;

    public static List<Integer> naive(String text, String keyword) {
        List<Integer> matches = new ArrayList<>();
        int m = keyword.length();
        if (m == 0) return matches;
        for (int start = 0; start <= text.length() - m; start++) {
            int j = 0;
            while (j < m && text.charAt(start + j) == keyword.charAt(j)) j++;
            if (j == m) matches.add(start);
        }
        return matches;
    }

    private static int[] buildLps(String keyword) {
        int[] lps = new int[keyword.length()];
        for (int i = 1, len = 0; i < keyword.length(); i++) {
            while (len > 0 && keyword.charAt(i) != keyword.charAt(len)) {
                len = lps[len - 1];
            }
            if (keyword.charAt(i) == keyword.charAt(len)) len++;
            lps[i] = len;
        }
        return lps;
    }

    public static List<Integer> kmp(String text, String keyword) {
        List<Integer> matches = new ArrayList<>();
        int m = keyword.length();
        if (m == 0 || m > text.length()) return matches;
        int[] lps = buildLps(keyword);
        for (int i = 0, j = 0; i < text.length(); i++) {
            while (j > 0 && text.charAt(i) != keyword.charAt(j)) {
                j = lps[j - 1];
            }
            if (text.charAt(i) == keyword.charAt(j)) j++;
            if (j == m) {
                matches.add(i - m + 1);
                j = lps[j - 1];
            }
        }
        return matches;
    }

    public static List<Integer> rabinKarp(String text, String keyword) {
        List<Integer> matches = new ArrayList<>();
        int m = keyword.length();
        if (m == 0 || m > text.length()) return matches;

        long target = 0, window = 0, power = 1;
        for (int j = 0; j < m; j++) {
            target = (target * BASE + keyword.charAt(j)) % MOD;
            window = (window * BASE + text.charAt(j)) % MOD;
            if (j + 1 < m) power = power * BASE % MOD;
        }

        for (int start = 0; start <= text.length() - m; start++) {
            if (target == window && text.startsWith(keyword, start)) matches.add(start);
            if (start + m < text.length()) {
                long outgoing = text.charAt(start) * power;
                long remainder = Math.floorMod(window - outgoing, MOD);
                window = (remainder * BASE + text.charAt(start + m)) % MOD;
            }
        }
        return matches;
    }

    private static void check(String text, String keyword, List<Integer> expected) {
        if (!naive(text, keyword).equals(expected)
                || !kmp(text, keyword).equals(expected)
                || !rabinKarp(text, keyword).equals(expected)) {
            throw new AssertionError("Wrong match positions for keyword: " + keyword);
        }
    }

    public static void main(String[] args) {
        check("2BHK 3BHK 2BHK", "2BHK", List.of(0, 10));
        check("AAAAA", "AAA", List.of(0, 1, 2));
        check("AB", "ABC", List.of());
        check("", "A", List.of());
        check("ABC", "", List.of());
        check("aAa", "A", List.of(1));
        check("🚪🏠🚪", "🚪", List.of(0, 4));
        check("@\u0143", "AB", List.of());
        System.out.println("All eight cases passed for all three algorithms.");
    }
}
