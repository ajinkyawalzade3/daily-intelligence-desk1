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
  },
  {
    category: 'THEORIES_AND_CASE_STUDIES',
    slug: 'prisoners-dilemma-nash-equilibrium',
    title: "The Prisoner's Dilemma & Nash Equilibrium: Why Competitors Get Stuck in Price Wars",
    hook: 'If two airlines would both earn higher profits by keeping ticket prices steady, why do they constantly slash fares until both bleed money? John Nash proved mathematically why rational players lock themselves into suboptimal outcomes.',
    simpleExplanation: "In a Prisoner's Dilemma, two players each have a choice to Cooperate (keep prices high / share cleanly) or Defect (undercut / betray). Individually, defecting beats cooperating no matter what the other side does—leading both to a stable trap called a Nash Equilibrium where neither can improve by changing alone.",
    howItWorks: 'Look at the payoff matrix: if Airline A holds prices steady and Airline B slashes fares, B steals the market. If B holds steady and A slashes, A steals the market. Because undercutting is the dominant move regardless of the rival’s choice, both slash—landing in a low-profit equilibrium worse than mutual restraint.',
    realWorldExample: 'Think of telecom data wars in India or quick-commerce 10-minute delivery subsidies: every platform knows burning cash on zero-fee delivery hurts industry margins, yet no single player can unilaterally stop without losing active users to rivals.',
    whyRelevant: 'Game theory helps you distinguish temporary price wars from structural monopolies, and spot when repeated interactions or regulation change one-shot dilemmas into cooperative equilibria.',
    visualCaption: 'Mutual cooperation yields the highest joint payoff, yet individual incentives pull both players to mutual defection.',
    visualSvg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 300'><rect width='680' height='300' rx='14' fill='#FAF8F4'/><text x='340' y='34' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#131B26'>PRISONER'S DILEMMA PAYOFF MATRIX</text><rect x='140' y='72' width='190' height='82' fill='#ECFDF5' stroke='#166534' stroke-width='2'/><text x='235' y='105' text-anchor='middle' font-family='sans-serif' font-size='13' font-weight='700' fill='#166534'>Cooperate / Cooperate</text><text x='235' y='128' text-anchor='middle' font-family='monospace' font-size='12' fill='#3B4654'>Best joint outcome (+5, +5)</text><rect x='340' y='72' width='190' height='82' fill='#FEF3C7' stroke='#A65E18' stroke-width='2'/><text x='435' y='105' text-anchor='middle' font-family='sans-serif' font-size='13' font-weight='700' fill='#78350F'>Cooperate / Undercut</text><text x='435' y='128' text-anchor='middle' font-family='monospace' font-size='12' fill='#3B4654'>Temptation payoff (0, +8)</text><rect x='140' y='164' width='190' height='82' fill='#FEF3C7' stroke='#A65E18' stroke-width='2'/><text x='235' y='197' text-anchor='middle' font-family='sans-serif' font-size='13' font-weight='700' fill='#78350F'>Undercut / Cooperate</text><text x='235' y='220' text-anchor='middle' font-family='monospace' font-size='12' fill='#3B4654'>Temptation payoff (+8, 0)</text><rect x='340' y='164' width='190' height='82' fill='#FFF1EB' stroke='#9A3412' stroke-width='2.5'/><text x='435' y='197' text-anchor='middle' font-family='sans-serif' font-size='13' font-weight='700' fill='#9A3412'>Undercut / Undercut</text><text x='435' y='220' text-anchor='middle' font-family='monospace' font-size='12' fill='#9A3412'>Nash Equilibrium (+2, +2)</text></svg>",
    takeaways: [
      'A Nash Equilibrium occurs when no player gains by changing strategy unilaterally—even if everyone is worse off.',
      'Repeated games enable reputation and tit-for-tat cooperation, unlike one-shot interactions.',
      'In business analysis, look for differentiated moats that escape commodity Prisoner’s Dilemmas.'
    ],
    thoughtQuestion: 'What turns a destructive price war into a stable industry—customer switching costs, capacity limits, or regulatory rules?'
  },
  {
    category: 'FINANCE',
    slug: 'economics-of-an-ipo',
    title: 'The Economics of an IPO: Book Building, Anchor Investors & Who Actually Makes Money',
    hook: 'When a hot startup lists on Dalal Street and jumps 40% on Day 1, headlines celebrate a "successful IPO." In reality, a huge Day-1 pop often means the founders left hundreds of crores on the table for institutional flippers.',
    simpleExplanation: 'An Initial Public Offering (IPO) converts a privately held company into a publicly traded stock—allowing early backers to cash out (Offer for Sale) and the company to raise fresh growth capital (Fresh Issue) through a price-discovery auction called book building.',
    howItWorks: 'Investment banks value the company and set a price band (say ₹400–₹420). Days before retail investors bid, marquee "Anchor Investors" (mutual funds, sovereign wealth funds) commit at the top price to signal credibility. Then QIBs (institutions), NIIs (high-net-worth), and Retail bid across buckets before shares allot and list.',
    realWorldExample: 'Notice the split in Indian IPO filings (DRHPs): if 80% of an IPO is an Offer for Sale (OFS), almost none of your money goes into expanding factories or R&D—it buys out early VC/PE funds. If it is mostly Fresh Issue, capital enters the business balance sheet.',
    whyRelevant: 'Reading the split between Fresh Issue vs. OFS, plus promoter lock-up expiries (30 days / 6 months post-listing), stops you from chasing overhyped listings right before insiders sell.',
    visualCaption: 'Fresh Issue funds company growth; Offer for Sale transfers existing shareholder stakes to public buyers.',
    visualSvg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 300'><rect width='680' height='300' rx='14' fill='#FAF8F4'/><text x='340' y='34' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#131B26'>INSIDE AN IPO: WHERE THE MONEY GOES</text><rect x='45' y='82' width='270' height='150' rx='12' fill='#ECFDF5' stroke='#166534' stroke-width='2'/><text x='180' y='114' text-anchor='middle' font-family='sans-serif' font-size='15' font-weight='700' fill='#166534'>FRESH ISSUE</text><text x='180' y='144' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>New shares created</text><text x='180' y='168' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>Cash enters company balance sheet</text><text x='180' y='194' text-anchor='middle' font-family='monospace' font-size='11' fill='#166534'>Funds capex, debt payoff, R&amp;D</text><rect x='365' y='82' width='270' height='150' rx='12' fill='#EBF2F8' stroke='#1E4D7B' stroke-width='2'/><text x='500' y='114' text-anchor='middle' font-family='sans-serif' font-size='15' font-weight='700' fill='#1E4D7B'>OFFER FOR SALE (OFS)</text><text x='500' y='144' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>Existing shares sold</text><text x='500' y='168' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>Cash goes to selling VCs/promoters</text><text x='500' y='194' text-anchor='middle' font-family='monospace' font-size='11' fill='#1E4D7B'>Zero new cash enters company</text></svg>",
    takeaways: [
      'Always check Fresh Issue vs. Offer for Sale (OFS) in a DRHP before evaluating an IPO.',
      'A massive listing pop transfers wealth from issuers to early institutional/allotted buyers, not long-term holders.',
      'Anchor lock-in expiry dates often create temporary supply shocks weeks after a hyped debut.'
    ],
    thoughtQuestion: 'If a profitable company launches a 100% OFS IPO at a peak market multiple, what are its existing insiders signalling?'
  },
  {
    category: 'THEORIES_AND_CASE_STUDIES',
    slug: 'dunning-kruger-effect',
    title: 'The Dunning–Kruger Effect: Why Beginners Sound More Confident Than Experts',
    hook: 'Ever noticed how someone who watched two YouTube videos on macroeconomics sounds far more certain about interest rates than a central bank researcher? Psychologists David Dunning and Justin Kruger found why competence and confidence don’t rise together.',
    simpleExplanation: 'The Dunning–Kruger Effect is a cognitive bias where people with low skill in a domain overestimate their ability because judging your own mistakes requires the very expertise you lack.',
    howItWorks: 'Acquiring mastery builds two things at once: skill at doing the task, and awareness of how complex the task really is. Novices miss subtle traps ("unknown unknowns") and hit "Mount Stupid" early; intermediates discover the vast depth they don’t know ("Valley of Despair"); true experts calibrate their uncertainty accurately.',
    realWorldExample: 'First-time retail traders during a bull market often attribute lucky returns to genius, taking concentrated leverage—only to discover risk management during their first 30% drawdown.',
    whyRelevant: 'Recognizing Dunning–Kruger keeps you humble in new fields (like AI or investing) and teaches you to trust cautious, nuanced experts over loud certainty.',
    visualCaption: 'Confidence peaks dangerously early before real domain feedback reveals hidden complexity.',
    visualSvg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 300'><rect width='680' height='300' rx='14' fill='#FAF8F4'/><text x='340' y='34' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#131B26'>COMPETENCE VS. CONFIDENCE CURVE</text><line x1='70' y1='240' x2='620' y2='240' stroke='#64707D' stroke-width='2'/><line x1='70' y1='65' x2='70' y2='240' stroke='#64707D' stroke-width='2'/><path d='M85 225 Q150 75 215 110 T340 210 T595 115' fill='none' stroke='#1E4D7B' stroke-width='4'/><circle cx='175' cy='96' r='7' fill='#9A3412'/><text x='175' y='80' text-anchor='middle' font-family='monospace' font-size='11' font-weight='700' fill='#9A3412'>Peak Overconfidence</text><circle cx='335' cy='210' r='7' fill='#A65E18'/><text x='335' y='200' text-anchor='middle' font-family='monospace' font-size='11' font-weight='700' fill='#78350F'>Valley of Complexity</text><circle cx='565' cy='125' r='7' fill='#166534'/><text x='550' y='108' text-anchor='middle' font-family='monospace' font-size='11' font-weight='700' fill='#166534'>Calibrated Mastery</text><text x='345' y='272' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>Actual Experience &amp; Domain Knowledge →</text></svg>",
    takeaways: [
      'The skills needed to produce a good answer are the same skills needed to recognize a bad one.',
      'Early wins can mask fragile understanding—seek objective scorecards and peer critique.',
      'True expertise often sounds more conditional ("it depends on X") than novice confidence.'
    ],
    thoughtQuestion: 'In what area of your work or investing right now might you be mistaking early familiarity for deep mastery?'
  },
  {
    category: 'FINANCE',
    slug: '2008-financial-crisis-anatomy',
    title: 'How the 2008 Financial Crisis Unfolded: Subprime Mortgages, Leverage & Lehman Brothers',
    hook: 'How did missed house payments in a few US suburbs freeze ATMs, bank lending, and stock markets from Mumbai to London? Because Wall Street stacked 30-to-1 leverage on top of mortgages nobody checked.',
    simpleExplanation: 'The 2008 crisis was a chain reaction: banks issued risky "subprime" home loans, bundled them into opaque mortgage-backed securities (MBS/CDOs) rated AAA, and financed those holdings with overnight short-term debt—so when home prices fell, banks became insolvent overnight.',
    howItWorks: 'Step 1: Originate-to-distribute broke loan quality (no skin in the game). Step 2: Financial engineering sliced risky pools into "safe" tranches, amplified by Credit Default Swaps (CDS). Step 3: When defaults rose, short-term repo lenders panicked and demanded cash collateral, collapsing Bear Stearns and forcing Lehman Brothers into bankruptcy on 15 September 2008.',
    realWorldExample: 'Even though Indian banks had minimal direct exposure to US subprime loans, global dollar liquidity froze overnight in late 2008—causing foreign institutional outflows from Indian equities and forcing RBI and global central banks to slash rates and inject emergency liquidity.',
    whyRelevant: 'Every credit boom looks harmless until maturity mismatch (funding long-term illiquid assets with overnight short-term debt) triggers a sudden confidence run.',
    visualCaption: 'Hidden leverage turned a localized housing downturn into a global interbank liquidity freeze.',
    visualSvg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 300'><rect width='680' height='300' rx='14' fill='#FAF8F4'/><text x='340' y='34' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#131B26'>2008 CRISIS: THE LEVERAGE DOMINOES</text><rect x='35' y='90' width='140' height='100' rx='8' fill='#EBF2F8' stroke='#1E4D7B' stroke-width='2'/><text x='105' y='132' text-anchor='middle' font-family='sans-serif' font-size='12.5' font-weight='700' fill='#1E4D7B'>1. Subprime Loans</text><text x='105' y='154' text-anchor='middle' font-family='sans-serif' font-size='11' fill='#3B4654'>Weak underwriting</text><rect x='195' y='90' width='140' height='100' rx='8' fill='#FEF3C7' stroke='#A65E18' stroke-width='2'/><text x='265' y='132' text-anchor='middle' font-family='sans-serif' font-size='12.5' font-weight='700' fill='#78350F'>2. MBS &amp; CDOs</text><text x='265' y='154' text-anchor='middle' font-family='sans-serif' font-size='11' fill='#3B4654'>Opaque AAA bundles</text><rect x='355' y='90' width='140' height='100' rx='8' fill='#FFF1EB' stroke='#9A3412' stroke-width='2'/><text x='425' y='132' text-anchor='middle' font-family='sans-serif' font-size='12.5' font-weight='700' fill='#9A3412'>3. 30x Leverage</text><text x='425' y='154' text-anchor='middle' font-family='sans-serif' font-size='11' fill='#3B4654'>Overnight repo debt</text><rect x='515' y='90' width='135' height='100' rx='8' fill='#131B26'/><text x='582' y='132' text-anchor='middle' font-family='sans-serif' font-size='12.5' font-weight='700' fill='#FCD34D'>4. Credit Freeze</text><text x='582' y='154' text-anchor='middle' font-family='sans-serif' font-size='11' fill='#E2E8F0'>Lehman collapses</text></svg>",
    takeaways: [
      'Securitization without skin in the game erodes underwriting discipline.',
      'Maturity mismatch—borrowing short-term to hold illiquid long-term assets—turns small losses into bank runs.',
      'Global capital markets transmit liquidity shocks rapidly even to economies without direct exposure.'
    ],
    thoughtQuestion: 'Where in today’s financial markets (private credit, shadow banks, or sovereign bond leverage) could a similar maturity mismatch be hiding?'
  },
  {
    category: 'THEORIES_AND_CASE_STUDIES',
    slug: 'monty-hall-conditional-probability',
    title: 'The Monty Hall Problem: Why Updating on New Information Beats Gut Instinct',
    hook: 'There are three closed doors: behind one is a car, behind two are goats. You pick Door 1. The host—who knows where the car is—opens Door 3 to reveal a goat and asks: "Want to switch to Door 2?" Almost everyone says 50–50. Almost everyone is wrong.',
    simpleExplanation: 'Switching doors doubles your chance of winning from 1/3 (33.3%) to 2/3 (66.7%). Why? Because the host didn’t open a random door—he deliberately filtered out a goat from the remaining two doors, concentrating their combined 2/3 probability onto Door 2.',
    howItWorks: 'When you first pick Door 1, there is a 1/3 chance you picked the car and a 2/3 chance the car is behind Doors 2 or 3. When the host reveals a goat behind Door 3, that 2/3 probability does not vanish—it collapses entirely onto Door 2. Staying keeps your initial 1/3 bet; switching captures the 2/3 bet.',
    realWorldExample: 'Bayesian updating works the same way in medicine, intelligence analysis, and investing: new evidence isn’t neutral if the filter generating it is informed. When a company’s long-time CFO resigns just before audit season, that isn’t random noise—it updates your probability estimate of accounting risk.',
    whyRelevant: 'Training your brain to update probabilities when informed filters reveal new facts protects you from flat 50–50 fallacies in high-stakes decisions.',
    visualCaption: 'The host’s informed choice concentrates the 2/3 probability of the unpicked doors onto the single remaining door.',
    visualSvg: "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 680 300'><rect width='680' height='300' rx='14' fill='#FAF8F4'/><text x='340' y='34' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#131B26'>MONTY HALL: WHY SWITCHING WINS 2/3</text><rect x='65' y='85' width='150' height='135' rx='10' fill='#EBF2F8' stroke='#1E4D7B' stroke-width='2'/><text x='140' y='132' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#1E4D7B'>DOOR 1</text><text x='140' y='160' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>Your initial pick</text><text x='140' y='186' text-anchor='middle' font-family='monospace' font-size='13' font-weight='700' fill='#1E4D7B'>Stay: 33.3%</text><rect x='265' y='85' width='150' height='135' rx='10' fill='#ECFDF5' stroke='#166534' stroke-width='3'/><text x='340' y='132' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#166534'>DOOR 2</text><text x='340' y='160' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#3B4654'>Filtered survivor</text><text x='340' y='186' text-anchor='middle' font-family='monospace' font-size='13' font-weight='700' fill='#166534'>Switch: 66.7%</text><rect x='465' y='85' width='150' height='135' rx='10' fill='#F3EFE6' stroke='#C9C0B0' stroke-width='2' stroke-dasharray='5 4'/><text x='540' y='132' text-anchor='middle' font-family='Georgia, serif' font-size='18' font-weight='700' fill='#64707D'>DOOR 3</text><text x='540' y='160' text-anchor='middle' font-family='sans-serif' font-size='12' fill='#64707D'>Host shows GOAT</text><text x='540' y='186' text-anchor='middle' font-family='monospace' font-size='12' fill='#64707D'>0% (eliminated)</text></svg>",
    takeaways: [
      'Two remaining options are NOT automatically 50–50 when one survived an informed elimination.',
      'Ask how information was filtered before treating a reveal as neutral.',
      'Bayesian updating—adjusting odds as non-random evidence arrives—beats static intuition.'
    ],
    thoughtQuestion: 'When you read news or stock tips, how often do you see only the surviving "Door 2" winners while the eliminated failures are hidden?'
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

  let candidate = CURRICULUM_BANK.find(
    (item) => item.category === targetCategory && !coveredSlugs.has(item.slug)
  );

  // Graceful fallback if all built-in entries are covered and no AI key is active: pick least-recently-used topic in category
  if (!candidate) {
    const categoryBank = CURRICULUM_BANK.filter((item) => item.category === targetCategory);
    if (categoryBank.length === 0) {
      throw new Error(`No curriculum entries configured for ${targetCategory}.`);
    }
    const lastSeenIndex = new Map();
    coveredTopics.forEach((t, idx) => lastSeenIndex.set(t.slug, idx));
    candidate = categoryBank
      .slice()
      .sort((a, b) => (lastSeenIndex.get(a.slug) ?? -1) - (lastSeenIndex.get(b.slug) ?? -1))[0];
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
