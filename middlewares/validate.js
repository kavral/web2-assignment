export function validate(schema) {
  return (req, res, next) => {
    const data = {};
    const errors = {};
    for (const [field, rule] of Object.entries(schema)) {
      const raw = req.body?.[field];
      const value = typeof raw === 'string' ? raw.trim() : raw;
      if (value === undefined || value === '') {
        if (rule.required) errors[field] = 'This field is required.';
        else data[field] = '';
        continue;
      }

      if (rule.type === 'string') {
        if (typeof value !== 'string') errors[field] = 'Enter text.';
        else if (rule.min !== undefined && value.length < rule.min) errors[field] = `Use at least ${rule.min} characters.`;
        else if (rule.max !== undefined && value.length > rule.max) errors[field] = `Use at most ${rule.max} characters.`;
        else data[field] = value;
      } else if (rule.type === 'number' || rule.type === 'integer') {
        const number = Number(value);
        const validFormat = rule.type === 'integer' ? /^(0|[1-9]\d*)$/.test(String(value)) : /^(0|[1-9]\d*)(\.\d+)?$/.test(String(value));
        if (!validFormat || !Number.isFinite(number)) errors[field] = 'Enter a valid number.';
        else if (rule.decimals !== undefined && String(value).split('.')[1]?.length > rule.decimals) errors[field] = `Use at most ${rule.decimals} decimal places.`;
        else if (rule.min !== undefined && number < rule.min) errors[field] = `Enter a value of at least ${rule.min}.`;
        else if (rule.max !== undefined && number > rule.max) errors[field] = `Enter a value no greater than ${rule.max}.`;
        else data[field] = rule.type === 'integer' ? Number.parseInt(value, 10) : number;
      } else if (rule.type === 'date') {
        const date = String(value);
        const parsed = new Date(`${date}T00:00:00Z`);
        const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date;
        if (!valid) errors[field] = 'Enter a valid date.';
        else if (rule.max === 'today' && date > new Date().toISOString().slice(0, 10)) errors[field] = 'Date cannot be in the future.';
        else if (rule.min && date < rule.min) errors[field] = `Date must be on or after ${rule.min}.`;
        else if (rule.max && rule.max !== 'today' && date > rule.max) errors[field] = `Date must be on or before ${rule.max}.`;
        else data[field] = date;
      } else if (rule.type === 'enum') {
        if (!rule.values.includes(value)) errors[field] = `Choose one of: ${rule.values.join(', ')}.`;
        else data[field] = value;
      } else if (rule.type === 'currency') {
        if (!/^[A-Z]{3}$/.test(value)) errors[field] = 'Use a 3-letter uppercase ISO currency code.';
        else data[field] = value;
      } else errors[field] = `Unsupported validation type for ${field}.`;
    }
    if (Object.keys(errors).length) return next(Object.assign(new Error('Please correct the form fields.'), { status: 400, details: errors, values: req.body }));
    req.validated = data;
    next();
  };
}

export const transactionSchema = {
  amount: { type: 'number', required: true, min: 0.01, max: 1_000_000_000, decimals: 2 },
  type: { type: 'enum', values: ['income', 'expense'], required: true },
  category: { type: 'enum', values: ['Food','Transport','Housing','Utilities','Health','Education','Entertainment','Salary','Other'], required: true },
  date: { type: 'date', required: true, max: 'today' },
  currency: { type: 'currency', required: true },
  note: { type: 'string', max: 200 },
};
