import { betterAuth } from "better-auth";
import { bearer } from "better-auth/plugins";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { Resend } from "resend";
import {
  createHttpClient,
  users,
  sessions,
  accounts,
  verifications,
} from "@estud/db";
import { syncUserToTxsureCustomer } from "./txsure";
import { joinWaitkitWaitlist } from "./waitkit";
import { sendTelegramNewUserAlert } from "./telegram";

const resend = new Resend(process.env.RESEND_API_KEY || "re_dummy_key_for_dev");

const db = createHttpClient();

const authSecret = process.env.BETTER_AUTH_SECRET;
if (!authSecret && process.env.NODE_ENV === "production") {
  throw new Error("BETTER_AUTH_SECRET must be set in production.");
}

const extraTrustedOrigins = (process.env.TRUSTED_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

export const auth = betterAuth({
  plugins: [bearer()],
  secret: authSecret || "dev_only_secret_replace_in_production_1234567890",
  baseURL:
    process.env.BETTER_AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ||
    "http://localhost:3000",
  trustedOrigins: [
    "http://localhost:3000",
    "http://localhost:8081",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:8081",
    process.env.BETTER_AUTH_URL || "",
    process.env.NEXT_PUBLIC_APP_URL || "",
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "",
    ...extraTrustedOrigins,
  ].filter(Boolean),
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
    },
  }),
  user: {
    additionalFields: {
      phoneNumber: {
        type: "string",
        required: false,
      },
      role: {
        type: "string",
        required: false,
        defaultValue: "student",
      },
      isPhoneVerified: {
        type: "boolean",
        required: false,
        defaultValue: false,
      },
      isActive: {
        type: "boolean",
        required: false,
        defaultValue: true,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // 1 day
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60, // 5 minutes fast cookie cache (avoids db roundtrip on every get-session)
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    async sendResetPassword(data) {
      if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY.startsWith("re_dummy")) {
        console.log(`[Dev] Password reset URL for ${data.user.email}: ${data.url}`);
        return;
      }
      try {
        await resend.emails.send({
          from: "Bekise Security <no-reply@bekise.et>",
          to: data.user.email,
          subject: "Reset your Bekise Password",
          html: `
            <div style="font-family: sans-serif; padding: 20px;">
              <h2>Reset Your Password</h2>
              <p>Click the link below to securely reset your Bekise student account password:</p>
              <p><a href="${data.url}" style="background: #16a34a; color: #fff; padding: 10px 20px; border-radius: 6px; text-decoration: none;">Reset Password</a></p>
              <p style="color: #666; font-size: 12px; margin-top: 30px;">If you did not request this, please ignore this email.</p>
            </div>
          `,
        });
      } catch (err) {
        console.error("[Auth] Resend email send failed gracefully:", err);
      }
    },
  },
  socialProviders:
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {},
  emailVerification: {
    sendOnSignUp: Boolean(
      process.env.RESEND_API_KEY && !process.env.RESEND_API_KEY.startsWith("re_dummy")
    ),
    async sendVerificationEmail(data) {
      if (!process.env.RESEND_API_KEY || process.env.RESEND_API_KEY.startsWith("re_dummy")) {
        console.log(`[Dev] Verification URL for ${data.user.email}: ${data.url}`);
        return;
      }
      try {
        await resend.emails.send({
          from: "Bekise Marketplace <verify@bekise.et>",
          to: data.user.email,
          subject: "Verify your Bekise Student Account",
          html: `
            <div style="font-family: sans-serif; padding: 20px;">
              <h2>Welcome to Bekise Ethiopia!</h2>
              <p>Please confirm your email address by clicking the link below:</p>
              <p><a href="${data.url}" style="background: #16a34a; color: #fff; padding: 10px 20px; border-radius: 6px; text-decoration: none;">Verify My Account</a></p>
            </div>
          `,
        });
      } catch (err) {
        console.error("[Auth] Resend verification email failed gracefully:", err);
      }
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          const phone =
            typeof (user as Record<string, unknown>).phoneNumber === "string"
              ? ((user as Record<string, unknown>).phoneNumber as string)
              : null;

          await Promise.allSettled([
            syncUserToTxsureCustomer({
              id: user.id,
              email: user.email,
              name: user.name,
              phoneNumber: phone,
              role:
                typeof (user as Record<string, unknown>).role === "string"
                  ? ((user as Record<string, unknown>).role as string)
                  : "student",
            }),
            joinWaitkitWaitlist({
              email: user.email,
              name: user.name,
              source: "bekise-signup",
            }).catch((err) => {
              console.warn("[Auth] WaitKit sync skipped:", err instanceof Error ? err.message : err);
            }),
            sendTelegramNewUserAlert({
              name: user.name,
              email: user.email,
              phone,
              source: "bekise-signup",
            }),
          ]);
        },
      },
    },
  },
});
