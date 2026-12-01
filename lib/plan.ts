/**
 * Plan rules the screens share (docs/SCREENS.md, "How M3 fills in the
 * screens"): service names, uses left this year, the balance after a claim.
 */
import type { PlanService } from "@/lib/stellar";
import messages from "@/messages/en.json";

const serviceNames: Readonly<Record<string, string>> = messages.services;

/** The name the patient sees for a service code; the code itself if unknown. */
export function serviceName(code: string): string {
  return serviceNames[code] ?? code;
}

/** The calendar year in UTC, which the wallet uses for yearly limits. */
export function currentUtcYear(now: Date = new Date()): number {
  return now.getUTCFullYear();
}

export interface ServiceUse extends PlanService {
  name: string;
  used: number;
  remaining: number;
}

/** Each service of the plan with this year's uses left; `usage` is by service code. */
export function serviceUses(services: readonly PlanService[], usage: ReadonlyMap<string, number>): ServiceUse[] {
  return services.map((service) => {
    const used = usage.get(service.code) ?? 0;
    return { ...service, name: serviceName(service.code), used, remaining: Math.max(service.maxPerYear - used, 0) };
  });
}

/** The balance after paying `amount`, or `null` when the balance is too low. */
export function balanceAfter(balance: bigint, amount: bigint): bigint | null {
  return balance >= amount ? balance - amount : null;
}
