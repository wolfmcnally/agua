import { z } from "zod";
import {
  FUID_REGEX,
  zFuid,
  validateFuid,
  newFuid,
  newUuid,
  uuidToFuid,
  fuidToUuid,
  intToFuid,
  fuidToInt,
  type Fuid,
} from "@wolfmcnally/ids";
const regex: RegExp = FUID_REGEX;
const input: z.input<typeof zFuid> = "A1";
const parsed: string = zFuid.parse(input);
const checked: Fuid | undefined = validateFuid(parsed);
const generated: Fuid = newFuid();
const uuid: string = newUuid();
const encoded: Fuid = uuidToFuid(uuid);
const restored: string = fuidToUuid(encoded);
const integer: number = fuidToInt(intToFuid(42));
// @ts-expect-error A plain string is not a validated brand.
const unbranded: Fuid = "A1";
// @ts-expect-error UUID conversion requires string.
uuidToFuid(42);
// @ts-expect-error Integer conversion requires number.
intToFuid("42");
// @ts-expect-error Decoding requires branded Fuid.
fuidToUuid("A1");
// @ts-expect-error Decoding requires branded Fuid.
fuidToInt("A1");
// @ts-expect-error Schema input remains a string.
const badInput: z.input<typeof zFuid> = 42;
void [regex, checked, generated, restored, integer, unbranded, badInput];
