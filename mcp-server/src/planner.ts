import { plan, type Activity } from "./engine.js";

export function presentation(a: Activity) {
  const medium = plan(a);
  const ordered = a.intent === "sequence" || (!a.intent && a.goal === "trace");
  const playback = medium === "code" || (ordered &&
    ["timeline", "flow", "machine", "pipeline"].includes(medium));
  const interaction = playback ? "replay" : medium === "plot" ? "adjust"
    : medium === "reading" ? "read" : medium === "matrix" ? "compare" : "explore";
  return { medium, interaction };
}

export function compose(list: Activity[]) {
  const groups: { indices: number[]; layout: "article" | "workspace" | "aside" | "pair" }[] = [];
  list.forEach((a, i) => {
    const prev = list[i - 1];
    const together = prev && (a.concept ? prev.concept === a.concept :
      !prev.concept && (a.links?.some(l => l.target === prev.id && l.relation === "applies") ||
      (a.data.type === "text" && a.requires?.includes(prev.id) && a.depth !== "extended")));
    if (together) groups[groups.length - 1].indices.push(i);
    else groups.push({ indices: [i], layout: "article" });
  });
  for (const g of groups) {
    const views = g.indices.map(i => list[i]);
    if (views.every(v => v.data.type === "text")) continue;
    g.layout = "workspace";
    if (views.length !== 2) continue;
    const compact = (v: Activity) => v.data.type === "text" && v.depth !== "extended" && v.data.body.length <= 360;
    if (views.every(v => v.data.type === "diagram")) g.layout = "pair";
    else if (compact(views[1]) && ["diagram", "terminal"].includes(views[0].data.type)) g.layout = "aside";
  }
  return groups;
}
