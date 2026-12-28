package io.github.yjyu.koop;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import java.util.regex.*;
import java.util.zip.GZIPInputStream;

/**
 * The game files on this phone, the same rules as apps/desktop/files.js: change both together, tests/app-files.mjs runs the same
 * cases through them. Plain Java without Android, so that the test runs anywhere.
 *
 * The page of the game asks for its files as on the web. What is kept here is answered from the storage, the rest comes from the site
 * and is kept from then on. Files are named by their content (store/ab/<20 hex digits>): a file is whole or absent, a new version of
 * the game brings only what changed, and an address with the key of another version is never answered with the wrong bytes.
 */
final class Files {
    static final class Entry { String path, hash, key = ""; long size; int pack; }
    static final class Pack { String id, ko, en; boolean first; int files; long bytes; }
    static final class Listing { String build = ""; final List<Pack> packs = new ArrayList<>(); final Map<String, Entry> files = new HashMap<>(); }
    static final class Reply { int status; byte[] bytes; boolean fits; }
    /** The answer to the page. A file that still has to come is loaded when the page reads it. */
    static final class Answer { String name; InputStream body; }
    interface Get { Reply get(String address) throws IOException; }

    private static final Pattern OLD = Pattern.compile("(?:^|&)v=([0-9a-f]{10})$"), KEY = Pattern.compile("(?:^|&)([\\w-]{4,6})$"), HASH = Pattern.compile("[0-9a-f]{20}");
    private final File dir, store, listFile, wantFile;
    private final String base, basePath;
    private final Get net;
    private final Set<String> have = ConcurrentHashMap.newKeySet();
    private final Map<String, FutureTask<Reply>> busy = new ConcurrentHashMap<>();
    // One namespace for writers sharing the store. During a restart a
    // previous writer can still be about to rename a complete file.
    private static final String WRITER = Long.toString(System.currentTimeMillis());
    private static final AtomicLong PARTS = new AtomicLong();
    private static final Set<File> WRITING = ConcurrentHashMap.newKeySet();
    private static final Pattern PART = Pattern.compile("[0-9a-f]{20}\\.(?:(\\d+)\\.)?\\d+\\.part");
    private final AtomicLong loaded = new AtomicLong();
    private volatile Listing list;
    private volatile Set<String> want;
    private volatile String live = "", error = "";
    private volatile Job job;
    private long asked = Long.MIN_VALUE / 2;

    private static final class Job { volatile boolean stop; volatile int lanes; final AtomicInteger at = new AtomicInteger(), n = new AtomicInteger(), bad = new AtomicInteger(); List<Entry> todo = new ArrayList<>(); Thread thread; }

    Files(File dir, String base, Get net) {
        this.dir = dir; this.base = base; this.net = net;
        basePath = URI.create(base).getPath();
        store = new File(dir, "store"); listFile = new File(dir, "list.txt"); wantFile = new File(dir, "packs.txt");
        for (int i = 0; i < 256; i++) {
            File d = new File(store, String.format("%02x", i));
            d.mkdirs();
            String[] names = d.list();
            if (names != null) for (String f : names) {
                if (HASH.matcher(f).matches()) have.add(f);
                else if (f.endsWith(".part")) {
                    Matcher match = PART.matcher(f);
                    File part = new File(d, f);
                    if (match.matches() && !WRITING.contains(part) &&
                            (match.group(1) == null || WRITER.equals(match.group(1)) ||
                             System.currentTimeMillis() - part.lastModified() >= TimeUnit.DAYS.toMillis(1))) part.delete();
                }
            }
        }
        recover(listFile);
        recover(wantFile);
        try { list = parse(new String(read(listFile), StandardCharsets.UTF_8)); } catch (Exception e) { list = null; }
        try { want = ids(new String(read(wantFile), StandardCharsets.UTF_8)); } catch (Exception e) { want = null; }
    }

    static Listing parse(String text) {
        Listing l = new Listing();
        for (String line : text.split("\n")) {
            String[] f = line.split("\t", -1);
            if (f[0].equals("build")) l.build = f[1];
            else if (f[0].equals("pack")) { Pack p = new Pack(); p.id = f[1]; p.first = f[2].equals("1"); p.ko = f[3]; p.en = f[4]; l.packs.add(p); }
            else if (f[0].equals("file")) {
                Entry e = new Entry(); e.path = f[1]; e.hash = f[2]; e.size = Long.parseLong(f[3]); e.pack = Integer.parseInt(f[4]); if (f.length > 5) e.key = f[5];
                if (!HASH.matcher(e.hash).matches() || e.size < 0 || e.size > 9007199254740991L || l.files.containsKey(e.path))
                    throw new IllegalArgumentException("bad list");
                l.files.put(e.path, e); Pack p = l.packs.get(e.pack); p.files++; p.bytes += e.size;
            }
        }
        // The last line ends with a line break: a list that was cut off is not used.
        if (l.build.isEmpty() || !l.files.containsKey("index.html") || !text.endsWith("\n")) throw new IllegalArgumentException("bad list");
        return l;
    }

    static boolean keyed(String query) { return OLD.matcher(query).find() || KEY.matcher(query).find(); }

    static boolean fits(String query, Entry e) {
        Matcher m = OLD.matcher(query);
        if (m.find()) return e.hash.startsWith(m.group(1));
        m = KEY.matcher(query);
        if (!m.find()) return true;
        if (!e.key.isEmpty()) return e.key.equals(m.group(1));
        byte[] b = new byte[10];
        for (int i = 0; i < 10; i++) b[i] = (byte) Integer.parseInt(e.hash.substring(i * 2, i * 2 + 2), 16);
        return base64url(b).startsWith(m.group(1));
    }

    // java.util.Base64 needs Android 8.
    private static String base64url(byte[] b) {
        String abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
        StringBuilder s = new StringBuilder();
        for (int i = 0; i + 2 < b.length; i += 3) {
            int n = (b[i] & 255) << 16 | (b[i + 1] & 255) << 8 | b[i + 2] & 255;
            for (int k = 18; k >= 0; k -= 6) s.append(abc.charAt(n >> k & 63));
        }
        return s.toString();
    }

    static String digest(byte[] bytes) {
        try {
            byte[] h = MessageDigest.getInstance("SHA-256").digest(bytes);
            StringBuilder s = new StringBuilder();
            for (int i = 0; i < 10; i++) s.append(String.format("%02x", h[i]));
            return s.toString();
        } catch (java.security.NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }

    static byte[] drain(InputStream in) throws IOException {
        try (InputStream i = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream(1 << 16);
            byte[] b = new byte[1 << 16];
            for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
            return o.toByteArray();
        }
    }

    /** Asks the site over the network. */
    static Reply fetch(String address) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(address).openConnection();
        boolean small = address.contains(".id?");
        c.setConnectTimeout(small ? 4000 : 15000); c.setReadTimeout(small ? 4000 : 30000); c.setUseCaches(false);
        c.setRequestProperty("Accept-Encoding", "gzip");
        Reply r = new Reply();
        r.status = c.getResponseCode();
        InputStream in = r.status < 400 ? c.getInputStream() : c.getErrorStream();
        if (in != null && "gzip".equalsIgnoreCase(c.getContentEncoding())) in = new GZIPInputStream(in, 1 << 15);
        r.bytes = in == null ? new byte[0] : drain(in);
        return r;
    }

    private static byte[] read(File f) throws IOException { return drain(new FileInputStream(f)); }
    private File where(String hash) { return new File(new File(store, hash.substring(0, 2)), hash); }
    private void write(File f, byte[] bytes) throws IOException {
        File part = new File(f.getPath() + "." + WRITER + "." + PARTS.incrementAndGet() + ".part");
        WRITING.add(part);
        try {
            try (FileOutputStream o = new FileOutputStream(part)) { o.write(bytes); }
            if (part.renameTo(f)) return;
            // Some JVMs cannot replace a file in one move. Only the list
            // and the selection change in place. Content files are immutable.
            if ((f != listFile && f != wantFile) || !f.isFile()) throw new IOException("rename");
            File previous = previous(f);
            if (previous.exists() || !f.renameTo(previous)) throw new IOException("backup");
            if (!part.renameTo(f)) {
                previous.renameTo(f);
                throw new IOException("install");
            }
            previous.delete();
        } finally {
            WRITING.remove(part);
            part.delete();
        }
    }

    private static File previous(File f) { return new File(f.getPath() + ".previous"); }

    // A stopped update can leave either the old file alone or both
    // complete versions. Prefer the installed version when it exists.
    private static void recover(File f) {
        File previous = previous(f);
        if (!previous.isFile()) return;
        if (f.isFile()) previous.delete();
        else if (!f.exists()) previous.renameTo(f);
    }
    private static Set<String> ids(String text) { Set<String> s = new LinkedHashSet<>(); for (String id : text.split("[\\s,]+")) if (!id.isEmpty()) s.add(id); return s; }

    private static String joined(Set<String> s) { StringBuilder o = new StringBuilder(); for (String id : s) o.append(id).append(','); return o.toString(); } // String.join needs Android 8

    /** Asks the site which version is live and takes its list. Never throws: without a network the last list goes on. */
    void refresh() { refresh(5000); }
    synchronized void refresh(long wait) {
        if (System.nanoTime() / 1000000 - asked < wait) return;
        try {
            Reply id = net.get(base + "index.html.id?" + System.currentTimeMillis());
            if (id.status != 200) return;
            live = new String(id.bytes, StandardCharsets.UTF_8).trim();
            if (list != null && list.build.equals(live)) return;
            Reply r = net.get(base + "app-files.txt?" + live);
            if (r.status != 200) return;
            Listing next = parse(new String(r.bytes, StandardCharsets.UTF_8));
            if (!next.build.equals(live)) return; // the site is just changing over
            write(listFile, r.bytes);
            list = next;
        } catch (IOException | RuntimeException e) { live = ""; }
        finally { asked = System.nanoTime() / 1000000; }
    }

    /** One file from the site. Kept only if it is what the list says. Two askers share one download. */
    private Reply load(Entry e, String address) throws IOException {
        FutureTask<Reply> mine = new FutureTask<>(() -> {
            Reply r = net.get(address != null ? address : base + encode(e.path) + "?" + e.hash.substring(0, 8));
            if (r.status != 200) return r;
            r.fits = r.bytes.length == e.size && digest(r.bytes).equals(e.hash);
            if (r.fits) {
                loaded.addAndGet(r.bytes.length);
                try { write(where(e.hash), r.bytes); have.add(e.hash); } catch (IOException x) { error = dir.getUsableSpace() < 50_000_000 ? "space" : "disk"; }
            }
            return r;
        }), other = busy.putIfAbsent(e.hash, mine);
        if (other == null) try { mine.run(); } finally { busy.remove(e.hash); }
        try { return (other == null ? mine : other).get(); }
        catch (ExecutionException x) { throw x.getCause() instanceof IOException ? (IOException) x.getCause() : new IOException(x.getCause()); }
        catch (InterruptedException x) { throw new InterruptedIOException(); }
    }

    private static String encode(String path) {
        try { return new URI(null, null, path, null).toASCIIString(); } catch (URISyntaxException e) { return path; }
    }

    /** The answer to an address of the game, or null when it is not a listed file of this version: then the site answers. */
    Answer answer(String address) {
        if (!address.startsWith(base)) return null;
        String name, query;
        try { URI u = new URI(address); name = u.getPath().substring(basePath.length()); query = u.getRawQuery() == null ? "" : u.getRawQuery(); }
        catch (URISyntaxException e) { return null; }
        if (name.isEmpty()) name = "index.html";
        boolean page = name.equals("index.html");
        if (page) refresh();
        Listing l = list;
        boolean behind = l == null || !live.isEmpty() && !l.build.equals(live);
        if (page && behind) return null;
        Entry e = l == null ? null : l.files.get(name);
        if (e == null || !page && !fits(query, e)) return null;
        if (behind && !keyed(query)) return null; // no key, and the list is behind
        Answer a = new Answer();
        a.name = name;
        if (have.contains(e.hash)) try { a.body = new FileInputStream(where(e.hash)); return a; } catch (FileNotFoundException x) { have.remove(e.hash); }
        a.body = new Later(e, address);
        return a;
    }

    private final class Later extends InputStream {
        private final Entry e; private final String address; private InputStream in;
        Later(Entry e, String address) { this.e = e; this.address = address; }
        private InputStream in() throws IOException {
            if (in == null) {
                Reply r = load(e, address);
                if (r.status != 200) throw new IOException("HTTP " + r.status);
                in = new ByteArrayInputStream(r.bytes);
            }
            return in;
        }
        @Override public int read() throws IOException { return in().read(); }
        @Override public int read(byte[] b, int o, int n) throws IOException { return in().read(b, o, n); }
        @Override public long skip(long n) throws IOException { return in().skip(n); }
        @Override public int available() throws IOException { return in == null ? 0 : in.available(); }
    }

    private List<Entry> missing() {
        Listing l = list; Set<String> w = want; List<Entry> out = new ArrayList<>();
        if (l != null && w != null) for (Entry e : l.files.values()) if (w.contains(l.packs.get(e.pack).id) && !have.contains(e.hash)) out.add(e);
        out.sort(Comparator.comparingInt((Entry e) -> e.pack).thenComparing(e -> e.path));
        return out;
    }

    /** Brings the ticked packs up to date in the background. Stops at a full storage or when the network is gone, and goes on where it was. */
    synchronized void sync(int lanes) {
        Job old = job;
        if (old != null) { old.lanes = lanes; return; }
        Job j = job = new Job(); j.lanes = lanes; error = "";
        j.thread = new Thread(() -> {
            try {
                refresh();
                j.todo = missing();
                List<Thread> all = new ArrayList<>();
                for (int i = 0; i < Math.min(j.lanes, j.todo.size()); i++) { Thread t = new Thread(() -> lane(j), "koop-files"); t.setPriority(Thread.MIN_PRIORITY); all.add(t); t.start(); }
                for (Thread t : all) t.join();
                Listing l = list;
                if (!j.stop && error.isEmpty() && l != null && live.equals(l.build) && missing().isEmpty()) sweep("");
            } catch (InterruptedException | RuntimeException e) { error = "disk"; }
            finally { job = null; }
        }, "koop-sync");
        j.thread.start();
    }

    private void lane(Job j) {
        for (j.n.incrementAndGet(); ; ) {
            if (j.stop || !error.isEmpty() || j.at.get() >= j.todo.size() || j.n.get() > j.lanes) { j.n.decrementAndGet(); return; }
            int k = j.at.getAndIncrement();
            if (k >= j.todo.size()) continue;
            Entry e = j.todo.get(k);
            if (have.contains(e.hash)) continue;
            for (int i = 1; !j.stop && error.isEmpty(); i++) {
                try {
                    Reply r = load(e, null);
                    if (r.fits) { j.bad.set(0); break; }
                    if (r.status == 200) { error = "changed"; break; } // a new version went live meanwhile: the next round has its list
                    throw new IOException("HTTP " + r.status);
                } catch (IOException x) {
                    if (i == 4 || j.bad.incrementAndGet() > 40) { error = "network"; break; }
                    try { Thread.sleep(400L * i * i); } catch (InterruptedException y) { return; }
                }
            }
        }
    }

    void pause() {
        Job j = job;
        if (j == null) return;
        j.stop = true;
        try { j.thread.join(); } catch (InterruptedException ignored) { }
    }

    /** Drops what no version needs any more, and a pack that was given back (except where another pack has the same file). */
    private void sweep(String gone) {
        Listing l = list; Set<String> keep = new HashSet<>();
        for (Entry e : l.files.values()) if (!l.packs.get(e.pack).id.equals(gone)) keep.add(e.hash);
        for (String h : have) if (!keep.contains(h) && !busy.containsKey(h)) { have.remove(h); where(h).delete(); }
    }

    void choose(String text) throws IOException {
        Set<String> selected = ids(text);
        // Refresh can wait for the network. Serialize only choice writes.
        synchronized (wantFile) {
            write(wantFile, joined(selected).getBytes(StandardCharsets.UTF_8));
            want = selected;
        }
    }
    void remove(String id) throws IOException {
        pause();
        if (want != null) { Set<String> w = new LinkedHashSet<>(want); w.remove(id); choose(joined(w)); }
        if (list != null) sweep(id);
    }
    boolean chosen() { return want != null; }
    boolean ready() { return list != null; }
    boolean running() { return job != null; }

    private static String quote(String s) { return '"' + s.replace("\\", "\\\\").replace("\"", "\\\"") + '"'; }
    /** For ui/packs.html, the same shape as state() of files.js. */
    String state(boolean metered) {
        Listing l = list; Set<String> w = want; StringBuilder s = new StringBuilder("{\"ready\":").append(l != null);
        s.append(",\"app\":\"android\",\"build\":").append(quote(l == null ? "" : l.build)).append(",\"online\":").append(!live.isEmpty()).append(",\"chosen\":").append(w != null)
            .append(",\"running\":").append(running()).append(",\"error\":").append(quote(error)).append(",\"loaded\":").append(loaded.get())
            .append(",\"free\":").append(dir.getUsableSpace()).append(",\"metered\":").append(metered).append(",\"packs\":[");
        if (l != null) {
            int[] files = new int[l.packs.size()]; long[] bytes = new long[files.length];
            for (Entry e : l.files.values()) if (have.contains(e.hash)) { files[e.pack]++; bytes[e.pack] += e.size; }
            for (int i = 0; i < files.length; i++) {
                Pack p = l.packs.get(i);
                s.append(i > 0 ? "," : "").append("{\"id\":").append(quote(p.id)).append(",\"ko\":").append(quote(p.ko)).append(",\"en\":").append(quote(p.en))
                    .append(",\"first\":").append(p.first).append(",\"want\":").append(w != null ? w.contains(p.id) : p.first).append(",\"files\":").append(p.files).append(",\"bytes\":").append(p.bytes)
                    .append(",\"haveFiles\":").append(files[i]).append(",\"haveBytes\":").append(bytes[i]).append('}');
            }
        }
        return s.append("]}").toString();
    }
}
