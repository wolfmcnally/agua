import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  IStringLiteralError,
  parseIStringLiteral,
  readIStringLiteral,
  zIString,
} from "@wolfmcnally/istring";

const json = (text: string) =>
  JSON.stringify(parseIStringLiteral(text).toJSON());
const refusal = (text: string) => {
  try {
    parseIStringLiteral(text);
  } catch (error) {
    assert.ok(
      error instanceof IStringLiteralError,
      `NOT A LITERAL ERROR: ${text}`,
    );
    return { message: error.message, offset: error.offset };
  }
  assert.fail(`LITERAL ACCEPTED: ${text}`);
};

// Plain and multi-locale literal cases.
describe("parseIStringLiteral original cases", () => {
  it("parses a simple single-language IString", () => {
    assert.equal(parseIStringLiteral(`'Hello'`).get("en-US"), "Hello");
  });

  it("parses a multi-language IString", () => {
    const result = parseIStringLiteral(
      `'Red'~en-US 'Rojo'~es-ES 'Rot'~de-DE 'Rouge'~fr-FR 'Красный'~ru-RU 'लाल'~hi-IN '빨간색'~ko-KR 'แดง'~th-TH '赤'~ja-JP '红色'~zh-CN 'אדום'~he-IL 'أحمر'~ar-SA`,
    );
    const expected: [string, string][] = [
      ["en-US", "Red"],
      ["es-ES", "Rojo"],
      ["de-DE", "Rot"],
      ["fr-FR", "Rouge"],
      ["ru-RU", "Красный"],
      ["hi-IN", "लाल"],
      ["ko-KR", "빨간색"],
      ["th-TH", "แดง"],
      ["ja-JP", "赤"],
      ["zh-CN", "红色"],
      ["he-IL", "אדום"],
      ["ar-SA", "أحمر"],
    ];
    for (const [tag, text] of expected) {
      assert.equal(
        result.get(tag),
        text,
        `MULTI-LANGUAGE VARIANT LOST: ${tag}`,
      );
    }
  });

  it("handles spaces, punctuation and escapes inside strings", () => {
    const result = parseIStringLiteral(
      `'Hello, World!'~en-US 'Línea 1\\nLínea 2'~es-ES`,
    );
    assert.equal(result.get("en-US"), "Hello, World!");
    assert.equal(result.get("es-ES"), "Línea 1\nLínea 2");
  });

  it("refuses non-literals and malformed tags", () => {
    assert.throws(() => parseIStringLiteral("invalid"), IStringLiteralError);
    assert.throws(() => parseIStringLiteral(""), IStringLiteralError);
    assert.throws(
      () => parseIStringLiteral(`'Hello'~invalid-locale-tag`),
      IStringLiteralError,
    );
  });
});

describe("literal wire forms", () => {
  it("keeps the existing JSON forms byte for byte", () => {
    const cases: [string, string][] = [
      [`'Hello'`, `"Hello"`],
      [`"Hello"`, `"Hello"`],
      [`'Hello'~en-US`, `"Hello"`],
      [`'Olá'~pt-BR`, `{"variants":{"pt-BR":"Olá"}}`],
      [
        `'Hello'~en-US 'Olá'~pt-BR`,
        `{"variants":{"en-US":"Hello","pt-BR":"Olá"}}`,
      ],
      [`''~en-US 'Oi'~pt-BR`, `{"variants":{"en-US":"","pt-BR":"Oi"}}`],
      [`''`, `""`],
    ];
    for (const [text, expected] of cases) {
      assert.equal(json(text), expected, `WIRE FORM CHANGED: ${text}`);
    }
  });

  it("unescapes quotes and escapes as the source did", () => {
    assert.equal(parseIStringLiteral(`"say \\"hi\\""`).get(), 'say "hi"');
    assert.equal(parseIStringLiteral(`'a"b'`).get(), 'a"b');
    assert.equal(parseIStringLiteral(`'\\u00e9'`).get(), "é");
    assert.equal(parseIStringLiteral(`'line\\nbreak'`).get(), "line\nbreak");
    for (const text of [`'it\\'s'`, `'a\\"b'`]) {
      assert.deepEqual(
        refusal(text),
        {
          message: "Failed to parse IString literal: Expected string literal",
          offset: 0,
        },
        `ESCAPE ACCEPTED: ${text}`,
      );
    }
  });

  it("canonicalizes tags, accepts extensions and refuses duplicates", () => {
    assert.equal(json(`'x'~EN-us`), `"x"`, "CASE NOT CANONICAL");
    assert.equal(json(`'x'~zh-hant-tw`), `{"variants":{"zh-Hant-TW":"x"}}`);
    assert.equal(json(`'x'~iw`), `{"variants":{"he":"x"}}`);
    assert.equal(
      json(`'x'~th-TH-u-ca-gregory`),
      `{"variants":{"th-TH-u-ca-gregory":"x"}}`,
      "UNICODE EXTENSION REFUSED IN A LITERAL",
    );
    assert.deepEqual(refusal(`'x'~en-abcde-abcde`), {
      message:
        "Failed to parse IString literal: Invalid locale tag: en-abcde-abcde",
      offset: 4,
    });
    assert.deepEqual(refusal(`'x'~en-us 'y'~en-US`), {
      message:
        "Failed to parse IString literal: Duplicate locale variant: en-US",
      offset: 14,
    });
  });

  it("allows whitespace and newlines before a tilde and between segments", () => {
    assert.equal(
      json(`'x'~en-US\n'y'~fr`),
      `{"variants":{"en-US":"x","fr":"y"}}`,
    );
    assert.equal(json(`'x'\n  ~fr`), `{"variants":{"fr":"x"}}`);
  });

  it("refuses a segment without its tag", () => {
    assert.deepEqual(refusal(`'x'~en-US 'y'`), {
      message:
        "Failed to parse IString literal: Expected ~locale after IString segment",
      offset: 10,
    });
  });

  it("refuses trailing content the source silently dropped", () => {
    for (const [text, offset] of [
      [`'x'~en-US trailing`, 10],
      [`'x'~en_US`, 6],
      [`'x' ~ en-US`, 4],
    ] as const) {
      assert.deepEqual(
        refusal(text),
        {
          message:
            "Failed to parse IString literal: Unexpected content after IString literal",
          offset,
        },
        `TRAILING CONTENT ACCEPTED: ${text}`,
      );
    }
    assert.equal(
      json(`  'x'~fr  `),
      `{"variants":{"fr":"x"}}`,
      "SURROUNDING WHITESPACE REFUSED",
    );
  });
});

describe("readIStringLiteral", () => {
  it("reports the spans of every segment from an offset", () => {
    const source = `title: 'Hi'~en-US 'Olá'~pt-BR; rest`;
    const read = readIStringLiteral(source, 7);
    assert.equal(read.start, 7);
    assert.equal(read.end, 29, "LITERAL END WRONG");
    assert.deepEqual(
      read.segments,
      [
        {
          text: { start: 7, end: 11 },
          tag: { start: 12, end: 17 },
          locale: "en-US",
        },
        {
          text: { start: 18, end: 23 },
          tag: { start: 24, end: 29 },
          locale: "pt-BR",
        },
      ],
      "SEGMENT SPANS WRONG",
    );
  });

  it("reports a plain string with no tag span", () => {
    const read = readIStringLiteral(`'Hi' rest`);
    assert.equal(read.end, 4);
    assert.deepEqual(read.segments, [
      { text: { start: 0, end: 4 }, tag: null, locale: "en-US" },
    ]);
  });

  it("reports errors at their exact offset without the standalone prefix", () => {
    assert.throws(
      () => readIStringLiteral(`x = 'a'~iw-IL 'b'~he-IL`, 4),
      (error: unknown) =>
        error instanceof IStringLiteralError &&
        error.message === "Duplicate locale variant: he-IL" &&
        error.offset === 18,
      "ERROR OFFSET WRONG",
    );
  });
});

describe("round-trips", () => {
  it("round-trips unshipped tags through the literal and JSON", () => {
    for (const text of [
      `'Olá'~pt-BR`,
      `'x'~zh-Hant-TW`,
      `'Salam'~fa-IR 'Hi'~en-US`,
    ]) {
      const value = parseIStringLiteral(text);
      assert.ok(
        parseIStringLiteral(value.toString()).equals(value),
        `LITERAL ROUND-TRIP LOST: ${text}`,
      );
      assert.ok(
        zIString
          .parse(JSON.parse(JSON.stringify(value.toJSON())))
          .equals(value),
        `JSON ROUND-TRIP LOST: ${text}`,
      );
    }
  });
});

describe("breaks", () => {
  it("treats semicolons like newlines between segments and around a literal", () => {
    assert.equal(
      json(`'Hello'~en-US;'Bonjour'~fr-FR`),
      `{"variants":{"en-US":"Hello","fr-FR":"Bonjour"}}`,
      "SEMICOLON BREAK DROPPED A VARIANT",
    );
    assert.equal(
      json(`;'x'~fr;`),
      `{"variants":{"fr":"x"}}`,
      "SURROUNDING BREAKS REFUSED",
    );
    assert.equal(
      readIStringLiteral(`'x'~fr; next`).end,
      6,
      "READER CONSUMED A TRAILING BREAK",
    );
  });
});
