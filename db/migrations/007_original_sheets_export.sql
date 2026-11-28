ALTER TABLE google_operations DROP CONSTRAINT google_operations_kind_check;
ALTER TABLE google_operations ADD CONSTRAINT google_operations_kind_check CHECK(kind IN ('snapshot','completed','original'));
