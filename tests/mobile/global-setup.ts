import { mkdir, writeFile } from "node:fs/promises";
import { encode } from "next-auth/jwt";


/** A signed in session for a test account, so pages behind sign in can be checked without Google. */
export const TEST_USER = { name: "Mobile Tester", email: "mobile-test@ratemycaffeine.test" };
export const AUTH_FILE = "tests/mobile/.auth/user.json";

export default async function globalSetup() {
  for (const f of [".env", ".env.local"]) {
    try {
      process.loadEnvFile(f);
    } catch {}
  }
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("NEXTAUTH_SECRET is missing. Signed in tests need it in .env.");
  const base = new URL(process.env.PW_BASE_URL ?? "http://localhost:3000");
  const token = await encode({ token: { ...TEST_USER, sub: "mobile-test" }, secret, maxAge: 60 * 60 * 24 });
  await mkdir("tests/mobile/.auth", { recursive: true });
  await writeFile(
    AUTH_FILE,
    JSON.stringify({
      cookies: [
        {
          name: "next-auth.session-token",
          value: token,
          domain: base.hostname,
          path: "/",
          expires: Math.floor(Date.now() / 1000) + 86400,
          httpOnly: true,
          secure: false,
          sameSite: "Lax",
        },
      ],
      origins: [],
    })
  );
}
