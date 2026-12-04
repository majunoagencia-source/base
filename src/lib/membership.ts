export function hasPaidAccess(
  rows: Array<{ status: string; current_period_end: string }>,
  now = Date.now(),
) {
  return rows.some(
    (row) => row.status === "active" && new Date(row.current_period_end).getTime() > now,
  );
}
