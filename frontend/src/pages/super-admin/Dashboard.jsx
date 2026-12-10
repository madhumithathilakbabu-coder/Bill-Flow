import { useNavigate } from "react-router-dom";
import {
  Building2,
  Users,
  Layers,
  IndianRupee,
  ArrowUpRight,
  Activity
} from "lucide-react";

import StatCard from "../../components/admin/StatCard";
import PageHeader from "../../components/admin/PageHeader";
import DataTable from "../../components/admin/DataTable";

export default function Dashboard() {
  const navigate = useNavigate();

  const workspaces = [
    { id: 1, name: "ABC Constructions", admin: "Arun Kumar", type: "Construction", status: "Active" },
    { id: 2, name: "Sunrise Hotels", admin: "Priya Sharma", type: "Hospitality", status: "Active" },
    { id: 3, name: "Tech Solutions", admin: "Rahul", type: "IT Services", status: "Suspended" },
    { id: 4, name: "Green Mart", admin: "Karthik", type: "Retail", status: "Active" }
  ];

  const columns = [
    { key: "name", label: "Workspace" },
    { key: "admin", label: "Administrator" },
    { key: "type", label: "Business Type" },
    {
      key: "status",
      label: "Status",
      render: row => (
        <span className={`sa-status ${row.status.toLowerCase()}`}>
          {row.status}
        </span>
      )
    }
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of your billing platform."
      />

      <div className="sa-stats-grid">
        <StatCard title="Total Workspaces" value="24" note="Registered workspaces" icon={Building2} />
        <StatCard title="Total Users" value="186" note="Across all workspaces" icon={Users} />
        <StatCard title="Active Modules" value="12" note="Platform modules" icon={Layers} />
        <StatCard title="Platform Revenue" value="₹1.2L" note="Sample overview" icon={IndianRupee} />
      </div>

      <div className="sa-dashboard-grid">
        <section className="sa-card sa-wide">
          <div className="sa-card-heading">
            <div>
              <h3>Recent Workspaces</h3>
              <p>Recently registered businesses</p>
            </div>

            <button
              className="sa-text-btn"
              onClick={() => navigate("/super-admin/workspaces")}
            >
              View all <ArrowUpRight size={16} />
            </button>
          </div>

          <DataTable columns={columns} rows={workspaces} />
        </section>

        <section className="sa-card">
          <h3>Platform Activity</h3>
          <p>Recent platform updates</p>

          <div className="sa-activity">
            <Activity size={18} />
            <div>
              <strong>New workspace registered</strong>
              <small>ABC Constructions · Recently</small>
            </div>
          </div>

          <div className="sa-activity">
            <Activity size={18} />
            <div>
              <strong>Module updated</strong>
              <small>Invoice Management · Recently</small>
            </div>
          </div>

          <div className="sa-activity">
            <Activity size={18} />
            <div>
              <strong>Workspace suspended</strong>
              <small>Tech Solutions · Recently</small>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}