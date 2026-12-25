import { calculateDeposit } from '../lib/calculator.js';
import { validateDeposit } from '../lib/validate.js';
export function form(req,res){res.render('calculator',{title:'Deposit calculator',errors:{},values:{}});}
export function calculate(req,res){const checked=validateDeposit(req.method==='GET'?req.query:req.body);if(!checked.ok)return res.status(400).render('calculator',{title:'Deposit calculator',errors:checked.errors,values:req.body || {}});res.render('calculator-result',{title:'Deposit result',input:checked.values,result:calculateDeposit(checked.values)});}
