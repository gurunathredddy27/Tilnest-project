export function exportCsv<T>(
  records: T[],
  columns: { label: string; value: (r: T) => string | number }[],
  filename: string,
) {
  if (records.length === 0) return;
  const esc = (s: string) => (s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s.replace(/"/g, '""')}"` : s);
  const header = columns.map((c) => c.label).join(",");
  const rows = records.map((r) => columns.map((c) => esc(String(c.value(r)))).join(","));
  const csv = [header, ...rows].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
