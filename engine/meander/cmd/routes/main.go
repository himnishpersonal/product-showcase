package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"walkart/internal/engine"
)

func main() {
	result := map[string]any{}
	for _, path := range os.Args[1:] {
		file, err := os.Open(path)
		if err != nil {
			panic(err)
		}
		geo, err := engine.Parse(file, path)
		file.Close()
		if err != nil {
			panic(err)
		}
		points, features, err := engine.PreviewRoute(geo)
		if err != nil {
			panic(err)
		}
		name := filepath.Base(path)
		result[name[:len(name)-len(filepath.Ext(name))]] = map[string]any{"points": points, "distance": features.DistanceKM, "turns": features.HardTurns}
	}
	data, err := json.Marshal(result)
	if err != nil {
		panic(err)
	}
	fmt.Println(string(data))
}
