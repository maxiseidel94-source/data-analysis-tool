# Vendored libraries

## SheetJS (xlsx.full.min.js)
- Version: 0.20.3
- Source: https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js
- License: Apache-2.0
- SHA-256: cc015130aa8521e7f088f88898eba949ccdcbfb38df0bd129b44b7273c3a6f41

`package.json` here (`{"type":"commonjs"}`) lets Node tests `require()` the file despite the root `"type":"module"`. Browsers ignore it.
