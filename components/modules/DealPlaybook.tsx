"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  CircleDot,
  Copy,
  Download,
  FileText,
  ShieldCheck,
  Target,
  Lock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, Button } from "../ui";
import { cn } from "@/lib/utils";
import {
  PLAYBOOK,
  ALL_SKILLS,
  findSkill,
  stageOf,
  skillPrompt,
  skillMarkdown,
  playbookMarkdown,
  type PlaybookSkill,
} from "@/lib/pe-playbook";

type Status = "todo" | "wip" | "done";

interface RunState {
  deal: string;
  status: Record<string, Status>;
  checks: Record<string, boolean>; // `${skillId}:${controlIndex}`
}

const KEY = "career-os:pe-playbook:v1";
const EMPTY: RunState = { deal: "", status: {}, checks: {} };

function load(): RunState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function download(name: string, text: string) {
  const blob = new Blob([text], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function DealPlaybook() {
  const [run, setRun] = useState<RunState>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [stageKey, setStageKey] = useState(PLAYBOOK[0].key);
  const [openId, setOpenId] = useState<string | null>("1.1");
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    setRun(load());
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(run));
    } catch {
      /* storage unavailable — state stays in memory */
    }
  }, [run, loaded]);

  const stage = PLAYBOOK.find((s) => s.key === stageKey)!;
  const statusOf = (id: string): Status => run.status[id] ?? "todo";
  const controlsPassed = (s: PlaybookSkill) =>
    s.controls.every((_, i) => run.checks[`${s.id}:${i}`]);

  const doneCount = ALL_SKILLS.filter((s) => statusOf(s.id) === "done").length;
  const pct = Math.round((doneCount / ALL_SKILLS.length) * 100);
  const nextUp = useMemo(
    () => ALL_SKILLS.find((s) => (run.status[s.id] ?? "todo") !== "done"),
    [run.status]
  );

  function setStatus(id: string, st: Status) {
    setRun((r) => ({ ...r, status: { ...r.status, [id]: st } }));
  }
  function toggleCheck(skill: PlaybookSkill, i: number) {
    setRun((r) => {
      const checks = { ...r.checks, [`${skill.id}:${i}`]: !r.checks[`${skill.id}:${i}`] };
      const allOk = skill.controls.every((_, j) => checks[`${skill.id}:${j}`]);
      const status = { ...r.status };
      // A skill can't stay "done" once a control is unticked.
      if (!allOk && status[skill.id] === "done") status[skill.id] = "wip";
      if (status[skill.id] === undefined || status[skill.id] === "todo") status[skill.id] = "wip";
      return { ...r, checks, status };
    });
  }
  function goTo(id: string) {
    const st = stageOf(id);
    if (!st) return;
    setStageKey(st.key);
    setOpenId(id);
    setTimeout(
      () => document.getElementById(`skill-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
      50
    );
  }
  async function copyPrompt(skill: PlaybookSkill) {
    const text = skillPrompt(skill, run.deal);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      download(`pe-${skill.slug}-prompt.txt`, text);
    }
    setCopied(skill.id);
    setTimeout(() => setCopied(null), 1500);
  }
  function resetRun() {
    if (confirm("Start a new deal? Statuses and control ticks will be cleared.")) {
      setRun({ ...EMPTY });
      setStageKey(PLAYBOOK[0].key);
      setOpenId("1.1");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-2xl font-semibold">PE Deal Playbook</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            8 faza, od screeninga mete do izlaza · 30 skillova. Svaki agent ima jedan
            eksplicitan posao, svoje kontrole i predaju sledećem — da se rad može{" "}
            <span className="text-gold">proveriti, a ne samo verovati</span>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => download("pe-deal-playbook.md", playbookMarkdown())}>
            <FileText size={14} /> Ceo playbook (.md)
          </Button>
          <Button variant="ghost" size="sm" onClick={resetRun}>
            Novi deal
          </Button>
        </div>
      </div>

      {/* Deal + progress */}
      <Card>
        <CardContent className="grid gap-4 p-5 md:grid-cols-[1fr_auto_auto] md:items-center">
          <div>
            <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Aktivni deal (ubacuje se u svaki prompt)
            </label>
            <input
              value={run.deal}
              onChange={(e) => setRun((r) => ({ ...r, deal: e.target.value }))}
              placeholder="npr. Project Danube — distributer medicinske opreme, RS"
              className="w-full rounded-md border border-border bg-input px-3 py-2 text-sm focus:border-gold/50 focus:outline-none"
            />
          </div>
          <div className="min-w-[180px]">
            <div className="mb-1 flex justify-between text-[10px] uppercase tracking-wider text-muted-foreground">
              <span>Progres</span>
              <span className="tabular text-gold">
                {doneCount}/{ALL_SKILLS.length}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-gradient-to-r from-accent to-gold" style={{ width: `${pct}%` }} />
            </div>
          </div>
          {nextUp && (
            <Button variant="gold" size="sm" onClick={() => goTo(nextUp.id)}>
              Sledeće: {nextUp.id} {nextUp.name} <ArrowRight size={13} />
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Stage rail */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-8">
        {PLAYBOOK.map((st) => {
          const done = st.skills.filter((s) => statusOf(s.id) === "done").length;
          const complete = done === st.skills.length;
          const active = st.key === stageKey;
          return (
            <button
              key={st.key}
              onClick={() => {
                setStageKey(st.key);
                setOpenId(st.skills[0].id);
              }}
              className={cn(
                "rounded-lg border p-3 text-left transition-all",
                active
                  ? "border-gold/60 bg-gold/10"
                  : "border-border bg-panel hover:border-gold/30"
              )}
            >
              <div className="flex items-center justify-between">
                <span className={cn("font-display text-lg font-semibold", active ? "text-gold" : "text-muted-foreground")}>
                  {st.n}
                </span>
                {complete ? (
                  <CheckCircle2 size={14} className="text-positive" />
                ) : (
                  <span className="tabular text-[10px] text-muted-foreground">
                    {done}/{st.skills.length}
                  </span>
                )}
              </div>
              <div className="mt-1 text-xs font-medium leading-tight">{st.name}</div>
            </button>
          );
        })}
      </div>

      {/* Stage detail */}
      <Card>
        <CardHeader>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-gold">
            Faza {stage.n} · {stage.sr}
          </div>
          <CardTitle className="font-display text-lg">{stage.name}</CardTitle>
          <div className="mt-1 grid gap-2 sm:grid-cols-2">
            <div className="flex gap-2 rounded-md bg-elevated px-3 py-2 text-xs">
              <Target size={14} className="mt-0.5 shrink-0 text-accent" />
              <span>
                <span className="text-muted-foreground">Pitanje: </span>
                {stage.question}
              </span>
            </div>
            <div className="flex gap-2 rounded-md bg-elevated px-3 py-2 text-xs">
              <Lock size={14} className="mt-0.5 shrink-0 text-warning" />
              <span>
                <span className="text-muted-foreground">Gate: </span>
                {stage.gate}
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {stage.skills.map((skill) => {
            const st = statusOf(skill.id);
            const open = openId === skill.id;
            const ok = controlsPassed(skill);
            const next = skill.handoff ? findSkill(skill.handoff) : undefined;
            return (
              <div
                key={skill.id}
                id={`skill-${skill.id}`}
                className={cn(
                  "scroll-mt-4 rounded-lg border transition-colors",
                  open ? "border-gold/40 bg-elevated/40" : "border-border"
                )}
              >
                <button
                  className="flex w-full items-center gap-3 p-4 text-left"
                  onClick={() => setOpenId(open ? null : skill.id)}
                >
                  {st === "done" ? (
                    <CheckCircle2 size={18} className="shrink-0 text-positive" />
                  ) : st === "wip" ? (
                    <CircleDot size={18} className="shrink-0 text-warning" />
                  ) : (
                    <Circle size={18} className="shrink-0 text-muted-foreground" />
                  )}
                  <span className="tabular w-8 shrink-0 font-mono text-xs text-gold">{skill.id}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{skill.name}</span>
                    <span className="block text-xs text-muted-foreground">{skill.job}</span>
                  </span>
                </button>

                {open && (
                  <div className="space-y-4 border-t border-border p-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <Block title="Inputi">
                        <ul className="list-disc space-y-1 pl-4">
                          {skill.inputs.map((x) => (
                            <li key={x}>{x}</li>
                          ))}
                        </ul>
                      </Block>
                      <Block title="Metod">
                        <ol className="list-decimal space-y-1 pl-4">
                          {skill.steps.map((x) => (
                            <li key={x}>{x}</li>
                          ))}
                        </ol>
                      </Block>
                    </div>

                    <Block
                      title={
                        <span className="flex items-center gap-1.5">
                          <ShieldCheck size={13} /> Kontrole — sve moraju proći pre predaje
                        </span>
                      }
                    >
                      <div className="space-y-1.5">
                        {skill.controls.map((c, i) => {
                          const checked = !!run.checks[`${skill.id}:${i}`];
                          return (
                            <label key={c} className="flex cursor-pointer items-start gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCheck(skill, i)}
                                className="mt-0.5 accent-[hsl(var(--gold))]"
                              />
                              <span className={checked ? "text-foreground" : ""}>{c}</span>
                            </label>
                          );
                        })}
                      </div>
                    </Block>

                    <div className="grid gap-4 md:grid-cols-2">
                      <Block title="Output">{skill.output}</Block>
                      <Block title="Predaja (handoff)">
                        {next ? (
                          <button
                            onClick={() => goTo(next.id)}
                            className="inline-flex items-center gap-1 text-gold hover:underline"
                          >
                            {next.id} {next.name} <ArrowRight size={12} />
                          </button>
                        ) : (
                          "Poslednji skill — prinos vs. underwriting."
                        )}
                      </Block>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                      <Button size="sm" onClick={() => copyPrompt(skill)}>
                        <Copy size={13} /> {copied === skill.id ? "Kopirano!" : "Kopiraj Claude prompt"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => download(`pe-${skill.slug}-SKILL.md`, skillMarkdown(skill))}
                      >
                        <Download size={13} /> SKILL.md
                      </Button>
                      <div className="ml-auto flex gap-1">
                        {st !== "wip" && st !== "done" && (
                          <Button size="sm" variant="secondary" onClick={() => setStatus(skill.id, "wip")}>
                            Započni
                          </Button>
                        )}
                        {st === "done" ? (
                          <Button size="sm" variant="ghost" onClick={() => setStatus(skill.id, "wip")}>
                            Ponovo otvori
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="gold"
                            disabled={!ok}
                            title={ok ? "" : "Prvo štikliraj sve kontrole"}
                            onClick={() => {
                              setStatus(skill.id, "done");
                              if (next) goTo(next.id);
                            }}
                          >
                            <CheckCircle2 size={13} /> Završeno → predaj
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

function Block({ title, children }: { title: React.ReactNode; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-accent">{title}</div>
      <div className="text-xs leading-relaxed text-muted-foreground">{children}</div>
    </div>
  );
}
