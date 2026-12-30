// Reverse the lines of a text file, byte for byte.
// Brief mode: node main.ts <input-file> writes the reversed lines to stdout.
// Grader mode: no argument, read the only file in /input and write
// /output/<same-id>.out. Lines split on LF (0x0A) only; a CR inside a line
// is content and is preserved. Empty input produces empty output, and a
// final LF terminates the last line instead of adding an empty one.
const fs = require('fs');

function reversedLines(b) {
  if (b.length === 0) return b;
  let end = b.length;
  if (b[end - 1] === 10) end -= 1;
  const out = Buffer.allocUnsafe(end + 1);
  let pos = 0;
  // Sample newline density in windows across the file. Short lines take a
  // backward scan with no index array; long lines take native indexOf into
  // a Uint32Array of line starts, which beats a backward byte loop there.
  const avgs = [];
  for (let w = 0; w < 8; w += 1) {
    const off = Math.max(0, Math.floor((end * w) / 8) - 32768);
    const lim = Math.min(end, off + 65536);
    if (lim <= off) continue;
    let nl = 0;
    for (let i = b.indexOf(10, off); i !== -1 && i < lim; i = b.indexOf(10, i + 1)) nl += 1;
    avgs.push((lim - off) / (nl + 1));
  }
  avgs.sort((x, y) => x - y);
  if (end > 4294967295 || avgs.length === 0 || avgs[avgs.length >> 1] < 32) {
    // Past 4 GiB the Uint32 starts would overflow; this branch is index-safe.
    let segEnd = end;
    for (let i = end - 1; i >= 0; i -= 1) {
      if (b[i] === 10) {
        b.copy(out, pos, i + 1, segEnd);
        pos += segEnd - i - 1;
        out[pos] = 10;
        pos += 1;
        segEnd = i;
      }
    }
    b.copy(out, pos, 0, segEnd);
    pos += segEnd;
    out[pos] = 10;
    pos += 1;
  } else {
    let count = 1;
    for (let i = b.indexOf(10, 0); i !== -1 && i < end; i = b.indexOf(10, i + 1)) count += 1;
    const starts = new Uint32Array(count);
    let k = 1;
    for (let i = b.indexOf(10, 0); i !== -1 && i < end; i = b.indexOf(10, i + 1)) {
      starts[k] = i + 1;
      k += 1;
    }
    for (let j = count - 1; j >= 0; j -= 1) {
      const s = starts[j];
      const e = j + 1 < count ? starts[j + 1] - 1 : end;
      b.copy(out, pos, s, e);
      pos += e - s;
      out[pos] = 10;
      pos += 1;
    }
  }
  return out.subarray(0, pos);
}

const argPath = process.argv[2];
if (argPath) {
  process.stdout.write(reversedLines(fs.readFileSync(argPath)));
} else {
  const name = fs.readdirSync('/input')[0];
  const answer = reversedLines(fs.readFileSync('/input/' + name));
  fs.writeFileSync('/output/' + name.replace(/\.in$/, '.out'), answer);
}
