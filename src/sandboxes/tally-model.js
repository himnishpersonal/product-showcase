export const categories = { Dining: 30000, Groceries: 45000, Transport: 15000, Other: 10000 };
export const opening = { Checking: 85650, Savings: 340000 };
export const initial = {
  entries: [{ id: 'coffee', kind: 'expense', merchant: 'Morning coffee', amount: 650, account: 'Checking', category: 'Dining' }],
  bills: [{ id: 'rent', label: 'Card statement', day: 20, amount: -120000 }, { id: 'income', label: 'Payday', day: 19, amount: 22000 }, { id: 'utilities', label: 'Utilities', day: 25, amount: -6500 }],
};
export const blankExpense = { kind: 'expense', merchant: '', amount: '', category: 'Dining', account: 'Checking', toAccount: 'Savings' };
export const blankTransfer = { ...blankExpense, kind: 'transfer', merchant: 'Internal transfer' };
export const reserve = 10000;

export function summarize(entries) {
  const balances = { ...opening }, spent = Object.fromEntries(Object.keys(categories).map(category => [category, 0]));
  for (const entry of entries) {
    balances[entry.account] -= entry.amount;
    if (entry.kind === 'transfer') balances[entry.toAccount] += entry.amount;
    else spent[entry.category] += entry.amount;
  }
  return { balances, spent, total: balances.Checking + balances.Savings, spending: Object.values(spent).reduce((a, b) => a + b, 0) };
}
export function parseAmount(value) {
  const normalized = String(value).trim().replace(/^\$\s*/, '');
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(normalized)) return null;
  const cents = Math.round(Number(normalized.replace(/,/g, '')) * 100);
  return cents > 0 && cents <= 1000000 ? cents : null;
}
export function parseExpense(input) {
  if (/(?:-\s*\$?\s*\d|\$\s*-\d)/.test(input)) throw new Error('Use a positive expense amount.');
  const amounts = [...input.matchAll(/(?:\$\s*)?\b\d+(?:,\d{3})*(?:\.\d{1,2})?\b/g)];
  if (amounts.length !== 1 || parseAmount(amounts[0][0]) === null) throw new Error('Enter one positive expense amount, such as “$12 on lunch”.');
  if (/\b(transfer|refund|income|deposit|owe|split)\b/i.test(input)) throw new Error('This parser handles expenses only. Use Transfer to move money between accounts.');
  const merchant = input.replace(amounts[0][0], '').replace(/\b(i|spent|paid|for|on|at|buy|bought|log|expense|dollars|usd)\b/gi, '').replace(/[^\p{L}\p{N} &'-]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!merchant) throw new Error('Add what the expense was for.');
  const category = /coffee|dinner|lunch|breakfast|restaurant|pizza|food|cafe|tea|dining/i.test(merchant) ? 'Dining' : /grocer|market|supermarket|vegetable/i.test(merchant) ? 'Groceries' : /uber|lyft|bus|train|fuel|gas|parking|transport/i.test(merchant) ? 'Transport' : 'Other';
  return { ...blankExpense, merchant: merchant[0].toUpperCase() + merchant.slice(1), amount: (parseAmount(amounts[0][0]) / 100).toFixed(2), category };
}
export function forecast(checking, bills) {
  let balance = checking, low = balance;
  const days = Array.from({ length: 15 }, (_, index) => {
    const day = index + 14;
    for (const bill of bills.filter(bill => bill.day === day).sort((a, b) => a.amount - b.amount)) {
      balance += bill.amount;
      low = Math.min(low, balance);
    }
    return { day, balance };
  });
  return { days, low, transfer: Math.max(0, reserve - low) };
}
