export const formatCurrency = (amount, currency = 'USD') => {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(value);
};

export const TRANSACTION_LABELS = {
  deposit: 'Top-up',
  withdrawal: 'Withdrawal',
  session_payment: 'Session payment',
  session_earning: 'Session earnings',
  refund: 'Refund',
  platform_fee: 'Platform fee',
};

export const transactionSign = (type) =>
  ['deposit', 'refund', 'session_earning'].includes(type) ? '+' : '-';
