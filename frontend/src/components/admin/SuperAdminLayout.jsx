import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

export default function SuperAdminLayout() {
  return (
    <div className="sa-layout">
      <Sidebar />

      <div className="sa-main">
        <Topbar />

        <main className="sa-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}