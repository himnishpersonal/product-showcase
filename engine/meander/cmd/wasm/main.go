//go:build js && wasm

package main

import (
	"encoding/json"
	"strings"
	"syscall/js"
	"walkart/internal/engine"
)

func generate(_ js.Value, args []js.Value) any {
	response := map[string]any{}
	geo, err := engine.Parse(strings.NewReader(args[0].String()), args[1].String())
	if err == nil {
		var result engine.Result
		result, err = engine.Generate(geo, engine.Context{
			LocationLabel: args[2].String(), TimeOfDay: args[3].String(), MusicEnergy: args[4].Float(),
		})
		if err == nil {
			var svg strings.Builder
			err = engine.RenderSVG(&svg, result)
			if err == nil {
				response = map[string]any{"svg": svg.String(), "id": result.ID, "seed": result.Recipe.Seed, "features": result.Features, "palette": result.Palette, "engine": result.Recipe.EngineVersion}
			}
		}
	}
	if err != nil {
		response["error"] = err.Error()
	}
	data, _ := json.Marshal(response)
	return string(data)
}

func main() {
	js.Global().Set("generateMeanderArtwork", js.FuncOf(generate))
	select {}
}
