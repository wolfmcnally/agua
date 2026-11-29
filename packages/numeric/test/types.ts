import { z } from "zod";
import {
  zNumberBoolean,
  zPositiveInt,
  type Range,
  type Lerpable,
  type Interpable,
  lerp,
  interpMap,
  binarySearch,
  linspace,
} from "@wolfmcnally/numeric";
type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Assert<T extends true> = T;
type BooleanInput = Assert<Equal<z.input<typeof zNumberBoolean>, number>>;
type BooleanOutput = Assert<Equal<z.output<typeof zNumberBoolean>, boolean>>;
type IntegerOutput = Assert<Equal<z.output<typeof zPositiveInt>, number>>;
const range: Range = [1, 2];
range[0] = 0;
const value: number = lerp(0.5, range);
const mapped: number = interpMap(range, [3, 4])(value);
const root: number = binarySearch(range, (x) => x - 1, 10);
const samples: number[] = linspace(3);
class Position implements Lerpable, Interpable {
  lerp(_t: number, _end: this): this {
    return this;
  }
  interp(_end: this): (_t: number) => this {
    return () => this;
  }
}
const position = new Position();
const same: Position = position.interp(position)(0.5);
// @ts-expect-error Range is exactly two numbers.
const invalidRange: Range = [1, 2, 3];
// @ts-expect-error Numeric parameters remain numbers.
lerp("0.5", range);
// @ts-expect-error A boolean is not the schema input.
const invalidInput: z.input<typeof zNumberBoolean> = true;
// @ts-expect-error Schema output remains boolean.
const invalidOutput: z.output<typeof zNumberBoolean> = 1;
void [mapped, root, samples, same];
export type Contracts = [BooleanInput, BooleanOutput, IntegerOutput];

declare const taggedLerpable: Lerpable & { readonly tag: "lerp" };
const retainedLerpSubtype: typeof taggedLerpable = taggedLerpable.lerp(
  0.5,
  taggedLerpable,
);
declare const taggedInterpable: Interpable & { readonly tag: "interp" };
const retainedInterpSubtype: typeof taggedInterpable =
  taggedInterpable.interp(taggedInterpable)(0.5);
void [retainedLerpSubtype, retainedInterpSubtype];
