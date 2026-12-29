import { type ClassValue, clsx } from "clsx";

/**
 * Local class-merging helper backed by the repo's existing `clsx` dependency.
 * Avoids introducing a duplicate dependency such as a separate `lib/utils.ts`.
 */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
