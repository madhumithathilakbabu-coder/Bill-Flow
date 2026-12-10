import { useEffect, useState } from "react";
import api from "../../services/api";
import "./MenuManagement.css";

import {
    Plus,
    Pencil,
    Menu,
    X
} from "lucide-react";

export default function MenuManagement() {

    const selectedWorkspace = JSON.parse(
        localStorage.getItem("selectedWorkspace") || "null"
    );

    const workspaceId = selectedWorkspace?.workspace_id;

    const [menus, setMenus] = useState([]);
    const [modules, setModules] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editId, setEditId] = useState(null);

    const initialForm = {
        menu_name: "",
        menu_path: "",
        menu_icon: "",
        module_id: "",
        parent_id: "",
        display_order: 0,
        is_visible: true,
        status: "active"
    };

    const [form, setForm] = useState(initialForm);

    const fetchData = async () => {
        try {
            const [menuResponse, moduleResponse] = await Promise.all([
                api.get(`/workspace-menus/${workspaceId}`),
                api.get(`/workspace-menus/${workspaceId}/modules`)
            ]);

            setMenus(menuResponse.data.menus || []);
            setModules(moduleResponse.data.modules || []);

        } catch (error) {
            alert(error.response?.data?.message || "Unable to load menus");
        }
    };

    useEffect(() => {
        if (workspaceId) fetchData();
    }, [workspaceId]);

    const openCreate = () => {
        setEditId(null);
        setForm(initialForm);
        setShowForm(true);
    };

    const openEdit = (menu) => {
        setEditId(menu.id);

        setForm({
            menu_name: menu.menu_name || "",
            menu_path: menu.menu_path || "",
            menu_icon: menu.menu_icon || "",
            module_id: menu.module_id || "",
            parent_id: menu.parent_id || "",
            display_order: menu.display_order || 0,
            is_visible: Boolean(menu.is_visible),
            status: menu.status || "active"
        });

        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        try {
            const payload = {
                ...form,
                module_id: form.module_id || null,
                parent_id: form.parent_id || null
            };

            if (editId) {
                await api.put(
                    `/workspace-menus/${workspaceId}/${editId}`,
                    payload
                );
            } else {
                await api.post(
                    `/workspace-menus/${workspaceId}`,
                    payload
                );
            }

            alert(editId ? "Menu updated!" : "Menu created!");

            setShowForm(false);
            setForm(initialForm);
            setEditId(null);

            fetchData();

        } catch (error) {
            alert(error.response?.data?.message || "Something went wrong");
        }
    };

    if (!workspaceId) {
        return <div className="menu-page">Please select a workspace first.</div>;
    }

    return (
        <div className="menu-page">

            <div className="menu-header">
                <div>
                    <h1>Menu Management</h1>
                    <p>Customize the navigation menus for your workspace.</p>
                </div>

                <button className="menu-add-btn" onClick={openCreate}>
                    <Plus size={18} /> Add Menu
                </button>
            </div>

            {showForm && (
                <div className="menu-form-card">

                    <div className="menu-form-heading">
                        <h2>{editId ? "Edit Menu" : "Create Menu"}</h2>

                        <button onClick={() => setShowForm(false)}>
                            <X size={20} />
                        </button>
                    </div>

                    <form onSubmit={handleSubmit}>

                        <div className="menu-form-grid">

                            <div>
                                <label>Menu Name *</label>
                                <input
                                    required
                                    value={form.menu_name}
                                    onChange={e => setForm({
                                        ...form,
                                        menu_name: e.target.value
                                    })}
                                    placeholder="Enter menu name"
                                />
                            </div>

                            <div>
                                <label>Menu Path</label>
                                <input
                                    value={form.menu_path}
                                    onChange={e => setForm({
                                        ...form,
                                        menu_path: e.target.value
                                    })}
                                    placeholder="/workspace/customers"
                                />
                            </div>

                            <div>
                                <label>Menu Icon</label>
                                <input
                                    value={form.menu_icon}
                                    onChange={e => setForm({
                                        ...form,
                                        menu_icon: e.target.value
                                    })}
                                    placeholder="Users"
                                />
                            </div>

                            <div>
                                <label>Module</label>
                                <select
                                    value={form.module_id}
                                    onChange={e => setForm({
                                        ...form,
                                        module_id: e.target.value
                                    })}
                                >
                                    <option value="">No module</option>

                                    {modules.map(module => (
                                        <option key={module.id} value={module.id}>
                                            {module.module_name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label>Parent Menu</label>
                                <select
                                    value={form.parent_id}
                                    onChange={e => setForm({
                                        ...form,
                                        parent_id: e.target.value
                                    })}
                                >
                                    <option value="">Main Menu</option>

                                    {menus
                                        .filter(menu => menu.id !== editId)
                                        .map(menu => (
                                            <option key={menu.id} value={menu.id}>
                                                {menu.menu_name}
                                            </option>
                                        ))}
                                </select>
                            </div>

                            <div>
                                <label>Display Order</label>
                                <input
                                    type="number"
                                    value={form.display_order}
                                    onChange={e => setForm({
                                        ...form,
                                        display_order: e.target.value
                                    })}
                                />
                            </div>

                            <div>
                                <label>Status</label>
                                <select
                                    value={form.status}
                                    onChange={e => setForm({
                                        ...form,
                                        status: e.target.value
                                    })}
                                >
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>
                            </div>

                            <div className="menu-checkbox">
                                <input
                                    type="checkbox"
                                    checked={form.is_visible}
                                    onChange={e => setForm({
                                        ...form,
                                        is_visible: e.target.checked
                                    })}
                                />
                                <label>Visible in sidebar</label>
                            </div>

                        </div>

                        <div className="menu-form-actions">
                            <button type="button"
                                className="menu-cancel-btn"
                                onClick={() => setShowForm(false)}>
                                Cancel
                            </button>

                            <button type="submit" className="menu-save-btn">
                                {editId ? "Update Menu" : "Create Menu"}
                            </button>
                        </div>

                    </form>
                </div>
            )}

            <div className="menu-table-card">

                <div className="menu-table-heading">
                    <Menu size={20} />
                    <h2>Workspace Menus</h2>
                </div>

                <div className="menu-table-scroll">
                    <table>
                        <thead>
                            <tr>
                                <th>Menu Name</th>
                                <th>Path</th>
                                <th>Module</th>
                                <th>Parent</th>
                                <th>Order</th>
                                <th>Visibility</th>
                                <th>Status</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {menus.map(menu => (
                                <tr key={menu.id}>
                                    <td>{menu.menu_name}</td>
                                    <td>{menu.menu_path || "-"}</td>
                                    <td>{menu.module_name || "-"}</td>
                                    <td>{menu.parent_name || "Main Menu"}</td>
                                    <td>{menu.display_order}</td>
                                    <td>
                                        {menu.is_visible ? "Visible" : "Hidden"}
                                    </td>
                                    <td>
                                        <span className={
                                            menu.status === "active"
                                                ? "menu-active"
                                                : "menu-inactive"
                                        }>
                                            {menu.status}
                                        </span>
                                    </td>
                                    <td>
                                        <button
                                            className="menu-edit-btn"
                                            onClick={() => openEdit(menu)}
                                        >
                                            <Pencil size={16} /> Edit
                                        </button>
                                    </td>
                                </tr>
                            ))}

                            {menus.length === 0 && (
                                <tr>
                                    <td colSpan="8" className="menu-empty">
                                        No workspace menus found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

            </div>
        </div>
    );
}