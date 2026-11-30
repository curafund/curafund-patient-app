import { describe, expect, it } from "vitest";
import { checkSponsorRequest, sep7TxUri, sponsorMessage } from "@/lib/sponsor";

const PATIENT = "GA32L3VJ6VEFCKAWIA5L6OTNXX7YB6QVNQQOAYCR232YHXN6OWFN7AKE";
const SPONSOR = "GCB3OXXCA7ZO3DWCOBGJNILSBQFBHOPTULH7VUO7N4QIYLZWCKHX2EDB";

describe("checkSponsorRequest", () => {
  it("accepts a valid sponsor and a positive amount", () => {
    expect(checkSponsorRequest(` ${SPONSOR.toLowerCase()} `, PATIENT, 100_000_000n)).toBeNull();
  });

  it("names what is wrong", () => {
    expect(checkSponsorRequest("GABC", PATIENT, 1n)).toBe("sponsor-address");
    expect(checkSponsorRequest("CB24MO77HLJ7CSOJ22BCDFU2HTKCEEUO7JPEIP6TZGEEIYIZGXC74IZ6", PATIENT, 1n)).toBe("sponsor-address");
    expect(checkSponsorRequest(PATIENT, PATIENT, 1n)).toBe("same-as-patient");
    expect(checkSponsorRequest(SPONSOR, PATIENT, null)).toBe("amount");
    expect(checkSponsorRequest(SPONSOR, PATIENT, 0n)).toBe("amount");
  });
});

describe("sep7TxUri", () => {
  it("builds a web+stellar:tx link with every value encoded", () => {
    const uri = sep7TxUri("AAAA+/=", "Test SDF Network ; September 2015", sponsorMessage(100_000_000n, "USDC"));
    expect(uri).toBe(
      "web+stellar:tx?xdr=AAAA%2B%2F%3D&network_passphrase=Test%20SDF%20Network%20%3B%20September%202015&msg=CuraFund%3A%20add%2010.00%20USDC%20to%20a%20health%20plan",
    );
    const params = new URLSearchParams(uri.slice("web+stellar:tx?".length));
    expect(params.get("xdr")).toBe("AAAA+/=");
  });

  it("keeps the message within SEP-7's 300 characters", () => {
    const uri = sep7TxUri("AAAA", "Test SDF Network ; September 2015", "x".repeat(400));
    expect(new URLSearchParams(uri.split("?")[1]).get("msg")).toHaveLength(300);
  });
});
