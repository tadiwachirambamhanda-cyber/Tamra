// View-model types the UI renders. The DATA lane must return exactly these shapes.
export type Money = number; // AED

export interface Kpi { key: string; label: string; value: number; unit: "aed" | "count" | "pct"; deltaPct?: number; }

export interface SeriesPoint { label: string; actual: number; target?: number; }
export interface StageCount { stage: string; count: number; amount: Money; }
export interface TargetProgress { ownerId: string; name: string; achieved: Money; target: Money; }
export interface OverdueInvoice { id: string; customerId: string; customerName: string; dueDate: string; amountDue: Money; daysOverdue: number; }
export interface CampaignRow { id: string; name: string; channel: "google" | "meta" | "linkedin"; spend: Money; leads: number; costPerLead: number | null; dealsWon: number; }
export interface StockAlert { sku: string; name: string; onHand: number; reorderLevel: number; incomingQty?: number; incomingEta?: string; }
export interface ActivityItem { id: string; title: string; subtitle: string; amount?: Money; kind: "invoice" | "payment" | "order" | "message" | "deal"; date: string; }
export interface PayrollSummary { headcount: number; monthlyTotal: Money; }
export type Range = "7d" | "30d" | "90d" | "12m";
