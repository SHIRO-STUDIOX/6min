export type Subject = { id: string; kind: "guest" | "user" };

export class ContentError extends Error {
  constructor(
    public code: string,
    public status: number,
  ) {
    super(code);
  }
}
