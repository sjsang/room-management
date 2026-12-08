CREATE TYPE user_plan AS ENUM ('TRIAL', 'PAID');

CREATE TYPE lease_status AS ENUM ('ACTIVE', 'ENDED');

CREATE TYPE service_type AS ENUM (
    'ELECTRIC',
    'WATER',
    'WIFI',
    'TRASH',
    'PARKING',
    'OTHER'
);

CREATE TYPE calc_type AS ENUM ('METERED', 'PER_ROOM', 'PER_PERSON', 'PER_ITEM');

CREATE TYPE meter_type AS ENUM ('ELECTRIC', 'WATER');

CREATE TYPE invoice_status AS ENUM ('ISSUED', 'VOID');

CREATE TYPE item_kind AS ENUM ('RENT', 'SERVICE', 'ADJUSTMENT', 'DISCOUNT');

CREATE TYPE pay_method AS ENUM ('CASH', 'BANK');

-- 1. Chủ trọ
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    phone TEXT NOT NULL UNIQUE,
    full_name TEXT,
    password_hash TEXT NOT NULL,
    plan user_plan NOT NULL DEFAULT 'TRIAL',
    plan_expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_users_phone CHECK (phone ~ '^0[35789][0-9]{8}$')
);

-- 2. Nhà trọ
CREATE TABLE properties (
    id SERIAL PRIMARY KEY,
    owner_id INT NOT NULL REFERENCES users(id),
    name TEXT NOT NULL,
    address TEXT,
    bank_bin TEXT,
    bank_account TEXT,
    bank_account_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Phòng
CREATE TABLE rooms (
    id SERIAL PRIMARY KEY,
    property_id INT NOT NULL REFERENCES properties(id),
    name TEXT NOT NULL,
    base_price INT NOT NULL CHECK (base_price >= 0),
    note TEXT,
    UNIQUE (property_id, name)
);

-- 4. Người thuê trọ
CREATE TABLE tenants (
    id SERIAL PRIMARY KEY,
    property_id INT NOT NULL REFERENCES properties(id),
    full_name TEXT NOT NULL,
    phone TEXT,
    id_number TEXT,
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Hợp đồng thuê trọ
CREATE TABLE leases (
    id SERIAL PRIMARY KEY,
    room_id INT NOT NULL REFERENCES rooms(id),
    tenant_id INT NOT NULL REFERENCES tenants(id),
    start_date DATE NOT NULL,
    end_date DATE,
    deposit INT NOT NULL DEFAULT 0 CHECK (deposit >= 0),
    rent_price INT NOT NULL CHECK (rent_price >= 0),
    people_count INT NOT NULL DEFAULT 1 CHECK (people_count >= 1),
    status lease_status NOT NULL DEFAULT 'ACTIVE',
    deposit_returned BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_lease_dates CHECK (
        end_date IS NULL
        OR end_date >= start_date
    )
);

CREATE UNIQUE INDEX uq_one_active_lease_per_room ON leases(room_id)
WHERE
    status = 'ACTIVE';

-- 6. Dịch vụ
CREATE TABLE services (
    id SERIAL PRIMARY KEY,
    property_id INT NOT NULL REFERENCES properties(id),
    type service_type NOT NULL,
    note TEXT,
    unit TEXT NOT NULL,
    calc_type calc_type NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT chk_other_note CHECK (
        type <> 'OTHER'
        OR length(trim(coalesce(note, ''))) > 0
    ),
    CONSTRAINT chk_metered_type CHECK (
        calc_type <> 'METERED'
        OR type IN ('ELECTRIC', 'WATER')
    )
);

CREATE UNIQUE INDEX uq_service_standard ON services(property_id, type)
WHERE
    type <> 'OTHER';

CREATE UNIQUE INDEX uq_service_other on services(property_id, note)
WHERE
    type = 'OTHER';

-- 7. Đơn giá dịch vụ
CREATE TABLE service_prices (
    id SERIAL PRIMARY KEY,
    service_id INT NOT NULL REFERENCES services(id),
    unit_price INT NOT NULL CHECK (unit_price >= 0),
    effective_from DATE NOT NULL,
    UNIQUE (service_id, effective_from)
);

-- 8. Dịch vụ trong hợp đồng
CREATE TABLE lease_services (
    lease_id INT NOT NULL REFERENCES leases(id),
    service_id INT NOT NULL REFERENCES services(id),
    quantity INT NOT NULL DEFAULT 1 CHECK (quantity >= 0),
    PRIMARY KEY (lease_id, service_id)
);

-- 9. Chỉ số điện / nước
CREATE TABLE meter_readings (
    id SERIAL PRIMARY KEY,
    room_id INT NOT NULL REFERENCES rooms(id),
    type meter_type NOT NULL,
    period TEXT NOT NULL,
    old_value INT NOT NULL CHECK (old_value >= 0),
    new_value INT NOT NULL CHECK (new_value >= 0),
    replaced_final INT CHECK (replaced_final >= 0),
    replaced_start INT CHECK (replaced_start >= 0),
    usage_override INT CHECK (usage_override >= 0),
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (room_id, type, period),
    CONSTRAINT chk_period_reading CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
    CONSTRAINT chk_replace_pair CHECK (
        replaced_start IS NULL
        OR replaced_final IS NOT NULL
    ),
    CONSTRAINT chk_reading_order CHECK (
        new_value >= old_value
        OR replaced_final IS NOT NULL
        OR usage_override IS NOT NULL
    ),
    CONSTRAINT chk_special_note CHECK (
        (
            replaced_final IS NULL
            AND usage_override IS NULL
        )
        OR length(trim(coalesce(note, ''))) > 0
    )
);

-- 10. Hóa đơn
CREATE TABLE invoices (
    id SERIAL PRIMARY KEY,
    lease_id INT NOT NULL REFERENCES leases(id),
    period TEXT NOT NULL,
    issue_date TIMESTAMPTZ NOT NULL DEFAULT now(),
    due_date DATE,
    subtotal INT NOT NULL,
    previous_debt INT NOT NULL DEFAULT 0,
    total INT NOT NULL,
    status invoice_status NOT NULL DEFAULT 'ISSUED',
    deleted_at TIMESTAMPTZ,
    CONSTRAINT chk_period_invoice CHECK (period ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'),
    CONSTRAINT chk_invoice_total CHECK (total = subtotal + previous_debt)
);

CREATE UNIQUE INDEX uq_invoice_lease_period ON invoices(lease_id, period)
WHERE
    status <> 'VOID'
    AND deleted_at IS NULL;

-- 11. Chi tiết hóa đơn
CREATE TABLE invoice_items (
    id SERIAL PRIMARY KEY,
    invoice_id INT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    kind item_kind NOT NULL,
    description TEXT NOT NULL,
    quantity NUMERIC NOT NULL DEFAULT 1,
    unit_price INT NOT NULL,
    amount INT NOT NULL
);

-- 12. Thanh toán
CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    invoice_id INT NOT NULL REFERENCES invoices(id),
    amount INT NOT NULL CHECK (amount > 0),
    paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    method pay_method NOT NULL,
    note TEXT,
    deleted_at TIMESTAMPTZ
);

-- INDEX
CREATE INDEX idx_properties_owner ON properties(owner_id);

CREATE INDEX idx_tenants_property ON tenants(property_id);

CREATE INDEX idx_leases_room_start ON leases(room_id, start_date DESC);

CREATE INDEX idx_leases_tenant ON leases(tenant_id);

CREATE INDEX idx_services_property ON services(property_id);

CREATE INDEX idx_invoices_period ON invoices(period, lease_id)
WHERE
    status <> 'VOID'
    AND deleted_at IS NULL;

CREATE INDEX idx_invoice_items_invoice ON invoice_items(invoice_id);

CREATE INDEX idx_payments_invoice ON payments(invoice_id) INCLUDE (amount)
WHERE
    deleted_at IS NULL;