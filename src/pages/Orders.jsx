import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import OrderForm from "./OrderForm";
import { orderStatuses, statusColors } from "../data";

const currency = (n) =>
  n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

const formatDisplayDate = (value) => {
  if (!value) return "";
  const parts = String(value).slice(0, 10).split("-");
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : String(value);
};

const emptyForm = {
  customer: "",
  platform: "",
  details: "",
  amount: "",
  date: new Date().toISOString().slice(0, 10),
  status: "pending",
  phone: "",
  bidderName: "",
  screenshots: [],
};

const normalizeKey = (value) =>
  String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

const formatSheetDate = (value) => {
  if (typeof value === "number") {
    const date = XLSX.SSF.parse_date_code(value);
    if (date) return `${date.y}-${String(date.m).padStart(2, "0")}-${String(date.d).padStart(2, "0")}`;
  }
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const text = String(value || "").trim();
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(text)) {
    const [year, month, day] = text.split("-");
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  return text;
};

export default function Orders({
  orders,
  ordersLoading,
  ordersError,
  onCreateOrder,
  onImportOrders,
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateSort, setDateSort] = useState("desc");

  const openAdd = () => {
    setForm(emptyForm);
    setFormError("");
    setFormOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    try {
      await onCreateOrder({
        ...form,
        amount: Number(form.amount),
        items: form.details ? form.details.split(",").length : 1,
      });
      setFormOpen(false);
    } catch (error) {
      setFormError(error.message);
    }
  };

  const handleExcelImport = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

      const imported = rows
        .map((row) => {
          const values = Object.fromEntries(
            Object.entries(row).map(([key, value]) => [normalizeKey(key), value])
          );
          const status = normalizeKey(values.status);
          const statusValue = ["pending", "delivered", "cancelled"].includes(status)
            ? status
            : "pending";
          const details = values.product || values.productdetails || values.details || "";
          if (!values.customername && !values.customer && !details) return null;

          return {
            id: String(values.orderid || values.id || "").trim(),
            customer: String(values.customername || values.customer || "").trim(),
            phone: String(values.phonenumber || values.phone || "").trim(),
            platform: String(values.platform || "").trim(),
            details: String(details).trim(),
            amount: Number(String(values.amount || values.amountinr || 0).replace(/[,\u20b9]/g, "")) || 0,
            date: formatSheetDate(values.orderdate || values.date),
            status: statusValue,
            bidderName: String(
              values.ordersnames || values.bidernames || values.biddername || values.bidder || ""
            ).trim(),
            items: String(details).split(",").filter(Boolean).length || 1,
            screenshots: [],
          };
        })
        .filter(Boolean);

      if (imported.length === 0) {
        window.alert("No valid order rows found in the Excel sheet.");
        return;
      }

      const existingIds = new Set(orders.map((order) => order.id));
      let number = Math.max(
        1000,
        ...orders.map((order) => Number(String(order.id).replace(/\D/g, "")) || 0),
        ...imported.map((order) => Number(String(order.id).replace(/\D/g, "")) || 0)
      );
      const unique = imported.map((order) => {
        let id = order.id;
        if (!id || existingIds.has(id)) {
          id = `ORD-${++number}`;
        }
        existingIds.add(id);
        return { ...order, id };
      });
      const insertedCount = await onImportOrders(unique);
      window.alert(`${insertedCount} new order(s) imported. Existing records were kept.`);
    } catch (error) {
      window.alert(`Could not import Excel file: ${error.message}`);
    } finally {
      event.target.value = "";
    }
  };

  const exportExcel = () => {
    const rows = orders.map((order) => ({
      "Customer Name": order.customer,
      "Phone Number": order.phone || "",
      Platform: order.platform,
      Product: order.details,
      "Amount (₹)": order.amount,
      "Order Date": order.date,
      "Order ID": order.id,
      Status: order.status,
      "Orders Names": order.bidderName || "",
    }));
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Orders");
    XLSX.writeFile(workbook, `orders-${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const platforms = useMemo(
    () => [...new Set(orders.map((order) => order.platform).filter(Boolean))].sort(),
    [orders]
  );

  const visibleOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders
      .filter((order) => {
        const matchesSearch =
          !query ||
          [order.customer, order.phone, order.id].some((value) =>
            String(value || "").toLowerCase().includes(query)
          );
        return (
          matchesSearch &&
          (!platformFilter || order.platform === platformFilter) &&
          (!statusFilter || order.status === statusFilter)
        );
      })
      .sort((a, b) =>
        dateSort === "asc"
          ? String(a.date).localeCompare(String(b.date))
          : String(b.date).localeCompare(String(a.date))
      );
  }, [orders, search, platformFilter, statusFilter, dateSort]);

  const clearFilters = () => {
    setSearch("");
    setPlatformFilter("");
    setStatusFilter("");
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Order Management</h1>
          <p className="page-sub">Search, filter, and review all saved orders</p>
        </div>
        <div className="order-actions">
          <label className="btn-secondary excel-action">
            Import Excel
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleExcelImport}
              disabled={ordersLoading}
            />
          </label>
          <button className="btn-secondary" onClick={exportExcel}>
            Export Excel
          </button>
          <button className="btn-primary" onClick={openAdd} disabled={ordersLoading}>
            + Add New Order
          </button>
        </div>
      </div>

      {ordersError && (
        <p className="orders-error" role="alert">
          Could not load orders from MongoDB: {ordersError}
        </p>
      )}
      {ordersLoading && <p className="orders-message">Loading saved orders…</p>}

      <div className="orders-controls">
        <label className="orders-search">
          Search orders
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Customer name, phone, or order ID"
          />
        </label>
        <label>
          Platform
          <select value={platformFilter} onChange={(event) => setPlatformFilter(event.target.value)}>
            <option value="">All platforms</option>
            {platforms.map((platform) => (
              <option key={platform} value={platform}>{platform}</option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">All statuses</option>
            {orderStatuses.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </label>
        <button type="button" className="btn-secondary" onClick={clearFilters}>
          Clear filters
        </button>
        <span className="orders-count">
          Showing {visibleOrders.length} of {orders.length} orders
        </span>
      </div>

      <div className="table-card orders-table-card">
        <table className="orders-table">
          <thead>
            <tr>
              <th>Customer Name</th>
              <th>Phone Number</th>
              <th>Platform</th>
              <th>Product</th>
              <th>Amount (₹)</th>
              <th aria-sort={dateSort === "asc" ? "ascending" : "descending"}>
                <button
                  type="button"
                  className="order-sort"
                  onClick={() => setDateSort((direction) => direction === "asc" ? "desc" : "asc")}
                >
                  Order Date <span aria-hidden="true">{dateSort === "asc" ? "↑" : "↓"}</span>
                </button>
              </th>
              <th>Order ID</th>
              <th>Status</th>
              <th>Orders Names</th>
            </tr>
          </thead>
          <tbody>
            {visibleOrders.map((order) => (
              <tr key={order.id}>
                <td>{order.customer}</td>
                <td>{order.phone || "—"}</td>
                <td>{order.platform}</td>
                <td className="details-cell" title={order.details}>{order.details}</td>
                <td>{currency(Number(order.amount) || 0)}</td>
                <td>{formatDisplayDate(order.date)}</td>
                <td className="mono">{order.id}</td>
                <td>
                  <span
                    className="badge"
                    style={{
                      background: `${statusColors[order.status] || "#64748b"}18`,
                      color: statusColors[order.status] || "#64748b",
                    }}
                  >
                    {order.status.replace(/_/g, " ")}
                  </span>
                </td>
                <td>{order.bidderName || "—"}</td>
              </tr>
            ))}
            {visibleOrders.length === 0 && (
              <tr>
                <td colSpan={9} className="empty">
                  {orders.length
                    ? "No orders match your search or filters."
                    : "No saved orders yet. Click “Add New Order” to create one."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {formOpen && (
        <OrderForm
          form={form}
          setForm={setForm}
          editingId={null}
          error={formError}
          onSubmit={handleSubmit}
          onClose={() => setFormOpen(false)}
        />
      )}
    </div>
  );
}
