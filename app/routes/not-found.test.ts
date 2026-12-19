import { describe, expect, it } from "vitest";
import { loader } from "./not-found";

describe("not-found wildcard route", () => {
  it("throws an HTTP 404 response for unknown paths", () => {
    try {
      loader();
    } catch (error) {
      expect(error).toBeInstanceOf(Response);
      if (error instanceof Response) {
        expect(error.status).toBe(404);
        expect(error.statusText).toBe("Not Found");
      }
      return;
    }

    throw new Error("Expected the not-found loader to throw a 404 response.");
  });
});
