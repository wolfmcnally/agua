import {
  canonicalLocaleTag,
  DEFAULT_LOCALE_TAG,
  IString,
  type LocaleTag,
} from "./IString.js";

/** A half-open range of UTF-16 code-unit offsets into the source text. */
export interface SourceSpan {
  start: number;
  end: number;
}

/** One `<string>~<tag>` segment, or the single plain string of a literal. */
export interface IStringLiteralSegment {
  /** The quoted string, including its quotes. */
  text: SourceSpan;
  /** The tag after `~`, or `null` for a plain string. */
  tag: SourceSpan | null;
  /** The segment's canonical locale. */
  locale: LocaleTag;
}

export interface IStringLiteralRead {
  value: IString;
  start: number;
  /** Offset just past the literal; trailing whitespace is not consumed. */
  end: number;
  segments: IStringLiteralSegment[];
}

/** A literal that cannot be read, with the offset where reading failed. */
export class IStringLiteralError extends Error {
  readonly offset: number;

  constructor(message: string, offset: number) {
    super(message);
    this.name = "IStringLiteralError";
    this.offset = offset;
  }
}

const STRING = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/y;
// A tilde separates a string from its locale only when a tag follows it directly.
const SEPARATOR = /~(?=[A-Za-z0-9])/y;
const TAG = /[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*/y;
// Breaks: whitespace, newlines and semicolons, allowed around separators and between segments.
const BREAKS = /[\s;]*/y;

function matchAt(pattern: RegExp, source: string, offset: number) {
  pattern.lastIndex = offset;
  return pattern.exec(source);
}

function skipBreaks(source: string, offset: number): number {
  return offset + (matchAt(BREAKS, source, offset)?.[0].length ?? 0);
}

function readString(
  source: string,
  offset: number,
): { value: string; span: SourceSpan } | undefined {
  const match = matchAt(STRING, source, offset);
  if (!match) {
    return undefined;
  }
  const text = match[0];
  // Quoted strings are JSON strings; a single-quoted one has its double quotes escaped.
  const json = text.startsWith("'")
    ? `"${text.slice(1, -1).replace(/"/g, '\\"')}"`
    : text;
  try {
    return {
      value: JSON.parse(json) as string,
      span: { start: offset, end: offset + text.length },
    };
  } catch {
    return undefined;
  }
}

/**
 * Reads one IString literal that starts exactly at `offset`, such as
 * `'Hello'~en-US 'Olá'~pt-BR` or a plain `'Hello'` meaning `en-US`.
 *
 * @throws {IStringLiteralError} With the offset where reading failed.
 */
export function readIStringLiteral(
  source: string,
  offset = 0,
): IStringLiteralRead {
  const first = readString(source, offset);
  if (!first) {
    throw new IStringLiteralError("Expected string literal", offset);
  }
  const afterFirst = skipBreaks(source, first.span.end);
  if (!matchAt(SEPARATOR, source, afterFirst)) {
    return {
      value: new IString(first.value),
      start: offset,
      end: first.span.end,
      segments: [{ text: first.span, tag: null, locale: DEFAULT_LOCALE_TAG }],
    };
  }

  const segments: IStringLiteralSegment[] = [];
  const variants = new Map<LocaleTag, string>();
  const readTag = (text: { value: string; span: SourceSpan }, at: number) => {
    const raw = matchAt(TAG, source, at)?.[0] ?? "";
    const span = { start: at, end: at + raw.length };
    let locale: LocaleTag;
    try {
      locale = canonicalLocaleTag(raw);
    } catch {
      throw new IStringLiteralError(`Invalid locale tag: ${raw}`, at);
    }
    if (variants.has(locale)) {
      throw new IStringLiteralError(`Duplicate locale variant: ${locale}`, at);
    }
    variants.set(locale, text.value);
    segments.push({ text: text.span, tag: span, locale });
    return span.end;
  };

  let end = readTag(first, afterFirst + 1);
  for (;;) {
    const next = skipBreaks(source, end);
    const text = readString(source, next);
    if (!text) {
      break;
    }
    const separator = skipBreaks(source, text.span.end);
    if (!matchAt(SEPARATOR, source, separator)) {
      throw new IStringLiteralError(
        "Expected ~locale after IString segment",
        text.span.start,
      );
    }
    end = readTag(text, separator + 1);
  }

  return { value: new IString(variants), start: offset, end, segments };
}

/**
 * Parses text that is exactly one IString literal, apart from surrounding breaks
 * (whitespace, newlines and semicolons).
 *
 * @throws {IStringLiteralError} With the offset where parsing failed.
 */
export function parseIStringLiteral(text: string): IString {
  try {
    const read = readIStringLiteral(text, skipBreaks(text, 0));
    const rest = skipBreaks(text, read.end);
    if (rest !== text.length) {
      throw new IStringLiteralError(
        "Unexpected content after IString literal",
        rest,
      );
    }
    return read.value;
  } catch (error) {
    if (error instanceof IStringLiteralError) {
      throw new IStringLiteralError(
        `Failed to parse IString literal: ${error.message}`,
        error.offset,
      );
    }
    throw error;
  }
}
