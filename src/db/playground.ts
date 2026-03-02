import { db } from "./index";
import { posts } from "./schema";
import { eq } from "drizzle-orm";

// Select all posts
console.log("--- All posts ---");
const allPosts = await db.select().from(posts);
console.log(allPosts);

// Select only published posts
console.log("\n--- Published posts ---");
const published = await db
  .select()
  .from(posts)
  .where(eq(posts.published, true));
console.log(published);

// Select specific columns
console.log("\n--- Titles only ---");
const titles = await db
  .select({ id: posts.id, title: posts.title })
  .from(posts);
console.log(titles);

// Update a post
console.log("\n--- Publishing draft post ---");
const updated = await db
  .update(posts)
  .set({ published: true })
  .where(eq(posts.published, false))
  .returning();
console.log("Updated:", updated);

// Delete a post (by id of the last one)
const last = allPosts[allPosts.length - 1];
console.log(`\n--- Deleting post ${last.id} ---`);
const deleted = await db
  .delete(posts)
  .where(eq(posts.id, last.id))
  .returning();
console.log("Deleted:", deleted);

// Final state
console.log("\n--- Final state ---");
const remaining = await db.select().from(posts);
console.log(remaining);