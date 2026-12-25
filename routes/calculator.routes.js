import { Router } from 'express'; import * as c from '../controllers/calculator.controller.js';
const router=Router(); router.get('/',c.form); router.post('/',c.calculate); router.post('/legacy',c.calculate); export default router;
