import type { Account, CustomCategory } from '../types/finance';

export const STORAGE_KEY = 'smartfinance_v1';
export const THEME_KEY = 'smartfinance_theme';

export const DEFAULT_EXP_CATS = [
  'Groceries',
  'Housing',
  'Utilities',
  'Transport',
  'Healthcare',
  'Education',
  'Shopping',
  'Entertainment',
  'Debt / EMI',
  'Other',
];

export const DEFAULT_INC_CATS = ['Salary', 'Business', 'Investments', 'Other'];

export const DEFAULT_NEEDS = [
  'Groceries',
  'Housing',
  'Utilities',
  'Transport',
  'Healthcare',
  'Education',
  'Debt / EMI',
];

export const CHART_PALETTE = [
  '#10B981',
  '#3B82F6',
  '#F59E0B',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#84CC16',
  '#F97316',
  '#6366F1',
  '#64748B',
];

export const DEFAULT_ACCOUNTS: Account[] = [
  { id: 'acc_bank', name: 'Primary Bank', type: 'bank', openingBalance: 0, institution: 'Savings' },
  { id: 'acc_upi', name: 'UPI Wallet', type: 'upi', openingBalance: 0, institution: 'UPI Lite' },
  { id: 'acc_cash', name: 'Cash Wallet', type: 'cash', openingBalance: 0 },
];

export const DEFAULT_CUSTOM_CATEGORIES: CustomCategory[] = [];

export const KEYWORD_CATEGORY_RULES: Array<{
  pattern: RegExp;
  category: string;
  type?: 'income' | 'expense';
}> = [
  { pattern: /\b(salary|payroll|stipend|wages|bonus)\b/i, category: 'Salary', type: 'income' },
  { pattern: /\b(freelance|client|invoice|consulting|business|sales)\b/i, category: 'Business', type: 'income' },
  { pattern: /\b(dividend|interest credit|mutual fund|fd maturity)\b/i, category: 'Investments', type: 'income' },
  { pattern: /\b(grocer|dmart|bigbasket|blinkit|zepto|instamart|swiggy|zomato|milk|vegetable|supermarket|kirana|bakery)\b/i, category: 'Groceries', type: 'expense' },
  { pattern: /\b(rent|landlord|maintenance|society|housing|pg|hostel)\b/i, category: 'Housing', type: 'expense' },
  { pattern: /\b(electric|bescom|tata power|mseb|water|gas|cylinder|indane|bharatgas|jio|airtel|vi |broadband|wifi|internet|recharge|bill)\b/i, category: 'Utilities', type: 'expense' },
  { pattern: /\b(uber|ola|rapido|metro|fuel|petrol|diesel|shell|hpcl|bpcl|irctc|train|flight|bus|auto|toll|fastag)\b/i, category: 'Transport', type: 'expense' },
  { pattern: /\b(apollo|pharma|medplus|1mg|pharmeasy|doctor|hospital|clinic|dental|lab|health|diagnostic)\b/i, category: 'Healthcare', type: 'expense' },
  { pattern: /\b(school|college|tuition|udemy|coursera|book|exam|course|fees)\b/i, category: 'Education', type: 'expense' },
  { pattern: /\b(netflix|prime|spotify|hotstar|youtube|bookmyshow|pvr|inox|cinema|movie|game|steam)\b/i, category: 'Entertainment', type: 'expense' },
  { pattern: /\b(amazon|flipkart|myntra|ajio|nykaa|zara|uniqlo|mall|shopping|clothes|shoes)\b/i, category: 'Shopping', type: 'expense' },
  { pattern: /\b(emi|loan|credit card bill|repayment|installment)\b/i, category: 'Debt / EMI', type: 'expense' },
];

export interface SchemeItem {
  name: string;
  category: string;
  summary: string;
  url: string;
  keyBenefit: string;
}

export const SCHEMES: SchemeItem[] = [
  {
    name: 'PM Jan Dhan Yojana',
    category: 'Banking',
    summary: 'Zero-balance basic savings bank account initiative expanding formal banking access, RuPay debit card, and direct benefit transfers.',
    url: 'https://pmjdy.gov.in/',
    keyBenefit: 'No minimum balance required',
  },
  {
    name: 'Atal Pension Yojana',
    category: 'Pension',
    summary: 'Guaranteed contributory pension scheme for eligible subscribers aged 18–40, offering fixed monthly pension after age 60.',
    url: 'https://www.npscra.nsdl.co.in/scheme-details.php',
    keyBenefit: '₹1,000–₹5,000 monthly pension',
  },
  {
    name: 'National Pension System (NPS)',
    category: 'Pension',
    summary: 'Voluntary, market-linked retirement savings system with flexible asset allocation and additional tax deduction rules under Section 80CCD.',
    url: 'https://www.npscra.nsdl.co.in/',
    keyBenefit: 'Retirement corpus + tax benefits',
  },
  {
    name: 'Sukanya Samriddhi Account',
    category: 'Savings',
    summary: 'Government-backed small savings account for a girl child with high sovereign interest rates and tax-exempt maturity.',
    url: 'https://www.indiapost.gov.in/',
    keyBenefit: 'EEE tax status & sovereign backing',
  },
  {
    name: 'Public Provident Fund (PPF)',
    category: 'Savings',
    summary: 'Long-term 15-year sovereign savings option with prescribed annual limits, compounding interest, and tax-free returns.',
    url: 'https://www.indiapost.gov.in/',
    keyBenefit: '15-year tax-free compounding',
  },
  {
    name: 'Senior Citizens Savings Scheme',
    category: 'Savings',
    summary: 'Regular quarterly income savings option tailored for eligible senior citizens aged 60+ with sovereign-backed fixed interest.',
    url: 'https://www.indiapost.gov.in/',
    keyBenefit: 'Quarterly interest payouts',
  },
  {
    name: 'PM Suraksha Bima Yojana',
    category: 'Insurance',
    summary: 'Low-cost accidental death and disability insurance cover renewable annually through participating bank accounts.',
    url: 'https://jansuraksha.gov.in/',
    keyBenefit: 'Accidental cover up to ₹2 lakh',
  },
  {
    name: 'PM Jeevan Jyoti Bima Yojana',
    category: 'Insurance',
    summary: 'One-year renewable term life insurance scheme available to eligible bank account holders aged 18–50.',
    url: 'https://jansuraksha.gov.in/',
    keyBenefit: 'Life cover of ₹2 lakh',
  },
  {
    name: 'PM-KISAN',
    category: 'Farmers',
    summary: 'Direct income support transferred in equal installments to eligible landholding farmer families across India.',
    url: 'https://pmkisan.gov.in/',
    keyBenefit: '₹6,000 annual direct transfer',
  },
  {
    name: 'PM MUDRA Yojana',
    category: 'Business loans',
    summary: 'Collateral-free micro and small business loans (Shishu, Kishore, Tarun, Tarun Plus) via banks, NBFCs, and MFIs.',
    url: 'https://www.mudra.org.in/',
    keyBenefit: 'Collateral-free business credit',
  },
  {
    name: 'PM SVANidhi',
    category: 'Business loans',
    summary: 'Affordable working-capital micro-credit facility for eligible street vendors with digital payment incentives.',
    url: 'https://pmsvanidhi.mohua.gov.in/',
    keyBenefit: 'Stepped working-capital loans',
  },
  {
    name: 'Stand-Up India',
    category: 'Business loans',
    summary: 'Bank financing facilitation for eligible SC/ST and women entrepreneurs establishing greenfield enterprises.',
    url: 'https://www.standupmitra.in/',
    keyBenefit: 'Greenfield enterprise loans',
  },
  {
    name: 'National Social Assistance Programme',
    category: 'Social assistance',
    summary: 'Social assistance pensions supporting eligible elderly citizens, widows, and persons with disabilities.',
    url: 'https://nsap.nic.in/',
    keyBenefit: 'Monthly social support pension',
  },
];

export interface LessonItem {
  title: string;
  summary: string;
  readTime: string;
  paragraphs: string[];
}

export const LESSONS: LessonItem[] = [
  {
    title: 'Build a realistic budget',
    summary: 'List reliable income first, then allocate essentials, automated savings, and flexible spending.',
    readTime: '3 min read',
    paragraphs: [
      'A budget is simply an intentional plan for your money before the month begins. Start with reliable after-tax income, then list essential fixed costs such as housing, groceries, utilities, transport, and minimum loan EMIs.',
      'Pay your future self next by setting aside a realistic savings transfer right when salary arrives. A common starting baseline is 50% Needs, 30% Wants, and 20% Savings—adjust the ratios to fit your city and household responsibilities.',
      'Review actual spending once a week. A flexible budget you revisit regularly beats a rigid spreadsheet you abandon in week two.',
    ],
  },
  {
    title: 'Emergency savings buffer',
    summary: 'Keep liquid cash for unexpected essentials and build it steadily without disrupting daily bills.',
    readTime: '3 min read',
    paragraphs: [
      'An emergency fund cushions sudden essential expenses such as urgent medical care, family travel, appliance repairs, or a temporary income gap.',
      'Begin with a milestone of one month of core expenses, then gradually build toward 3 to 6 months. Keep it in a liquid savings account or sweep-in deposit separate from everyday UPI wallets.',
      'Treat it strictly as protection, not a shopping fund. Whenever you dip into it, pause discretionary upgrades briefly to replenish it.',
    ],
  },
  {
    title: 'How compounding works',
    summary: 'Simple interest grows on principal alone; compound interest earns returns on prior returns too.',
    readTime: '4 min read',
    paragraphs: [
      'With simple interest, only your initial deposit earns interest each year. With compound interest, earned interest is added back to the balance so future returns grow exponentially over time.',
      'Compounding is a double-edged sword: steady SIPs and PPF deposits harness it in your favor, while unpaid credit card balances and high-APR loans compound against you just as fast.',
      'Use the Calculators tab to compare 5-year versus 15-year compounding horizons and see why starting early matters more than starting huge.',
    ],
  },
  {
    title: 'Borrowing & EMI hygiene',
    summary: 'Evaluate total interest, tenure, processing fees, and prepayment clauses—not just the monthly EMI.',
    readTime: '4 min read',
    paragraphs: [
      'Before accepting any loan, compare the annual interest rate (APR), processing fees, tenure, foreclosure charges, and late-payment penalties.',
      'Stretching a loan over a longer tenure shrinks the monthly EMI, but dramatically inflates total interest paid. Always check the total repayment figure.',
      'Keep total monthly EMIs comfortably under 30%–35% of take-home income, and prioritize clearing high-interest credit card debt first (Avalanche method).',
    ],
  },
  {
    title: 'UPI & digital payment safety',
    summary: 'Never share OTPs or UPI PINs, and remember a PIN is only ever needed to send money.',
    readTime: '2 min read',
    paragraphs: [
      'You never need to enter your UPI PIN or scan a QR code to receive money. Any caller or message claiming otherwise is attempting fraud.',
      'Never install screen-sharing apps or tap unverified KYC-update links sent via SMS or WhatsApp by people posing as bank officials.',
      'Keep separate daily UPI limits in your banking app and verify payee names before confirming transfers. Report unauthorized transactions immediately via 1930 or your bank.',
    ],
  },
  {
    title: 'Insurance fundamentals',
    summary: 'Separate protection from investment; understand sum insured, deductibles, and exclusions.',
    readTime: '3 min read',
    paragraphs: [
      'Insurance transfers catastrophic financial risk—such as hospitalization or loss of an earning member—to an insurer in exchange for a predictable premium.',
      'Prioritize adequate health insurance for your family and pure term life cover if others depend on your income, before considering complex bundled policies.',
      'Always read waiting periods, room-rent sub-limits, co-pay clauses, and exclusions prior to purchasing or renewing cover.',
    ],
  },
];

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    question: 'What is a monthly budget primarily designed to do?',
    options: [
      'Plan how income covers essentials, savings, and discretionary spending',
      'Eliminate all entertainment spending permanently',
      'Replace bank statements for tax filing',
    ],
    correctIndex: 0,
    explanation: 'A budget allocates your incoming cash intentionally across needs, savings, and wants.',
  },
  {
    question: 'When receiving money via UPI, what should you NEVER do?',
    options: [
      'Share your UPI ID',
      'Enter your UPI PIN or scan a QR code to "accept" funds',
      'Check your transaction history afterward',
    ],
    correctIndex: 1,
    explanation: 'A UPI PIN is only used to authorize outgoing payments—never to receive money.',
  },
  {
    question: 'Where should an emergency fund ideally be kept?',
    options: [
      'Locked in a 5-year illiquid asset',
      'In an accessible, liquid savings account separate from daily spending',
      'In volatile speculative stocks',
    ],
    correctIndex: 1,
    explanation: 'Emergency savings must be safe and immediately accessible during urgent situations.',
  },
  {
    question: 'Why does the Debt Avalanche method save the most interest?',
    options: [
      'It directs extra payments to the debt with the highest interest rate first',
      'It pays only minimum dues on every account',
      'It closes the oldest bank account first',
    ],
    correctIndex: 0,
    explanation: 'Eliminating the highest-APR balance first reduces total interest accumulation fastest.',
  },
  {
    question: 'What is the trade-off of choosing a longer loan tenure for a lower EMI?',
    options: [
      'Your interest rate automatically drops to zero',
      'You end up paying substantially more total interest over time',
      'Processing fees are refunded',
    ],
    correctIndex: 1,
    explanation: 'A longer tenure spreads principal over more months, increasing cumulative interest cost.',
  },
  {
    question: 'Under India’s New Tax Regime, which deduction is generally available to salaried taxpayers?',
    options: [
      'Section 80C up to ₹1.5 lakh',
      'Standard deduction for salaried income',
      'Unlimited medical expense deduction',
    ],
    correctIndex: 1,
    explanation: 'The New Tax Regime streamlines slabs and includes the salaried standard deduction while removing most itemized exemptions.',
  },
];

export const ASSISTANT_CHIPS = [
  'Give me my monthly summary',
  'What is my net worth & account balances?',
  'Where am I spending the most?',
  'How much budget do I have left?',
  'How are my loans & EMIs looking?',
  'How do I stay safe on UPI?',
];
