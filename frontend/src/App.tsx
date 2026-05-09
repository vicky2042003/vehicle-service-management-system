import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from "recharts";
import { api } from "./api";

type ComponentType = "new" | "repair";
type ActiveSection = "dashboard" | "components" | "vehicles" | "issues" | "payments" | "records";

type Component = {
  id: number;
  name: string;
  component_type: ComponentType;
  description: string;
  price: string;
};

type Vehicle = {
  id: number;
  vehicle_number: string;
  owner_name: string;
  model: string;
  issue_description: string;
  is_completed: boolean;
  total_issue_cost: string;
};

type Issue = {
  id: number;
  vehicle: number;
  title: string;
  details: string;
  selected_component: number | null;
  selected_component_name?: string;
  labor_charge: string;
  status: "pending" | "in_progress" | "resolved";
  total_cost: string;
};

type Payment = {
  id: number;
  vehicle: number;
  vehicle_number: string;
  subtotal: string;
  tax_percentage: string;
  tax_amount: string;
  total_amount: string;
  is_paid: boolean;
};

type RevenuePoint = {
  day?: string;
  month?: number;
  year: number;
  revenue: number | string;
  count: number;
};

const initialComponent = { name: "", component_type: "new", description: "", price: "" };
const initialVehicle = { vehicle_number: "", owner_name: "", model: "", issue_description: "" };
const initialIssue = { vehicle: "", title: "", details: "", selected_component: "", labor_charge: "", status: "pending" };

const sidebarItems: { key: ActiveSection; label: string }[] = [
  { key: "dashboard", label: "Dashboard" },
  { key: "components", label: "Components" },
  { key: "vehicles", label: "Vehicles" },
  { key: "issues", label: "Issues" },
  { key: "payments", label: "Payments" },
  { key: "records", label: "Records" },
];

const pieColors = ["#ef4444", "#f59e0b", "#10b981"];

function App() {
  const normalizeRevenueData = (data: RevenuePoint[]) =>
    data.map((point) => ({
      ...point,
      revenue: Number(point.revenue || 0),
    }));

  const [activeSection, setActiveSection] = useState<ActiveSection>("dashboard");
  const [components, setComponents] = useState<Component[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [revenue, setRevenue] = useState<{ daily: RevenuePoint[]; monthly: RevenuePoint[]; yearly: RevenuePoint[] }>({
    daily: [],
    monthly: [],
    yearly: [],
  });
  const [componentForm, setComponentForm] = useState(initialComponent);
  const [vehicleForm, setVehicleForm] = useState(initialVehicle);
  const [issueForm, setIssueForm] = useState(initialIssue);
  const [selectedVehicle, setSelectedVehicle] = useState("");
  const [taxPercentage, setTaxPercentage] = useState("18");
  const [message, setMessage] = useState("");

  const vehicleOptions = useMemo(
    () => vehicles.map((vehicle) => ({ label: `${vehicle.vehicle_number} - ${vehicle.owner_name}`, value: String(vehicle.id) })),
    [vehicles],
  );

  const issueStatusData = useMemo(() => {
    const pending = issues.filter((issue) => issue.status === "pending").length;
    const inProgress = issues.filter((issue) => issue.status === "in_progress").length;
    const resolved = issues.filter((issue) => issue.status === "resolved").length;
    return [
      { name: "Pending", value: pending },
      { name: "In Progress", value: inProgress },
      { name: "Resolved", value: resolved },
    ];
  }, [issues]);

  const totalRevenue = useMemo(
    () => payments.reduce((sum, item) => sum + Number(item.total_amount), 0),
    [payments],
  );

  const loadAll = async () => {
    const [componentsRes, vehiclesRes, issuesRes, paymentsRes, revenueRes] = await Promise.all([
      api.get("/components/"),
      api.get("/vehicles/"),
      api.get("/vehicle-issues/"),
      api.get("/payments/"),
      api.get("/revenue-stats/"),
    ]);
    setComponents(componentsRes.data);
    setVehicles(vehiclesRes.data);
    setIssues(issuesRes.data);
    setPayments(paymentsRes.data);
    setRevenue({
      daily: normalizeRevenueData(revenueRes.data.daily || []),
      monthly: normalizeRevenueData(revenueRes.data.monthly || []),
      yearly: normalizeRevenueData(revenueRes.data.yearly || []),
    });
  };

  useEffect(() => {
    loadAll().catch(() => setMessage("Could not load data. Make sure backend is running."));
  }, []);

  const submitComponent = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await api.post("/components/", componentForm);
      setComponentForm(initialComponent);
      setMessage("Component saved.");
      await loadAll();
    } catch {
      setMessage("Could not save component.");
    }
  };

  const submitVehicle = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await api.post("/vehicles/", vehicleForm);
      setVehicleForm(initialVehicle);
      setMessage("Vehicle registered.");
      await loadAll();
    } catch {
      setMessage("Could not register vehicle.");
    }
  };

  const submitIssue = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await api.post("/vehicle-issues/", {
        ...issueForm,
        vehicle: Number(issueForm.vehicle),
        selected_component: issueForm.selected_component ? Number(issueForm.selected_component) : null,
      });
      setIssueForm(initialIssue);
      setMessage("Issue added.");
      await loadAll();
    } catch {
      setMessage("Could not add issue.");
    }
  };

  const calculatePayment = async (isPaid: boolean) => {
    if (!selectedVehicle) {
      setMessage("Please select a vehicle first.");
      return;
    }
    try {
      await api.post(`/vehicles/${selectedVehicle}/calculate-payment/`, {
        tax_percentage: Number(taxPercentage),
        is_paid: isPaid,
      });
      setMessage(isPaid ? "Payment simulated successfully." : "Price calculated.");
      await loadAll();
    } catch {
      setMessage("Could not calculate payment.");
    }
  };

  const renderDashboard = () => (
    <>
      <section className="stat-grid">
        <article className="stat-card">
          <p>Total Vehicles</p>
          <h3>{vehicles.length}</h3>
        </article>
        <article className="stat-card">
          <p>Open Issues</p>
          <h3>{issues.filter((issue) => issue.status !== "resolved").length}</h3>
        </article>
        <article className="stat-card">
          <p>Paid Invoices</p>
          <h3>{payments.filter((payment) => payment.is_paid).length}</h3>
        </article>
        <article className="stat-card">
          <p>Total Revenue</p>
          <h3>Rs. {totalRevenue.toFixed(2)}</h3>
        </article>
      </section>

      <section className="chart-grid">
        <div className="chart-card">
          <h3>Daily Revenue</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={revenue.daily}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-card">
          <h3>Monthly Revenue</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={revenue.monthly}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="revenue" fill="#0ea5e9" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-card">
          <h3>Yearly Revenue</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={revenue.yearly}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="year" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="revenue" fill="#14b8a6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-card">
          <h3>Issue Status</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={issueStatusData} dataKey="value" nameKey="name" outerRadius={90} label>
                {issueStatusData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </section>
    </>
  );

  const renderSectionContent = () => {
    if (activeSection === "dashboard") return renderDashboard();

    if (activeSection === "components") {
      return (
        <section className="content-card">
          <h2>Component Registration & Pricing</h2>
          <form onSubmit={submitComponent} className="grid-form">
            <input placeholder="Name" value={componentForm.name} onChange={(e) => setComponentForm({ ...componentForm, name: e.target.value })} required />
            <select value={componentForm.component_type} onChange={(e) => setComponentForm({ ...componentForm, component_type: e.target.value as ComponentType })}>
              <option value="new">New Component</option>
              <option value="repair">Repair Service</option>
            </select>
            <input placeholder="Price" type="number" step="0.01" value={componentForm.price} onChange={(e) => setComponentForm({ ...componentForm, price: e.target.value })} required />
            <input className="wide" placeholder="Description" value={componentForm.description} onChange={(e) => setComponentForm({ ...componentForm, description: e.target.value })} />
            <button type="submit">Save Component</button>
          </form>
        </section>
      );
    }

    if (activeSection === "vehicles") {
      return (
        <section className="content-card">
          <h2>Vehicle Repair Tracking</h2>
          <form onSubmit={submitVehicle} className="grid-form">
            <input placeholder="Vehicle Number" value={vehicleForm.vehicle_number} onChange={(e) => setVehicleForm({ ...vehicleForm, vehicle_number: e.target.value })} required />
            <input placeholder="Owner Name" value={vehicleForm.owner_name} onChange={(e) => setVehicleForm({ ...vehicleForm, owner_name: e.target.value })} required />
            <input placeholder="Model" value={vehicleForm.model} onChange={(e) => setVehicleForm({ ...vehicleForm, model: e.target.value })} required />
            <input className="wide" placeholder="Primary Issue Description" value={vehicleForm.issue_description} onChange={(e) => setVehicleForm({ ...vehicleForm, issue_description: e.target.value })} required />
            <button type="submit">Register Vehicle</button>
          </form>
        </section>
      );
    }

    if (activeSection === "issues") {
      return (
        <section className="content-card">
          <h2>Issue Reporting & Component Selection</h2>
          <form onSubmit={submitIssue} className="grid-form">
            <select value={issueForm.vehicle} onChange={(e) => setIssueForm({ ...issueForm, vehicle: e.target.value })} required>
              <option value="">Select Vehicle</option>
              {vehicleOptions.map((vehicle) => (
                <option key={vehicle.value} value={vehicle.value}>
                  {vehicle.label}
                </option>
              ))}
            </select>
            <input placeholder="Issue Title" value={issueForm.title} onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })} required />
            <input placeholder="Labor Charge" type="number" step="0.01" value={issueForm.labor_charge} onChange={(e) => setIssueForm({ ...issueForm, labor_charge: e.target.value })} required />
            <select value={issueForm.selected_component} onChange={(e) => setIssueForm({ ...issueForm, selected_component: e.target.value })}>
              <option value="">No Component</option>
              {components.map((component) => (
                <option key={component.id} value={component.id}>
                  {component.name} ({component.component_type}) - Rs.{component.price}
                </option>
              ))}
            </select>
            <select value={issueForm.status} onChange={(e) => setIssueForm({ ...issueForm, status: e.target.value as Issue["status"] })}>
              <option value="pending">Pending</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
            <input className="wide" placeholder="Issue Details" value={issueForm.details} onChange={(e) => setIssueForm({ ...issueForm, details: e.target.value })} />
            <button type="submit">Add Issue</button>
          </form>
        </section>
      );
    }

    if (activeSection === "payments") {
      return (
        <section className="content-card">
          <h2>Final Price Calculation & Payment Simulation</h2>
          <div className="payment-actions">
            <select value={selectedVehicle} onChange={(e) => setSelectedVehicle(e.target.value)}>
              <option value="">Select Vehicle</option>
              {vehicleOptions.map((vehicle) => (
                <option key={vehicle.value} value={vehicle.value}>
                  {vehicle.label}
                </option>
              ))}
            </select>
            <input type="number" step="0.01" value={taxPercentage} onChange={(e) => setTaxPercentage(e.target.value)} />
            <button onClick={() => calculatePayment(false)}>Calculate Amount</button>
            <button onClick={() => calculatePayment(true)}>Simulate Payment</button>
          </div>
        </section>
      );
    }

    return (
      <section className="content-card">
        <h2>Current Records</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Vehicle</th>
                <th>Owner</th>
                <th>Status</th>
                <th>Total Issue Cost</th>
              </tr>
            </thead>
            <tbody>
              {vehicles.map((vehicle) => (
                <tr key={vehicle.id}>
                  <td>{vehicle.vehicle_number}</td>
                  <td>{vehicle.owner_name}</td>
                  <td>{vehicle.is_completed ? "Completed" : "Open"}</td>
                  <td>Rs.{vehicle.total_issue_cost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Issue</th>
                <th>Vehicle Id</th>
                <th>Component / Service</th>
                <th>Total Cost</th>
              </tr>
            </thead>
            <tbody>
              {issues.map((issue) => (
                <tr key={issue.id}>
                  <td>{issue.title}</td>
                  <td>{issue.vehicle}</td>
                  <td>{issue.selected_component_name || "No component selected"}</td>
                  <td>Rs.{issue.total_cost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Vehicle</th>
                <th>Subtotal</th>
                <th>Tax</th>
                <th>Total</th>
                <th>Paid</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td>{payment.vehicle_number}</td>
                  <td>Rs.{payment.subtotal}</td>
                  <td>{payment.tax_percentage}%</td>
                  <td>Rs.{payment.total_amount}</td>
                  <td>{payment.is_paid ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  };

  return (
    <div className="layout">
      <header className="top-navbar">
        <div>
          <h1>Vehicle Service Management</h1>
          <p>Operations dashboard for service, pricing, and revenue tracking</p>
        </div>
      </header>
      <div className="main-shell">
        <aside className="sidebar">
          <h3>Menu</h3>
          {sidebarItems.map((item) => (
            <button
              key={item.key}
              className={`menu-btn ${activeSection === item.key ? "active" : ""}`}
              onClick={() => setActiveSection(item.key)}
            >
              {item.label}
            </button>
          ))}
        </aside>
        <main className="main-content">
          {message && <p className="message">{message}</p>}
          {renderSectionContent()}
        </main>
      </div>
    </div>
  );
}

export default App;
