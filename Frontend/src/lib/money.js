/** "249.50" becomes 24950. NaN when it is not an amount in rupees. */
export const paise = (rupees) => (/^\d{1,6}(\.\d{1,2})?$/.test(rupees.trim()) ? Math.round(Number(rupees) * 100) : NaN);

/** 24950 becomes "249.50" and 24900 becomes "249", ready for a text box. */
export const rupees = (amount) => (amount / 100).toFixed(amount % 100 ? 2 : 0);
