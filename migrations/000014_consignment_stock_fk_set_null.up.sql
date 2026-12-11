ALTER TABLE consignment_payables
    DROP CONSTRAINT IF EXISTS consignment_payables_consignment_stock_id_fkey;

ALTER TABLE consignment_payables
    ADD CONSTRAINT consignment_payables_consignment_stock_id_fkey
        FOREIGN KEY (consignment_stock_id) REFERENCES consignment_stock (id) ON DELETE SET NULL;