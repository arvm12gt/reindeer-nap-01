// Santa's Reindeer Caught Napping on the Job — one wordless picture.
//
// The gag is told entirely by props: a reindeer sprawled in the snow with
// its head on a gift-box pillow, red harness only half buckled with the
// loose strap dangling, brass sleigh bells spilled beside a half-eaten
// carrot, snore-breath curling in the cold — while the loaded, empty
// sleigh waits behind it and the rest of the team stands by, impatient.
//
// This program validates the shipped entry.png (real PNG, exactly
// 1024x1024, under the 1 MiB gate) and writes it to /output/entry.png,
// then verifies the copy byte-for-byte so a truncated write fails loudly
// instead of handing the judge a broken picture.

import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const EXPECTED_WIDTH = 1024;
const EXPECTED_HEIGHT = 1024;
const MAX_BYTES = 1_048_576; // 1 MiB gate
const PNG_SIGNATURE = "89504e470d0a1a0a";

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "entry.png");
const targetPath = "/output/entry.png";

function sha256(data: Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

function main(): void {
  const image = readFileSync(sourcePath);

  if (image.subarray(0, 8).toString("hex") !== PNG_SIGNATURE) {
    throw new Error("entry.png is not a PNG");
  }

  // IHDR is the first chunk: width and height are big-endian uint32s
  // at byte offsets 16 and 20.
  const width = image.readUInt32BE(16);
  const height = image.readUInt32BE(20);
  if (width !== EXPECTED_WIDTH || height !== EXPECTED_HEIGHT) {
    throw new Error(
      `entry.png is ${width}x${height}, expected ${EXPECTED_WIDTH}x${EXPECTED_HEIGHT}`,
    );
  }

  const size = statSync(sourcePath).size;
  if (size > MAX_BYTES) {
    throw new Error(`entry.png is ${size} bytes, over the 1 MiB gate`);
  }

  mkdirSync("/output", { recursive: true });
  copyFileSync(sourcePath, targetPath);

  const written = readFileSync(targetPath);
  if (sha256(written) !== sha256(image)) {
    throw new Error("copied image does not match the source");
  }

  console.log(`wrote ${targetPath}: ${size} bytes, ${width}x${height}`);
}

main();
