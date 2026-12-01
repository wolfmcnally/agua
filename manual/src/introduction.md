# 💦 Agua

by Wolf McNally · [View on GitHub](https://github.com/wolfmcnally/agua)

An application that supports light and dark modes, several languages, or both, keeps needing the same few kinds of value: a color that has a light form and a dark form, a string that carries its translations and picks one predictably, and small numeric helpers for ranges and rounding. Agua provides each as a small TypeScript package that you install on its own, with no UI framework, no DOM and no application data inside it.

| Package | What it gives you |
|---|---|
| `@wolfmcnally/color` | RGBA colors, adaptive colors with light and dark forms, foreground colors chosen for contrast, and one parser and serializer for all of them |
| `@wolfmcnally/istring` | Immutable strings with one variant per locale, a compact literal format, JSON round-tripping and a fixed fallback order |
| `@wolfmcnally/numeric` | Zod schemas for number validation, range mapping and interpolation, rounding and formatting helpers |
| `@wolfmcnally/ids` | Random UUIDs and FUIDs, a compact alphanumeric form of the same 128 bits, with UUID and integer conversions (not yet on npm) |

`@wolfmcnally/color` builds on `@wolfmcnally/numeric`. `@wolfmcnally/istring` needs neither. Those three depend on [Zod](https://zod.dev) 4.1.5 and nothing else. `@wolfmcnally/ids` depends on Zod, `uuid` and `base-x`.

```admonish note title="Preview"
Version 0.1.0 is an MIT-licensed preview: APIs may change without notice before 1.0. [Get Started](getting-started.md) shows how to install the packages and how to build them from source.
```

This handbook shows how to use each package. Each package's `README.md` in the repository lists its exact behavior and edge cases.

Agua is developed with the [Agentic Coding Starter](https://wolfmcnally.github.io/agentic-coding-starter/) methodology.
