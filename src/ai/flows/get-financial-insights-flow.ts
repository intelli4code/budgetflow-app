
'use server';
/**
 * @fileOverview Provides AI-powered financial insights based on user transactions, budgets, and goals.
 *
 * - getFinancialInsights - A function that analyzes financial data and returns insights.
 * - FinancialInsightsInput - The input type for the getFinancialInsights function.
 * - FinancialInsightsOutput - The return type for the getFinancialInsights function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
// Removed type imports for Transaction, Budget as simplified schemas are used.

const SimplifiedTransactionSchema = z.object({
  id: z.string(),
  amount: z.number(),
  date: z.string().describe("ISO date string"),
  categoryId: z.string(),
  description: z.string(),
  type: z.enum(['income', 'expense']),
});

const SimplifiedBudgetSchema = z.object({
  id: z.string(),
  name: z.string(),
  categoryId: z.string().optional().nullable(),
  amountBudgeted: z.number(),
  currentSpent: z.number(),
  type: z.enum(['monthly', 'savings_goal', 'one_time']),
});

const SimplifiedGoalSchema = z.object({
  id: z.string(),
  name: z.string(),
  targetAmount: z.number(),
  currentAmount: z.number(),
  targetDate: z.string().nullable().optional().describe("ISO date string, or null if no target date"),
});

const FinancialInsightsInputSchema = z.object({
  transactions: z.array(SimplifiedTransactionSchema).describe("List of user's financial transactions."),
  budgets: z.array(SimplifiedBudgetSchema).describe("List of user's budgets with current spending."),
  goals: z.array(SimplifiedGoalSchema).describe("List of user's financial goals with current progress."), // Added goals
  currency: z.string().describe("The currency code (e.g., USD, EUR) for formatting advice."),
  currentDate: z.string().describe("The current date in ISO format, for contextual advice (e.g., 'this month').")
});
export type FinancialInsightsInput = z.infer<typeof FinancialInsightsInputSchema>;

const GoalInsightSchema = z.object({
  goalId: z.string().describe("ID of the goal this insight refers to."),
  goalName: z.string().describe("Name of the goal."),
  insight: z.string().describe("A specific insight or tip related to this goal (e.g., on track, nearing target date, advice on how to reach).")
});

const FinancialInsightsOutputSchema = z.object({
  spendingSummary: z.string().describe("A brief summary of key spending patterns observed from the transactions."),
  budgetInsights: z.array(z.object({
    budgetId: z.string().describe("ID of the budget this insight refers to."),
    budgetName: z.string().describe("Name of the budget."),
    insight: z.string().describe("A specific insight or tip related to this budget (e.g., nearing limit, underspent).")
  })).describe("Actionable insights and tips for each relevant budget."),
  goalInsights: z.array(GoalInsightSchema).describe("Actionable insights and tips for each relevant financial goal."), // Added goalInsights
  generalTips: z.array(z.string()).describe("General financial advice or tips based on the overall financial picture."),
});
export type FinancialInsightsOutput = z.infer<typeof FinancialInsightsOutputSchema>;


export async function getFinancialInsights(input: FinancialInsightsInput): Promise<FinancialInsightsOutput> {
  return getFinancialInsightsFlow(input);
}

const getFinancialInsightsPrompt = ai.definePrompt({
  name: 'getFinancialInsightsPrompt',
  input: {schema: FinancialInsightsInputSchema},
  output: {schema: FinancialInsightsOutputSchema},
  prompt: `You are a friendly and insightful personal finance assistant. Your goal is to help users understand their spending, manage their budgets, and achieve their financial goals.
Current date is {{{currentDate}}}. All monetary values are in {{{currency}}}.

Analyze the following financial data:

Transactions:
{{#each transactions}}
- Date: {{this.date}}, Description: "{{this.description}}", Category: {{this.categoryId}}, Type: {{this.type}}, Amount: {{this.amount}}
{{else}}
- No transactions provided.
{{/each}}

Budgets (with current spending):
{{#each budgets}}
- Budget Name: "{{this.name}}" (ID: {{this.id}}), Type: {{this.type}}, Amount Budgeted: {{this.amountBudgeted}}, Current Spent: {{this.currentSpent}}{{#if this.categoryId}}, Category: {{this.categoryId}}{{/if}}
{{else}}
- No budgets provided.
{{/each}}

Goals (with current progress):
{{#each goals}}
- Goal Name: "{{this.name}}" (ID: {{this.id}}), Target Amount: {{this.targetAmount}}, Current Saved: {{this.currentAmount}}{{#if this.targetDate}}, Target Date: {{this.targetDate}}{{/if}}
{{else}}
- No goals provided.
{{/each}}

Based on this data:
1.  **Spending Summary**: Provide a concise (2-3 sentences) summary of overall spending patterns. Highlight any notable trends, like top spending categories or significant income sources if apparent.
2.  **Budget Insights**: For each budget where current spending is significant (e.g., over 70% of budgeted amount, or significantly underspent with opportunity to save/reallocate), provide a specific, actionable insight. Make sure to reference the budgetId and budgetName in your output for each insight. If a budget is doing well, acknowledge it. If no budgets have significant activity or need specific comments, you can state that.
3.  **Goal Insights**: For each financial goal, provide a specific, actionable insight. Consider progress towards the target amount and proximity to the target date (if any). Offer encouragement or suggestions for achieving the goal. Reference the goalId and goalName. If no goals are set, or if they are all on track without specific commentary needed, you can state that.
4.  **General Tips**: Offer 2-3 general financial tips that seem relevant based on the overall picture. These could be about saving, budgeting strategies, or managing expenses. If data is sparse, offer generic good advice.

Focus on being encouraging and helpful. Frame tips positively.
Ensure your response strictly adheres to the output schema.
For budgetInsights and goalInsights, provide at least one insight if there are budgets/goals, even if it's a general observation. If there are no budgets/goals, return an empty array for that respective field.
If there are no transactions, state that in the spending summary and tailor tips accordingly.
`,
});

const getFinancialInsightsFlow = ai.defineFlow(
  {
    name: 'getFinancialInsightsFlow',
    inputSchema: FinancialInsightsInputSchema,
    outputSchema: FinancialInsightsOutputSchema,
  },
  async (input) => {
    const { output } = await getFinancialInsightsPrompt(input);
    if (!output) {
      return {
        spendingSummary: "Could not generate a spending summary at this time.",
        budgetInsights: [],
        goalInsights: [], // Ensure goalInsights is returned even in fallback
        generalTips: ["Review your finances regularly.", "Consider setting financial goals."]
      };
    }
    // Ensure all fields are present, especially new ones like goalInsights
    return {
        spendingSummary: output.spendingSummary || "No spending summary available.",
        budgetInsights: output.budgetInsights || [],
        goalInsights: output.goalInsights || [],
        generalTips: output.generalTips || ["Remember to save and budget wisely."]
    };
  }
);
