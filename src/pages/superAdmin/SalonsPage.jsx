import { useEffect, useMemo, useState } from "react";
import CustomDropdown from '../../components/common/CustomDropdown';
import { api } from "../../api/client";
import EmptyState from "../../components/EmptyState";
import PageLoader from "../../components/PageLoader";
import IndianPhoneInput from "../../components/IndianPhoneInput";


const businessTypes = ["Cafe", "Spa", "Beauty Clinic", "Nail Studio", "Tattoo Studio", "Pet Grooming", "Wellness Center"];
const featureFlagKeys = [
  "pos",
  "appointments",
  "inventory",
  "crm",
  "campaigns",
  "ecommerce",
  "digitalCatalog",
  "catalogAnalytics",
  "feedback",
  "reports",
  "memberships",
  "packages",
  "loyalty",
  "couponsGiftCards",
  "whatsapp",
  "enquiries",
  "expenses",
  "customerPortal",
  "publicCatalog",
  "onlineOrders",
  "messageTemplates"
];
const defaultFlags = {
  pos: true,
  appointments: false,
  inventory: false,
  crm: true,
  campaigns: false,
  ecommerce: false,
  digitalCatalog: false,
  catalogAnalytics: false,
  feedback: false,
  reports: true,
  memberships: false,
  packages: false,
  loyalty: false,
  couponsGiftCards: false,
  whatsapp: false,
  enquiries: false,
  expenses: false,
  customerPortal: false,
  publicCatalog: true,
  onlineOrders: false,
  messageTemplates: false
};
const emptyForm = {
  name: "",
  slug: "",
  businessType: "Cafe",
  email: "",
  phone: "",
  address: "",
  city: "",
  country: "",
  timezone: "",
  currency: "PKR",
  taxRate: 0,
  trialStartsAt: "",
  trialEndsAt: "",
  internalNote: "",
  ownerName: "",
  ownerEmail: "",
  ownerPassword: ""
};

const formatApiError = (error, fallback) => {
  const issues = error?.response?.data?.issues;
  if (Array.isArray(issues) && issues.length) {
    return issues.map((issue) => `${issue.field || "field"}: ${issue.message}`).join(" | ");
  }
  return error?.response?.data?.message || fallback;
};

export default function SalonsPage() {
  const [cafes, setCafes] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedCafe, setSelectedCafe] = useState(null);
  const [editingId, setEditingId] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [featureFlags, setFeatureFlags] = useState(defaultFlags);
  const [status, setStatus] = useState({ error: "", success: "" });
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  const activeFeatureCount = useMemo(() => Object.values(featureFlags).filter(Boolean).length, [featureFlags]);

  const load = async (nextQuery = query, nextStatus = statusFilter) => {
    setLoading(true);
    try {
      setCafes((await api.get("/super-admin/cafes", {
        params: {
          ...(nextQuery ? { q: nextQuery } : {}),
          ...(nextStatus ? { status: nextStatus } : {})
        }
      })).data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.get("/super-admin/cafes", {
      params: {
        ...(query ? { q: query } : {}),
        ...(statusFilter ? { status: statusFilter } : {})
      }
    }).then((response) => {
      if (active) {
        setCafes(response.data);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [query, statusFilter]);

  const resetForm = () => {
    setForm(emptyForm);
    setFeatureFlags(defaultFlags);
    setEditingId("");
  };

  const createOrUpdateSalon = async (event) => {
    event.preventDefault();
    setStatus({ error: "", success: "" });
    try {
      const payload = {
        ...form,
        taxRate: Number(form.taxRate || 0),
        featureFlags
      };
      if (editingId) {
        await api.patch(`/super-admin/cafes/${editingId}`, payload);
        setStatus({ error: "", success: "Cafe updated." });
      } else {
        await api.post("/super-admin/cafes", payload);
        setStatus({ error: "", success: "Cafe created." });
      }
      resetForm();
      await load();
    } catch (error) {
      setStatus({ error: formatApiError(error, "Could not save cafe"), success: "" });
    }
  };

  const openDetail = async (cafeId) => {
    setDetailLoading(true);
    try {
      const response = await api.get(`/super-admin/cafes/${cafeId}`);
      setSelectedCafe(response.data);
    } finally {
      setDetailLoading(false);
    }
  };

  const startEdit = (cafe) => {
    setEditingId(cafe.id);
    setForm({
      name: cafe.name || "",
      slug: cafe.slug || "",
      businessType: cafe.businessType || "Cafe",
      email: cafe.email || "",
      phone: cafe.phone || "",
      address: cafe.address || "",
      city: cafe.city || "",
      country: cafe.country || "",
      timezone: cafe.timezone || "",
      currency: cafe.currency || "PKR",
      taxRate: Number(cafe.taxRate || 0),
      trialStartsAt: cafe.trialStartsAt ? new Date(cafe.trialStartsAt).toISOString().slice(0, 10) : "",
      trialEndsAt: cafe.trialEndsAt ? new Date(cafe.trialEndsAt).toISOString().slice(0, 10) : "",
      internalNote: cafe.internalNote || "",
      ownerName: "",
      ownerEmail: "",
      ownerPassword: ""
    });
    setFeatureFlags({ ...defaultFlags, ...(cafe.featureFlags || {}) });
  };

  const updateStatus = async (cafeId, nextStatus) => {
    await api.patch(`/super-admin/cafes/${cafeId}/status`, { status: nextStatus });
    await load();
    await openDetail(cafeId);
  };

  const toggleFeature = async (cafeId, key, currentFlags) => {
    const nextFlags = { ...defaultFlags, ...(currentFlags || {}), [key]: currentFlags?.[key] === false ? true : false };
    await api.patch(`/super-admin/cafes/${cafeId}/features`, { featureFlags: nextFlags });
    await load();
    await openDetail(cafeId);
  };

  const impersonate = async (cafeId) => {
    const response = await api.post(`/super-admin/cafes/${cafeId}/impersonate`);
    setStatus({ error: "", success: response.data.message });
  };

  const toggleDraftFeature = (key) => setFeatureFlags((current) => ({ ...current, [key]: !current[key] }));

  return (
    <div className="page-shell">
      <div className="hero-card" style={{ padding: 24, marginBottom: 20 }}>
        <div className="item-head">
          <div>
            <h1 style={{ marginTop: 0 }}>Cafes</h1>
            <p style={{ marginBottom: 0 }}>Create, activate, suspend, and inspect every tenant from one control surface.</p>
          </div>
          <div className="badge-row">
            <span className="badge">Total {cafes.length}</span>
            <span className="badge">Features {activeFeatureCount}</span>
          </div>
        </div>
      </div>
      <div className="panel-card" style={{ marginBottom: 18 }}>
        <div className="form-grid">
          <input value={query} placeholder="Search cafe, slug, email, phone, city, or country" onChange={(event) => setQuery(event.target.value)} />
          <CustomDropdown value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="TRIAL">Trial</option>
            <option value="EXPIRED">Expired</option>
            <option value="SUSPENDED">Suspended</option>
          </CustomDropdown>
          <button type="button" className="secondary-button" onClick={() => load(query, statusFilter)}>Apply Filters</button>
          <button type="button" className="secondary-button" onClick={() => { setQuery(""); setStatusFilter(""); }}>Reset</button>
        </div>
      </div>
      <div className="two-col">
        <div className="panel-card">
          <h3>{editingId ? "Update Cafe" : "Create Cafe"}</h3>
          <form onSubmit={createOrUpdateSalon} className="form-grid">
            <input placeholder="Cafe name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
            <input placeholder="Slug" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} />
            <CustomDropdown value={form.businessType} onChange={(event) => setForm({ ...form, businessType: event.target.value })}>
              {businessTypes.map((item) => <option key={item} value={item}>{item}</option>)}
            </CustomDropdown>
            <input placeholder="Email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            <IndianPhoneInput value={form.phone} onChange={(phone) => setForm((prev) => ({ ...prev, phone }))} />
            <input placeholder="Address" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
            <input placeholder="City" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
            <input placeholder="Country" value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} />
            <input placeholder="Timezone" value={form.timezone} onChange={(event) => setForm({ ...form, timezone: event.target.value })} />
            <input placeholder="Currency" value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })} />
            <input type="number" min="0" placeholder="Tax rate" value={form.taxRate} onChange={(event) => setForm({ ...form, taxRate: event.target.value })} />
            <label>
              <span className="muted">Trial start date</span>
              <input type="date" value={form.trialStartsAt} onChange={(event) => setForm({ ...form, trialStartsAt: event.target.value })} />
            </label>
            <label>
              <span className="muted">Trial end date</span>
              <input type="date" value={form.trialEndsAt} onChange={(event) => setForm({ ...form, trialEndsAt: event.target.value })} />
            </label>
            <textarea rows="4" style={{ gridColumn: "1 / -1" }} placeholder="Internal note" value={form.internalNote} onChange={(event) => setForm({ ...form, internalNote: event.target.value })} />
            {!editingId && <input placeholder="Owner name" value={form.ownerName} onChange={(event) => setForm({ ...form, ownerName: event.target.value })} />}
            {!editingId && <input placeholder="Owner email" value={form.ownerEmail} onChange={(event) => setForm({ ...form, ownerEmail: event.target.value })} />}
            {!editingId && <input type="password" placeholder="Owner password" value={form.ownerPassword} onChange={(event) => setForm({ ...form, ownerPassword: event.target.value })} />}
            <div className="summary-box" style={{ gridColumn: "1 / -1" }}>
              <strong>Feature Access</strong>
              <div className="item-meta">Enabled features: {activeFeatureCount} / {featureFlagKeys.length}</div>
              <div className="badge-row">
                {featureFlagKeys.map((key) => (
                  <label key={key} className="badge" style={{ gap: 8 }}>
                    <input type="checkbox" checked={Boolean(featureFlags[key])} onChange={() => toggleDraftFeature(key)} />
                    {key}
                  </label>
                ))}
              </div>
            </div>
            <div className="form-actions" style={{ gridColumn: "1 / -1" }}>
              <button>{editingId ? "Save Cafe" : "Create Cafe"}</button>
              {editingId && <button type="button" className="secondary-button" onClick={resetForm}>Cancel Edit</button>}
            </div>
          </form>
          {status.error && <p className="error-text">{status.error}</p>}
          {status.success && <p className="success-text">{status.success}</p>}
        </div>

        <div className="panel-card">
          <div className="section-heading">
            <h3>Tenant Directory</h3>
            <span className="badge">{cafes.length} cafes</span>
          </div>
          <div className="list-stack">
            {loading ? (
              <PageLoader
                compact
                title="Loading cafe directory"
                message="Pulling tenant status, locations, and plan assignments."
              />
            ) : cafes.length ? (
              cafes.map((cafe) => (
                <div key={cafe.id} className="list-item">
                  <div className="item-head">
                    <div>
                      <strong>{cafe.name}</strong>
                      <div className="item-meta">{cafe.businessType || "Cafe"} | {cafe.city || "-"}, {cafe.country || "-"}</div>
                      <div className="item-meta">{cafe.status}</div>
                    </div>
                    <span className="badge">{cafe.subscriptions?.[0]?.plan?.name || "No plan"}</span>
                  </div>
                  <div className="inline-actions" style={{ marginTop: 10 }}>
                    <button type="button" className="secondary-button" onClick={() => openDetail(cafe.id)}>View Detail</button>
                    <button type="button" className="secondary-button" onClick={() => startEdit(cafe)}>Edit</button>
                    <button type="button" onClick={() => updateStatus(cafe.id, "ACTIVE")}>Activate</button>
                    <button type="button" className="danger-button" onClick={() => updateStatus(cafe.id, "SUSPENDED")}>Suspend</button>
                  </div>
                </div>
              ))
            ) : (
              <EmptyState
                title="No cafes found"
                message="Try broadening your search or create the first tenant from the form on the left."
              />
            )}
          </div>
        </div>
      </div>

      <div className="panel-card" style={{ marginTop: 18 }}>
        <h3>Cafe Detail</h3>
        {!selectedCafe && !detailLoading && (
          <EmptyState
            title="Pick a cafe to inspect"
            message="Owner users, subscriptions, feature access, and usage relationships will appear here."
          />
        )}
        {detailLoading && (
          <PageLoader
            compact
            title="Loading cafe detail"
            message="Preparing owner, subscription, and feature access details."
          />
        )}
        {selectedCafe && (
          <>
            <div className="item-head">
              <div>
                <p><strong>{selectedCafe.name}</strong></p>
                <p>{selectedCafe.businessType || "Cafe"} | {selectedCafe.status}</p>
                <p>{selectedCafe.email || "-"} | {selectedCafe.phone || "-"}</p>
                <p>{selectedCafe.address || "-"}</p>
                <p>{selectedCafe.city || "-"}, {selectedCafe.country || "-"} | {selectedCafe.timezone || "-"}</p>
                <p>Currency {selectedCafe.currency || "PKR"} | Tax {String(selectedCafe.taxRate || 0)}%</p>
                <p>Trial: {selectedCafe.trialStartsAt ? new Date(selectedCafe.trialStartsAt).toLocaleDateString() : "-"} to {selectedCafe.trialEndsAt ? new Date(selectedCafe.trialEndsAt).toLocaleDateString() : "-"}</p>
                <p>Internal note: {selectedCafe.internalNote || "-"}</p>
              </div>
              <div className="inline-actions">
                <button type="button" className="secondary-button" onClick={() => impersonate(selectedCafe.id)}>Impersonate Placeholder</button>
              </div>
            </div>
            <div className="badge-row">
              <span className="badge">Branches {selectedCafe.branches.length}</span>
              <span className="badge">Services {selectedCafe.services.length}</span>
              <span className="badge">Customers {selectedCafe.customers.length}</span>
              <span className="badge">Users {selectedCafe.users.length}</span>
            </div>
            <h4>Users</h4>
            {selectedCafe.users.length ? selectedCafe.users.map((item) => (
              <div key={item.id} style={{ padding: "8px 0", borderTop: "1px solid #e2e8f0" }}>
                {item.user.name} - {item.cafeRole} - Login {item.user.isActive ? "Active" : "Inactive"}
              </div>
            )) : <EmptyState title="No linked cafe users" message="Owner and staff accounts will appear here once assigned." />}
            <h4>Subscriptions</h4>
            {selectedCafe.subscriptions.length ? selectedCafe.subscriptions.map((subscription) => (
              <div key={subscription.id} style={{ padding: "8px 0", borderTop: "1px solid #e2e8f0" }}>
                {subscription.plan?.name} - {subscription.status} - Payment {subscription.paymentStatus || "PENDING"}
                <div className="item-meta">Discount {String(subscription.manualDiscount || 0)} | Ends {new Date(subscription.endsAt).toLocaleDateString()}</div>
              </div>
            )) : <EmptyState title="No subscriptions yet" message="Active or trial subscription records will surface here for this cafe." />}
            <h4>Feature Flags</h4>
            {featureFlagKeys.map((key) => {
              const value = selectedCafe.featureFlags?.[key];
              return (
                <div key={key} style={{ padding: "8px 0", borderTop: "1px solid #e2e8f0" }}>
                  <strong>{key}</strong> - {String(value)}
                  <div style={{ marginTop: 6 }}>
                    <button type="button" onClick={() => toggleFeature(selectedCafe.id, key, selectedCafe.featureFlags)}>
                      {value === false ? "Enable" : "Disable"}
                    </button>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
