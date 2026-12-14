/** Money is integer paisa everywhere; format only at the edge. */
export function formatRupees(paisa: number): string {
  return `Rs ${(paisa / 100).toLocaleString("en-PK", { maximumFractionDigits: 2 })}`;
}
