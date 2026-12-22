# Meander browser engine

The engine in `internal/engine` comes from the Meander repository's `field-3.2.1` implementation. The browser adapter adds a writer-based SVG export and a lightweight route preview using the same validation, projection, resampling, smoothing, and normalization. The generative and scoring logic is unchanged.

From this directory, with Go 1.26 installed:

```sh
GOOS=js GOARCH=wasm go build -trimpath -ldflags='-s -w' -o ../../public/assets/meander/engine.wasm ./cmd/wasm
cp "$(go env GOROOT)/lib/wasm/wasm_exec.js" ../../public/assets/meander/wasm_exec.js
go run ./cmd/routes ../../public/assets/meander/routes/*.osm > ../../src/meander-routes.json
go test ./internal/engine
```

The WebAssembly module and matching Go runtime are loaded by a browser worker on demand. Public route fixture attribution is in `public/assets/meander/routes/README.md`.
