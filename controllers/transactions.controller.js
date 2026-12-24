import * as service from '../services/transactions.service.js';
const allowed = ['amount','date','type','category','currency'];
export async function index(req,res){ if ((req.query.sort && !allowed.includes(req.query.sort)) || (req.query.order && !['asc','desc'].includes(req.query.order)) || (req.query.type && !['income','expense'].includes(req.query.type))) throw Object.assign(new Error('Invalid filter or sort value.'),{status:400}); const items=await service.listTransactions(req.query); res.render('transactions/list',{title:'Transactions',items,query:req.query}); }
export function show(req,res){res.render('transactions/show',{title:'Transaction details',item:req.transaction});}
export function createForm(req,res){res.render('transactions/form',{title:'New transaction',item:{date:new Date().toISOString().slice(0,10),currency:'KZT'},errors:{},categories:service.categories});}
export async function create(req,res){const item=await service.saveTransaction(req.validated);res.redirect(303,`/transactions/${item.id}?msg=created`);}
export function editForm(req,res){res.render('transactions/form',{title:'Edit transaction',item:req.transaction,errors:{},categories:service.categories});}
export async function update(req,res){const item=await service.saveTransaction(req.validated,req.params.id);res.redirect(303,`/transactions/${item.id}?msg=updated`);}
export async function destroy(req,res){await service.removeTransaction(req.params.id);res.redirect(303,'/transactions?msg=deleted');}
export async function apiList(req,res){if((req.query.sort&&!allowed.includes(req.query.sort))||(req.query.order&&!['asc','desc'].includes(req.query.order))||(req.query.type&&!['income','expense'].includes(req.query.type)))throw Object.assign(new Error('Invalid filter or sort value.'),{status:400});res.json(await service.listTransactions(req.query));}
export function apiShow(req,res){res.json(req.transaction);}
