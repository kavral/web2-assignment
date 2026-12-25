import { Router } from 'express'; import * as c from '../controllers/transactions.controller.js'; import { loadTransaction } from '../middlewares/load-transaction.js';
const router=Router(); router.get('/transactions',c.apiList); router.get('/transactions/:id',loadTransaction,c.apiShow); export default router;
