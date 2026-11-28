// All money is stored as integer paise (Rs 1 = 100). Convert only at the edges.
export const toPaise = (rupees) => Math.round(Number(rupees) * 100);
