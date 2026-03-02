import { describe, it, expect, beforeEach } from "bun:test";
import { db } from "../src/db/index";
import { posts, comments } from "../src/db/schema";
import { eq } from "drizzle-orm";

const seedData = [
  { title: "First Post", content: "Content 1", author: "Alice", published: true },
  { title: "Second Post", content: "Content 2", author: "Bob", published: false },
];

// Reset database before EACH test — test isolation
beforeEach(async () => {
  await db.delete(comments);
  await db.delete(posts);
  await db.insert(posts).values(seedData);
});

describe("Posts CRUD", () => {
  it("should list all posts", async () => {
    const result = await db.select().from(posts);
    expect(result).toHaveLength(2);
  });

  it("should create a new post", async () => {
    const [newPost] = await db
      .insert(posts)
      .values({ title: "New Post", content: "New content", author: "Charlie" })
      .returning();

    expect(newPost.title).toBe("New Post");
    expect(newPost.id).toBeDefined();
    expect(newPost.published).toBe(false); // default value

    const all = await db.select().from(posts);
    expect(all).toHaveLength(3);
  });

  it("should filter published posts", async () => {
    const published = await db
      .select()
      .from(posts)
      .where(eq(posts.published, true));

    expect(published).toHaveLength(1);
    expect(published[0].title).toBe("First Post");
  });

  it("should update a post", async () => {
    const allPosts = await db.select().from(posts);
    const firstPost = allPosts[0];

    const [updated] = await db
      .update(posts)
      .set({ title: "Updated Title" })
      .where(eq(posts.id, firstPost.id))
      .returning();

    expect(updated.title).toBe("Updated Title");
    expect(updated.content).toBe("Content 1"); // unchanged
  });

  it("should delete a post", async () => {
    const allPosts = await db.select().from(posts);
    const firstPost = allPosts[0];

    const [deleted] = await db
      .delete(posts)
      .where(eq(posts.id, firstPost.id))
      .returning();

    expect(deleted.title).toBe("First Post");

    const remaining = await db.select().from(posts);
    expect(remaining).toHaveLength(1);
  });

  it("should not affect other tests (isolation check)", async () => {
    // This test runs after the delete test, but should still see 2 posts
    // because beforeEach resets the database
    const result = await db.select().from(posts);
    expect(result).toHaveLength(2);
  });
});