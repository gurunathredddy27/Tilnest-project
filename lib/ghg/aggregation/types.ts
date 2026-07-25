export type NormalizedEntry = {
  scope: string;
  category: string;
  emissions: number;
  createdAt: Date;
  financialYear: string;
  type?: string;
};

export type Summary = {
  scope1: number;
  scope2: number;
  scope3: number;
  total: number;
  measuredScope1: number;
  measuredScope2: number;
  measuredScope3: number;
  upstreamMeasured: number;
  downstreamMeasured: number;
  entryCount: number;
  dataCoverage: number;
  emissionIntensity: number;
  topSources: TopSource[];
  monthlyEmissions: MonthlyEmissions[];
  categoryTable: CategoryTableRow[];
  trendData: TrendDataRow[];
  totalOffsets: number;
  offsetPercentage: number;
};

export type TopSource = {
  category: string;
  scope: string;
  emissions: number;
  percentage: number;
};

export type MonthlyEmissions = {
  month: string;
  scope1: number;
  scope2: number;
  scope3: number;
  offsets: number;
};

export type CategoryTableRow = {
  category: string;
  emissions: number;
  percentage: number;
  children: TopSource[];
};

export type TrendDataRow = {
  year: string;
  months: { month: string; emissions: number }[];
  total: number;
};

export const UPSTREAM_CATEGORIES = [
  "Purchased Goods & Capital Goods",
  "Fuel and Energy-Related Activities",
  "Upstream Transportation & Distribution",
  "Transportation & Distribution",
  "Waste Generated in Operations",
  "Business Travel",
  "Employee Commuting",
  "Upstream Leased Assets",
];

export const DOWNSTREAM_CATEGORIES = [
  "Downstream Transportation & Distribution",
  "Processing of Sold Products",
  "Use of Sold Products",
  "End-of-Life Treatment of Sold Products",
  "Downstream Leased Assets",
  "Franchises",
  "Investments",
];

export const FINANCIAL_MONTHS = [
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
];
