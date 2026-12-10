import { Archive, Pencil, RefreshCw, Search } from "lucide-react";

export default function DynamicTable({
    fields, records, search, onSearch, canEdit, canArchive,
    archivingId, onEdit, onArchive, onRefresh
}) {
    const format = (value) => {
        if (value === null || value === undefined || value === "") return "—";
        if (Array.isArray(value)) return value.join(", ");
        if (typeof value === "boolean") return value ? "Yes" : "No";
        return String(value);
    };

    return (
        <div className="business-list-card">
            <div className="business-list-toolbar">
                <div className="business-search"><Search size={17} /><input placeholder="Search records" value={search} onChange={(event) => onSearch(event.target.value)} /></div>
                <button type="button" className="business-button secondary" onClick={onRefresh}><RefreshCw size={15} /> Refresh</button>
            </div>
            {records.length === 0 ? (
                <div className="business-empty compact"><h3>No matching records</h3><p>Create a record or change your search.</p></div>
            ) : (
                <div className="business-table-scroll">
                    <table className="business-table">
                        <thead><tr>{fields.map((field) => <th key={field.id}>{field.field_label}</th>)}<th>Updated</th>{(canEdit || canArchive) && <th>Actions</th>}</tr></thead>
                        <tbody>{records.map((record) => (
                            <tr key={record.id}>
                                {fields.map((field) => <td key={field.id}>{format(record.data?.[field.field_key])}</td>)}
                                <td>{record.updated_at ? new Date(record.updated_at).toLocaleDateString() : "—"}</td>
                                {(canEdit || canArchive) && <td className="dynamic-row-actions">
                                    {canEdit && <button className="business-icon-button" aria-label="Edit record" onClick={() => onEdit(record)}><Pencil size={16} /></button>}
                                    {canArchive && <button className="business-icon-button danger" aria-label="Archive record" disabled={archivingId === record.id} onClick={() => onArchive(record)}><Archive size={16} /></button>}
                                </td>}
                            </tr>
                        ))}</tbody>
                    </table>
                </div>
            )}
        </div>
    );
}