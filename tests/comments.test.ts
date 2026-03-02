import { describe, it, expect, beforeEach } from "bun:test";
import { db } from "../src/db/index";
import { posts, comments } from "../src/db/schema";
import { eq } from "drizzle-orm";

// Reset database before EACH test — test isolation
beforeEach(async () => {
  await db.delete(comments);
  await db.delete(posts);
});

describe("Comments CRUD", () => {
  it("should insert a comment with a valid postId", async () => {
    // Create a post first
    const [post] = await db
      .insert(posts)
      .values({ title: "Test Post", content: "Content", author: "Alice" })
      .returning();

    // Insert a comment for this post
    const [comment] = await db
      .insert(comments)
      .values({
        postId: post.id,
        author: "Bob",
        body: "Great post!",
      })
      .returning();

    expect(comment.postId).toBe(post.id);
    expect(comment.author).toBe("Bob");
    expect(comment.body).toBe("Great post!");
    expect(comment.id).toBeDefined();
    expect(comment.createdAt).toBeDefined();

    // Verify comment was inserted
    const allComments = await db.select().from(comments);
    expect(allComments).toHaveLength(1);
  });

  it("should fail when inserting a comment with an invalid postId (FK violation)", async () => {
    // Try to insert a comment with a non-existent postId
    const invalidPostId = 9999;

    let errorThrown = false;
    try {
      await db
        .insert(comments)
        .values({
          postId: invalidPostId,
          author: "Bob",
          body: "This should fail",
        })
        .returning();
    } catch (error) {
      errorThrown = true;
      // Verify it's a foreign key constraint error
      expect(error instanceof Error).toBe(true);
      expect(error.message).toContain("FOREIGN KEY constraint failed");
    }

    expect(errorThrown).toBe(true);

    // Verify no comment was inserted
    const allComments = await db.select().from(comments);
    expect(allComments).toHaveLength(0);
  });

  it("should fail when deleting a post with comments (FK constraint without cascade)", async () => {
    // Create a post
    const [post] = await db
      .insert(posts)
      .values({ title: "Test Post", content: "Content", author: "Alice" })
      .returning();

    // Add comments to the post
    await db
      .insert(comments)
      .values([
        { postId: post.id, author: "Bob", body: "Comment 1" },
        { postId: post.id, author: "Charlie", body: "Comment 2" },
      ]);

    // Try to delete the post — should fail due to FK constraint
    let errorThrown = false;
    try {
      await db.delete(posts).where(eq(posts.id, post.id));
    } catch (error) {
      errorThrown = true;
      expect(error instanceof Error).toBe(true);
      expect(error.message).toContain("FOREIGN KEY constraint failed");
    }

    expect(errorThrown).toBe(true);

    // Post should still exist
    const allPosts = await db.select().from(posts);
    expect(allPosts).toHaveLength(1);

    // Comments should still exist
    const allComments = await db.select().from(comments);
    expect(allComments).toHaveLength(2);
  });

  it("should allow deleting a post after deleting its comments", async () => {
    // Create a post
    const [post] = await db
      .insert(posts)
      .values({ title: "Test Post", content: "Content", author: "Alice" })
      .returning();

    // Add comments to the post
    await db
      .insert(comments)
      .values([
        { postId: post.id, author: "Bob", body: "Comment 1" },
        { postId: post.id, author: "Charlie", body: "Comment 2" },
      ]);

    // Delete all comments for this post first
    await db.delete(comments).where(eq(comments.postId, post.id));

    // Now we should be able to delete the post
    const [deleted] = await db
      .delete(posts)
      .where(eq(posts.id, post.id))
      .returning();

    expect(deleted.id).toBe(post.id);

    // Verify both post and comments are deleted
    const allPosts = await db.select().from(posts);
    const allComments = await db.select().from(comments);
    expect(allPosts).toHaveLength(0);
    expect(allComments).toHaveLength(0);
  });

  it("should list comments for a specific post", async () => {
    // Create two posts
    const [post1] = await db
      .insert(posts)
      .values({ title: "Post 1", content: "Content 1", author: "Alice" })
      .returning();

    const [post2] = await db
      .insert(posts)
      .values({ title: "Post 2", content: "Content 2", author: "Bob" })
      .returning();

    // Add comments to both posts
    await db
      .insert(comments)
      .values([
        { postId: post1.id, author: "Charlie", body: "Comment on post 1" },
        { postId: post1.id, author: "David", body: "Another comment on post 1" },
        { postId: post2.id, author: "Eve", body: "Comment on post 2" },
      ]);

    // Query comments for post1 only
    const post1Comments = await db
      .select()
      .from(comments)
      .where(eq(comments.postId, post1.id));

    expect(post1Comments).toHaveLength(2);
    expect(post1Comments.every((c) => c.postId === post1.id)).toBe(true);
  });
});
