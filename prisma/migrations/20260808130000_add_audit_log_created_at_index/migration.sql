-- Add an index for descending audit-log date range queries with cursor tie-breaking.
CREATE INDEX "AuditLog_createdAt_id_idx" ON "AuditLog"("createdAt", "id");
