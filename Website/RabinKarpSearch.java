import java.util.ArrayList;
import java.util.List;

public class RabinKarpSearch {
    private static final long BASE = 257;
    private static final long MOD = 65_521;

    public static List<Integer> search(String text, String keyword) {
        List<Integer> matches = new ArrayList<>();
        int n = text.length();
        int m = keyword.length();
        if (m == 0 || m > n) return matches;

        long keywordHash = 0;
        long windowHash = 0;
        long power = 1;
        for (int j = 0; j < m; j++) {
            keywordHash = (keywordHash * BASE + keyword.charAt(j)) % MOD;
            windowHash = (windowHash * BASE + text.charAt(j)) % MOD;
            if (j + 1 < m) power = power * BASE % MOD;
        }

        for (int start = 0; start <= n - m; start++) {
            // Matching hashes are candidates. Verify the actual characters.
            if (windowHash == keywordHash && text.startsWith(keyword, start)) {
                matches.add(start);
            }

            if (start + m < n) {
                // Remove the old first character and append the next one.
                long outgoing = text.charAt(start) * power;
                long remaining = Math.floorMod(windowHash - outgoing, MOD);
                windowHash = (remaining * BASE + text.charAt(start + m)) % MOD;
            }
        }
        return matches;
    }

    public static void main(String[] args) {
        System.out.println(search("2BHK 3BHK 2BHK", "2BHK")); // [0, 10]
        System.out.println(search("AAAAA", "AAA"));            // [0, 1, 2]
        System.out.println(search("@\u0143", "AB"));           // [] despite a hash collision
    }
}
