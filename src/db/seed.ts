import { db } from "./index";
import { posts, comments } from "./schema";

const seedPosts = [
  {
    title: "Getting Started with Drizzle ORM",
    content:
      "Drizzle ORM is a lightweight TypeScript ORM that lets you write database queries that look like SQL.",
    author: "Alice",
    published: true,
  },
  {
    title: "Understanding Database Migrations",
    content:
      "Migrations are versioned scripts that change your database structure. They ensure every environment has the same schema.",
    author: "Bob",
    published: true,
  },
  {
    title: "Draft: Advanced Query Patterns",
    content:
      "This post covers joins, aggregations, and subqueries in Drizzle.",
    author: "Alice",
    published: false,
  },
];

async function seed() {
  console.log("Seeding database...");

  // Clear existing data (comments first due to foreign key)
  await db.delete(comments);
  await db.delete(posts);

  // Insert seed data and get back the inserted rows (with their IDs)
  const insertedPosts = await db.insert(posts).values(seedPosts).returning();
  console.log(`Inserted ${insertedPosts.length} posts`);

  // Use actual post IDs for comments (IDs auto-increment, so we can't hardcode them)
  const seedComments = [
    { postId: insertedPosts[0].id, author: "Bob", body: "Great introduction! Very clear." },
    { postId: insertedPosts[0].id, author: "Charlie", body: "This helped me get started quickly." },
    { postId: insertedPosts[1].id, author: "Alice", body: "Migrations are so important for team work." },
  ];

  const insertedComments = await db.insert(comments).values(seedComments).returning();
  console.log(`Inserted ${insertedComments.length} comments`);

  console.log("Seeding complete.");
}

seed();