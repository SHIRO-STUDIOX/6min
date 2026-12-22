import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { db, pool } from "../lib/server/db";
import { importLessonRevision } from "../lib/server/content-importer";

type CliArgs = {
  files: string[];
  dir: string | null;
  dryRun: boolean;
  publish: boolean;
};

function parseArgs(argv: string[]): CliArgs {
  const result: CliArgs = {
    files: [],
    dir: null,
    dryRun: false,
    publish: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--dry-run") {
      result.dryRun = true;
    } else if (arg === "--publish") {
      result.publish = true;
    } else if (arg === "--file") {
      const value = argv[++i];
      if (!value) throw new Error("Missing path after --file");
      result.files.push(value);
    } else if (arg === "--dir") {
      const value = argv[++i];
      if (!value) throw new Error("Missing path after --dir");
      result.dir = value;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  if (result.files.length === 0 && !result.dir) {
    throw new Error("Provide at least --file <path> or --dir <path>");
  }

  return result;
}

async function collectFiles(args: CliArgs): Promise<string[]> {
  const paths = args.files.map((file) => resolve(process.cwd(), file));
  if (args.dir) {
    const dirPath = resolve(process.cwd(), args.dir);
    const entries = await readdir(dirPath);
    for (const entry of entries.filter((name) => name.endsWith(".json")).sort()) {
      paths.push(join(dirPath, entry));
    }
  }
  return paths;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const files = await collectFiles(args);
  if (files.length === 0) {
    throw new Error("No JSON package files found to import");
  }

  let hasFailure = false;
  for (const file of files) {
    const raw = await readFile(file, "utf8");
    const json = JSON.parse(raw) as unknown;
    try {
      const outcome = await importLessonRevision(db, json, {
        dryRun: args.dryRun,
        publish: args.publish,
      });
      console.log(JSON.stringify({ file, ...outcome }));
      if (
        outcome.status === "invalid" ||
        outcome.status === "conflict" ||
        outcome.status === "blocked_active_learners"
      ) {
        hasFailure = true;
      }
    } catch (error) {
      hasFailure = true;
      console.error(
        JSON.stringify({
          file,
          status: "error",
          error: error instanceof Error ? error.message : String(error),
        }),
      );
    }
  }

  if (hasFailure) {
    process.exitCode = 1;
  }
}

void main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Import failed");
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
