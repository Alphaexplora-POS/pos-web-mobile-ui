/** Chosen once at sign-up; the server refuses a change by the business itself. */
export const BUSINESS_TYPES = ['retail', 'pharmacy'] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

const LABELS: Record<string, string> = {
  retail: 'Retail and garments',
  pharmacy: 'Pharmacy',
  // businesses from before the list; not offered at sign-up yet
  restaurant: 'Restaurant',
};

export const businessTypeLabel = (type: string | null | undefined): string => (type && LABELS[type]) || '—';
