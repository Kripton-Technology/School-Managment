import { sql } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import type { adminRateLimits } from "../db/schema/admin";
import type { schoolRateLimits } from "../db/schema/school";
import type {
  RateLimiter,
  RateLimitResult,
} from "../providers/payment-and-rate-limit";

type RateLimitTable = typeof adminRateLimits | typeof schoolRateLimits;

/**
 * Postgres-backed rate limiter for Neon HTTP.
 * Works with both `admin_rate_limits` and `school_rate_limits` tables.
 */
export class PostgresRateLimiter<TSchema extends Record<string, unknown>>
  implements RateLimiter
{
  constructor(
    private readonly db: NeonHttpDatabase<TSchema>,
    private readonly table: RateLimitTable
  ) {}

  async check(params: {
    key: string;
    limit: number;
    windowSeconds: number;
  }): Promise<RateLimitResult> {
    const now = new Date();
    const nextReset = new Date(now.getTime() + params.windowSeconds * 1000);

    const rows = await this.db
      .insert(this.table)
      .values({
        key: params.key,
        count: 1,
        resetAt: nextReset,
      })
      .onConflictDoUpdate({
        target: this.table.key,
        set: {
          count: sql`CASE WHEN ${this.table.resetAt} <= ${now} THEN 1 ELSE ${this.table.count} + 1 END`,
          resetAt: sql`CASE WHEN ${this.table.resetAt} <= ${now} THEN ${nextReset} ELSE ${this.table.resetAt} END`,
        },
      })
      .returning({
        count: this.table.count,
        resetAt: this.table.resetAt,
      });

    const current = rows[0];
    const count = Number(current?.count ?? 1);
    const resetAt =
      current?.resetAt instanceof Date
        ? current.resetAt
        : new Date(String(current?.resetAt ?? nextReset));

    return {
      allowed: count <= params.limit,
      remaining: Math.max(0, params.limit - count),
      resetAt,
    };
  }
}
