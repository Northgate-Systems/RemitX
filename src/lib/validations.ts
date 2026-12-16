import { z } from "zod";
import { getPasswordStrength, MIN_PASSWORD_SCORE } from "@/lib/password-strength";
import { isValidStellarPublicKey } from "@/lib/stellar-address";

export const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required").max(50),
    lastName: z.string().trim().min(1, "Last name is required").max(50),
    email: z.string().email("Invalid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password must be at most 128 characters")
      .refine((pw) => getPasswordStrength(pw).score >= MIN_PASSWORD_SCORE, {
        message:
          "Password is too weak - mix in uppercase, lowercase, numbers, and symbols (at least 3 of those 5 checks must pass)",
      }),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    turnstileToken: z.string().min(1, "Please complete the verification challenge"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
  turnstileToken: z.string().min(1, "Please complete the verification challenge"),
});

export const stellarSendSchema = z.object({
  fromAsset: z.string().min(1, "Source asset is required").max(10),
  toAsset: z.string().min(1, "Destination asset is required").max(10),
  amount: z
    .string()
    .regex(/^\d{1,18}(\.\d{1,7})?$/, "Amount must be a positive number with at most 7 decimals")
    .refine((a) => Number(a) > 0, "Amount must be greater than zero"),
  // The regex alone accepts any 56-char G-string, so a single mistyped
  // character sails through it; the checksum is what actually catches typos.
  recipientAddress: z
    .string()
    .regex(/^G[A-Z2-7]{55}$/, "Invalid Stellar public key")
    .refine(isValidStellarPublicKey, "Invalid Stellar public key (checksum failed)"),
});

const assetCode = z.string().trim().min(1).max(12).regex(/^[A-Za-z0-9]+$/, "Invalid asset code");

export const routeQuerySchema = z.object({
  from: assetCode,
  to: assetCode,
  amount: z
    .string()
    .regex(/^\d{1,18}(\.\d{1,7})?$/, "Amount must be a positive number with at most 7 decimals")
    .refine((a) => Number(a) > 0, "Amount must be greater than zero"),
});

/** Ids this app actually creates: uuid, tx_ prefixed memory id, or Prisma cuid. */
export const transactionIdValue = z.string().max(128).refine(
  (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
    || /^tx_[A-Za-z0-9_-]{1,100}$/.test(v)
    || /^c[a-z0-9]{24}$/.test(v),
  "Invalid transaction ID"
);

export const stellarSubmitSchema = z.object({
  signedXdr: z.string().min(1, "Signed XDR is required").max(32768),
  transactionId: transactionIdValue,
});

export const rateQuerySchema = z.object({
  from: z.string().min(1).max(10),
  to: z.string().min(1).max(10),
});

export const transactionIdSchema = z.object({
  id: transactionIdValue,
});