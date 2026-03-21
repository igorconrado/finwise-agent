import prisma from '../config/prisma';
import { NotFoundError } from '../config/errors';
import { Transaction, InsightType } from '@prisma/client';
import {
  CATEGORIZATION_PROMPT,
  INSIGHTS_PROMPT,
  REPORT_SUMMARY_PROMPT,
} from './prompts';

function useRealApi() {
  return !!process.env.ANTHROPIC_API_KEY;
}

function getClient() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Anthropic = require('@anthropic-ai/sdk').default;
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

interface CategorizedTransaction {
  id: string;
  category: string;
  isAnomaly: boolean;
  anomalyReason: string | null;
}

function extractText(message: { content: { type: string; text?: string }[] }): string {
  const block = message.content[0];
  return block.type === 'text' ? block.text || '' : '';
}

function parseJsonResponse<T>(text: string): T {
  const cleaned = text.replace(/```(?:json)?\s*/g, '').replace(/```\s*/g, '').trim();
  return JSON.parse(cleaned);
}

// --- Mock fallback functions (used when ANTHROPIC_API_KEY is not set) ---

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Salary: ['salário', 'salary', 'monthly salary'],
  Freelance: ['freelance'],
  Housing: ['aluguel', 'rent', 'rent payment'],
  Food: ['mercado', 'supermercado', 'food', 'grocery', 'restaurant', 'coffee'],
  Transport: ['uber', 'ônibus', 'transport', 'gas station', 'bus'],
  Entertainment: ['netflix', 'spotify', 'cinema', 'movie', 'streaming', 'theater'],
  Health: ['farmácia', 'médico', 'health', 'pharmacy', 'gym', 'health insurance'],
  Utilities: ['electricity', 'internet', 'water', 'luz', 'água'],
  Shopping: ['clothing', 'shopping', 'store', 'roupa'],
  Investment: ['investment', 'dividends', 'investimento'],
};

function categorizeByKeyword(description: string): string {
  const lower = description.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return category;
    }
  }
  return 'Other';
}

async function mockCategorize(transactions: Transaction[]) {
  const categorized: CategorizedTransaction[] = transactions.map((t) => {
    const category = categorizeByKeyword(t.description);
    const isAnomaly = t.type === 'EXPENSE' && t.amount > 1000;
    const anomalyReason = isAnomaly
      ? `Valor de R$ ${t.amount.toFixed(2)} acima do esperado para a categoria ${category}`
      : null;
    return { id: t.id, category, isAnomaly, anomalyReason };
  });

  for (const item of categorized) {
    await prisma.transaction.update({
      where: { id: item.id },
      data: { category: item.category, isAnomaly: item.isAnomaly, anomalyReason: item.anomalyReason },
    });
  }

  return categorized;
}

async function mockInsights(analysisId: string) {
  const analysis = await prisma.analysis.findUniqueOrThrow({
    where: { id: analysisId },
    include: { transactions: true },
  });

  const categoryBreakdown = analysis.transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce<Record<string, number>>((acc, t) => {
      const cat = t.category || 'Other';
      acc[cat] = (acc[cat] || 0) + t.amount;
      return acc;
    }, {});

  const sorted = Object.entries(categoryBreakdown).sort(([, a], [, b]) => b - a);
  const topCategory = sorted[0] || ['Other', 0];
  const anomalies = analysis.transactions.filter((t) => t.isAnomaly);
  const balance = analysis.totalIncome - analysis.totalExpenses;
  const savingsRate = analysis.totalIncome > 0
    ? ((balance / analysis.totalIncome) * 100).toFixed(1)
    : '0.0';
  const reduction = (topCategory[1] as number * 0.1).toFixed(2);

  const mockData: { type: InsightType; content: string }[] = [
    {
      type: 'PATTERN',
      content: `A categoria com maior gasto no mês foi ${topCategory[0]}, totalizando R$ ${(topCategory[1] as number).toFixed(2)}.`,
    },
    {
      type: 'PATTERN',
      content: `Sua taxa de poupança foi de ${savingsRate}%, com um saldo positivo de R$ ${balance.toFixed(2)}.`,
    },
    {
      type: 'ANOMALY',
      content: anomalies.length > 0
        ? `Foram detectadas ${anomalies.length} transação(ões) com valores atípicos.`
        : `Nenhuma transação com valor atípico foi detectada neste mês.`,
    },
    {
      type: 'RECOMMENDATION',
      content: `Considere reduzir os gastos com ${topCategory[0]} em 10% (economia de R$ ${reduction}).`,
    },
    {
      type: 'RECOMMENDATION',
      content: `Com base no saldo atual de R$ ${balance.toFixed(2)}, sugerimos reservar R$ ${(balance * 0.3).toFixed(2)} para emergência.`,
    },
  ];

  const insights = [];
  for (const item of mockData) {
    const insight = await prisma.insight.create({
      data: { analysisId, type: item.type, content: item.content },
    });
    insights.push(insight);
  }
  return insights;
}

async function mockReport(analysisId: string) {
  const analysis = await prisma.analysis.findUniqueOrThrow({
    where: { id: analysisId },
    include: { transactions: true, insights: { where: { status: 'APPROVED' } } },
  });

  const categoryTotals = analysis.transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce<Record<string, number>>((acc, t) => {
      const cat = t.category || 'Other';
      acc[cat] = (acc[cat] || 0) + t.amount;
      return acc;
    }, {});

  const topCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([cat, amount]) => ({ category: cat, amount }));

  const balance = analysis.totalIncome - analysis.totalExpenses;
  const savingsRate = analysis.totalIncome > 0 ? (balance / analysis.totalIncome) * 100 : 0;

  const summary = `No mês ${analysis.month}/${analysis.year}, sua renda total foi de R$ ${analysis.totalIncome.toFixed(2)}, enquanto as despesas somaram R$ ${analysis.totalExpenses.toFixed(2)}. O saldo do período foi de R$ ${balance.toFixed(2)}, resultando em uma taxa de poupança de ${savingsRate.toFixed(1)}%.`;

  const report = await prisma.report.create({
    data: {
      analysisId,
      summary,
      topCategories,
      totalIncome: analysis.totalIncome,
      totalExpenses: analysis.totalExpenses,
      balance,
      savingsRate,
    },
  });

  await prisma.analysis.update({ where: { id: analysisId }, data: { status: 'APPROVED' } });
  return report;
}

// --- Real API functions ---

async function apiCategorize(transactions: Transaction[]) {
  const anthropic = getClient();
  const txData = transactions.map((t) => ({
    id: t.id,
    date: t.date.toISOString().split('T')[0],
    description: t.description,
    amount: t.amount,
    type: t.type,
  }));

  const prompt = CATEGORIZATION_PROMPT.replace('{transactions}', JSON.stringify(txData, null, 2));

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2000,
    messages: [{ role: 'user', content: prompt }],
  });

  const categorized = parseJsonResponse<CategorizedTransaction[]>(extractText(message));

  for (const item of categorized) {
    await prisma.transaction.update({
      where: { id: item.id },
      data: { category: item.category, isAnomaly: item.isAnomaly, anomalyReason: item.anomalyReason },
    });
  }

  return categorized;
}

async function apiInsights(analysisId: string) {
  const anthropic = getClient();
  const analysis = await prisma.analysis.findUniqueOrThrow({
    where: { id: analysisId },
    include: { transactions: true },
  });

  const categoryBreakdown = analysis.transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce<Record<string, number>>((acc, t) => {
      const cat = t.category || 'Other';
      acc[cat] = (acc[cat] || 0) + t.amount;
      return acc;
    }, {});

  const anomalies = analysis.transactions.filter((t) => t.isAnomaly);
  const balance = analysis.totalIncome - analysis.totalExpenses;
  const savingsRate = analysis.totalIncome > 0
    ? ((balance / analysis.totalIncome) * 100).toFixed(1)
    : '0.0';

  const categoryText = Object.entries(categoryBreakdown)
    .sort(([, a], [, b]) => b - a)
    .map(([cat, amount]) => `- ${cat}: R$ ${amount.toFixed(2)}`)
    .join('\n');

  const anomalyText = anomalies.length > 0
    ? anomalies.map((a) => `- ${a.description}: R$ ${a.amount.toFixed(2)}`).join('\n')
    : 'None';

  const prompt = INSIGHTS_PROMPT
    .replace('{month}', String(analysis.month))
    .replace('{year}', String(analysis.year))
    .replace('{totalIncome}', analysis.totalIncome.toFixed(2))
    .replace('{totalExpenses}', analysis.totalExpenses.toFixed(2))
    .replace('{balance}', balance.toFixed(2))
    .replace('{savingsRate}', savingsRate)
    .replace('{categoryBreakdown}', categoryText)
    .replace('{anomalies}', anomalyText);

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1000,
    messages: [{ role: 'user', content: prompt }],
  });

  const parsed = parseJsonResponse<{ type: string; content: string }[]>(extractText(message));

  const insights = [];
  for (const item of parsed) {
    const insight = await prisma.insight.create({
      data: { analysisId, type: item.type as InsightType, content: item.content },
    });
    insights.push(insight);
  }
  return insights;
}

async function apiReport(analysisId: string) {
  const anthropic = getClient();
  const analysis = await prisma.analysis.findUniqueOrThrow({
    where: { id: analysisId },
    include: { transactions: true, insights: { where: { status: 'APPROVED' } } },
  });

  const categoryTotals = analysis.transactions
    .filter((t) => t.type === 'EXPENSE')
    .reduce<Record<string, number>>((acc, t) => {
      const cat = t.category || 'Other';
      acc[cat] = (acc[cat] || 0) + t.amount;
      return acc;
    }, {});

  const topCategories = Object.entries(categoryTotals)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([cat, amount]) => ({ category: cat, amount }));

  const balance = analysis.totalIncome - analysis.totalExpenses;
  const savingsRate = analysis.totalIncome > 0 ? (balance / analysis.totalIncome) * 100 : 0;

  const topCategoriesText = topCategories
    .map((c) => `${c.category} (R$ ${c.amount.toFixed(2)})`)
    .join(', ');

  const insightsText = analysis.insights
    .map((i) => `- [${i.type}] ${i.content}`)
    .join('\n');

  const prompt = REPORT_SUMMARY_PROMPT
    .replace('{month}', String(analysis.month))
    .replace('{year}', String(analysis.year))
    .replace('{totalIncome}', analysis.totalIncome.toFixed(2))
    .replace('{totalExpenses}', analysis.totalExpenses.toFixed(2))
    .replace('{balance}', balance.toFixed(2))
    .replace('{savingsRate}', savingsRate.toFixed(1))
    .replace('{topCategories}', topCategoriesText)
    .replace('{insights}', insightsText);

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 500,
    messages: [{ role: 'user', content: prompt }],
  });

  const summary = extractText(message).trim();

  const report = await prisma.report.create({
    data: {
      analysisId,
      summary,
      topCategories,
      totalIncome: analysis.totalIncome,
      totalExpenses: analysis.totalExpenses,
      balance,
      savingsRate,
    },
  });

  await prisma.analysis.update({ where: { id: analysisId }, data: { status: 'APPROVED' } });
  return report;
}

// --- Public API (delegates to real or mock based on API key) ---

export async function categorizeTransactions(transactions: Transaction[]) {
  return useRealApi() ? apiCategorize(transactions) : mockCategorize(transactions);
}

export async function generateInsights(analysisId: string) {
  return useRealApi() ? apiInsights(analysisId) : mockInsights(analysisId);
}

export async function generateReport(analysisId: string) {
  return useRealApi() ? apiReport(analysisId) : mockReport(analysisId);
}

export async function runAnalysis(analysisId: string) {
  const analysis = await prisma.analysis.findUnique({
    where: { id: analysisId },
    include: { transactions: true },
  });

  if (!analysis) {
    throw new NotFoundError('Analysis not found');
  }

  await prisma.analysis.update({
    where: { id: analysisId },
    data: { status: 'PROCESSING' },
  });

  await categorizeTransactions(analysis.transactions);

  await generateInsights(analysisId);

  await prisma.analysis.update({
    where: { id: analysisId },
    data: { status: 'AWAITING_REVIEW' },
  });

  const updated = await prisma.analysis.findUniqueOrThrow({
    where: { id: analysisId },
    include: { transactions: true, insights: true },
  });

  return updated;
}
