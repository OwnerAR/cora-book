package reportdate

import (
	"fmt"
	"strings"
	"time"
)

const DefaultTimezone = "Asia/Jakarta"

func ResolveTimezone(name string) (*time.Location, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		name = DefaultTimezone
	}
	loc, err := time.LoadLocation(name)
	if err != nil {
		return nil, fmt.Errorf("zona waktu tidak valid")
	}
	return loc, nil
}

func ValidateTimezone(name string) error {
	_, err := ResolveTimezone(name)
	return err
}

// CalendarDayBounds returns [start, end) for a calendar date in loc (YYYY-MM-DD).
func CalendarDayBounds(dateStr string, loc *time.Location) (start, end time.Time, err error) {
	if loc == nil {
		loc, err = ResolveTimezone("")
		if err != nil {
			return time.Time{}, time.Time{}, err
		}
	}
	dateStr = strings.TrimSpace(dateStr)
	start, err = time.ParseInLocation("2006-01-02", dateStr, loc)
	if err != nil {
		return time.Time{}, time.Time{}, fmt.Errorf("format tanggal harus YYYY-MM-DD")
	}
	end = start.Add(24 * time.Hour)
	return start, end, nil
}