import { describe, expect, it } from "vitest";
import { decodePayload, encodePayload, sealedFiles } from "./sealed-chat";

const plan = { id: "f1", name: "Gehaltsliste.pdf", type: "application/pdf", size: 1200 };

describe("confidential chat payload", () => {
  it("is the bare text without files, as older messages are", () => {
    expect(encodePayload("Hallo", [])).toBe("Hallo");
    expect(decodePayload("Hallo")).toEqual({ text: "Hallo", files: [], format: null });
  });

  it("carries the real names of the files", () => {
    const plain = encodePayload("Anbei", [{ ...plan, thumb: true }]);
    expect(decodePayload(plain)).toEqual({ text: "Anbei", files: [plan], format: null });
  });

  it("keeps a text that only looks like the format", () => {
    expect(decodePayload('{"kontext-sealed": kaputt')).toEqual({
      text: '{"kontext-sealed": kaputt',
      files: [],
      format: null,
    });
  });

  it("shows only files the server attached to the message", () => {
    const payload = { text: "", files: [plan, { ...plan, id: "fremd" }], format: null };
    expect(sealedFiles(payload, [{ ...plan, name: "verschlüsselt" }])).toEqual([plan]);
  });

  it("reads payloads from before the format marker as having none", () => {
    // What older apps sealed: plain text, and JSON with files but no format.
    const oldJson = JSON.stringify({ "kontext-sealed": 1, text: "**kein Format**", files: [plan] });
    expect(decodePayload(oldJson)).toEqual({
      text: "**kein Format**",
      files: [plan],
      format: null,
    });
    expect(decodePayload("**auch nicht**")).toEqual({
      text: "**auch nicht**",
      files: [],
      format: null,
    });
    const unknown = JSON.stringify({ "kontext-sealed": 1, text: "x", format: "html", files: [] });
    expect(decodePayload(unknown).format).toBeNull();
  });

  it("seals a marked message without files as JSON, an unmarked one as the bare text", () => {
    expect(JSON.parse(encodePayload("**Intern**", [], "markdown"))).toEqual({
      "kontext-sealed": 1,
      text: "**Intern**",
      format: "markdown",
      files: [],
    });
    expect(encodePayload("Hallo", [], null)).toBe("Hallo");
  });

  it("holds the format marker inside the encrypted payload", () => {
    expect(decodePayload(encodePayload("**Intern**", [], "markdown"))).toEqual({
      text: "**Intern**",
      files: [],
      format: "markdown",
    });
  });
});
