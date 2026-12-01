BEGIN;

CREATE TABLE organizations (
    id             VARCHAR(36)  PRIMARY KEY,
    type           VARCHAR(16)  NOT NULL,
    name           VARCHAR(255) NOT NULL,
    website        VARCHAR(255),
    status         VARCHAR(16)  NOT NULL DEFAULT 'pending',
    status_reason  TEXT,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    reviewed_at    TIMESTAMPTZ
);
CREATE INDEX ix_organizations_type   ON organizations (type);
CREATE INDEX ix_organizations_status ON organizations (status);

ALTER TABLE users
    ADD COLUMN organization_id VARCHAR(36)
        REFERENCES organizations (id) ON DELETE SET NULL,
    ADD COLUMN is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN last_login_at   TIMESTAMPTZ;
CREATE INDEX ix_users_organization_id ON users (organization_id);

CREATE TABLE admin_audit_logs (
    id           VARCHAR(36) PRIMARY KEY,
    actor_id     VARCHAR(36) REFERENCES users (id) ON DELETE SET NULL,
    action       VARCHAR(64) NOT NULL,
    target_type  VARCHAR(32),
    target_id    VARCHAR(36),
    details      JSON,
    ip_address   VARCHAR(45),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_admin_audit_logs_actor_id   ON admin_audit_logs (actor_id);
CREATE INDEX ix_admin_audit_logs_action     ON admin_audit_logs (action);
CREATE INDEX ix_admin_audit_logs_created_at ON admin_audit_logs (created_at);

COMMIT;