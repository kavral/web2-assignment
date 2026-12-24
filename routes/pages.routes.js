import { Router } from 'express'; import * as controller from '../controllers/pages.controller.js';
const router=Router(); router.get('/',controller.home); router.get('/about',controller.about); export default router;
