# Build Compression Design

## Goal

Make `npm run build` create a smaller standard js13k ZIP archive. Keep the current Online flow unchanged.

## Scope

- Add a build-only JavaScript Zopfli dependency.
- Use Zopfli to compress the single generated `index.html` ZIP entry.
- Keep the ZIP structure and the 13,312-byte validation.
- Update the release evidence in the README with the verified test count and archive size.

## Non-goals

- Do not change the Online menu or the runtime Online flow.
- Do not mangle runtime property names.
- Do not change game rules, rendering, or card data.
- Do not require 7-Zip or another system-level executable.

## Design

The build script will bundle JavaScript and inline CSS as it does now. It will then pass the generated HTML bytes to a Zopfli raw-Deflate function. The existing ZIP writer will use those compressed bytes without changing its single-file archive layout.

The build keeps `index.html` at the archive root. It still rejects archives larger than 13,312 bytes. The generated distribution remains valid when users run `npm install` and then `npm run build` on supported platforms.

## Testing

Add a build test that verifies the compressor output can be inflated to the original content. Keep the existing archive structure and size test. Run the complete test suite and the submission build after implementation.

## Acceptance Criteria

- `npm install` installs all build requirements.
- `npm run build` completes without a system-installed archiver.
- The archive contains only root-level `index.html`.
- The archive is no larger than 13,312 bytes.
- The archive is smaller than the prior 6,917-byte baseline.
- Online behavior is unchanged.