import { describe, it, expect, beforeEach } from "bun:test";
import { db } from "../src/db/index";
import { posts, comments } from "../src/db/schema";
import { getPaginatedPosts } from "../src/db/queries";

// Reset database before EACH test — test isolation
beforeEach(async () => {
  await db.delete(comments);
  await db.delete(posts);
});

describe("Pagination", () => {
  it("should return empty result when no posts exist", async () => {
    const result = await getPaginatedPosts(1, 10);

    expect(result.data).toHaveLength(0);
    expect(result.total).toBe(0);
    expect(result.page).toBe(1);
    expect(result.limit).toBe(10);
    expect(result.totalPages).toBe(0);
  });

  it("should return all posts on page 1 when total is less than limit", async () => {
    // Create 5 posts
    const postData = Array.from({ length: 5 }, (_, i) => ({
      title: `Post ${i + 1}`,
      content: `Content ${i + 1}`,
      author: "Alice",
    }));
    await db.insert(posts).values(postData);

    const result = await getPaginatedPosts(1, 10);

    expect(result.data).toHaveLength(5);
    expect(result.total).toBe(5);
    expect(result.page).toBe(1);
    expect(result.limit).toBe(10);
    expect(result.totalPages).toBe(1);
  });

  it("should paginate correctly with multiple pages", async () => {
    // Create 25 posts
    const postData = Array.from({ length: 25 }, (_, i) => ({
      title: `Post ${i + 1}`,
      content: `Content ${i + 1}`,
      author: "Alice",
    }));
    await db.insert(posts).values(postData);

    // Page 1 with limit 10
    const page1 = await getPaginatedPosts(1, 10);
    expect(page1.data).toHaveLength(10);
    expect(page1.total).toBe(25);
    expect(page1.totalPages).toBe(3);
    expect(page1.data[0].title).toBe("Post 1");
    expect(page1.data[9].title).toBe("Post 10");

    // Page 2 with limit 10
    const page2 = await getPaginatedPosts(2, 10);
    expect(page2.data).toHaveLength(10);
    expect(page2.totalPages).toBe(3);
    expect(page2.data[0].title).toBe("Post 11");
    expect(page2.data[9].title).toBe("Post 20");

    // Page 3 with limit 10
    const page3 = await getPaginatedPosts(3, 10);
    expect(page3.data).toHaveLength(5);
    expect(page3.totalPages).toBe(3);
    expect(page3.data[0].title).toBe("Post 21");
    expect(page3.data[4].title).toBe("Post 25");
  });

  it("should handle different limit values", async () => {
    // Create 20 posts
    const postData = Array.from({ length: 20 }, (_, i) => ({
      title: `Post ${i + 1}`,
      content: `Content ${i + 1}`,
      author: "Alice",
    }));
    await db.insert(posts).values(postData);

    // Test with limit 5
    const resultLimit5 = await getPaginatedPosts(1, 5);
    expect(resultLimit5.data).toHaveLength(5);
    expect(resultLimit5.limit).toBe(5);
    expect(resultLimit5.totalPages).toBe(4);

    // Test with limit 20
    const resultLimit20 = await getPaginatedPosts(1, 20);
    expect(resultLimit20.data).toHaveLength(20);
    expect(resultLimit20.totalPages).toBe(1);
  });

  it("should return empty data for page beyond total", async () => {
    // Create 10 posts
    const postData = Array.from({ length: 10 }, (_, i) => ({
      title: `Post ${i + 1}`,
      content: `Content ${i + 1}`,
      author: "Alice",
    }));
    await db.insert(posts).values(postData);

    // Request page 5 with limit 10 (only 1 page exists)
    const result = await getPaginatedPosts(5, 10);
    expect(result.data).toHaveLength(0);
    expect(result.total).toBe(10);
    expect(result.totalPages).toBe(1);
    expect(result.page).toBe(5);
  });

  it("should handle invalid page numbers by clamping to 1", async () => {
    // Create 5 posts
    const postData = Array.from({ length: 5 }, (_, i) => ({
      title: `Post ${i + 1}`,
      content: `Content ${i + 1}`,
      author: "Alice",
    }));
    await db.insert(posts).values(postData);

    // Request page 0 (invalid)
    const result = await getPaginatedPosts(0, 10);
    expect(result.page).toBe(1);
    expect(result.data).toHaveLength(5);
  });

  it("should handle invalid limit by using default of 10", async () => {
    // Create 5 posts
    const postData = Array.from({ length: 5 }, (_, i) => ({
      title: `Post ${i + 1}`,
      content: `Content ${i + 1}`,
      author: "Alice",
    }));
    await db.insert(posts).values(postData);

    // Request limit -10 (invalid) — should default to 10
    const result = await getPaginatedPosts(1, -10);
    expect(result.limit).toBe(10);
    expect(result.data).toHaveLength(5);
  });

  it("should return correct post order across pages", async () => {
    // Create 15 posts
    const postData = Array.from({ length: 15 }, (_, i) => ({
      title: `Post ${i + 1}`,
      content: `Content ${i + 1}`,
      author: "Alice",
    }));
    await db.insert(posts).values(postData);

    // Collect all posts across pages
    const allPostsTitles = [];
    for (let page = 1; page <= 3; page++) {
      const result = await getPaginatedPosts(page, 5);
      result.data.forEach((post) => allPostsTitles.push(post.title));
    }

    // Verify order is correct
    const expectedTitles = Array.from({ length: 15 }, (_, i) => `Post ${i + 1}`);
    expect(allPostsTitles).toEqual(expectedTitles);
  });

  it("should calculate totalPages correctly for edge cases", async () => {
    // Create 23 posts
    const postData = Array.from({ length: 23 }, (_, i) => ({
      title: `Post ${i + 1}`,
      content: `Content ${i + 1}`,
      author: "Alice",
    }));
    await db.insert(posts).values(postData);

    // 23 posts with limit 6 should give 4 pages (6, 6, 6, 5)
    const result = await getPaginatedPosts(1, 6);
    expect(result.totalPages).toBe(4);
    expect(Math.ceil(23 / 6)).toBe(4);
  });
});
