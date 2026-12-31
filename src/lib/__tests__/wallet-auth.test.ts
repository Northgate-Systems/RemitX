import { describe, it, expect } from "vitest";
import { Keypair, Networks, TransactionBuilder } from "@stellar/stellar-sdk";
import { createChallenge, verifyChallenge } from "../wallet-auth";

function sign(xdr: string, kp: Keypair): string {
  const tx = TransactionBuilder.fromXDR(xdr, Networks.TESTNET);
  tx.sign(kp);
  return tx.toXDR();
}

describe("SEP-10 wallet authentication", () => {
  it("accepts a challenge signed by the requesting account", async() => {
    const client = Keypair.random();
    const { transaction } = createChallenge(client.publicKey());
    expect((await verifyChallenge(sign(transaction, client))).account).toBe(client.publicKey());
  });

  it("rejects a challenge that was never signed by the wallet", async () => {
    const client = Keypair.random();
    const { transaction } = createChallenge(client.publicKey());

    await expect(verifyChallenge(transaction)).rejects.toThrow();
  });

  it("rejects a challenge signed by a different key", async () => {
    const client = Keypair.random();
    const attacker = Keypair.random();

    const { transaction } = createChallenge(client.publicKey());

    await expect(
      verifyChallenge(sign(transaction, attacker))
    ).rejects.toThrow();
  });

  it("rejects replay of an already-used challenge", async () => {
    const client = Keypair.random();

    const signed = sign(
      createChallenge(client.publicKey()).transaction,
      client
    );

    await verifyChallenge(signed);

    await expect(verifyChallenge(signed)).rejects.toThrow(
      "Challenge already used"
    );
  });

  it("rejects garbage input", async () => {
    await expect(verifyChallenge("not-xdr")).rejects.toThrow();
  });
});
