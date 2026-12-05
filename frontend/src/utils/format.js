const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const dateFmt = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

export const formatPrice = (n) => currency.format(n);
export const formatDate = (iso) => dateFmt.format(new Date(iso));

/** Short, readable order number from a MongoDB id, e.g. "#9BAC48" */
export const orderNumber = (id) => `#${String(id).slice(-6).toUpperCase()}`;
