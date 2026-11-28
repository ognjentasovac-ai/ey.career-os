/* ------------------------------------------------------------------------
 * PE Deal Playbook — 30 skills across the 8 stages of the deal cycle.
 *
 * Design rule (the whole point): every skill is a separate agent with ONE
 * explicit job, its own controls, and a hand-off to the next skill, so the
 * work can be CHECKED rather than trusted. Each skill renders into a
 * ready-to-run Claude prompt and a SKILL.md file.
 * ---------------------------------------------------------------------- */

export interface PlaybookSkill {
  id: string; // e.g. "1.2"
  slug: string; // kebab-case, used for SKILL.md folder names
  name: string;
  job: string; // the one explicit job
  inputs: string[];
  steps: string[];
  controls: string[]; // checks that must pass before hand-off
  output: string;
  handoff: string | null; // id of the next skill
}

export interface PlaybookStage {
  n: number;
  key: string;
  name: string;
  sr: string; // Serbian subtitle
  question: string; // the question this stage answers
  gate: string; // go / no-go gate at the end of the stage
  skills: PlaybookSkill[];
}

export const PLAYBOOK: PlaybookStage[] = [
  /* 1 ---------------------------------------------------------------- */
  {
    n: 1,
    key: "screen",
    name: "Target Screen",
    sr: "Pronalaženje i filtriranje meta",
    question: "Is this worth a first call?",
    gate: "Fits mandate on size, sector, geography and control — or killed in < 1 hour.",
    skills: [
      {
        id: "1.1",
        slug: "investment-thesis",
        name: "Investment Thesis Builder",
        job: "Write the sector thesis the fund is hunting against, before looking at any single company.",
        inputs: ["Fund mandate (ticket size, geography, control/minority)", "Sector or theme", "Macro / regulatory context"],
        steps: [
          "State the theme in one sentence: why now, why this region.",
          "List 3–5 value drivers that would make a company in this space worth owning.",
          "Define hard screening criteria (revenue, EBITDA, margin, growth, ownership).",
          "List the 3 things that would kill the thesis.",
        ],
        controls: [
          "Every criterion is measurable (a number or a yes/no).",
          "Kill-criteria are explicit — not just upside.",
          "Thesis fits the fund's ticket size and hold period.",
        ],
        output: "1-page thesis + numeric screening criteria table.",
        handoff: "1.2",
      },
      {
        id: "1.2",
        slug: "target-screen",
        name: "Target Screener",
        job: "Turn the thesis criteria into a ranked long-list of real companies.",
        inputs: ["Screening criteria from 1.1", "Company registers (APR, Bisnode/CUBE, Orbis, PitchBook)", "Industry association lists"],
        steps: [
          "Pull every company matching hard filters (size, sector, geography).",
          "Record revenue, EBITDA, growth, ownership and founder age where known.",
          "Score each company 1–5 on each value driver from the thesis.",
          "Rank and cut to a top 10–15 short-list.",
        ],
        controls: [
          "Every number has a source and a year.",
          "Excluded companies have a stated reason.",
          "No company passes with a missing hard-filter value.",
        ],
        output: "Ranked long-list (table) with source column and short-list flag.",
        handoff: "1.3",
      },
      {
        id: "1.3",
        slug: "fit-scorecard",
        name: "Mandate Fit Scorecard",
        job: "Give a pass / fail / maybe on a single inbound teaser or target against the mandate.",
        inputs: ["Teaser or company profile", "Fund mandate", "Thesis from 1.1"],
        steps: [
          "Extract size, growth, margin, sector, geography, ownership, process type.",
          "Check each against the mandate as pass/fail.",
          "Note the single biggest reason to look and the single biggest reason to pass.",
          "Recommend: take the call / pass / park.",
        ],
        controls: [
          "Recommendation is consistent with the pass/fail table.",
          "Process type (auction vs. proprietary) and timetable are noted.",
        ],
        output: "One-page screening memo with recommendation.",
        handoff: "1.4",
      },
      {
        id: "1.4",
        slug: "first-call-prep",
        name: "First-Call Prep",
        job: "Prepare the 10 questions that decide whether to request the CIM / sign the NDA.",
        inputs: ["Screening memo from 1.3", "Public info on the company and owners"],
        steps: [
          "Identify the 3 biggest unknowns from the screening memo.",
          "Write 10 questions ranked by how much they move the decision.",
          "Prepare the fund pitch (why us, what we bring) in 5 bullets.",
          "Define what answer would make us drop it.",
        ],
        controls: [
          "Every question maps to an unknown or a kill-criterion.",
          "No question can be answered from public information already gathered.",
        ],
        output: "Call sheet: questions, fund pitch, drop-triggers.",
        handoff: "2.1",
      },
    ],
  },

  /* 2 ---------------------------------------------------------------- */
  {
    n: 2,
    key: "cim",
    name: "CIM Teardown",
    sr: "Rasklapanje informacionog memoranduma",
    question: "What is the seller claiming — and what is actually proven?",
    gate: "Claims logged, red flags listed, IRL sent. Decide: submit IOI or drop.",
    skills: [
      {
        id: "2.1",
        slug: "cim-extractor",
        name: "CIM Extractor",
        job: "Pull every number and fact from the CIM into a structured databook. No opinions.",
        inputs: ["CIM / information memorandum (PDF)", "Any attached financials"],
        steps: [
          "Extract historical P&L, BS, CF and KPIs into tables with page references.",
          "Extract management case projections separately, flagged as seller case.",
          "Record business model, segments, customers, suppliers, headcount, sites.",
          "List all adjustments the seller made to EBITDA.",
        ],
        controls: [
          "Every figure carries a CIM page reference.",
          "Totals re-add (segments sum to group, P&L lines sum to EBITDA).",
          "Reported vs. adjusted vs. projected are never mixed in one column.",
        ],
        output: "Databook (tables) with page references and tie-out checks.",
        handoff: "2.2",
      },
      {
        id: "2.2",
        slug: "claims-evidence-log",
        name: "Claims vs. Evidence Log",
        job: "List every qualitative claim the seller makes and rate the evidence behind it.",
        inputs: ["CIM", "Databook from 2.1"],
        steps: [
          "List each claim (\"market leader\", \"recurring revenue\", \"sticky customers\").",
          "For each, note the evidence offered in the CIM.",
          "Rate evidence: proven / partially supported / assertion only.",
          "Write the data request that would prove or disprove it.",
        ],
        controls: [
          "No claim is rated 'proven' without a number behind it.",
          "Every 'assertion only' claim generates an IRL item.",
        ],
        output: "Claims log table: claim · evidence · rating · data needed.",
        handoff: "2.3",
      },
      {
        id: "2.3",
        slug: "red-flag-scan",
        name: "Red-Flag Scan",
        job: "Find what could break the deal: quality of earnings, concentration, legal, key-person.",
        inputs: ["Databook from 2.1", "Claims log from 2.2"],
        steps: [
          "Check revenue concentration (top 1 / top 10 customers, single supplier).",
          "Check EBITDA quality: size of adjustments vs. reported EBITDA, one-offs that recur.",
          "Check cash conversion (EBITDA → operating cash flow) and working-capital swings.",
          "Check related-party transactions, litigation, key-person and founder dependence.",
          "Rate each flag: deal-breaker / price it / note it.",
        ],
        controls: [
          "Each flag quotes the number or page that triggered it.",
          "Adjustments > 10% of reported EBITDA are always flagged.",
        ],
        output: "Red-flag register with severity rating.",
        handoff: "2.4",
      },
      {
        id: "2.4",
        slug: "information-request-list",
        name: "Information Request List (IRL)",
        job: "Turn every gap and flag into a precise, prioritised data request to the seller.",
        inputs: ["Claims log from 2.2", "Red-flag register from 2.3"],
        steps: [
          "Convert each gap into a specific document/data request.",
          "Group by workstream: financial, commercial, legal, tax, HR, IT, ESG.",
          "Prioritise P1 (needed for bid) / P2 (needed for SPA) / P3 (nice to have).",
        ],
        controls: [
          "Every request is specific (period, granularity, format).",
          "Every red flag has at least one request attached.",
        ],
        output: "IRL spreadsheet by workstream and priority.",
        handoff: "3.1",
      },
    ],
  },

  /* 3 ---------------------------------------------------------------- */
  {
    n: 3,
    key: "fdd",
    name: "Financial Diligence",
    sr: "Finansijski due diligence (QoE)",
    question: "What is the real, repeatable EBITDA — and what is the real cash?",
    gate: "Normalised EBITDA, NWC peg and net-debt bridge agreed. These feed the price.",
    skills: [
      {
        id: "3.1",
        slug: "qoe-ebitda-normalisation",
        name: "Quality of Earnings (EBITDA Normalisation)",
        job: "Bridge reported EBITDA to normalised, run-rate EBITDA — adjustment by adjustment.",
        inputs: ["Monthly TB / management accounts (3 yrs + LTM)", "Seller adjustments from 2.1", "Audited accounts"],
        steps: [
          "Tie management accounts to audited financials.",
          "Review each seller adjustment: accept / reject / modify, with reason.",
          "Add buyer adjustments (owner costs, below-market rent, capitalised costs, IFRS 16).",
          "Build the bridge: Reported → Seller-adjusted → Diligence-adjusted EBITDA.",
        ],
        controls: [
          "Management accounts reconcile to audit within materiality.",
          "Every adjustment has evidence (invoice, contract, payroll).",
          "Recurring 'one-offs' (appear 2+ years) are rejected.",
        ],
        output: "EBITDA bridge with adjustment schedule and evidence column.",
        handoff: "3.2",
      },
      {
        id: "3.2",
        slug: "nwc-peg",
        name: "Net Working Capital Peg",
        job: "Set the normal level of working capital the business must be delivered with.",
        inputs: ["Monthly balance sheets (24 months)", "Revenue seasonality"],
        steps: [
          "Define NWC (receivables + inventory − payables, excluding cash/debt-like).",
          "Compute monthly NWC and DSO / DIO / DPO.",
          "Remove one-off distortions (stretched payables, pre-sale collections).",
          "Propose the peg (LTM average, seasonally adjusted).",
        ],
        controls: [
          "Debt-like items are not inside NWC.",
          "Peg reflects seasonality, not the closing month.",
          "Window-dressing in the last 3 months is checked.",
        ],
        output: "NWC schedule, days analysis, proposed peg.",
        handoff: "3.3",
      },
      {
        id: "3.3",
        slug: "net-debt-bridge",
        name: "Net Debt & Debt-Like Items",
        job: "Build the enterprise-to-equity value bridge: everything that reduces what the seller gets.",
        inputs: ["Balance sheet at reference date", "Loan agreements, leases, tax filings"],
        steps: [
          "List financial debt and cash (separate trapped / restricted cash).",
          "Identify debt-like items: unpaid taxes, deferred capex, provisions, earn-outs, leases, overdue payables.",
          "Quantify each with source.",
          "Build EV → equity bridge.",
        ],
        controls: [
          "Trapped cash is not counted as free cash.",
          "Each debt-like item is quantified, not just listed.",
        ],
        output: "Net-debt schedule and EV-to-equity bridge.",
        handoff: "3.4",
      },
      {
        id: "3.4",
        slug: "cash-conversion",
        name: "Cash Conversion & Capex",
        job: "Prove how much of EBITDA turns into free cash, and split capex into maintenance vs. growth.",
        inputs: ["Normalised EBITDA from 3.1", "Cash-flow statements", "Fixed-asset register"],
        steps: [
          "Compute EBITDA → operating cash flow → FCF for each year.",
          "Split capex into maintenance and growth with management and asset-age evidence.",
          "Compare maintenance capex with depreciation.",
          "State the cash conversion % to use in the model.",
        ],
        controls: [
          "Cash conversion reconciles to bank statements.",
          "Maintenance capex is not below depreciation without justification.",
        ],
        output: "Cash conversion table + capex split for the model.",
        handoff: "4.1",
      },
    ],
  },

  /* 4 ---------------------------------------------------------------- */
  {
    n: 4,
    key: "cdd",
    name: "Commercial Diligence",
    sr: "Komercijalni due diligence",
    question: "Will the revenue in the plan actually show up?",
    gate: "Market, position and customers support (or cut) the management case growth.",
    skills: [
      {
        id: "4.1",
        slug: "market-sizing",
        name: "Market Sizing & Growth",
        job: "Size the addressable market bottom-up and check the seller's growth assumption against it.",
        inputs: ["CIM market section", "Industry reports, statistics office data", "Customer counts / pricing"],
        steps: [
          "Build TAM / SAM bottom-up (units × price), not top-down only.",
          "Triangulate with top-down sources.",
          "Project market growth with explicit drivers.",
          "Compare implied market share in the plan with today's share.",
        ],
        controls: [
          "Bottom-up and top-down are within a stated tolerance or the gap is explained.",
          "Plan does not require implausible share gain without a reason.",
        ],
        output: "Market model + verdict on plan growth.",
        handoff: "4.2",
      },
      {
        id: "4.2",
        slug: "competitive-position",
        name: "Competitive Position",
        job: "Map competitors and decide if the target has a defensible right to win.",
        inputs: ["Competitor list", "Pricing, product, channel data", "Financials of competitors (registers)"],
        steps: [
          "Map competitors by segment, size, margin and growth.",
          "Benchmark the target's margins against peers.",
          "Identify the moat (cost, switching costs, brand, licence, network) — or its absence.",
          "List threats: new entrants, substitutes, price pressure.",
        ],
        controls: [
          "Moat is backed by evidence (retention, price premium, margin gap).",
          "Peer financials are sourced and same-year.",
        ],
        output: "Competitive map + right-to-win assessment.",
        handoff: "4.3",
      },
      {
        id: "4.3",
        slug: "customer-analytics",
        name: "Customer & Revenue Analytics",
        job: "Decompose revenue into customers, cohorts, price and volume to test quality of revenue.",
        inputs: ["Customer-level revenue data (3 yrs)", "Contracts / pricing lists"],
        steps: [
          "Compute concentration (top 1 / 5 / 10, HHI).",
          "Build cohort retention / net revenue retention.",
          "Split growth into price, volume, new customers, churn.",
          "Identify contracts with change-of-control clauses.",
        ],
        controls: [
          "Customer data sums to reported revenue.",
          "Churn definition is stated and applied consistently.",
        ],
        output: "Revenue quality pack: concentration, cohorts, price/volume bridge.",
        handoff: "4.4",
      },
      {
        id: "4.4",
        slug: "expert-call-prep",
        name: "Expert & Reference Calls",
        job: "Design and synthesise customer/expert calls that test the remaining open commercial questions.",
        inputs: ["Open questions from 4.1–4.3", "Expert network / customer list"],
        steps: [
          "Write a 20-minute call guide per stakeholder type (customer, ex-employee, competitor).",
          "Run calls; capture verbatim evidence.",
          "Score each open question: confirmed / mixed / contradicted.",
        ],
        controls: [
          "Minimum number of calls per question is met (e.g. 3).",
          "Conclusions quote calls, not impressions.",
        ],
        output: "Call guides + synthesis grid of findings.",
        handoff: "5.1",
      },
    ],
  },

  /* 5 ---------------------------------------------------------------- */
  {
    n: 5,
    key: "model",
    name: "Modelling & Valuation",
    sr: "Modeliranje i vrednovanje (LBO)",
    question: "What can we pay and still make our return?",
    gate: "Base / downside / upside returns at the proposed price clear the fund hurdle.",
    skills: [
      {
        id: "5.1",
        slug: "operating-model",
        name: "Operating Model (Buyer Case)",
        job: "Build the 3-statement operating model on the buyer case, not the seller case.",
        inputs: ["Normalised EBITDA (3.1)", "NWC (3.2)", "Capex & cash conversion (3.4)", "Commercial verdicts (4.x)"],
        steps: [
          "Build revenue from drivers (volume × price, customers × ARPU).",
          "Build costs as fixed / variable with explicit assumptions.",
          "Link NWC days, capex and tax to produce FCF.",
          "Create management case vs. buyer case vs. downside case toggles.",
        ],
        controls: [
          "Balance sheet balances every period.",
          "Cash in CF equals cash on BS.",
          "Historical years tie to diligence numbers.",
        ],
        output: "Integrated 3-statement model with scenario switch.",
        handoff: "5.2",
      },
      {
        id: "5.2",
        slug: "lbo-model",
        name: "LBO Model",
        job: "Layer the acquisition structure on the operating model and compute returns.",
        inputs: ["Operating model from 5.1", "Entry price / multiple", "Debt terms", "Net debt bridge (3.3)"],
        steps: [
          "Sources & uses (price, fees, refinanced debt, equity).",
          "Debt schedule: tranches, interest, amortisation, cash sweep.",
          "Exit: multiple, net debt at exit, equity value.",
          "Returns: IRR and MOIC to the fund.",
        ],
        controls: [
          "Sources = uses.",
          "No circular references without a switch.",
          "Covenants (leverage, interest cover) tested every year.",
        ],
        output: "LBO with S&U, debt schedule, returns.",
        handoff: "5.3",
      },
      {
        id: "5.3",
        slug: "comps-precedents",
        name: "Comps & Precedent Transactions",
        job: "Anchor entry and exit multiples in market evidence.",
        inputs: ["Peer list (4.2)", "Transaction databases / press releases"],
        steps: [
          "Build trading comps (EV/EBITDA, EV/Sales, growth, margin).",
          "Build precedent transactions in the sector/region.",
          "Adjust for size, growth and country risk (CEE discount).",
          "Propose entry and exit multiple ranges.",
        ],
        controls: [
          "Multiples use the same EBITDA definition (pre/post IFRS 16).",
          "Exit multiple is not above entry without justification.",
        ],
        output: "Comps & precedents tables + multiple ranges.",
        handoff: "5.4",
      },
      {
        id: "5.4",
        slug: "returns-sensitivity",
        name: "Returns Sensitivity",
        job: "Stress returns across price, leverage, growth, margin and exit to find the walk-away price.",
        inputs: ["LBO from 5.2", "Multiple ranges from 5.3"],
        steps: [
          "Build IRR/MOIC grids: entry × exit multiple, growth × margin, leverage × rate.",
          "Compute value-creation attribution (EBITDA growth, multiple, deleveraging).",
          "Identify the maximum price that clears the hurdle in the base case.",
        ],
        controls: [
          "Base case in the grid equals the LBO output.",
          "Most of the return does not come from multiple expansion.",
        ],
        output: "Sensitivity tables + walk-away price.",
        handoff: "6.1",
      },
    ],
  },

  /* 6 ---------------------------------------------------------------- */
  {
    n: 6,
    key: "risk",
    name: "Risk Pricing & Structuring",
    sr: "Vrednovanje rizika i struktura posla",
    question: "How is each diligence risk priced, protected or accepted?",
    gate: "Every material risk has a mechanism: price, SPA protection, structure or walk.",
    skills: [
      {
        id: "6.1",
        slug: "risk-register-pricing",
        name: "Risk Register & Pricing",
        job: "Turn every diligence finding into a quantified risk with a chosen mitigation.",
        inputs: ["Red flags (2.3)", "QoE, NWC, net debt (3.x)", "Commercial findings (4.x)"],
        steps: [
          "Consolidate findings into one register.",
          "Quantify each: EBITDA impact, cash impact, probability.",
          "Choose mechanism: price reduction, escrow, indemnity, W&I, earn-out, CP, or accept.",
          "Run the downside case with the top risks crystallised.",
        ],
        controls: [
          "Every risk has an owner and a mechanism.",
          "Price chips are traceable to a quantified finding.",
        ],
        output: "Priced risk register + downside returns.",
        handoff: "6.2",
      },
      {
        id: "6.2",
        slug: "spa-term-points",
        name: "SPA & Term-Sheet Points",
        job: "Translate the risk register into the legal and commercial terms of the offer.",
        inputs: ["Risk register from 6.1", "NWC peg (3.2)", "Net debt (3.3)"],
        steps: [
          "Choose locked box vs. completion accounts.",
          "Draft key terms: price mechanism, peg, leakage, warranties, indemnities, escrow, MAC.",
          "Define management rollover / incentive plan.",
        ],
        controls: [
          "Every specific indemnity maps to a register item.",
          "Price mechanism is consistent with the net-debt and NWC definitions.",
        ],
        output: "Term-sheet / SPA issues list.",
        handoff: "6.3",
      },
      {
        id: "6.3",
        slug: "financing-structure",
        name: "Financing Structure",
        job: "Size and source the debt package the business can actually service.",
        inputs: ["LBO (5.2)", "Downside case (6.1)", "Bank / private-credit indications"],
        steps: [
          "Size debt on leverage and interest cover in the downside case.",
          "Compare bank, private credit and vendor loan options.",
          "Set covenant headroom targets.",
        ],
        controls: [
          "Downside case keeps ≥ 20% covenant headroom.",
          "Debt is repayable from FCF, not only from exit.",
        ],
        output: "Financing proposal + covenant headroom table.",
        handoff: "7.1",
      },
    ],
  },

  /* 7 ---------------------------------------------------------------- */
  {
    n: 7,
    key: "ic",
    name: "IC Memo",
    sr: "Memo za investicioni komitet",
    question: "Can the committee approve this on the evidence?",
    gate: "IC approval (final bid) or rejection — with conditions recorded.",
    skills: [
      {
        id: "7.1",
        slug: "ic-storyline",
        name: "IC Storyline",
        job: "Write the investment case as 3–5 theses, each with the evidence and the risk.",
        inputs: ["Outputs of stages 1–6"],
        steps: [
          "Write the one-sentence recommendation (price, structure, return).",
          "State 3–5 investment theses.",
          "For each thesis: supporting evidence (with source) and what would break it.",
          "Summarise the value creation plan and exit route.",
        ],
        controls: [
          "Every thesis cites a diligence output, not the CIM.",
          "Key risks appear on page 1, not only in an appendix.",
        ],
        output: "Storyline / executive summary.",
        handoff: "7.2",
      },
      {
        id: "7.2",
        slug: "ic-memo-drafter",
        name: "IC Memo Drafter",
        job: "Assemble the full IC memo in the fund's format from the verified outputs.",
        inputs: ["Storyline (7.1)", "Model outputs (5.x)", "Risk register (6.1)", "Terms (6.2)"],
        steps: [
          "Sections: recommendation, company, market, financials, QoE, valuation, returns, risks, structure, VCP, exit.",
          "Insert tables: EBITDA bridge, returns grid, S&U, risk register.",
          "Write the asks to IC (approval, budget, conditions).",
        ],
        controls: [
          "Every number in the memo ties to the model.",
          "Base case in memo = base case in model.",
        ],
        output: "IC memo draft.",
        handoff: "7.3",
      },
      {
        id: "7.3",
        slug: "ic-red-team",
        name: "Red-Team Reviewer",
        job: "Attack the memo as the most sceptical IC member would — before IC does.",
        inputs: ["IC memo (7.2)", "Model (5.x)"],
        steps: [
          "List the 10 hardest questions IC will ask.",
          "Check every number against the model; list mismatches.",
          "Identify where the memo relies on management case or assertions.",
          "Rate: ready / fix then submit / not ready.",
        ],
        controls: [
          "Reviewer did not write the memo (separate agent / person).",
          "All mismatches are resolved before submission.",
        ],
        output: "Red-team report + Q&A prep.",
        handoff: "8.1",
      },
    ],
  },

  /* 8 ---------------------------------------------------------------- */
  {
    n: 8,
    key: "exit",
    name: "Value Creation & Exit",
    sr: "Stvaranje vrednosti i izlaz",
    question: "Are we delivering the plan we underwrote — and who buys it from us?",
    gate: "Exit at or above underwritten MOIC.",
    skills: [
      {
        id: "8.1",
        slug: "hundred-day-plan",
        name: "100-Day Plan",
        job: "Turn the IC theses into owned, dated actions for the first 100 days after closing.",
        inputs: ["IC memo (7.2)", "Diligence findings", "Management team"],
        steps: [
          "List quick wins, governance set-up, reporting, key hires.",
          "Assign owner and deadline for each.",
          "Define the monthly reporting pack.",
        ],
        controls: [
          "Every IC thesis has at least one action.",
          "Every action has one owner and a date.",
        ],
        output: "100-day plan tracker.",
        handoff: "8.2",
      },
      {
        id: "8.2",
        slug: "value-creation-bridge",
        name: "Value Creation Plan & EBITDA Bridge",
        job: "Quantify each value lever and bridge entry EBITDA to exit EBITDA.",
        inputs: ["Buyer case (5.1)", "100-day plan (8.1)"],
        steps: [
          "Quantify levers: pricing, mix, procurement, footprint, M&A add-ons, digital.",
          "Build the EBITDA bridge entry → exit with timing.",
          "Set KPIs for each lever.",
        ],
        controls: [
          "Bridge reconciles to the underwriting case.",
          "Levers are not double-counted.",
        ],
        output: "VCP + EBITDA bridge + KPI tree.",
        handoff: "8.3",
      },
      {
        id: "8.3",
        slug: "portfolio-monitoring",
        name: "Portfolio Monitoring",
        job: "Each month, compare actuals to plan and flag variances and covenant risk.",
        inputs: ["Monthly management accounts", "Budget and VCP KPIs", "Covenants"],
        steps: [
          "Compute variance to budget and to underwriting case.",
          "Explain each material variance (price, volume, cost, timing).",
          "Test covenants and forecast headroom.",
          "Flag actions for the board.",
        ],
        controls: [
          "Actuals tie to the reporting pack.",
          "Variances above threshold have a written driver.",
        ],
        output: "Monthly portfolio dashboard + board flags.",
        handoff: "8.4",
      },
      {
        id: "8.4",
        slug: "exit-readiness",
        name: "Exit Readiness",
        job: "Prepare the company and the equity story so the exit realises the value created.",
        inputs: ["Track record vs. plan (8.3)", "Buyer universe", "Market multiples"],
        steps: [
          "Build the buyer universe (strategic, sponsor, IPO).",
          "Prepare vendor due diligence and clean up known issues.",
          "Write the exit equity story with proven KPIs.",
          "Compute exit returns vs. underwriting.",
        ],
        controls: [
          "Equity story is backed by delivered numbers, not plan.",
          "Issues from the original diligence are closed or disclosed.",
        ],
        output: "Exit readiness pack + returns vs. underwriting.",
        handoff: null,
      },
    ],
  },
];

export const ALL_SKILLS: PlaybookSkill[] = PLAYBOOK.flatMap((s) => s.skills);

export function findSkill(id: string): PlaybookSkill | undefined {
  return ALL_SKILLS.find((s) => s.id === id);
}

export function stageOf(id: string): PlaybookStage | undefined {
  return PLAYBOOK.find((st) => st.skills.some((s) => s.id === id));
}

/* Rendering ----------------------------------------------------------- */

const list = (xs: string[], numbered = false) =>
  xs.map((x, i) => (numbered ? `${i + 1}. ${x}` : `- ${x}`)).join("\n");

/** A ready-to-paste Claude prompt for one skill, optionally bound to a deal. */
export function skillPrompt(skill: PlaybookSkill, deal?: string): string {
  const stage = stageOf(skill.id)!;
  const next = skill.handoff ? findSkill(skill.handoff) : undefined;
  const target = deal?.trim() ? deal.trim() : "[TARGET COMPANY]";
  return `You are the "${skill.name}" agent (skill ${skill.id}) in a private equity deal team.
Stage ${stage.n} — ${stage.name}: ${stage.question}
Deal: ${target}

YOUR ONE JOB
${skill.job}
Do this job only. Do not do the work of other stages.

INPUTS (I will attach / paste these)
${list(skill.inputs)}

METHOD
${list(skill.steps, true)}

CONTROLS — check each one and report PASS / FAIL with the reason before you finish
${list(skill.controls)}

OUTPUT
${skill.output}
Cite a source (document + page / sheet + cell) for every number. If an input is missing, say what is missing instead of assuming it.

HANDOFF
${next ? `End with a short "Handoff to ${next.id} ${next.name}" section listing exactly what that agent needs from you.` : "This is the final skill. End with returns achieved vs. underwritten and lessons for the next deal."}`;
}

/** SKILL.md content (Claude Code / Claude skills format). */
export function skillMarkdown(skill: PlaybookSkill): string {
  const stage = stageOf(skill.id)!;
  const next = skill.handoff ? findSkill(skill.handoff) : undefined;
  return `---
name: pe-${skill.slug}
description: ${skill.job} Stage ${stage.n} (${stage.name}) of the PE deal playbook. Use when the user asks for ${skill.name.toLowerCase()}.
---

# ${skill.id} ${skill.name}

**Stage ${stage.n} — ${stage.name}.** ${stage.question}

## One job
${skill.job}

## Inputs
${list(skill.inputs)}

## Method
${list(skill.steps, true)}

## Controls (must PASS before handoff)
${list(skill.controls.map((c) => `[ ] ${c}`))}

## Output
${skill.output}

## Handoff
${next ? `→ ${next.id} ${next.name} (pe-${next.slug})` : "Final skill — report returns vs. underwriting."}
`;
}

/** Whole playbook as one markdown document. */
export function playbookMarkdown(): string {
  const parts = [
    "# PE Deal Playbook",
    "",
    "Eight stages, from target screen to exit. 30 skills. Each skill has one explicit job, its own controls, and a handoff to the next — so the work can be checked rather than trusted.",
    "",
  ];
  for (const st of PLAYBOOK) {
    parts.push(`## Stage ${st.n} — ${st.name}`, "", `*${st.question}*`, "", `**Gate:** ${st.gate}`, "");
    for (const s of st.skills)
      parts.push(
        skillMarkdown(s)
          .replace(/^---[\s\S]*?---\n\n/, "")
          .replace(/^## /gm, "#### ")
          .replace(/^# /, "### "),
        ""
      );
  }
  return parts.join("\n");
}
