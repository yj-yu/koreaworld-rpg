package io.github.yjyu.koop;

import java.io.*;
import java.util.Scanner;

/** Lets tests/app-files.mjs run its cases through the file store of the Android app: one command a line, one answer a line. */
public final class Driver {
    public static void main(String[] a) throws Exception {
        Files f = new Files(new File(a[0]), a[1], Files::fetch);
        PrintStream answers = new PrintStream(System.out, true, "UTF-8");
        Scanner in = new Scanner(System.in, "UTF-8");
        while (in.hasNextLine()) {
            String[] c = in.nextLine().split(" ", 2);
            String out = "ok";
            try {
                switch (c[0]) {
                    case "answer": {
                        Files.Answer r = f.answer(c[1]);
                        if (r == null) out = "null"; else try { out = r.name + " " + new String(Files.drain(r.body), "UTF-8").replace("\n", "|"); } catch (IOException e) { out = r.name + " failed"; }
                        break;
                    }
                    case "refresh": f.refresh(0); break;
                    case "choose": f.choose(c.length > 1 ? c[1] : ""); break;
                    case "sync": f.sync(Integer.parseInt(c[1])); while (f.running()) Thread.sleep(5); break;
                    case "remove": f.remove(c[1]); break;
                    case "state": out = f.state(false); break;
                }
            } catch (Throwable e) { out = "threw " + e; }
            answers.println(out);
        }
    }
}
