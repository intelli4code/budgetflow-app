
'use server';
/**
 * @fileOverview Detects potential recurring subscriptions from user transactions.
 *
 * - detectSubscriptions - Analyzes transactions to find patterns indicative of subscriptions.
 * - SubscriptionDetectionInput - Input type for detectSubscriptions.
 * - SubscriptionDetectionOutput - Output type for detectSubscriptions.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import type { TransactionType, DetectedSubscription } from '@/types';

const TransactionForAISchema = z.object({
  id: z.string(),
  date: z.string().describe("ISO date string of the transaction"),
  amount: z.number(),
  description: z.string(),
  type: z.enum(['income', 'expense']),
});

const SubscriptionDetectionInputSchema = z.object({
  transactions: z.array(TransactionForAISchema).describe("List of user's financial transactions over a period (e.g., last 3-6 months)."),
  currency: z.string().describe("The currency code (e.g., USD, EUR) for context."),
  currentDate: z.string().describe("The current date in ISO format, to help determine active subscriptions."),
});
export type SubscriptionDetectionInput = z.infer<typeof SubscriptionDetectionInputSchema>;

const DetectedSubscriptionSchema = z.object({
  name: z.string().describe("The name of the suspected subscription service (e.g., Netflix, Spotify)."),
  estimatedAmount: z.number().describe("The typical amount for this subscription."),
  currency: z.string().describe("The currency of the estimated amount."),
  frequency: z.enum(['monthly', 'yearly', 'weekly', 'unknown']).describe("The suspected recurrence frequency."),
  transactions: z.array(TransactionForAISchema.pick({id: true, date: true, amount: true, description: true })).min(1)
    .describe("A list of 2-3 transaction instances that support this suspected subscription."),
});

const SubscriptionDetectionOutputSchema = z.object({
  suspectedSubscriptions: z.array(DetectedSubscriptionSchema).describe("A list of suspected recurring subscriptions found in the transactions."),
});
export type SubscriptionDetectionOutput = z.infer<typeof SubscriptionDetectionOutputSchema>;


export async function detectSubscriptions(input: SubscriptionDetectionInput): Promise<SubscriptionDetectionOutput> {
  return detectSubscriptionsFlow(input);
}

const detectSubscriptionsPrompt = ai.definePrompt({
  name: 'detectSubscriptionsPrompt',
  input: {schema: SubscriptionDetectionInputSchema},
  output: {schema: SubscriptionDetectionOutputSchema},
  prompt: `You are an AI assistant specialized in identifying recurring subscriptions from a list of financial transactions.
Current date is {{{currentDate}}}. All monetary values are in {{{currency}}}.

Analyze the provided transactions carefully. Look for patterns such as:
- Similar descriptions appearing regularly (e.g., "NETFLIX", "SPOTIFY PREMIUM", "AMZNPRIME").
- Consistent amounts charged at regular intervals (monthly, yearly, weekly).
- Transactions that are typically associated with subscription services.

For each suspected subscription you identify:
1.  Determine a likely name for the service.
2.  Estimate the typical recurring amount.
3.  Identify the likely frequency (monthly, yearly, weekly, or unknown if unclear).
4.  Provide 2-3 specific transaction instances (id, date, amount, description) from the input list that support your suspicion.

Focus on expenses. Ignore one-time purchases or large, infrequent payments unless they strongly resemble annual subscriptions (e.g., "ANTIVIRUS YEARLY SUB").
If multiple transactions seem to point to the same subscription, group them.

Transactions:
{{#each transactions}}
- ID: {{this.id}}, Date: {{this.date}}, Description: "{{this.description}}", Type: {{this.type}}, Amount: {{this.amount}}
{{else}}
- No transactions provided.
{{/each}}

Return a list of suspected subscriptions. If no subscriptions are detected, return an empty list for 'suspectedSubscriptions'.
Ensure your response strictly adheres to the output schema.
The 'currency' in each 'DetectedSubscription' should be the same as the input 'currency'.
`,
});

const detectSubscriptionsFlow = ai.defineFlow(
  {
    name: 'detectSubscriptionsFlow',
    inputSchema: SubscriptionDetectionInputSchema,
    outputSchema: SubscriptionDetectionOutputSchema,
  },
  async (input) => {
    // Filter out income transactions before sending to AI, as subscriptions are expenses
    const expenseTransactions = input.transactions.filter(t => t.type === 'expense');
    if (expenseTransactions.length === 0) {
        return { suspectedSubscriptions: [] };
    }
    
    const { output } = await detectSubscriptionsPrompt({
        ...input,
        transactions: expenseTransactions
    });

    if (!output) {
      return { suspectedSubscriptions: [] };
    }
    // Ensure currency is correctly propagated to each detected subscription
    const subscriptionsWithCurrency = output.suspectedSubscriptions.map(sub => ({
        ...sub,
        currency: input.currency,
    }));
    return { suspectedSubscriptions: subscriptionsWithCurrency };
  }
);
