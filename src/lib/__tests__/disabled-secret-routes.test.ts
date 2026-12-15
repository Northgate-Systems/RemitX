import { describe, expect, it } from "vitest";
import { POST as signAndSubmit } from "../../app/api/stellar/sign-and-submit/route";
import { POST as createAccount } from "../../app/api/stellar/account/route";

describe("server-side secret-key routes", () => {
  it("are gone, so the server never signs with or creates a secret key", async () => {
    expect((await signAndSubmit()).status).toBe(410);
    expect((await createAccount()).status).toBe(410);
  });
});
