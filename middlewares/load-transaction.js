import { getTransaction } from '../services/transactions.service.js';
export async function loadTransaction(req, res, next) { const item = await getTransaction(req.params.id); if (!item) return next(Object.assign(new Error('Transaction not found.'), { status: 404 })); req.transaction = res.locals.transaction = item; next(); }
