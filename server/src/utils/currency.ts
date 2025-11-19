export const roundCurrency = (value: number): number => {
  return Math.round(value * 100) / 100;
};
