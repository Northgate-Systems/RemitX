-- RemitX initial schema. NOT APPLIED anywhere by this commit.
-- The owner applies it with `prisma migrate deploy` against a database
-- they provisioned, after testing on a throwaway database.
CREATE TYPE "KycStatus" AS ENUM ('pending','verified','rejected');
CREATE TYPE "TransactionStatus" AS ENUM ('pending','validating','confirmed','failed');
CREATE TYPE "EscrowStatus" AS ENUM ('locked','released','refunded','expired');
CREATE TABLE "users" (
 "id" TEXT NOT NULL, "email" TEXT NOT NULL, "firstName" TEXT NOT NULL, "lastName" TEXT NOT NULL,
 "passwordHash" TEXT NOT NULL, "stellarPublicKey" TEXT, "kycStatus" "KycStatus" NOT NULL DEFAULT 'pending',
 "sessionVersion" INTEGER NOT NULL DEFAULT 1, "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
 "lockedUntil" TIMESTAMP(3), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "users_pkey" PRIMARY KEY ("id"));
CREATE TABLE "transactions" (
 "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "fromAsset" TEXT NOT NULL, "toAsset" TEXT NOT NULL,
 "fromAmount" TEXT NOT NULL, "toAmount" TEXT, "recipientAddress" TEXT NOT NULL, "stellarTxHash" TEXT,
 "escrowId" TEXT, "status" "TransactionStatus" NOT NULL DEFAULT 'pending',
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "confirmedAt" TIMESTAMP(3),
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "transactions_pkey" PRIMARY KEY ("id"));
CREATE TABLE "rates" (
 "id" TEXT NOT NULL, "fromAsset" TEXT NOT NULL, "toAsset" TEXT NOT NULL, "rate" TEXT NOT NULL,
 "fetchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "rates_pkey" PRIMARY KEY ("id"));
CREATE TABLE "escrows" (
 "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "transactionId" TEXT NOT NULL, "contractAddress" TEXT NOT NULL,
 "senderAddress" TEXT NOT NULL, "recipientAddress" TEXT NOT NULL, "amount" TEXT NOT NULL, "asset" TEXT NOT NULL,
 "status" "EscrowStatus" NOT NULL DEFAULT 'locked', "depositTxHash" TEXT, "releaseTxHash" TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "expiresAt" TIMESTAMP(3) NOT NULL,
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "escrows_pkey" PRIMARY KEY ("id"));
CREATE TABLE "meta" ("key" TEXT NOT NULL, "value" TEXT NOT NULL, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "meta_pkey" PRIMARY KEY ("key"));
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "users_stellarPublicKey_key" ON "users"("stellarPublicKey");
CREATE UNIQUE INDEX "transactions_stellarTxHash_key" ON "transactions"("stellarTxHash");
CREATE INDEX "transactions_userId_idx" ON "transactions"("userId");
CREATE INDEX "transactions_status_idx" ON "transactions"("status");
CREATE UNIQUE INDEX "rates_fromAsset_toAsset_key" ON "rates"("fromAsset","toAsset");
CREATE UNIQUE INDEX "escrows_transactionId_key" ON "escrows"("transactionId");
CREATE INDEX "escrows_userId_idx" ON "escrows"("userId");
CREATE INDEX "escrows_senderAddress_idx" ON "escrows"("senderAddress");
CREATE INDEX "escrows_recipientAddress_idx" ON "escrows"("recipientAddress");
CREATE INDEX "escrows_status_idx" ON "escrows"("status");
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "escrows" ADD CONSTRAINT "escrows_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
