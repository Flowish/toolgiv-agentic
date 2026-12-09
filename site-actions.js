// Registers the toolgiv shelf's tools with the agent runtime on this page.
// Only the names in agent-manifest.json "actions.agentTools" become website_<name> tools.
import { App } from "./script.js";
import { shelfActions } from "./shelf-actions-def.js";

export function registerActions(actions) {
  // App is imported so the page object exists; the tools are pure reads.
  void App.page;
  for (const def of shelfActions()) actions.register(def);
}
