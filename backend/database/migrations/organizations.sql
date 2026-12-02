-- Institute / company / admin portal accounts.
-- Written with IF NOT EXISTS because the app's startup (create_all) may
-- already have created the new tables before this migration ran.

BEGIN;

CREATE TABLE IF NOT EXISTS organizations (
    id             VARCHAR(36)  PRIMARY KEY,
    type           VARCHAR(16)  NOT NULL,
    name           VARCHAR(255) NOT NULL,
    website        VARCHAR(255),
    status         VARCHAR(16)  NOT NULL DEFAULT 'pending',
    status_reason  TEXT,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    reviewed_at    TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS ix_organizations_type   ON organizations (type);
CREATE INDEX IF NOT EXISTS ix_organizations_status ON organizations (status);

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS organization_id VARCHAR(36)
        REFERENCES organizations (id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS last_login_at   TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS ix_users_organization_id ON users (organization_id);

CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id           VARCHAR(36) PRIMARY KEY,
    actor_id     VARCHAR(36) REFERENCES users (id) ON DELETE SET NULL,
    action       VARCHAR(64) NOT NULL,
    target_type  VARCHAR(32),
    target_id    VARCHAR(36),
    details      JSON,
    ip_address   VARCHAR(45),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ix_admin_audit_logs_actor_id   ON admin_audit_logs (actor_id);
CREATE INDEX IF NOT EXISTS ix_admin_audit_logs_action     ON admin_audit_logs (action);
CREATE INDEX IF NOT EXISTS ix_admin_audit_logs_created_at ON admin_audit_logs (created_at);

COMMIT;
