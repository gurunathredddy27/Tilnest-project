export function ghgFetch(
  endpoint: string,
  options: RequestInit = {},
  company: string,
  financialYear: string
): Promise<Response> {
  const separator = endpoint.includes("?") ? "&" : "?";
  const url = `${endpoint}${separator}company=${encodeURIComponent(company)}&fy=${encodeURIComponent(financialYear)}`;
  return fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    },
  });
}
