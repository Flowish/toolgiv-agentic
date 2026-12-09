// The reads this site shares with every other agent site, through its action bridge.
// They run in a hidden frame on this origin: pure calculators, public facts, nothing personal.
import { shelfActions } from "../shelf-actions-def.js";

export function registerActions(actions) {
  for (const def of shelfActions({ availability: "bridge", callerOrigins: ["*"] })) actions.register(def);
}
