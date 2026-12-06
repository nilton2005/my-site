// Content of this article's optional <Dato /> panels. Every line accepts inline HTML.
// Verified in git/git history: the README of the first commit (e83c516) and commits d98b46f and 706bc53.

export const historia = [
  `<strong>April 7, 2005.</strong> Git's first commit. Its README said: "The SHA1 hash is always the hash of the <em>compressed</em> object, not the original one." The opposite of what it does today.`,
  `<strong>April 20, 2005.</strong> Linus reverses it in commit <code>d98b46f</code>: "Do SHA1 hash <em>before</em> compression." He adds a program, <code>convert-cache</code>, to convert existing repositories, because all their hashes changed.`,
  `<strong>A few hours later.</strong> Commit <code>706bc53</code>: "Make "write_sha1_file()" exit early if the file already exists. Avoid the compression." With the hash first, Git knows whether it already has the object before compressing it, and skips that work.`,
  `<strong>Why the change?</strong> Linus doesn't explain it in the message. What follows from the experiment above: if the hash depended on the compressed bytes, the same content would get a different hash with each compression level or zlib version.`,
];
