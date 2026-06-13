const secret = process.env.JWT_SECRET;
const insecureDefaults = new Set([
  "change-me-in-production",
  "replace-with-a-strong-secret",
  "your-secret-key",
]);

if (!secret) {
  throw new Error("Environment variable JWT_SECRET is required.");
}

if (insecureDefaults.has(secret.trim())) {
  throw new Error("JWT_SECRET must be changed from the default placeholder value.");
}

if (process.env.NODE_ENV === "production" && secret.length < 32) {
  throw new Error("JWT_SECRET must be at least 32 characters in production.");
}

export const JWT_SECRET = secret;
export const JWT_EXPIRES_IN = "7d";
export const SESSION_COOKIE = "session";
