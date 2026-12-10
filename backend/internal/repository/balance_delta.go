package repository

import "github.com/shopspring/decimal"

// TransactionBalanceDelta returns signed effect on account balance (matches balanceDeltaSQL).
func TransactionBalanceDelta(direction string, amount, fee decimal.Decimal) decimal.Decimal {
	total := amount.Add(fee)
	if direction == "in" {
		return total
	}
	return total.Neg()
}