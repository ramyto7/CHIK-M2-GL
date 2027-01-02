const formatDzd = new Intl.NumberFormat("fr-DZ", {
  style: "currency",
  currency: "DZD",
});

export function formatCurrency(value: number) {
  return formatDzd.format(value);
}
