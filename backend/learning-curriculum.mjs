import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA_DIR } from './config.mjs';

const CURRICULUM_BANK = [
  {
    category: 'THEORIES_AND_CASE_STUDIES',
    slug: 'principal-agent-problem',
    title: 'The Principal–Agent Problem: Why Smart Organizations Make Dumb Decisions',
    hook: "Have you wondered why a mutual fund manager keeps trading recklessly near year-end, or why contractors pad timelines? It isn't always malice—it's a structural mismatch in who takes the risk and who keeps the reward.",
    simpleExplanation: 'The Principal–Agent Problem occurs whenever one person or group (the Principal) hires another (the Agent) to act on their behalf, and the Agent has different incentives plus better day-to-day information than the Principal.',
    howItWorks: 'Three ingredients create the friction: (1) Delegated authority (an investor hires a CEO; voters elect politicians; patients trust specialists); (2) Asymmetric information (the agent knows what effort they really put in, the principal mostly sees noisy outcomes); and (3) Divergent payoffs (the agent captures bonuses for short-term wins while the principal absorbs long-term blowups).',
    realWorldExample: 'Before the 2008 financial crisis, mortgage originators (agents) earned upfront commissions per loan sold, then immediately packaged and offloaded those mortgages to investors (principals). Because originators no longer held default risk, underwriting standards collapsed—and investors absorbed the crash.',
    whyRelevant: 'Whenever you read corporate governance news, public-works tender controversies, or fund-manager pitches, ask: "How is the agent paid, and what happens to them if I lose?" Aligning skin in the game solves more problems than writing thicker rulebooks.',
    visualCaption: 'Information asymmetry + split incentives create agency costs unless accountability aligns both sides.',
    visualSvg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 340'><rect width='680' height='340' rx='14' fill='#FAF8F4'/><text x='340' y='34' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#131B26'>THE PRINCIPAL–AGENT GAP</text><rect x='40' y='80' width='220' height='130' rx='12' fill='#EBF2F8' stroke='#1E4D7B' stroke-width='2'/><text x='150' y='112' text-anchor='middle' font-family='sans-serif' font-size='15' font-weight='700' fill='#1E4D7B'>PRINCIPAL (Owner / Voter)</text><text x='150' y='138' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>• Bears long-term downside</text><text x='150' y='160' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>• Limited visibility into effort</text><text x='150' y='182' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>• Wants sustainable value</text><rect x='420' y='80' width='220' height='130' rx='12' fill='#FFF1EB' stroke='#9A3412' stroke-width='2'/><text x='530' y='112' text-anchor='middle' font-family='sans-serif' font-size='15' font-weight='700' fill='#9A3412'>AGENT (Manager / Contractor)</text><text x='530' y='138' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>• Controls daily execution</text><text x='530' y='160' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>• Knows hidden risks first</text><text x='530' y='182' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>• Paid on short-term metrics</text><line x1='260' y1='145' x2='420' y2='145' stroke='#A65E18' stroke-width='3' stroke-dasharray='6 4'/><rect x='140' y='244' width='400' height='62' rx='10' fill='#131B26'/><text x='340' y='270' text-anchor='middle' font-family='monospace' font-size='12' font-weight='700' fill='#FCD34D'>FIX: ALIGN INCENTIVES ('SKIN IN THE GAME')</text><text x='340' y='290' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#E2E8F0'>Clawbacks • Long-vesting equity • Transparent independent audits</text></svg>",
    takeaways: [
      'Bad outcomes often stem from mismatched incentives rather than incompetence.',
      'Information asymmetry allows agents to take hidden risks while looking good on short-term metrics.',
      'Effective fixes pair transparency with deferred accountability—clawbacks, co-investment, and measurable milestones.'
    ],
    thoughtQuestion: 'In a public infrastructure project or a mutual fund you own, which metric currently rewards the agent without protecting the principal?'
  },
  {
    category: 'FINANCE',
    slug: 'discounted-cash-flow-valuation',
    title: 'How a DCF Valuation Actually Works (And Why One Tiny Number Changes Everything)',
    hook: 'Why can two Wall Street analysts look at the exact same company and argue it is worth either ₹800 or ₹1,600 a share? Almost always, the answer hides inside the Terminal Value of a Discounted Cash Flow model.',
    simpleExplanation: 'A Discounted Cash Flow (DCF) valuation asks a simple question: if you owned a business forever and could pocket every rupee of spare cash it generates after paying bills and reinvesting, what is that stream of future cash worth today?',
    howItWorks: 'Step 1: Project Free Cash Flow (cash from operations minus capital expenditures) for 5–10 years. Step 2: Discount each future year back to today using WACC (Weighted Average Cost of Capital)—because ₹100 five years from now is worth less than ₹100 in your pocket today. Step 3: Add a Terminal Value for all years beyond Year 10, usually assuming a modest perpetual growth rate (2%–4%).',
    realWorldExample: 'Suppose a fast-growing Indian software firm generates ₹100 crore in Free Cash Flow today. If an analyst assumes a 9% discount rate and 4% perpetual growth, Terminal Value explodes; bump the discount rate to 12% when central banks raise interest rates (like RBI hiking to 6.00%), and long-duration growth stocks drop sharply in present value.',
    whyRelevant: 'Understanding DCF stops you from treating analyst price targets as objective truth. It reveals why rising interest rates hit high-growth tech valuations harder than steady dividend payers.',
    visualCaption: 'Present value shrinks future cash flows via the discount rate (WACC); Terminal Value often dominates 60–75% of total valuation.',
    visualSvg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 340'><rect width='680' height='340' rx='14' fill='#FAF8F4'/><text x='340' y='34' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#131B26'>ANATOMY OF A DCF VALUATION</text><rect x='40' y='85' width='105' height='150' rx='8' fill='#EBF2F8' stroke='#1E4D7B' stroke-width='2'/><text x='92' y='140' text-anchor='middle' font-family='monospace' font-size='12' font-weight='700' fill='#1E4D7B'>YR 1–3</text><text x='92' y='162' text-anchor='middle' font-family='sans-serif' font-size='11' fill='#3B4654'>High visibility</text><text x='92' y='180' text-anchor='middle' font-family='sans-serif' font-size='11' fill='#3B4654'>Light discount</text><rect x='165' y='105' width='105' height='130' rx='8' fill='#EBF2F8' stroke='#1E4D7B' stroke-width='2'/><text x='217' y='152' text-anchor='middle' font-family='monospace' font-size='12' font-weight='700' fill='#1E4D7B'>YR 4–10</text><text x='217' y='174' text-anchor='middle' font-family='sans-serif' font-size='11' fill='#3B4654'>Fading growth</text><text x='217' y='192' text-anchor='middle' font-family='sans-serif' font-size='11' fill='#3B4654'>Steeper WACC</text><rect x='295' y='68' width='345' height='167' rx='10' fill='#FEF3C7' stroke='#A65E18' stroke-width='2.5'/><text x='467' y='118' text-anchor='middle' font-family='Georgia, serif' font-size='17' font-weight='700' fill='#78350F'>TERMINAL VALUE (Years 11 → ∞)</text><text x='467' y='146' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#3B4654'>Often accounts for 60%–75% of total value</text><text x='467' y='172' text-anchor='middle' font-family='monospace' font-size='12' fill='#9A3412'>TV = FCF₁₀ × (1 + g) ÷ (WACC − g)</text><text x='467' y='200' text-anchor='middle' font-family='sans-serif' font-size='11.5' fill='#3B4654'>Sensitive to 1% shifts in WACC or perpetual growth (g)</text><rect x='40' y='260' width='600' height='48' rx='8' fill='#131B26'/><text x='340' y='289' text-anchor='middle' font-family='sans-serif' font-size='12.5' fill='#F8FAFC'>Intrinsic Value = Sum of Discounted Cash Flows + Present Value of Terminal Value</text></svg>",
    takeaways: [
      'A business is worth the present value of the cash it can distribute, not accounting profits alone.',
      'Higher interest rates raise the discount rate (WACC), disproportionately compressing valuations of far-off future earnings.',
      'Always inspect a valuation model’s Terminal Value assumptions—small tweaks there sway targets more than Year 1 earnings.'
    ],
    thoughtQuestion: 'If a company grows revenue at 25% a year while burning cash, what has to be true in Year 8 for its DCF value to hold up?'
  },
  {
    category: 'THEORIES_AND_CASE_STUDIES',
    slug: 'tragedy-of-the-commons',
    title: 'The Tragedy of the Commons: Why Individual Rationality Can Ruin Shared Resources',
    hook: 'Every farmer adds one more cow to a shared village pasture because it helps their own family. A decade later, the grass disappears for everyone. Why does rational self-interest produce collective disaster?',
    simpleExplanation: 'The Tragedy of the Commons describes a situation where individuals share an open, finite resource—like groundwater, clean air, or highway space—and each person captures 100% of the benefit of using more while sharing the depletion cost with everyone else.',
    howItWorks: 'Because the private gain of extracting one extra unit exceeds your tiny fraction of the shared damage, every rational actor keeps extracting—even when everyone knows the system will collapse if nobody restrains themselves.',
    realWorldExample: 'Think of urban groundwater extraction or Maharashtra farmers drilling deeper borewells during dry spells: each extra pump rescues one farm this season, but collectively lowers the water table for an entire watershed. Elinor Ostrom won the Nobel Prize showing communities can solve commons traps without pure privatisation through clear local rules, monitoring, and graduated sanctions.',
    whyRelevant: 'From AI data centres drawing municipal water to traffic congestion and orbital space debris, the Tragedy of the Commons explains why voluntary goodwill rarely solves shared-resource stress without smart governance.',
    visualCaption: 'Asymmetric payoff: private benefit stays concentrated while depletion cost is socialized across all users.',
    visualSvg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 320'><rect width='680' height='320' rx='14' fill='#FAF8F4'/><text x='340' y='34' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#131B26'>THE TRAGEDY OF THE COMMONS</text><circle cx='340' cy='155' r='74' fill='#E6F4F2' stroke='#0F6B66' stroke-width='3'/><text x='340' y='150' text-anchor='middle' font-family='Georgia, serif' font-size='15' font-weight='700' fill='#0F6B66'>SHARED</text><text x='340' y='170' text-anchor='middle' font-family='Georgia, serif' font-size='15' font-weight='700' fill='#0F6B66'>RESOURCE</text><rect x='40' y='92' width='175' height='58' rx='8' fill='#FFFFFF' stroke='#1E4D7B' stroke-width='2'/><text x='127' y='117' text-anchor='middle' font-family='sans-serif' font-size='12.5' font-weight='700' fill='#1E4D7B'>User A extracts +1 unit</text><text x='127' y='136' text-anchor='middle' font-family='monospace' font-size='11' fill='#166534'>+100% private gain</text><rect x='465' y='92' width='175' height='58' rx='8' fill='#FFFFFF' stroke='#1E4D7B' stroke-width='2'/><text x='552' y='117' text-anchor='middle' font-family='sans-serif' font-size='12.5' font-weight='700' fill='#1E4D7B'>User B extracts +1 unit</text><text x='552' y='136' text-anchor='middle' font-family='monospace' font-size='11' fill='#166534'>+100% private gain</text><rect x='135' y='252' width='410' height='48' rx='8' fill='#9A3412'/><text x='340' y='281' text-anchor='middle' font-family='sans-serif' font-size='12.5' font-weight='600' fill='#FFFFFF'>Cost of depletion is split among all users → Overuse &amp; Collapse</text></svg>",
    takeaways: [
      'Open-access resources incentivize overuse because gains are private while depletion is shared.',
      'Appealing purely to individual morality fails when non-cooperators profit at cooperators’ expense.',
      'Solutions require pricing externalities, clear quotas, or Elinor Ostrom-style local self-governance.'
    ],
    thoughtQuestion: 'Where in your daily city life do you see a Tragedy of the Commons playing out—and would pricing, quotas, or community norms fix it best?'
  }
];

export async function getNextLearningTopic(dateStr) {
  const historyPath = path.join(DATA_DIR, 'learning-history.json');
  const history = JSON.parse(await fs.readFile(historyPath, 'utf8'));
  const targetCategory = history.nextCategory || (history.lastCategory === 'FINANCE' ? 'THEORIES_AND_CASE_STUDIES' : 'FINANCE');
  const coveredSlugs = new Set((history.coveredTopics || []).map((t) => t.slug));

  const candidate = CURRICULUM_BANK.find(
    (item) => item.category === targetCategory && !coveredSlugs.has(item.slug)
  );

  if (!candidate) {
    throw new Error(`No uncovered learning topic left in ${targetCategory}; add new curriculum entries or configure GEMINI_API_KEY.`);
  }

  const dayNumber = (history.coveredTopics?.length || 0) + 1;
  return {
    dayNumber,
    category: targetCategory,
    categoryLabel: `DAY ${dayNumber} • ${targetCategory === 'FINANCE' ? 'FINANCE' : 'THEORIES & CASE STUDIES'} • 6 MIN READ`,
    slug: candidate.slug,
    title: candidate.title,
    hook: candidate.hook,
    simpleExplanation: candidate.simpleExplanation,
    howItWorks: candidate.howItWorks,
    realWorldExample: candidate.realWorldExample,
    whyRelevant: candidate.whyRelevant,
    visualCaption: candidate.visualCaption,
    visualSvg: candidate.visualSvg,
    takeaways: candidate.takeaways,
    thoughtQuestion: candidate.thoughtQuestion,
    date: dateStr
  };
}

export async function recordLearningTopic(topic) {
  const historyPath = path.join(DATA_DIR, 'learning-history.json');
  const history = JSON.parse(await fs.readFile(historyPath, 'utf8'));

  if ((history.coveredTopics || []).some((t) => t.date === topic.date)) {
    return history;
  }

  history.coveredTopics = history.coveredTopics || [];
  history.coveredTopics.push({
    date: topic.date,
    dayNumber: topic.dayNumber,
    category: topic.category,
    slug: topic.slug,
    title: topic.title
  });
  history.lastCategory = topic.category;
  history.nextCategory = topic.category === 'FINANCE' ? 'THEORIES_AND_CASE_STUDIES' : 'FINANCE';

  await fs.writeFile(historyPath, JSON.stringify(history, null, 2), 'utf8');
  return history;
}
