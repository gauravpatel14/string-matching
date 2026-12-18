import java.util.ArrayList;
import java.util.List;

public class NaiveSearch {
    public static List<Integer> search(String text, String keyword) {
        List<Integer> matches = new ArrayList<>();
        int n = text.length();
        int m = keyword.length();

        if (m == 0) {
            return matches;
        }

        for (int start = 0; start <= n - m; start++) {
            int j = 0;

            while (j < m && text.charAt(start + j) == keyword.charAt(j)) {
                j++;
            }

            if (j == m) {
                matches.add(start);
            }
        }

        return matches;
    }

    public static void main(String[] args) {
        String text = "2BHK 3BHK 2BHK";
        String keyword = "2BHK";

        System.out.println(search(text, keyword)); // [0, 10]
    }
}