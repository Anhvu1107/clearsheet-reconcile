import type { apply } from "./domain";
type Action = Parameters<typeof apply>[1];
export const example: Action = { type: "match" };
export const rejected: Action = {
  type: "assign",
  id: "BNK-907",
  ref: "INV-417",
};
