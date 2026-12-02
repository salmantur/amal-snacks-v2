// @vitest-environment node
import { expect, it } from "vitest"
import { readJsonBody } from "./json-request"

function request(body: BodyInit, headers?: HeadersInit) {
  return new Request("http://localhost", { method: "POST", body, headers })
}

it("reads valid JSON within its byte limit", async () => {
  await expect(readJsonBody(request('{"name":"شاي"}'), 32)).resolves.toEqual({ ok: true, data: { name: "شاي" } })
})

it("rejects bodies larger than the byte limit even without a length header", async () => {
  await expect(readJsonBody(request('"شاي"'), 6)).resolves.toEqual({ ok: false, status: 413 })
})

it("rejects malformed JSON and declared oversized bodies", async () => {
  await expect(readJsonBody(request("{"), 32)).resolves.toEqual({ ok: false, status: 400 })
  await expect(readJsonBody(request("{}", { "content-length": "33" }), 32)).resolves.toEqual({ ok: false, status: 413 })
})
