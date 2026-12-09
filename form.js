// SONA Wealth fact find: form definition.
// Edit questions here. Field types: text, email, tel, date, money, number,
// textarea, radio, checkbox. `show` is a function of the answers so far.
// Mirrors the Tally form jeyRJJ.

const HELP = {
  FIRST_HOME: "Buying my first home",
  INVESTMENT: "Buying an investment property",
  REFINANCE: "Refinancing or restructuring my lending",
};

const has = (a, key, value) => Array.isArray(a[key]) && a[key].includes(value);
const partnerInPlan = (a) => a.partner_in_plan === "Yes";
const working = (a) => ["Salaried employee", "Self-employed", "Contractor"].includes(a.employment);
const selfEmployed = (a) => ["Self-employed", "Contractor"].includes(a.employment);
const buying = (a) => has(a, "help_with", HELP.FIRST_HOME) || has(a, "help_with", HELP.INVESTMENT);
const lending = (a) => buying(a) || has(a, "help_with", HELP.REFINANCE);
const spendingNow = (a) => a.spending_method === "I'll fill it in now";

const YES_NO_UNSURE = ["Yes", "No", "Not sure"];
const EMPLOYMENT = ["Salaried employee", "Self-employed", "Contractor", "Not working", "Retired"];

const SPENDING = [
  ["spend_housing", "Rent or mortgage repayments"],
  ["spend_groceries", "Groceries"],
  ["spend_utilities", "Power, gas and water"],
  ["spend_transport", "Transport (fuel, public transport, parking)"],
  ["spend_phone", "Phone and internet"],
  ["spend_insurance", "Insurance premiums"],
  ["spend_children", "Childcare and school costs"],
  ["spend_dining", "Dining out and entertainment"],
  ["spend_travel", "Travel and holidays"],
  ["spend_subscriptions", "Gym, sport and subscriptions"],
  ["spend_other", "Anything else"],
].map(([id, label]) => ({ id, label, type: "money", show: spendingNow, group: "spending" }));

window.FACT_FIND = {
  title: "SONA Wealth fact find",
  bookingUrl: "https://calendly.com/sam-sona/financial-planning-meeting",
  pages: [
    {
      id: "about",
      title: "About you",
      intro: true,
      fields: [
        { id: "first_name", label: "First name", type: "text", required: true, autocomplete: "given-name", half: true },
        { id: "last_name", label: "Last name", type: "text", required: true, autocomplete: "family-name", half: true },
        { id: "dob", label: "Date of birth", type: "date", required: true, autocomplete: "bday" },
        { id: "email", label: "Email", type: "email", required: true, autocomplete: "email", half: true },
        { id: "mobile", label: "Mobile", type: "tel", required: true, autocomplete: "tel", placeholder: "021 123 4567", half: true },
        { id: "address", label: "Home address", type: "text", required: true, autocomplete: "street-address" },
        { id: "citizenship", label: "Citizenship or residency", type: "radio", required: true,
          options: ["New Zealand citizen", "New Zealand resident", "Australian citizen", "Work or other visa"] },
        { id: "tax_residency", label: "Which country are you a tax resident of?", type: "radio", required: true,
          options: ["New Zealand", "Australia", "Another country"] },
        { id: "relationship", label: "Relationship status", type: "radio", required: true,
          options: ["Single", "De facto", "Married or civil union", "Separated", "Widowed"] },
        { id: "partner_in_plan", label: "Is your partner part of this plan?", type: "radio", required: true,
          options: ["Yes", "No"], show: (a) => ["De facto", "Married or civil union"].includes(a.relationship) },
        { id: "partner_name", label: "Partner's full name", type: "text", required: true, show: partnerInPlan },
        { id: "partner_dob", label: "Partner's date of birth", type: "date", show: partnerInPlan },
        { id: "partner_email", label: "Partner's email", type: "email", show: partnerInPlan, half: true },
        { id: "partner_mobile", label: "Partner's mobile", type: "tel", show: partnerInPlan, half: true },
        { id: "dependants", label: "How many children or other dependants do you support?", type: "number", placeholder: "0", min: 0 },
        { id: "dependant_ages", label: "Their ages", type: "text", placeholder: "e.g. 3 and 6", show: (a) => Number(a.dependants) > 0 },
        { id: "heard_about", label: "How did you hear about SONA?", type: "text", placeholder: "e.g. referred by a friend" },
      ],
    },
    {
      id: "help",
      title: "What you want help with",
      image: { src: "assets/help.webp", alt: "A family talking around the kitchen table" },
      fields: [
        { id: "help_with", label: "What would you like help with?", hint: "Tick everything that applies.", type: "checkbox", required: true,
          options: [HELP.FIRST_HOME, HELP.INVESTMENT, HELP.REFINANCE, "KiwiSaver", "Investing outside KiwiSaver",
            "Planning for retirement", "Insurance and protection", "Ownership structure (trusts, companies)"] },
        { id: "prompt", label: "In a sentence or two, what prompted you to get in touch?", type: "textarea" },
      ],
    },
    {
      id: "work",
      title: "Work and income",
      image: { src: "assets/work.webp", alt: "Heading out to work" },
      fields: [
        { id: "employment", label: "Employment type", type: "radio", required: true, options: EMPLOYMENT },
        { id: "employer_role", label: "Employer and role", type: "text", show: working },
        { id: "role_length", label: "How long have you been in this role?", type: "text", placeholder: "e.g. 3 years", show: working },
        { id: "base_salary", label: "Base salary (per year, before tax)", type: "money", show: working, half: true },
        { id: "bonus", label: "Bonus or commission (per year, before tax)", type: "money", show: working, half: true },
        { id: "business", label: "Business name and structure", type: "text", placeholder: "e.g. Smith Electrical Ltd, company", show: selfEmployed },
        { id: "taxable_income", label: "Taxable income for the last two years", type: "text",
          placeholder: "e.g. 2025: $120,000, 2026: $135,000", show: selfEmployed },
        { id: "other_income", label: "Other income (per year)", hint: "Rental income, dividends, benefits or anything else.", type: "money" },
        { id: "partner_employment", label: "Partner's employment type", type: "radio", options: EMPLOYMENT, show: partnerInPlan },
        { id: "partner_employer_role", label: "Partner's employer and role", type: "text", show: partnerInPlan },
        { id: "partner_income", label: "Partner's income (per year, before tax)", type: "money", show: partnerInPlan },
      ],
    },
    {
      id: "spending",
      title: "Spending",
      image: { src: "assets/spending.webp", alt: "A couple planning together" },
      fields: [
        { id: "spending_method", label: "How would you like to share your spending?", type: "radio", required: true,
          options: ["I'll fill it in now", "Let's go through it on our call"] },
        { id: "spending_note", type: "note", text: "Monthly amounts for your household. Round numbers are fine.", show: spendingNow },
        ...SPENDING.map((f) => ({ ...f, half: true })),
        { id: "spending_total", type: "total", label: "Monthly total", group: "spending", show: spendingNow },
      ],
    },
    {
      id: "own",
      title: "What you own",
      image: { src: "assets/own.webp", alt: "A young family outside their home" },
      fields: [
        { id: "own_home", label: "Do you own your home?", type: "radio", options: ["Yes", "No"] },
        { id: "home_value", label: "Estimated value of your home", type: "money", show: (a) => a.own_home === "Yes" },
        { id: "home_owner", label: "Who owns it?", type: "radio", options: ["Me", "Me and my partner", "A family trust", "A company"],
          show: (a) => a.own_home === "Yes" },
        { id: "other_properties", label: "Other properties", hint: "For each one: address, estimated value, weekly rent and your ownership share.", type: "textarea" },
        { id: "cash", label: "Cash and savings (total)", type: "money" },
        { id: "kiwisaver_fund", label: "KiwiSaver provider and fund", type: "text", placeholder: "e.g. Fisher Funds Growth", half: true },
        { id: "kiwisaver_balance", label: "KiwiSaver balance", type: "money", half: true },
        { id: "kiwisaver_rate", label: "Your KiwiSaver contribution rate", type: "radio",
          options: ["3.5%", "4%", "6%", "8%", "10%", "Not contributing", "Not sure"], inline: true },
        { id: "partner_kiwisaver", label: "Partner's KiwiSaver", hint: "Provider, fund and balance.", type: "text", show: partnerInPlan },
        { id: "overseas_super", label: "Overseas super or pension", hint: "Country, provider and balance.", type: "text" },
        { id: "investments", label: "Managed funds and shares", hint: "Platform, value and currency, including any employer shares.", type: "textarea" },
        { id: "other_assets", label: "Other assets", hint: "Vehicles, a business, or anything else of value.", type: "textarea" },
      ],
    },
    {
      id: "owe",
      title: "What you owe",
      fields: [
        { id: "mortgages", label: "Mortgages", hint: "For each loan: lender, balance, interest rate, fixed until, and repayment amount and frequency.", type: "textarea" },
        { id: "credit_cards", label: "Credit cards", hint: "Limit, balance, and whether you clear it each month.", type: "text" },
        { id: "other_loans", label: "Car loans, personal loans and buy now pay later", hint: "Lender, balance and repayment.", type: "textarea" },
        { id: "student_loan", label: "Student loan balance", type: "money" },
      ],
    },
    {
      id: "protection",
      title: "Protection and estate",
      fields: [
        { id: "insurance", label: "Which personal insurance do you have?", hint: "Include any cover through your employer or super.", type: "checkbox",
          options: ["Life", "Income protection", "Trauma", "Total and permanent disability", "Health", "None", "Not sure"] },
        { id: "insurance_details", label: "Insurance details", hint: "Provider and amount of cover, if you know them.", type: "textarea" },
        { id: "will", label: "Do you have a will?", type: "radio", options: YES_NO_UNSURE, inline: true },
        { id: "epa", label: "Do you have an enduring power of attorney?", type: "radio", options: YES_NO_UNSURE, inline: true },
        { id: "trust", label: "Do you have a family trust?", type: "radio", options: ["Yes", "No"], inline: true },
      ],
    },
    {
      id: "goals",
      title: "Your goals",
      image: { src: "assets/goals.webp", alt: "A couple walking on the coast" },
      fields: [
        { id: "goal_1", label: "Goal 1", hint: "What you want, how much, and by when.", type: "text",
          placeholder: "e.g. Buy a first home around $750,000 within 12 months" },
        { id: "goal_2", label: "Goal 2", type: "text" },
        { id: "goal_3", label: "Goal 3", type: "text" },
        { id: "price_range", label: "Purchase price range", type: "text", placeholder: "e.g. $700,000 to $800,000", show: buying, half: true },
        { id: "deposit", label: "Deposit available", hint: "Including any KiwiSaver you plan to use.", type: "money", show: buying, half: true },
        { id: "buy_where", label: "Where are you looking to buy?", type: "text", show: buying },
        { id: "buy_when", label: "When are you hoping to buy?", type: "radio",
          options: ["Within 3 months", "3 to 6 months", "6 to 12 months", "More than 12 months"], show: buying },
        { id: "retire_age", label: "At what age would you like to retire?", type: "number", min: 30, max: 90, half: true },
        { id: "retire_income", label: "How much would you like to live on in retirement (per year, in today's dollars)?", type: "money", half: true },
        { id: "anything_else", label: "Anything else I should know?", type: "textarea" },
      ],
    },
    {
      id: "consent",
      title: "Consent",
      image: { src: "assets/consent.webp", alt: "A couple reviewing their plan" },
      fields: [
        { id: "privacy_note", type: "note",
          text: "SONA Wealth collects this information to give you financial advice. It is stored securely, used only for that purpose, and handled under the Privacy Act 2020. You can ask to see or correct it at any time by emailing <a href=\"mailto:sam@sona.nz\">sam@sona.nz</a>. The disclosure guide in your Hello pack has the full details." },
        { id: "consent_privacy", label: "Privacy", type: "consent", required: true,
          text: "I agree that SONA Wealth may collect, use and store this information to provide financial advice" },
        { id: "consent_lending", label: "Lending", type: "consent", required: true, show: lending,
          text: "I agree that SONA Wealth may share this information with Latch Finance Limited, its lending partner, for mortgage advice" },
        { id: "consent_declaration", label: "Declaration", type: "consent", required: true,
          text: "The information I have given is true and complete to the best of my knowledge" },
      ],
    },
  ],
};
