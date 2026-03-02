import { db } from "./index";
import { posts } from "./schema";
import { sql } from "drizzle-orm";

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Get paginated posts with total count
 * @param page - Page number (1-indexed)
 * @param limit - Number of posts per page
 * @returns Object with data, total count, page, limit, and totalPages
 */
export async function getPaginatedPosts(
  page: number,
  limit: number
): Promise<PaginatedResult<typeof posts.$inferSelect>> {
  // Validate inputs
  if (page < 1) page = 1;
  if (limit < 1) limit = 10;

  // Get total count
  const countResult = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(posts);
  const total = countResult[0].count;

  // Calculate offset
  const offset = (page - 1) * limit;

  // Get paginated data
  const data = await db
    .select()
    .from(posts)
    .limit(limit)
    .offset(offset);

  // Calculate total pages
  const totalPages = Math.ceil(total / limit);

  return {
    data,
    total,
    page,
    limit,
    totalPages,
  };
}
