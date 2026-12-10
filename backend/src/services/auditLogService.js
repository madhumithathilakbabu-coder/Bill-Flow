async function writeAuditLog(connection, {
    workspaceId,
    userId,
    action,
    entityType,
    entityId,
    summary,
    ipAddress
}) {
    await connection.query(
        `INSERT INTO audit_logs
            (workspace_id, user_id, action, entity_type, entity_id, description, ip_address)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
            workspaceId || null,
            userId || null,
            String(action).slice(0, 80),
            String(entityType).slice(0, 80),
            entityId === undefined || entityId === null ? null : String(entityId).slice(0, 100),
            summary ? JSON.stringify(summary) : null,
            ipAddress || null
        ]
    );
}

module.exports = writeAuditLog;
