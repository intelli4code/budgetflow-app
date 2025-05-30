
import { config } from 'dotenv';
config();

import '@/ai/flows/categorize-transaction.ts';
import '@/ai/flows/get-financial-insights-flow.ts';
import '@/ai/flows/detect-subscriptions-flow.ts';
import '@/ai/flows/ai-chat-flow.ts'; // Added new AI Chat flow
