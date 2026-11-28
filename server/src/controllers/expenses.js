import { asyncHandler } from '../utils/errors.js';
import * as expenses from '../services/expenseService.js';
import { getSummary } from '../services/budgetService.js';

export const list = asyncHandler(async (req, res) => {
  res.json(await expenses.listExpenses(req.trip, req.query));
});

export const create = asyncHandler(async (req, res) => {
  const expense = await expenses.createExpense(req.trip, req.body);
  res.status(201).json({ expense, summary: await getSummary(req.trip) });
});

export const update = asyncHandler(async (req, res) => {
  const expense = await expenses.updateExpense(req.trip, req.params.id, req.body);
  res.json({ expense, summary: await getSummary(req.trip) });
});

export const voidOne = asyncHandler(async (req, res) => {
  const expense = await expenses.voidExpense(req.trip, req.params.id);
  res.json({ expense, summary: await getSummary(req.trip) });
});

export const refund = asyncHandler(async (req, res) => {
  const refundRecord = await expenses.refundExpense(req.trip, req.params.id, req.body);
  res.status(201).json({ refund: refundRecord, summary: await getSummary(req.trip) });
});
