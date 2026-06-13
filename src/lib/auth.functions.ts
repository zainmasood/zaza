import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getDb } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit.server";
import { getProfileEmailByPhone } from "@/lib/db/repositories/profiles";

const resolveLoginSchema = z.object({
  identifier: z.string().trim().min(3).max(255),
});

const GENERIC_LOGIN_ERROR = "بيانات الدخول غير صحيحة";

export const resolveEmailByIdentifier = createServerFn({ method: "POST" })
  .inputValidator((input) => resolveLoginSchema.parse(input))
  .handler(async ({ data }) => {
    const identifier = data.identifier.trim().toLowerCase();
    const rateKey = `login-resolve:${identifier}`;

    if (!checkRateLimit(rateKey, 10, 60_000)) {
      throw new Error(GENERIC_LOGIN_ERROR);
    }

    if (identifier.includes("@")) {
      return { email: identifier };
    }

    const db = getDb();
    const email = getProfileEmailByPhone(db, identifier);
    if (!email) {
      throw new Error(GENERIC_LOGIN_ERROR);
    }

    return { email };
  });
