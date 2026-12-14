package repository

import (
	"strings"
	"testing"
	"time"
)

func TestBuildTransactionsPaginatedCTE_SearchAliases(t *testing.T) {
	from := time.Date(2026, 12, 1, 0, 0, 0, 0, time.UTC)
	to := time.Date(2026, 12, 15, 0, 0, 0, 0, time.UTC)

	cte, args := buildTransactionsPaginatedCTE("branch-1", &from, &to, "pulsa")
	if !strings.Contains(cte, "FROM base b") {
		t.Fatalf("expected FROM base b alias in matched_groups CTE: %s", cte)
	}
	if !strings.Contains(cte, "HAVING BOOL_OR(") {
		t.Fatalf("expected HAVING BOOL_OR clause for non-empty search: %s", cte)
	}
	if !strings.Contains(cte, "$4") || !strings.Contains(cte, "$5") {
		t.Fatalf("expected search placeholders $4 and $5 in CTE: %s", cte)
	}
	// branchID, from, to, "%pulsa%", ["pulsa"]
	if len(args) != 5 {
		t.Fatalf("expected 5 args, got %d: %#v", len(args), args)
	}
}
