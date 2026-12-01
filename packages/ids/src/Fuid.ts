import base from "base-x";
import { z } from "zod";
import { newUuid } from "./uuid.js";

const FUID_ALPHABET =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const encoding = base(FUID_ALPHABET);

export const FUID_REGEX = /^[0-9A-Za-z]+$/;

export const zFuid = z.string().min(1).regex(FUID_REGEX, {
  message: "ID must be a string of alphanumeric characters",
});

const fuidSymbol = Symbol("Fuid");
export type Fuid = string & { readonly [fuidSymbol]: unique symbol };

export function validateFuid(value: unknown): Fuid | undefined {
  try {
    return zFuid.parse(value) as Fuid;
  } catch {
    return undefined;
  }
}
/** Generates a new random FUID. */
export function newFuid(): Fuid {
  return uuidToFuid(newUuid());
}

/**
 * Converts a UUID string to a FUID string.
 * @param uuid The UUID string to convert.
 * @returns The FUID string.
 */
export function uuidToFuid(uuid: string): Fuid {
  // Preserve the original hex decoder's complete-pair prefix and odd-tail behavior.
  const hex = uuid.replace(/-/g, "").match(/^(?:[\da-fA-F]{2})*/)?.[0] ?? "";
  const bytes = Uint8Array.from({ length: hex.length / 2 }, (_, index) =>
    parseInt(hex.slice(index * 2, index * 2 + 2), 16),
  );
  return encoding.encode(bytes) as Fuid;
}

/**
 * Converts a FUID string to a UUID string.
 * @param fuid The FUID string to convert.
 * @returns The UUID string.
 */
export function fuidToUuid(fuid: Fuid): string {
  const decodedBuffer = encoding.decode(fuid);
  const hexString = decodedBuffer.reduce(
    (acc, byte) => acc + byte.toString(16).padStart(2, "0"),
    "",
  );
  return `${hexString.slice(0, 8)}-${hexString.slice(8, 12)}-${hexString.slice(12, 16)}-${hexString.slice(16, 20)}-${hexString.slice(20)}`;
}

/**
 * Converts an integer to a FUID string.
 * @param num The integer to convert.
 * @returns The FUID string.
 */
export function intToFuid(num: number): Fuid {
  const numBigInt = BigInt(num);
  if (numBigInt < -(1n << 63n) || numBigInt >= 1n << 63n)
    throw new RangeError("Integer must fit signed 64-bit storage");
  const numBuffer = new Uint8Array(8);
  new DataView(numBuffer.buffer).setBigInt64(0, numBigInt);

  const encodedBuffer = encoding.encode(new Uint8Array(numBuffer));
  return (encodedBuffer.toString().replace(/^0+/, "") || "0") as Fuid;
}

/**
 * Converts a FUID string to an integer.
 * @param fuid The FUID string to convert.
 * @returns The integer.
 */
export function fuidToInt(fuid: Fuid): number {
  const decodedBuffer = encoding.decode(fuid);
  const fixedBuffer = new Uint8Array(8);
  fixedBuffer.set(decodedBuffer, 8 - decodedBuffer.length);

  const numString = new DataView(fixedBuffer.buffer).getBigInt64(0).toString();
  return parseInt(numString, 10);
}
