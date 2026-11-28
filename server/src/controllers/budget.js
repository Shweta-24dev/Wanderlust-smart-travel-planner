import { asyncHandler } from '../utils/errors.js';
import * as budget from '../services/budgetService.js';

export const getBudget = asyncHandler(async (req, res) => {
  res.json({ summary: await budget.getSummary(req.trip) });
});

export const listTransactions = asyncHandler(async (req, res) => {
  res.json({ transactions: await budget.listBudgetTransactions(req.trip) });
});

export const addTransaction = asyncHandler(async (req, res) => {
  const transaction = await budget.addBudgetTransaction(req.trip, req.body);
  res.status(201).json({ transaction, summary: await budget.getSummary(req.trip) });
});
