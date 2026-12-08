import { describe, it } from "node:test"
import assert from "node:assert/strict"
import { isBlockedIp, normalizePublicUrl, assertPublicDns, isPermittedHost } from "../src/security.mjs"

describe("safe public targets", () => {
  it("accepts ordinary public HTTPS URLs", () => {
    assert.equal(normalizePublicUrl("https://www.anadolu.edu.tr/").hostname, "www.anadolu.edu.tr")
  })
  it("blocks untrusted schemes, credentials, IP targets and internal hostnames", () => {
    for (const s of [
      "http://127.0.0.1/", "http://192.168.1.1/", "http://[::1]/",
      "http://localhost/", "file:///etc/passwd", "https://user:password@example.com",
      "http://host.local", "https://host.internal", "http://example.com:1234",
    ]) {
      assert.throws(() => normalizePublicUrl(s), undefined, s)
    }
  })
  it("rejects private, link-local, metadata and reserved resolved addresses", () => {
    for (const ip of ["10.0.0.1", "172.16.0.1", "192.168.1.1", "169.254.169.254",
      "127.0.0.1", "100.64.0.1", "192.0.2.1", "::1", "fd00::1", "::ffff:127.0.0.1"]) {
      assert.equal(isBlockedIp(ip), true, ip)
    }
    assert.equal(isBlockedIp("8.8.8.8"), false)
    assert.equal(isBlockedIp("2606:4700:4700::1111"), false)
  })
  it("checks every DNS answer", async () => {
    const url = normalizePublicUrl("https://www.anadolu.edu.tr")
    await assert.rejects(
      () => assertPublicDns(url, async () => [{ address: "8.8.8.8" }, { address: "10.0.0.1" }]),
      /DNS/
    )
    await assertPublicDns(url, async () => [{ address: "8.8.8.8" }])
  })
  it("limits redirects and subresources to original host family", () => {
    assert.equal(isPermittedHost("www.turkiye.gov.tr", "turkiye.gov.tr"), true)
    assert.equal(isPermittedHost("evil.com", "turkiye.gov.tr"), false)
    assert.equal(isPermittedHost("turkiye.gov.tr.evil.com", "turkiye.gov.tr"), false)
  })
})
