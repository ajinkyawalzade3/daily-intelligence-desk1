import fs from 'node:fs/promises';
import path from 'node:path';
import { DATA_DIR } from './config.mjs';
import { generateLearningModuleWithAi, isAiConfigured } from './ai-enricher.mjs';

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
  },
  {
    category: 'FINANCE',
    slug: 'berkshire-insurance-float',
    title: "Berkshire Hathaway's Secret Engine: How Insurance 'Float' Funds Compounding",
    hook: "Most investors know Warren Buffett buys great businesses—but far fewer realize Berkshire Hathaway borrows tens of billions of dollars at effectively zero or negative interest rate to buy them. How?",
    simpleExplanation: "In insurance, customers pay premiums upfront today while claims are paid out months or years later. That temporary pool of other people's money sitting on the insurer's balance sheet is called 'float'—and if underwriting breaks even, the cost of capital is 0%.",
    howItWorks: "Step 1: Collect premiums from policyholders. Step 2: Invest that pool of float in Treasury bills, equities, and whole businesses while keeping reserves liquid for claims. Step 3: Price policies conservatively so claims + expenses <= premiums collected (an underwriting profit). When underwriting is profitable, Berkshire is literally paid to hold investable cash.",
    realWorldExample: "Whereas a traditional bank pays depositors interest and faces sudden withdrawal runs, a disciplined property-casualty or reinsurance business holds sticky long-tail float (often for decades on asbestos or catastrophe reserves) that can be compounded steadily without margin calls.",
    whyRelevant: "Evaluating insurers or financial conglomerates requires checking their 'Combined Ratio' (claims + expenses divided by premiums). Below 100% means free float; above 100% means the float costs money.",
    visualCaption: "Underwriting discipline turns temporary policyholder reserves into low-cost permanent capital.",
    visualSvg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 320'><rect width='680' height='320' rx='14' fill='#FAF8F4'/><text x='340' y='34' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#131B26'>THE INSURANCE FLOAT FLYWHEEL</text><rect x='40' y='85' width='175' height='95' rx='10' fill='#EBF2F8' stroke='#1E4D7B' stroke-width='2'/><text x='127' y='118' text-anchor='middle' font-family='sans-serif' font-size='13.5' font-weight='700' fill='#1E4D7B'>1. Premiums Paid Upfront</text><text x='127' y='142' text-anchor='middle' font-family='sans-serif' font-size='11.5' fill='#3B4654'>Cash enters today</text><rect x='252' y='85' width='175' height='95' rx='10' fill='#FEF3C7' stroke='#A65E18' stroke-width='2'/><text x='340' y='118' text-anchor='middle' font-family='sans-serif' font-size='13.5' font-weight='700' fill='#78350F'>2. Float Invested</text><text x='340' y='142' text-anchor='middle' font-family='sans-serif' font-size='11.5' fill='#3B4654'>Compounds in bonds &amp; stocks</text><rect x='465' y='85' width='175' height='95' rx='10' fill='#ECFDF5' stroke='#166534' stroke-width='2'/><text x='552' y='118' text-anchor='middle' font-family='sans-serif' font-size='13.5' font-weight='700' fill='#166534'>3. Claims Paid Later</text><text x='552' y='142' text-anchor='middle' font-family='sans-serif' font-size='11.5' fill='#3B4654'>Combined Ratio &lt; 100%</text><rect x='110' y='225' width='460' height='55' rx='10' fill='#131B26'/><text x='340' y='258' text-anchor='middle' font-family='sans-serif' font-size='13' fill='#FCD34D'>Result: Long-term investable capital at 0% or negative cost</text></svg>",
    takeaways: [
      'Insurance float is investable cash held between collecting premiums and paying future claims.',
      'A Combined Ratio below 100% means the insurer earns underwriting profit, making its float free leverage.',
      'Chasing market share with underpriced policies destroys float economics—discipline matters more than size.'
    ],
    thoughtQuestion: 'Why is float from conservative property-casualty insurance safer than short-term bank borrowing during a market crash?'
  },
  {
    category: 'THEORIES_AND_CASE_STUDIES',
    slug: 'lindy-effect',
    title: 'The Lindy Effect: Why Old Ideas Often Outlive Brand-New Disruptors',
    hook: 'If a Broadway play has run for 100 days, expect it to run another 100. If a book has been read for 2,000 years, expect it to survive another 2,000. Why does age sometimes predict MORE remaining life rather than decay?',
    simpleExplanation: 'Unlike biological things (which age and die), non-perishable things—ideas, institutions, technologies, books, and cultural habits—tend to gain expected remaining lifespan the longer they have already survived.',
    howItWorks: 'Every decade an idea survives, it passes through wars, recessions, technology shifts, and changing fashions. Survival acts as a relentless stress test: fragile fads die early, leaving behind robust concepts that have proven they solve recurring human problems.',
    realWorldExample: "Gold, double-entry bookkeeping (codified in 1494), the wheel, and Mahabharata epics have outlasted thousands of 'revolutionary' apps and financial schemes. In tech, SQL (1970s) and Unix pipelines still power modern AI infrastructure decades after flashier frameworks vanished.",
    whyRelevant: 'The Lindy Effect protects you from hype cycles: before betting your career or savings on a brand-new trend, check what time-tested foundation it builds on—or whether an ancient habit is quietly more durable.',
    visualCaption: 'Perishable bodies decay with age; non-perishable ideas signal robustness through survival.',
    visualSvg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 300'><rect width='680' height='300' rx='14' fill='#FAF8F4'/><text x='340' y='34' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#131B26'>THE LINDY EFFECT: MORTAL VS. NON-PERISHABLE</text><rect x='45' y='80' width='270' height='155' rx='12' fill='#FFF1EB' stroke='#9A3412' stroke-width='2'/><text x='180' y='112' text-anchor='middle' font-family='sans-serif' font-size='14' font-weight='700' fill='#9A3412'>Perishable (Humans, Cars)</text><text x='180' y='142' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>Each extra year lived →</text><text x='180' y='164' text-anchor='middle' font-family='sans-serif' font-size='12' font-weight='700' fill='#9A3412'>SHORTER remaining life</text><rect x='365' y='80' width='270' height='155' rx='12' fill='#EBF2F8' stroke='#1E4D7B' stroke-width='2'/><text x='500' y='112' text-anchor='middle' font-family='sans-serif' font-size='14' font-weight='700' fill='#1E4D7B'>Non-Perishable (Ideas, Books)</text><text x='500' y='142' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>Each extra decade survived →</text><text x='500' y='164' text-anchor='middle' font-family='sans-serif' font-size='12' font-weight='700' fill='#1E4D7B'>LONGER expected future</text></svg>",
    takeaways: [
      'Time is the toughest filter: surviving decades proves an idea is resilient to shifting regimes.',
      'Distinguish perishable physical assets from non-perishable protocols, texts, and habits.',
      'When choosing tools or reading material, weight Lindy classics higher than last week’s viral trend.'
    ],
    thoughtQuestion: 'Which modern technology from the past five years do you think will pass the Lindy test 30 years from now, and why?'
  },
  {
    category: 'FINANCE',
    slug: 'private-equity-lbo-mechanics',
    title: 'How Private Equity Leveraged Buyouts (LBOs) Work—and Where They Break',
    hook: 'Imagine buying a ₹100 crore house using ₹25 crore of your own money and a ₹75 crore mortgage, then making the tenant pay off the mortgage while you sell the house five years later. That is the core blueprint of Private Equity.',
    simpleExplanation: 'A Leveraged Buyout (LBO) acquires a mature company mostly using borrowed debt rather than equity, places that debt onto the target company itself, and uses the company’s cash flows over 4–7 years to pay down the debt before selling or listing the business.',
    howItWorks: 'PE returns come from three levers: (1) De-leveraging (using company cash flow to pay down debt, automatically growing the equity slice); (2) Operational EBITDA expansion (cutting costs or raising margins); and (3) Multiple expansion (selling at a higher valuation multiple than the entry price).',
    realWorldExample: 'When interest rates were near 0%–2% in the 2010s, cheap buyout debt supercharged PE returns. When rates rise (like central bank tightening in 2022–2026), floating-rate debt interest eats cash flow—exposing over-leveraged deals that lacked genuine operational improvement.',
    whyRelevant: 'Understanding LBO math helps you read corporate M&A headlines, debt restructurings, and IPO filings where PE sponsors exit portfolio companies.',
    visualCaption: 'Debt paydown transfers enterprise value into the sponsor’s equity slice—if cash flows hold steady.',
    visualSvg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 300'><rect width='680' height='300' rx='14' fill='#FAF8F4'/><text x='340' y='34' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#131B26'>LBO VALUE BRIDGE: ENTRY VS. EXIT</text><rect x='90' y='80' width='160' height='110' fill='#9A3412'/><text x='170' y='140' text-anchor='middle' font-family='sans-serif' font-size='13' font-weight='700' fill='#FFFFFF'>Debt: 70%</text><rect x='90' y='190' width='160' height='55' fill='#1E4D7B'/><text x='170' y='222' text-anchor='middle' font-family='sans-serif' font-size='13' font-weight='700' fill='#FFFFFF'>PE Equity: 30%</text><text x='170' y='268' text-anchor='middle' font-family='monospace' font-size='12' fill='#3B4654'>YEAR 0 ENTRY</text><rect x='430' y='70' width='160' height='55' fill='#9A3412'/><text x='510' y='102' text-anchor='middle' font-family='sans-serif' font-size='13' font-weight='700' fill='#FFFFFF'>Debt Paid Down</text><rect x='430' y='125' width='160' height='120' fill='#166534'/><text x='510' y='190' text-anchor='middle' font-family='sans-serif' font-size='13' font-weight='700' fill='#FFFFFF'>Expanded Equity</text><text x='510' y='268' text-anchor='middle' font-family='monospace' font-size='12' fill='#3B4654'>YEAR 5 EXIT</text></svg>",
    takeaways: [
      'LBOs magnify both gains and losses by funding acquisitions mostly with debt placed on the target.',
      'Stable, predictable cash flow matters far more in an LBO than flashy top-line hype.',
      'Higher interest rates squeeze debt-heavy buyout models and reward operational execution over financial engineering.'
    ],
    thoughtQuestion: 'Why do private equity firms prefer boring businesses like waste collection or software maintenance over volatile fashion brands for LBOs?'
  }
];

export async function getNextLearningTopic(dateStr) {
  const historyPath = path.join(DATA_DIR, 'learning-history.json');
  const history = JSON.parse(await fs.readFile(historyPath, 'utf8'));
  const targetCategory = history.nextCategory || (history.lastCategory === 'FINANCE' ? 'THEORIES_AND_CASE_STUDIES' : 'FINANCE');
  const coveredTopics = history.coveredTopics || [];
  const coveredSlugs = new Set(coveredTopics.map((t) => t.slug));
  const dayNumber = coveredTopics.length + 1;

  if (isAiConfigured()) {
    try {
      const aiLesson = await generateLearningModuleWithAi({
        dayNumber,
        targetCategory,
        coveredTopics,
        dateStr
      });
      if (aiLesson) return aiLesson;
    } catch (err) {
      console.warn('AI learning generation failed, falling back to built-in curriculum:', err.message);
    }
  }

  const candidate = CURRICULUM_BANK.find(
    (item) => item.category === targetCategory && !coveredSlugs.has(item.slug)
  );

  if (!candidate) {
    throw new Error(`No uncovered learning topic left in ${targetCategory}; add new curriculum entries or configure GEMINI_API_KEY.`);
  }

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
