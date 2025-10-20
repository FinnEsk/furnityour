import { describe, test, expect } from "bun:test";
import { isValidEmail, isValidPassword, hashPassword, verifyPassword } from "./auth";

describe("Auth utilities", () => {
  describe("Email validation", () => {
    test("validates correct email formats", () => {
      expect(isValidEmail("user@example.com")).toBe(true);
      expect(isValidEmail("test.user@domain.co.uk")).toBe(true);
      expect(isValidEmail("name+tag@email.com")).toBe(true);
    });

    test("rejects invalid email formats", () => {
      expect(isValidEmail("notanemail")).toBe(false);
      expect(isValidEmail("@example.com")).toBe(false);
      expect(isValidEmail("user@")).toBe(false);
      expect(isValidEmail("user @example.com")).toBe(false);
    });
  });

  describe("Password validation", () => {
    test("validates passwords with 8+ characters", () => {
      expect(isValidPassword("password123")).toBe(true);
      expect(isValidPassword("12345678")).toBe(true);
      expect(isValidPassword("verylongpassword")).toBe(true);
    });

    test("rejects passwords with less than 8 characters", () => {
      expect(isValidPassword("short")).toBe(false);
      expect(isValidPassword("1234567")).toBe(false);
      expect(isValidPassword("")).toBe(false);
    });
  });

  describe("Password hashing and verification", () => {
    test("hashes password and verifies correctly", async () => {
      const password = "mysecretpassword";
      const hash = await hashPassword(password);

      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(0);

      const isValid = await verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    test("rejects incorrect password", async () => {
      const password = "mysecretpassword";
      const hash = await hashPassword(password);

      const isValid = await verifyPassword("wrongpassword", hash);
      expect(isValid).toBe(false);
    });
  });
});
