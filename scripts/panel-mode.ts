import { sections, visibleGroups } from "../src/ui/schema.ts";

function assert(cond: boolean, message: string): void {
  if (!cond) throw new Error(message);
}

function described(groups: typeof sections): Array<{ id: string; lead: string | null; params: string[] }> {
  return groups.map((group) => ({
    id: group.id,
    lead: group.lead ?? null,
    params: [
      ...(group.sliders ?? []).map((slider) => slider.path),
      ...(group.toggles ?? []).map((toggle) => toggle.path),
    ],
  }));
}

const simple = described(visibleGroups("simple"));
assert(
  JSON.stringify(simple) ===
    JSON.stringify([
      { id: "pupil", lead: "pupil.lead", params: ["pupilMm"] },
      { id: "cornea", lead: "cornea.lead", params: ["corneaCyl", "corneaAxis"] },
      { id: "eye", lead: null, params: ["age", "stimulus", "response"] },
      { id: "glasses", lead: "glasses.lead", params: ["glassesS", "glassesC", "glassesA"] },
    ]),
  `simple mode should be the short set in catalogue order, got ${JSON.stringify(simple)}`,
);

const advanced = described(visibleGroups("advanced"));
const catalogue = described(sections);
assert(
  JSON.stringify(advanced) === JSON.stringify(catalogue),
  `advanced mode should be the whole catalogue, got ${JSON.stringify(advanced)}`,
);

console.log("ok  panel mode");
