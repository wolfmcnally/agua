import { iString, IString, zIString } from "@wolfmcnally/istring";
const value: IString = iString(new Map([["fr-FR", "Bonjour"]]));
const same: IString = zIString.parse(value);
void same;
// @ts-expect-error variant texts are strings
iString(new Map([["fr-FR", 1]]));
