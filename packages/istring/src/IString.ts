import { z } from "zod";

/** A canonical Unicode locale identifier, as `Intl.getCanonicalLocales` returns it. */
export type LocaleTag = string;

/** The locale a plain string means. */
export const DEFAULT_LOCALE_TAG: LocaleTag = "en-US";

/**
 * Validates and canonicalizes a locale tag with `Intl`'s identifier rules.
 *
 * @throws {RangeError} When `Intl` refuses the tag.
 */
export function canonicalLocaleTag(tag: string): LocaleTag {
  let canonical: string[];
  try {
    canonical = Intl.getCanonicalLocales(tag);
  } catch {
    throw new RangeError(`Invalid locale tag: ${tag}`);
  }
  const first = canonical[0];
  if (first === undefined) {
    throw new RangeError(`Invalid locale tag: ${tag}`);
  }
  return first;
}

// One canonical map for every input path: each tag is canonicalized once, and two
// spellings of the same tag are refused rather than silently merged.
function canonicalVariants(
  entries: Iterable<[string, string]>,
): Map<LocaleTag, string> {
  const variants = new Map<LocaleTag, string>();
  for (const [tag, value] of entries) {
    const canonical = canonicalLocaleTag(tag);
    if (variants.has(canonical)) {
      throw new Error(`Duplicate locale variant: ${canonical}`);
    }
    variants.set(canonical, value);
  }
  return variants;
}

export interface IStringObject {
  variants: Record<string, string>;
  description?: string;
}

export type IStringMap = Map<LocaleTag, string>;

export type IStringTuples = [LocaleTag, string][];

export type IStringVariants =
  IString | IStringMap | IStringTuples | IStringObject | string;

/**
 * Represents an immutable string with multiple locale variants and an optional description.
 *
 * @remarks
 * This class is designed to store localized string variants mapped by locale identifiers.
 * Once created, the variants and description cannot be modified.
 *
 * @example
 * ```typescript
 * const variants = new Map<LocaleTag, string>([
 *   ['en', 'Hello'],
 *   ['fr', 'Bonjour']
 * ]);
 * const greeting = iString(variants, 'A greeting message');
 * console.log(greeting.get('en')); // 'Hello'
 * ```
 *
 * @immutable
 */
export class IString {
  private _description?: string;
  private _variants: Map<LocaleTag, string>;
  private _fallbackLocale?: LocaleTag;

  constructor(variants?: IStringVariants, description?: string) {
    if (variants instanceof IString) {
      this._description = variants._description;
      this._variants = variants._variants;
      this._fallbackLocale = variants._fallbackLocale;
      return;
    }

    if (
      typeof variants === "object" &&
      !Array.isArray(variants) &&
      "variants" in variants &&
      typeof variants.variants === "object" &&
      !Array.isArray(variants.variants)
    ) {
      this._variants = canonicalVariants(Object.entries(variants.variants));
      this._description = variants.description;
    } else if (typeof variants === "string") {
      this._variants = new Map([[DEFAULT_LOCALE_TAG, variants]]);
      this._description = description;
      return;
    } else {
      if (variants === undefined) {
        variants = IString.EMPTY._variants;
      }

      if (variants instanceof Map) {
        if (variants.size === 0) {
          throw new Error("IString must have at least one locale variant");
        }
        this._variants = canonicalVariants(variants);
        this._description = description;
      } else if (Array.isArray(variants)) {
        if (variants.length === 0) {
          throw new Error("IString must have at least one locale variant");
        }
        for (const entry of variants) {
          if (!Array.isArray(entry) || entry.length !== 2) {
            throw new Error(
              "Each variant tuple must be a [LocaleId, string] pair",
            );
          }
          const [locale, value] = entry;
          if (typeof locale !== "string") {
            throw new Error("LocaleId must be a string");
          }
          if (typeof value !== "string") {
            throw new Error("Variant value must be a string");
          }
        }
        this._variants = canonicalVariants(variants);
        this._description = description;
      } else {
        throw new Error(
          `Invalid variants input for IString: ${JSON.stringify(variants)}`,
        );
      }
    }

    // If there is only one variant and it's not the default locale, then use it
    // as the fallback.
    if (this._variants.size === 1 && !this._variants.has(DEFAULT_LOCALE_TAG)) {
      const sole = this._variants.keys().next().value;
      if (sole === undefined) {
        throw new Error("Expected defined value");
      }
      this._fallbackLocale = sole;
    }
  }

  static EMPTY = new IString("");

  get isEmpty(): boolean {
    return (
      this._variants.size === 1 && this._variants.get(DEFAULT_LOCALE_TAG) === ""
    );
  }

  get isBasic(): boolean {
    return this._variants.size === 1 && this._variants.has(DEFAULT_LOCALE_TAG);
  }

  equals(other: IString): boolean {
    if (this === other) return true;
    if (!(other instanceof IString)) return false;
    if (this._description !== other._description) return false;
    if (this._variants.size !== other._variants.size) return false;
    for (const [locale, value] of this._variants) {
      if (other._variants.get(locale) !== value) {
        return false;
      }
    }
    return true;
  }

  get(locale?: string): string {
    let result = "";
    if (locale !== undefined) {
      // A tag Intl refuses cannot name a stored variant, so it counts as absent.
      let canonical: LocaleTag | undefined;
      try {
        canonical = canonicalLocaleTag(locale);
      } catch {
        canonical = undefined;
      }
      if (canonical !== undefined) {
        result = this._variants.get(canonical) ?? "";
      }
    }
    if (result === "" && this._fallbackLocale !== undefined) {
      result = this._variants.get(this._fallbackLocale) ?? "";
    }
    if (result === "") {
      result = this._variants.get(DEFAULT_LOCALE_TAG) ?? "";
    }
    return result;
  }

  get description(): string | undefined {
    return this._description;
  }

  toJSON(): unknown {
    // If there's no description and only a single default-locale variant, serialize as a string literal
    if (
      this._description === undefined &&
      this._variants.size === 1 &&
      this._variants.has(DEFAULT_LOCALE_TAG)
    ) {
      const val = this._variants.get(DEFAULT_LOCALE_TAG);
      if (typeof val === "string") {
        return val;
      }
    }
    return {
      description: this._description,
      variants: Object.fromEntries(this._variants),
    };
  }

  static fromJSON(json: unknown): IString {
    return zIString.parse(json);
  }

  entries(): [LocaleTag, string][] {
    return Array.from(this._variants.entries());
  }

  toString(): string {
    // Single default-locale case
    if (this.isBasic) {
      const only = this._variants.get(DEFAULT_LOCALE_TAG);
      return JSON.stringify(only);
    }
    // Order: default locale first (if present), then remaining locales alpha by locale id
    const defEntry = this._variants.get(DEFAULT_LOCALE_TAG);
    const rest = Array.from(this._variants.entries())
      .filter(([loc]) => loc !== DEFAULT_LOCALE_TAG)
      .sort((a, b) => a[0].localeCompare(b[0]));
    const ordered =
      defEntry !== undefined ? [[DEFAULT_LOCALE_TAG, defEntry], ...rest] : rest;
    const parts = ordered.map(([loc, str]) => {
      const lit = JSON.stringify(str);
      // The sole default case returned above. Every remaining segment needs
      // its locale, including a sole nondefault or an empty default variant.
      return `${lit}~${loc}`;
    });
    return parts.join(" ");
  }

  toStringOrIString(): string | this {
    if (this.isBasic) {
      return this._variants.get(DEFAULT_LOCALE_TAG) ?? "";
    }
    return this;
  }
}

// Schema for serializing/deserializing IString JSON representation
export const zIString = z.union([
  z.instanceof(IString),
  z
    .object({
      description: z.string().optional(),
      // Not z.record: record parsing drops an own __proto__ key before any check, and
      // every own key must reach the tag rules.
      variants: z.custom<Record<string, string>>(
        (value) =>
          typeof value === "object" &&
          value !== null &&
          !Array.isArray(value) &&
          Object.values(value).every((text) => typeof text === "string"),
        { message: "Expected variants as an object of strings" },
      ),
    })
    .transform(({ description, variants }, ctx) => {
      try {
        return new IString(new Map(Object.entries(variants)), description);
      } catch (error) {
        ctx.addIssue({
          code: "custom",
          message: error instanceof Error ? error.message : String(error),
        });
        return z.NEVER;
      }
    }),
  z.string().transform((str) => new IString(str)),
]);

export const zStringOrIString = z.union([z.instanceof(IString), z.string()]);

export type StringOrIString = z.infer<typeof zStringOrIString>;

export function iString(
  variants: IStringVariants,
  description?: string,
): IString {
  return new IString(variants, description);
}
