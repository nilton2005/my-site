// Content of this article's optional <Dato /> panels. Every line accepts inline HTML.
// All facts are verified: the hashes with `git hash-object`, the history with Git's own documentation and
// release notes (technical/hash-function-transition, RelNotes 2.13) and with CWI's SHAttered announcement.

export const historia = [
  `<strong>1995.</strong> The US NIST publishes SHA-1 as a federal standard (FIPS 180-1). The NSA designed it.`,
  `<strong>2005.</strong> Git is born, and it uses SHA-1 to name every object.`,
  `<strong>2017.</strong> On February 23, CWI (Netherlands) and Google present <em>SHAttered</em>: two different PDFs with the same SHA-1, after about 2<sup>63</sup> computations. It was the first collision of full SHA-1.`,
  `<strong>2017, Git 2.13.</strong> Git adopts by default a SHA-1 variant that detects this kind of attack, written by Marc Stevens (CWI) and Dan Shumow (Microsoft).`,
  `<strong>Today.</strong> Git can already use SHA-256 with <code>git init --object-format=sha256</code>, but SHA-1 is still the default and the two kinds of repository can't be mixed.`,
];

export const curiosos = [
  `The empty file has its own hash: <code>e69de29bb2d1d6434b8b29ae775ad8c2e48c5391</code>. Every repository in the world computes it the same way.`,
  `An empty <em>tree</em> (a folder with nothing in it) has one too: <code>4b825dc642cb6eb9a060e54bf8d69288fbee4904</code>.`,
  `There are 2<sup>160</sup> possible hashes, about 1.46 × 10<sup>48</sup>. For two objects to likely collide by chance you'd need on the order of 2<sup>80</sup> objects, close to 10<sup>24</sup>.`,
  `By default Git shows only 7 characters of the hash (like <code>b0ab984</code>). You can change that with <code>core.abbrev</code>.`,
];

export const usos = [
  `<strong>pnpm</strong> stores each file of your dependencies only once, in 256 two-character folders, just like Git. The name is the (SHA-512) hash of the content, and if two projects use the same file, they share it.`,
  `<strong>package-lock.json and pnpm-lock.yaml</strong> keep an <code>integrity: sha512-…</code> field with each package's hash. If what you download doesn't match, the install stops.`,
  `<strong>Docker</strong> identifies every image and every layer by its <em>digest</em>, a <code>sha256:…</code> hash.`,
  `<strong>Express</strong> uses the <code>etag</code> package, which summarizes each response body with SHA-1 so the browser can tell whether it changed.`,
  `<strong>This site.</strong> The files in <code>/_astro/</code> carry a hash of their content in the name (<code>imagen.BPAdz6L0_ZiTh3H.jpg</code>), so the browser can keep them for a year without risk of showing an old version.`,
  `<strong>BitTorrent and IPFS</strong> ask for content by its hash: "give me whatever has this fingerprint", no matter who has it.`,
];

// Sources: the README of Git's first commit (e83c516, April 7, 2005) and Jim Starkey's account,
// "The true story of BLOBs" (1997), cited on Wikipedia.
export const blob = [
  `<strong>What it is.</strong> In Git, a <em>blob</em> is a file's content and nothing else: no name, no permissions, no date.`,
  `<strong>Who named it in Git.</strong> Linus Torvalds, in Git's very first commit (April 7, 2005). Its README says a blob "is nothing but a binary blob of data". Back then a commit wasn't even called a commit: it was a <em>changeset</em>.`,
  `<strong>Where the word comes from.</strong> A <em>blob</em> is a shapeless lump. Jim Starkey, at Digital Equipment Corporation, used it for opaque data a database stores without looking inside, and the name made it into Rdb/VMS. He said it referred to the monster in the film <em>The Blob</em> (1958).`,
  `<strong>Binary Large Object?</strong> That acronym came later. Terry McKiever, in marketing at Apollo Computer, felt it needed to be an abbreviation and used <em>basic large object</em>; over time <em>binary large object</em> won. Starkey's take: "Blob don't stand for nothin'."`,
];

export const gitCarpeta = [
  `<strong>April 7, 2005.</strong> Linus Torvalds makes Git's first commit, with the message <em>"Initial revision of "git", the information manager from hell"</em>. The Linux kernel had just lost its free BitKeeper license and an alternative was needed right away.`,
  `<strong>It wasn't called .git yet.</strong> In that first version everything lived in <code>.dircache/</code>: the store in <code>.dircache/objects</code> and the file list in <code>.dircache/index</code>.`,
  `<strong>April 11, 2005.</strong> Four days later, Linus renames it to <code>.git</code> with this message: <em>"Rename ".dircache" directory to ".git". I started out calling the tool "dircache". That's clearly moronic."</em>`,
  `<strong>What's inside.</strong> All of Git lives there: <code>objects/</code> (the store), <code>index</code> (the list for the next commit) and <code>refs/</code> (branches and tags). If you delete it, your files stay on your disk, but you lose the whole history; and copying just <code>.git</code> somewhere else copies the entire repository.`,
  `<strong>The legacy lives on.</strong> The index was called the <em>current directory cache</em>. That's why <code>git diff --cached</code> and <code>git rm --cached</code> exist today: "cached" means "in the index".`,
];

// Why the header has this shape. How Git reads it (type up to the space, size up to the \0) is its behavior;
// the "what for" parts are reasoning, not something Linus wrote down.
export const porQue = [
  `<strong>Why the type comes first.</strong> All four object types (blob, tree, commit and tag) live in the same store. Without the type, the same text stored as a blob and as a commit would get the same hash, and Git wouldn't know how to read it. With the type inside, <code>blob 5\\0hola\\n</code> and <code>commit 5\\0hola\\n</code> get different hashes.`,
  `<strong>Why the size is there.</strong> Before reading the content, Git already knows how many bytes to expect. If the object got cut short (a full disk, a half-finished copy), the size doesn't match and Git notices.`,
  `<strong>Why separate and not glued together.</strong> Picture a file whose content is <code>123</code> (3 bytes) and a header with no separators: <code>blob3123</code>. Reading left to right, is the size 3, 31, 312 or 3123? There's no way to tell, because the content can start with digits too. With separators it becomes <code>blob 3\\0123</code> and there's no doubt.`,
  `<strong>Why two different separators.</strong> Each one marks something different: the space splits <em>inside</em> the header (the type ends here) and the <code>\\0</code> says "the header ends here". Git reads the type up to the space and the size up to the <code>\\0</code>; everything after that is content.`,
  `<strong>Why the content can contain <code>\\0</code> and nothing breaks.</strong> The type and the size never contain a null byte (only letters and digits), so the <em>first</em> <code>\\0</code> is always the end of the header. Any that come later (a binary file is full of them) are already content, and Git knows how many bytes to read thanks to the size.`,
];

export const formato = [
  `<strong>April 2005.</strong> The README of Git's very first commit already described every object like this: <code>&lt;ascii tag without space&gt; + &lt;space&gt; + &lt;ascii decimal size&gt; + &lt;byte\\0&gt; + &lt;binary object data&gt;</code>.`,
  `<strong>In plain words.</strong> Type + space + size in decimal + <code>\\0</code> + content. Exactly the formula in this article, and the one Git 2.56 still uses: the format hasn't changed in 20 years.`,
  `<strong>What did change.</strong> Thirteen days later, on April 20, 2005, Linus changed <em>what</em> the hash is computed over. The first commit's README said the SHA-1 hash was always that of the <em>compressed</em> object; the new commit says <em>"Do SHA1 hash before compression"</em> and ships a program, <code>convert-cache</code>, to convert existing repositories, because every hash changed.`,
  `<strong>Why (a deduction, Linus doesn't explain it in the commit).</strong> If the hash depends on the compressed bytes, the same content can get different hashes depending on the compression level or the zlib version. Hashing before compressing makes identity depend only on the content, and compression becomes a storage detail.`,
];
