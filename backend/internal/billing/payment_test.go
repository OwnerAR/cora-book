package billing

import "testing"

func TestPaymentReady(t *testing.T) {
	if PaymentReady("", "ck") {
		t.Fatal("empty server key")
	}
	if PaymentReady("sk", "") {
		t.Fatal("empty client key")
	}
	if !PaymentReady("sk", "ck") {
		t.Fatal("both keys set")
	}
	if PaymentReady("  ", "ck") {
		t.Fatal("whitespace server key")
	}
}