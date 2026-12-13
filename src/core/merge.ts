import type { Dataset } from './types';

// Combines datasets parsed from different sources (e.g. ~/.claude and ~/.codex)
// into one report. Prompt ids are indexes into `prompts`, so the rows that
// point at a prompt are shifted by the number of prompts before them.
export function mergeDatasets(list: Dataset[]): Dataset {
  if (list.length === 1) return list[0];
  const out: Dataset = {
    sources: [],
    sourceName: list.map((d) => d.sourceName).join(' + '),
    generatedAt: Math.max(...list.map((d) => d.generatedAt)),
    projects: {},
    sessions: [],
    calls: [],
    tools: [],
    prompts: [],
    skills: [],
    commands: [],
    compactions: [],
    turns: [],
    denials: [],
    hooks: [],
    apiErrors: [],
    subagents: [],
    history: [],
    live: [],
    stats: null,
    limits: [],
    unknownModels: [],
    files: { transcripts: 0, subagents: 0, skipped: 0, badLines: 0 },
  };
  // Avoid spreading large transcript-derived arrays into push(). V8 limits the
  // number of arguments a call can receive, and real histories can contain
  // more hook/tool rows than that limit.
  const append = <T>(target: T[], items: T[]) => {
    for (const item of items) target.push(item);
  };
  for (const d of list) {
    const offset = out.prompts.length;
    const shift = <T extends { prompt: number }>(x: T): T => (x.prompt >= 0 ? { ...x, prompt: x.prompt + offset } : x);
    for (const s of d.sources) if (!out.sources.includes(s)) out.sources.push(s);
    // The same directory has the same project key in both tools, so its rows end up in one project.
    for (const [k, label] of Object.entries(d.projects)) out.projects[k] ??= label;
    append(out.sessions, d.sessions);
    append(out.calls, d.calls.map(shift));
    append(out.tools, d.tools.map(shift));
    append(out.prompts, d.prompts.map((p) => ({ ...p, id: p.id + offset })));
    append(out.skills, d.skills.map(shift));
    append(out.commands, d.commands);
    append(out.compactions, d.compactions);
    append(out.turns, d.turns);
    append(out.denials, d.denials);
    append(out.hooks, d.hooks);
    append(out.apiErrors, d.apiErrors);
    append(out.subagents, d.subagents);
    append(out.history, d.history);
    append(out.live, d.live);
    out.stats ??= d.stats;
    append(out.limits, d.limits);
    for (const m of d.unknownModels) if (!out.unknownModels.includes(m)) out.unknownModels.push(m);
    for (const k of Object.keys(out.files) as (keyof Dataset['files'])[]) out.files[k] += d.files[k];
  }
  return out;
}
