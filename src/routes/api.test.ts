import { describe, test, expect, beforeAll } from "bun:test";
import { db, designs, users } from "../db";
import { hashPassword } from "../lib/auth";

describe("API Integration Tests", () => {
  let testUser: any;
  let authToken: string;

  beforeAll(async () => {
    // Create a test user for authentication
    const [user] = await db
      .insert(users)
      .values({
        email: "test@example.com",
        passwordHash: await hashPassword("testpassword123"),
      })
      .returning();

    testUser = user;
  });

  test("Health check endpoint returns OK", async () => {
    const response = await fetch("http://localhost:3000/api/health");
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.status).toBe("ok");
    expect(data.version).toBeDefined();
  });

  test("Login with valid credentials returns token", async () => {
    const response = await fetch("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "test@example.com",
        password: "testpassword123",
      }),
    });

    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.token).toBeDefined();
    expect(data.user.email).toBe("test@example.com");

    authToken = data.token;
  });

  test("Login with invalid credentials returns error", async () => {
    const response = await fetch("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "test@example.com",
        password: "wrongpassword",
      }),
    });

    expect(response.status).toBe(401);
  });

  test("GET /api/designs returns list of designs", async () => {
    const response = await fetch("http://localhost:3000/api/designs?limit=5");
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.designs).toBeDefined();
    expect(Array.isArray(data.designs)).toBe(true);
    expect(data.pagination).toBeDefined();
  });

  test("GET /api/designs/:id returns single design", async () => {
    const response = await fetch("http://localhost:3000/api/designs/1");
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.design).toBeDefined();
    expect(data.design.id).toBe(1);
  });

  test("POST /api/designs requires authentication", async () => {
    const response = await fetch("http://localhost:3000/api/designs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: "test furniture piece",
      }),
    });

    expect(response.status).toBe(401);
  });
});
