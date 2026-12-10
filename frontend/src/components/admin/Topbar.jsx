import { Bell, LogOut, UserCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function Topbar() {
  const navigate = useNavigate();

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <header className="sa-topbar">
      <div>
        <small>PLATFORM MANAGEMENT</small>
        <h3>Super Admin Console</h3>
      </div>

      <div className="sa-topbar-actions">
        <Bell size={20} />

        <div className="sa-admin-profile">
          <UserCircle size={22} />
          <span>Super Admin</span>
        </div>

        <button onClick={logout} className="sa-logout">
          <LogOut size={17} /> Logout
        </button>
      </div>
    </header>
  );
}