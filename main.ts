// What the Elevator Would Say — make.fun entry
// The program writes one line, in the elevator's own weary voice, to entry.txt.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";

// The gate for this bounty: 1-120 UTF-8 characters, not only whitespace.
const CABIN = Object.freeze({
  minChars: 1,
  maxChars: 120,
  fileName: "entry.txt",
  fallbackDir: "/output",
});

// The line itself, built from two beats: the passenger's habit, then the lift's reply.
const PRESS = "You pressed the button twice.";
const REPLY = "I heard you the first time — I'm a lift, not a vending machine.";

function utter(): string {
  return `${PRESS} ${REPLY}`;
}

function vetLine(text: string): void {
  if (text.length < CABIN.minChars || text.length > CABIN.maxChars) {
    throw new Error(`entry is ${text.length} chars, gate is ${CABIN.minChars}-${CABIN.maxChars}`);
  }
  if (!text.trim()) {
    throw new Error("entry is only whitespace");
  }
  if (text.includes("\n") || text.includes("\r")) {
    throw new Error("entry must be a single line");
  }
  if (/[\u0000-\u001f\u007f]/.test(text)) {
    throw new Error("entry contains a control character");
  }
  if (!text.includes("button") || !text.includes("lift")) {
    throw new Error("entry lost its elevator voice");
  }
}

function outFolder(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? CABIN.fallbackDir;
}

function fingerprint(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

async function storeLine(text: string): Promise<void> {
  const dir = outFolder();
  await mkdir(dir, { recursive: true });
  const target = join(dir, CABIN.fileName);
  await writeFile(target, text, "utf8");
  const back = await readFile(target, "utf8");
  if (back !== text) {
    throw new Error("round-trip read does not match the entry");
  }
  console.log(`wrote ${target} (${text.length} chars, sha256 ${fingerprint(text)})`);
}

async function run(): Promise<void> {
  const entry = utter();
  vetLine(entry);
  await storeLine(entry);
}

run().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
