import { resolveVerifiedUserId } from "../_shared/auth.ts";

Deno.test("resolveVerifiedUserId rejects requests without a bearer token", async () => {
  let verifierCalled = false;
  const userId = await resolveVerifiedUserId(null, async () => {
    verifierCalled = true;
    return "user-1";
  });

  if (userId !== null || verifierCalled) {
    throw new Error("A missing token must not resolve an identity.");
  }
});

Deno.test("resolveVerifiedUserId returns only the identity verified from the token", async () => {
  let verifiedToken = "";
  const userId = await resolveVerifiedUserId("Bearer valid-session", async (token) => {
    verifiedToken = token;
    return token === "valid-session" ? "verified-user" : null;
  });

  if (verifiedToken !== "valid-session" || userId !== "verified-user") {
    throw new Error("The caller identity must come from the verified session token.");
  }
});

Deno.test("resolveVerifiedUserId rejects invalid bearer tokens", async () => {
  const userId = await resolveVerifiedUserId("Bearer invalid-session", async () => null);
  if (userId !== null) throw new Error("An invalid token must not resolve an identity.");
});