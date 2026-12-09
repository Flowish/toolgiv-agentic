// Action definitions shared by the page (site-actions.js) and the bridge
// (bridge/bridge-actions.js), so the network's instructions fit both.
import { Shelf } from "./shelf.js";

const ROUNDS = {
  type: "array", minItems: 1, maxItems: 8,
  description: "Each round of the outing in order, from what the visitor said.",
  items: {
    type: "object", additionalProperties: false, required: ["total", "people"],
    properties: {
      label: { type: "string", maxLength: 40, description: "Name of the round, such as Dinner or 2nd round." },
      total: { type: "number", minimum: 1, maximum: 100000000, description: "What that round cost, in Korean won." },
      people: { type: "integer", minimum: 1, maximum: 60, description: "How many people attended that round." },
    },
  },
};

export function shelfActions(extra = {}) {
  return [
    {
      name: "get_shelf",
      description: "Read toolgiv's shelf: each reviewed tool's id, what it does, its maker, review date, version and code fingerprint. Changes nothing. Call it when asked what toolgiv offers or who made a tool.",
      effect: "read", ...extra,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => Shelf.catalog(),
    },
    {
      name: "split_rounds",
      description: "Run toolgiv's Group Treasurer. Splits a group bill when rounds have different attendance (people in later rounds also attended earlier ones). Use it for any even or round-by-round bill split, including a single round. Returns who pays what, what the treasurer collects and keeps, and a provenance block. Changes nothing.",
      effect: "read", ...extra,
      inputSchema: {
        type: "object", additionalProperties: false, required: ["rounds"],
        properties: {
          rounds: ROUNDS,
          group_size: { type: "integer", minimum: 1, maximum: 60, description: "Optional: the whole group's size, if more people joined than any round shows." },
        },
      },
      execute: (args) => Shelf.splitRounds(args),
    },
    {
      name: "split_receipt",
      description: "Run toolgiv's Receipt Splitter on pasted Korean receipt text and split it evenly. Use it only when the visitor pastes receipt lines. Returns the items read, total, what each pays and a provenance block. Changes nothing.",
      effect: "read", ...extra,
      inputSchema: {
        type: "object", additionalProperties: false, required: ["receipt_text", "people"],
        properties: {
          receipt_text: { type: "string", minLength: 1, maxLength: 4000, description: "The receipt lines exactly as the visitor pasted them." },
          people: { type: "integer", minimum: 1, maximum: 60, description: "How many people share the bill." },
        },
      },
      execute: (args) => Shelf.splitReceipt(args),
    },
    {
      name: "check_paycheck",
      description: "Run toolgiv's Paycheck Check for a part-time job in Korea: weekly holiday pay, the minimum wage check, the employee's four social insurance deductions, take-home pay before income tax and the employer's monthly cost. Returns numbers in won and a provenance block. Changes nothing.",
      effect: "read", ...extra,
      inputSchema: {
        type: "object", additionalProperties: false, required: ["hourly_wage", "weekly_hours"],
        properties: {
          hourly_wage: { type: "number", minimum: 1, maximum: 10000000, description: "Hourly wage in won, from the visitor." },
          weekly_hours: { type: "number", minimum: 1, maximum: 52, description: "Contracted hours per week, from the visitor." },
          full_attendance: { type: "boolean", description: "False if the worker missed a scheduled day that week. Default true." },
        },
      },
      execute: (args) => Shelf.checkPay(args),
    },
  ];
}
export const SHELF_TOOL_NAMES = ["get_shelf", "split_rounds", "split_receipt", "check_paycheck"];
