package billing

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
)

type SnapCustomer struct {
	FirstName string `json:"first_name"`
	Email     string `json:"email"`
}

type SnapItem struct {
	ID       string `json:"id"`
	Price    int64  `json:"price"`
	Quantity int    `json:"quantity"`
	Name     string `json:"name"`
}

type SnapRequest struct {
	TransactionDetails struct {
		OrderID     string `json:"order_id"`
		GrossAmount int64  `json:"gross_amount"`
	} `json:"transaction_details"`
	CustomerDetails SnapCustomer `json:"customer_details"`
	ItemDetails     []SnapItem   `json:"item_details"`
}

func SnapBaseURL(production bool) string {
	if production {
		return "https://app.midtrans.com"
	}
	return "https://app.sandbox.midtrans.com"
}

func CreateSnapToken(serverKey string, production bool, orderID string, amount int64, itemName, customerName, customerEmail string) (string, error) {
	if serverKey == "" {
		return "", fmt.Errorf("kunci server Midtrans belum dikonfigurasi")
	}
	var req SnapRequest
	req.TransactionDetails.OrderID = orderID
	req.TransactionDetails.GrossAmount = amount
	req.CustomerDetails.FirstName = customerName
	req.CustomerDetails.Email = customerEmail
	req.ItemDetails = []SnapItem{{
		ID: itemName, Price: amount, Quantity: 1, Name: itemName,
	}}
	body, err := json.Marshal(req)
	if err != nil {
		return "", err
	}
	url := SnapBaseURL(production) + "/snap/v1/transactions"
	httpReq, err := http.NewRequest(http.MethodPost, url, bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	auth := base64.StdEncoding.EncodeToString([]byte(serverKey + ":"))
	httpReq.Header.Set("Authorization", "Basic "+auth)
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Accept", "application/json")
	resp, err := http.DefaultClient.Do(httpReq)
	if err != nil {
		return "", err
	}
	defer resp.Body.Close()
	raw, _ := io.ReadAll(resp.Body)
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return "", fmt.Errorf("Midtrans gagal: %s", strings.TrimSpace(string(raw)))
	}
	var out struct {
		Token string `json:"token"`
	}
	if err := json.Unmarshal(raw, &out); err != nil {
		return "", err
	}
	if out.Token == "" {
		return "", fmt.Errorf("Midtrans tidak mengembalikan token")
	}
	return out.Token, nil
}

func VerifyNotificationSignature(orderID, statusCode, grossAmount, serverKey, signatureKey string) bool {
	grossAmount = normalizeGrossAmount(grossAmount)
	payload := orderID + statusCode + grossAmount + serverKey
	expected := hashSHA512Hex(payload)
	return strings.EqualFold(expected, signatureKey)
}

func normalizeGrossAmount(s string) string {
	if strings.Contains(s, ".") {
		return s
	}
	if f, err := strconv.ParseFloat(s, 64); err == nil {
		return fmt.Sprintf("%.2f", f)
	}
	return s
}