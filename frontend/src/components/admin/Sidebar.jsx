import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Layers,
  FilePlus,
  Menu,
  ShieldCheck,
  Workflow,
  Settings,
  Sparkles,
  Palette
} from "lucide-react";
import { usePlatformBranding } from "../platformBrandingStore";

const links = [
  { name: "Dashboard", path: "/super-admin/dashboard", icon: LayoutDashboard },
  { name: "Workspaces", path: "/super-admin/workspaces", icon: Building2 },
  { name: "Modules", path: "/super-admin/modules", icon: Layers },
  { name: "Module Builder", path: "/super-admin/module-builder", icon: FilePlus },
  { name: "Form Builder", path: "/super-admin/form-builder", icon: FilePlus },
  { name: "Menu Builder", path: "/super-admin/menu-builder", icon: Menu },
  { name: "Roles", path: "/super-admin/roles", icon: ShieldCheck },
  { name: "Permissions", path: "/super-admin/permissions", icon: ShieldCheck },
  { name: "Workflows", path: "/super-admin/workflows", icon: Workflow },
  { name: "Platform Branding", path: "/super-admin/platform-branding", icon: Palette },
  { name: "Global Settings", path: "/super-admin/settings", icon: Settings }
];

export default function Sidebar() {
  const { branding } = usePlatformBranding();

  return (
    <aside className="sa-sidebar">
      <div className="sa-brand">
        <span className="sa-brand-mark">
          {branding.logo_url ? <img src={branding.logo_url} alt="" /> : <Sparkles size={20} />}
        </span>
        <span className="sa-brand-copy">
          <strong>{branding.platform_name}</strong>
          <small>CONTROL CENTER</small>
        </span>
      </div>

      <p className="sa-side-label">PLATFORM</p>

      <nav>
        {links.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            className={({ isActive }) =>
              `sa-nav-link ${isActive ? "active" : ""}`
            }
          >
            <Icon size={18} />
            <span>{name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sa-sidebar-footer">Super Admin Console</div>
    </aside>
  );
}