import java.util.ArrayList;
import java.util.List;

public class KmpSearch {

    static int[] buildLps(String keyword) {
        int[] lps = new int[keyword.length()];
        int len = 0;

        for (int i = 1; i < keyword.length(); i++) {
            while (len > 0 && keyword.charAt(i) != keyword.charAt(len)) {
                len = lps[len - 1];
            }

            if (keyword.charAt(i) == keyword.charAt(len)) {
                len++;
            }

            lps[i] = len;
        }

        return lps;
    }

    static List<Integer> search(String text, String keyword) {
        List<Integer> matches = new ArrayList<>();
        int m = keyword.length();

        if (m == 0 || m > text.length()) {
            return matches;
        }

        int[] lps = buildLps(keyword);
        int i = 0; // Text ka current index
        int j = 0; // Keyword ka current index

        while (i < text.length()) {
            if (text.charAt(i) == keyword.charAt(j)) {
                i++;
                j++;

                if (j == m) {
                    matches.add(i - m);
                    j = lps[j - 1];
                }
            } else if (j > 0) {
                j = lps[j - 1];
            } else {
                i++;
            }
        }

        return matches;
    }

    public static void main(String[] args) {
        System.out.println(search("ABABABAC", "ABABAC"));  // [2]
        System.out.println(search("2BHK 3BHK 2BHK", "2BHK")); // [0, 10]
        System.out.println(search("AAAAA", "AAA"));        // [0, 1, 2]
    }
}