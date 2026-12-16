package repository

import (
	"github.com/qora-book/qora-book/backend/internal/model"
	"github.com/shopspring/decimal"
)

// TransactionBalanceDelta returns signed effect on account balance (matches balanceDeltaSQL).
func TransactionBalanceDelta(direction, productType, sourceMenu string, amount, fee decimal.Decimal) decimal.Decimal {
	cash := amount
	if direction == "in" {
		if model.InflowFeeAddsToBalance(productType, sourceMenu) {
			cash = amount.Add(fee)
		}
		return cash
	}
	return amount.Add(fee).Neg()
}