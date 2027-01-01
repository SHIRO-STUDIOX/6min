import { apiResponse } from "@/lib/server/http";
import { rateLimit, readJson } from "@/lib/server/request-security";
import { requestIdentity, requireSameOrigin } from "@/lib/server/identity";
import { checkPracticeAnswer } from "@/lib/server/attempts";

export async function POST(request: Request) {
  return apiResponse(async () => {
    requireSameOrigin(request);
    const subject = await requestIdentity(request);
    await rateLimit(`practice-check:${subject.id}`, 60);
    return checkPracticeAnswer(subject, await readJson(request));
  });
}
