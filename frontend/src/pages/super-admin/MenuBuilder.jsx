import { useEffect, useState } from "react";
import {
    Plus, Search, Pencil, Trash2, RefreshCw,
    ChevronDown, ChevronRight, Eye, EyeOff,
    LayoutGrid, Save, X
} from "lucide-react";

import api from "../../services/api";

function MenuBuilder() {
    const [menus, setMenus] = useState([]);
    const [modules, setModules] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [editingId, setEditingId] = useState(null);
    const [expanded, setExpanded] = useState({});

    const initialForm = {
        menu_name: "",
        menu_path: "",
        menu_icon: "",
        parent_id: "",
        module_id: "",
        display_order: 0,
        is_visible: true
    };

    const [form, setForm] = useState(initialForm);
    const [showForm, setShowForm] = useState(false);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        setError("");

        try {
            const [menuResponse, moduleResponse] = await Promise.all([
                api.get("/menus"),
                api.get("/modules")
            ]);

            setMenus(menuResponse.data.menus || []);
            setModules(moduleResponse.data.modules || []);
        } catch (err) {
            console.error("MENU LOAD ERROR:", err);
            setError(
                err.response?.data?.message ||
                "Unable to load menu information."
            );
        } finally {
            setLoading(false);
        }
    };

    const showMessage = (message) => {
        setSuccess(message);
        setTimeout(() => setSuccess(""), 3000);
    };

    const openCreate = () => {
        setEditingId(null);
        setForm(initialForm);
        setError("");
        setShowForm(true);
    };

    const openEdit = (menu) => {
        setEditingId(menu.id);

        setForm({
            menu_name: menu.menu_name || "",
            menu_path: menu.menu_path || "",
            menu_icon: menu.menu_icon || "",
            parent_id: menu.parent_id || "",
            module_id: menu.module_id || "",
            display_order: menu.display_order ?? 0,
            is_visible: Boolean(menu.is_visible)
        });

        setError("");
        setShowForm(true);
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;

        setForm({
            ...form,
            [name]: type === "checkbox" ? checked : value
        });
    };

    const handleSave = async (e) => {
        e.preventDefault();

        setSaving(true);
        setError("");

        try {
            const payload = {
                ...form,
                parent_id: form.parent_id || null,
                module_id: form.module_id || null,
                display_order: Number(form.display_order)
            };

            if (editingId) {
                await api.put(`/menus/${editingId}`, payload);
                showMessage("Menu updated successfully.");
            } else {
                await api.post("/menus", payload);
                showMessage("Menu created successfully.");
            }

            setShowForm(false);
            setEditingId(null);
            setForm(initialForm);

            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to save menu."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleStatus = async (menu) => {
        const newStatus =
            menu.status === "active" ? "inactive" : "active";

        try {
            await api.patch(`/menus/${menu.id}/status`, {
                status: newStatus
            });

            showMessage(
                newStatus === "active"
                    ? "Menu activated successfully."
                    : "Menu deactivated successfully."
            );

            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to update menu status."
            );
        }
    };

    const handleDelete = async (menu) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${menu.menu_name}"?`
        );

        if (!confirmed) return;

        try {
            await api.delete(`/menus/${menu.id}`);

            showMessage("Menu deleted successfully.");
            await loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to delete menu."
            );
        }
    };

    const toggleExpand = (id) => {
        setExpanded((previous) => ({
            ...previous,
            [id]: !previous[id]
        }));
    };

    const filteredMenus = menus.filter((menu) =>
        menu.menu_name.toLowerCase().includes(search.toLowerCase()) ||
        (menu.menu_path || "").toLowerCase().includes(search.toLowerCase())
    );

    const roots = filteredMenus.filter((menu) => !menu.parent_id);

    const getChildren = (parentId) =>
        filteredMenus.filter(
            (menu) => Number(menu.parent_id) === Number(parentId)
        );

    const renderMenu = (menu, level = 0) => {
        const children = getChildren(menu.id);
        const isExpanded = expanded[menu.id];

        return (
            <div key={menu.id}>
                <div
                    className="menu-row"
                    style={{ paddingLeft: `${20 + level * 30}px` }}
                >
                    <div className="menu-name-cell">
                        {children.length > 0 ? (
                            <button
                                className="menu-expand-btn"
                                onClick={() => toggleExpand(menu.id)}
                            >
                                {isExpanded
                                    ? <ChevronDown size={17} />
                                    : <ChevronRight size={17} />}
                            </button>
                        ) : (
                            <span className="menu-expand-placeholder" />
                        )}

                        <div className="menu-icon-box">
                            <LayoutGrid size={17} />
                        </div>

                        <div>
                            <strong>{menu.menu_name}</strong>
                            <small>{menu.menu_path || "No route assigned"}</small>
                        </div>
                    </div>

                    <div className="menu-module-cell">
                        {menu.module_name || "—"}
                    </div>

                    <div>
                        {menu.is_visible ? (
                            <span className="menu-visible">
                                <Eye size={14} /> Visible
                            </span>
                        ) : (
                            <span className="menu-hidden">
                                <EyeOff size={14} /> Hidden
                            </span>
                        )}
                    </div>

                    <div>
                        <span className={`menu-status ${menu.status}`}>
                            {menu.status}
                        </span>
                    </div>

                    <div className="menu-order-cell">
                        {menu.display_order}
                    </div>

                    <div className="menu-actions">
                        <button
                            title="Edit menu"
                            onClick={() => openEdit(menu)}
                        >
                            <Pencil size={16} />
                        </button>

                        <button
                            title={menu.status === "active" ? "Deactivate" : "Activate"}
                            onClick={() => handleStatus(menu)}
                        >
                            {menu.status === "active"
                                ? <EyeOff size={16} />
                                : <Eye size={16} />}
                        </button>

                        <button
                            title="Delete menu"
                            className="menu-delete-btn"
                            onClick={() => handleDelete(menu)}
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                </div>

                {isExpanded &&
                    children.map((child) => renderMenu(child, level + 1))}
            </div>
        );
    };

    return (
        <div className="menu-builder-page">

            <div className="menu-builder-header">
                <div>
                    <h1>Menu Builder</h1>
                    <p>Configure platform navigation and menu hierarchy.</p>
                </div>

                <div className="menu-header-actions">
                    <button
                        className="menu-refresh-btn"
                        onClick={loadData}
                    >
                        <RefreshCw size={16} /> Refresh
                    </button>

                    <button
                        className="menu-add-btn"
                        onClick={openCreate}
                    >
                        <Plus size={18} /> Add Menu
                    </button>
                </div>
            </div>

            <div className="menu-stats">
                <div className="menu-stat-card">
                    <span>Total Menus</span>
                    <strong>{menus.length}</strong>
                </div>

                <div className="menu-stat-card">
                    <span>Active Menus</span>
                    <strong>
                        {menus.filter((m) => m.status === "active").length}
                    </strong>
                </div>

                <div className="menu-stat-card">
                    <span>Parent Menus</span>
                    <strong>
                        {menus.filter((m) => !m.parent_id).length}
                    </strong>
                </div>

                <div className="menu-stat-card">
                    <span>Child Menus</span>
                    <strong>
                        {menus.filter((m) => m.parent_id).length}
                    </strong>
                </div>
            </div>

            {error && <div className="menu-alert error">{error}</div>}
            {success && <div className="menu-alert success">{success}</div>}

            {showForm && (
                <div className="menu-form-card">
                    <div className="menu-form-heading">
                        <div>
                            <h2>{editingId ? "Edit Menu" : "Create Menu"}</h2>
                            <p>Configure the menu item details below.</p>
                        </div>

                        <button
                            className="menu-close-btn"
                            onClick={() => setShowForm(false)}
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleSave}>
                        <div className="menu-form-grid">

                            <div className="menu-form-group">
                                <label>Menu Name *</label>
                                <input
                                    name="menu_name"
                                    value={form.menu_name}
                                    onChange={handleChange}
                                    placeholder="Example: Customers"
                                    required
                                />
                            </div>

                            <div className="menu-form-group">
                                <label>Menu Path</label>
                                <input
                                    name="menu_path"
                                    value={form.menu_path}
                                    onChange={handleChange}
                                    placeholder="/customers"
                                />
                            </div>

                            <div className="menu-form-group">
                                <label>Icon Name</label>
                                <input
                                    name="menu_icon"
                                    value={form.menu_icon}
                                    onChange={handleChange}
                                    placeholder="Example: Users"
                                />
                                <small>Use a Lucide React icon name.</small>
                            </div>

                            <div className="menu-form-group">
                                <label>Parent Menu</label>
                                <select
                                    name="parent_id"
                                    value={form.parent_id}
                                    onChange={handleChange}
                                >
                                    <option value="">No Parent (Main Menu)</option>

                                    {menus
                                        .filter((m) =>
                                            m.id !== editingId &&
                                            !m.parent_id
                                        )
                                        .map((menu) => (
                                            <option
                                                key={menu.id}
                                                value={menu.id}
                                            >
                                                {menu.menu_name}
                                            </option>
                                        ))}
                                </select>
                            </div>

                            <div className="menu-form-group">
                                <label>Linked Module</label>
                                <select
                                    name="module_id"
                                    value={form.module_id}
                                    onChange={handleChange}
                                >
                                    <option value="">No Module</option>

                                    {modules.map((module) => (
                                        <option
                                            key={module.id}
                                            value={module.id}
                                        >
                                            {module.module_name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="menu-form-group">
                                <label>Display Order</label>
                                <input
                                    type="number"
                                    name="display_order"
                                    value={form.display_order}
                                    onChange={handleChange}
                                    min="0"
                                />
                            </div>

                        </div>

                        <label className="menu-visibility-control">
                            <input
                                type="checkbox"
                                name="is_visible"
                                checked={form.is_visible}
                                onChange={handleChange}
                            />
                            <span>
                                <strong>Visible in navigation</strong>
                                <small>Show this menu item in the application navigation.</small>
                            </span>
                        </label>

                        <div className="menu-form-footer">
                            <button
                                type="button"
                                className="menu-cancel-btn"
                                onClick={() => setShowForm(false)}
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                className="menu-save-btn"
                                disabled={saving}
                            >
                                <Save size={16} />
                                {saving
                                    ? "Saving..."
                                    : editingId
                                        ? "Save Changes"
                                        : "Create Menu"}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="menu-list-card">

                <div className="menu-list-heading">
                    <div>
                        <h2>Navigation Structure</h2>
                        <p>Manage the hierarchy of your platform menus.</p>
                    </div>

                    <div className="menu-search">
                        <Search size={17} />
                        <input
                            placeholder="Search menus..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="menu-table-wrapper">
                    <div className="menu-table-header">
                        <span>MENU NAME</span>
                        <span>LINKED MODULE</span>
                        <span>VISIBILITY</span>
                        <span>STATUS</span>
                        <span>ORDER</span>
                        <span>ACTIONS</span>
                    </div>

                    {loading ? (
                        <div className="menu-empty-state">
                            Loading menus...
                        </div>
                    ) : roots.length === 0 ? (
                        <div className="menu-empty-state">
                            <LayoutGrid size={35} />
                            <h3>No menus found</h3>
                            <p>Create your first navigation menu.</p>
                        </div>
                    ) : (
                        roots.map((menu) => renderMenu(menu))
                    )}
                </div>
            </div>
        </div>
    );
}

export default MenuBuilder;