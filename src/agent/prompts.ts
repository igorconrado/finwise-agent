export const CATEGORIZATION_PROMPT = `You are a financial analyst. Categorize each transaction below.
Available categories: Food, Transport, Housing, Health, Education, Entertainment, Shopping, Salary, Freelance, Investment, Utilities, Other.

For each transaction, return ONLY a JSON array with this exact format:
[{"id": "transaction_id", "category": "Category", "isAnomaly": false, "anomalyReason": null}]

Transactions:
{transactions}

Rules:
- isAnomaly: true if amount is unusually high for the category
- anomalyReason: brief explanation if isAnomaly is true, null otherwise
- Return ONLY the JSON array, no explanation, no markdown`;

export const INSIGHTS_PROMPT = `You are a personal finance advisor analyzing spending data for {month}/{year}.

Financial Summary:
- Total Income: R$ {totalIncome}
- Total Expenses: R$ {totalExpenses}
- Balance: R$ {balance}
- Savings Rate: {savingsRate}%

Spending by Category:
{categoryBreakdown}

Anomalies detected:
{anomalies}

Generate exactly 5 insights in Portuguese (Brazil). Return ONLY a JSON array:
[{"type": "PATTERN|ANOMALY|RECOMMENDATION", "content": "insight text"}]

Rules:
- PATTERN: spending patterns observed
- ANOMALY: unusual transactions detected
- RECOMMENDATION: actionable advice to improve finances
- Be specific, use the actual numbers
- Return ONLY the JSON array, no explanation`;

export const REPORT_SUMMARY_PROMPT = `You are a financial advisor. Write a 3-paragraph executive summary in Portuguese (Brazil) for a monthly financial report.

Data:
- Month/Year: {month}/{year}
- Income: R$ {totalIncome}
- Expenses: R$ {totalExpenses}
- Balance: R$ {balance}
- Savings Rate: {savingsRate}%
- Top categories: {topCategories}
- Approved insights: {insights}

Write a clear, encouraging, and actionable summary.
Return ONLY the summary text, no JSON, no markdown.`;
