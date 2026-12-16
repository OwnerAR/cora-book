package reportdate

import (
	"testing"
	"time"
)

func TestCalendarDayBounds_JakartaVsMakassar(t *testing.T) {
	jkt, err := ResolveTimezone("Asia/Jakarta")
	if err != nil {
		t.Fatal(err)
	}
	mks, err := ResolveTimezone("Asia/Makassar")
	if err != nil {
		t.Fatal(err)
	}
	startJ, endJ, err := CalendarDayBounds("2025-06-15", jkt)
	if err != nil {
		t.Fatal(err)
	}
	startM, endM, err := CalendarDayBounds("2025-06-15", mks)
	if err != nil {
		t.Fatal(err)
	}
	if startJ.Equal(startM) {
		t.Fatal("Jakarta and Makassar midnight UTC should differ for same calendar date")
	}
	// Both spans are 24h
	if endJ.Sub(startJ) != 24*time.Hour || endM.Sub(startM) != 24*time.Hour {
		t.Fatal("expected 24h window")
	}
}

func TestValidateTimezone_invalid(t *testing.T) {
	if err := ValidateTimezone("Not/A_Zone"); err == nil {
		t.Fatal("expected error")
	}
}