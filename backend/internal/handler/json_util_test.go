package handler

import (
	"encoding/json"
	"net/http/httptest"
	"testing"
)

func TestWriteJSONNilSliceAsEmptyArray(t *testing.T) {
	var nilSlice []string
	rec := httptest.NewRecorder()
	writeJSON(rec, 200, nilSlice)

	var out []string
	if err := json.NewDecoder(rec.Body).Decode(&out); err != nil {
		t.Fatal(err)
	}
	if out == nil || len(out) != 0 {
		t.Fatalf("expected [], got %#v", out)
	}
}