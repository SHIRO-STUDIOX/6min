import type { ProgressDTO } from "../contracts/experience";
export function resumePath(
  _progress: Pick<ProgressDTO, "currentLesson" | "lastActivity">,
) {
  return "/lofi";
}
