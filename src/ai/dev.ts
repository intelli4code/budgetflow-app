
import { config } from 'dotenv';
config();

import '@/ai/flows/categorize-transaction.ts';
import '@/ai/flows/get-financial-insights-flow.ts';
import '@/ai/flows/detect-subscriptions-flow.ts'; // Added new flow
