// src/ai/flows/categorize-transaction.ts
'use server';

/**
 * @fileOverview This file defines a Genkit flow for categorizing transactions.
 *
 * It uses AI to suggest categories based on the transaction description and user's past behavior.
 *
 * @exports categorizeTransaction - A function that takes transaction details and suggests a category.
 * @exports CategorizeTransactionInput - The input type for categorizeTransaction.
 * @exports CategorizeTransactionOutput - The output type for categorizeTransaction.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const CategorizeTransactionInputSchema = z.object({
  description: z.string().describe('The description of the transaction.'),
  pastTransactions: z.array(z.object({
    description: z.string(),
    category: z.string(),
  })).optional().describe('A list of past transactions with their descriptions and categories.'),
});

export type CategorizeTransactionInput = z.infer<typeof CategorizeTransactionInputSchema>;

const CategorizeTransactionOutputSchema = z.object({
  category: z.string().describe('The suggested category for the transaction.'),
});

export type CategorizeTransactionOutput = z.infer<typeof CategorizeTransactionOutputSchema>;

export async function categorizeTransaction(input: CategorizeTransactionInput): Promise<CategorizeTransactionOutput> {
  return categorizeTransactionFlow(input);
}

const categorizeTransactionPrompt = ai.definePrompt({
  name: 'categorizeTransactionPrompt',
  input: {schema: CategorizeTransactionInputSchema},
  output: {schema: CategorizeTransactionOutputSchema},
  prompt: `You are a personal finance assistant helping users categorize their transactions.

  Based on the transaction description and the user's past transaction history, suggest the most appropriate category for the transaction.

  Transaction Description: {{{description}}}

  {{#if pastTransactions}}
  Past Transactions:
  {{#each pastTransactions}}
  - Description: {{{this.description}}}, Category: {{{this.category}}}
  {{/each}}
  {{/if}}

  Suggest a category:
  `,
});

const categorizeTransactionFlow = ai.defineFlow(
  {
    name: 'categorizeTransactionFlow',
    inputSchema: CategorizeTransactionInputSchema,
    outputSchema: CategorizeTransactionOutputSchema,
  },
  async input => {
    const {output} = await categorizeTransactionPrompt(input);
    return output!;
  }
);
