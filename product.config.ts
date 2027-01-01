/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Whirbook",
  /** Short, lower case. Used for cookies and file names. */
  slug: "whirbook",
  port: 5248,
  trialDays: 14,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 10, storageMb: 5000, machines: 20 } } as Plan,
  plans: [
    { id: "van", name: "Van", monthly: 79, currency: "USD", stripePriceEnv: "STRIPE_PRICE_VAN", limits: { members: 3, storageMb: 25000, machines: 15 } },
    { id: "crew", name: "Crew", monthly: 199, currency: "USD", stripePriceEnv: "STRIPE_PRICE_CREW", limits: { members: 12, storageMb: 100000, machines: 50 } },
    { id: "region", name: "Region", monthly: 499, currency: "USD", stripePriceEnv: "STRIPE_PRICE_REGION", limits: { members: 40, storageMb: 300000, machines: 150 } },
  ] as Plan[],
  uploads: {
    maxMb: 60,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "text/csv", "text/plain", "audio/wav", "image/png", "image/jpeg", "image/webp"],
  },
};
