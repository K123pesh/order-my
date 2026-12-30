import { useEffect, useMemo, useRef, useState } from "react";
import { statusColors } from "../data";
import adminProfile from "../assets/admin-profile.png";

const currency = (n) =>
  n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

function buildNotifications(orders) {
  return orders
    .filter((o) => o.status === "pending" || o.status === "cancelled" || o.status === "delivered")
    .slice(0, 6)
    .map((o) => ({
      id: `${o.id}-${o.status}`,
      title:
        o.status === "pending"
          ? "Pending order needs action"
          : o.status === "cancelled"
            ? "Order was cancelled"
            : "Order delivered",
      message: `${o.id} · ${o.customer} · ${currency(o.amount)}`,
      time: o.date,
      color: statusColors[o.status] || "#60a5fa",
    }));
}

function NotifIcon({ color }) {
  return (
    <span className="notif-icon" style={{ background: `${color}18`, color }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
    </span>
  );
}

export default function Topbar({ user, orders = [], onMenuClick }) {
  const name = user?.name || "Admin User";
  const email = user?.email || "admin@company.com";
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState(() => new Set());
  const wrapRef = useRef(null);
  const notifications = useMemo(() => buildNotifications(orders), [orders]);
  const unreadCount = notifications.filter((n) => !readIds.has(n.id)).length;

  useEffect(() => {
    if (!open) return undefined;

    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const markRead = (id) => {
    setReadIds((prev) => new Set(prev).add(id));
  };

  const markAllRead = () => {
    setReadIds(new Set(notifications.map((n) => n.id)));
  };

  return (
    <div className="topbar-global no-print">
      <button
        type="button"
        className="icon-btn menu-btn"
        aria-label="Open menu"
        onClick={onMenuClick}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>
      <div className="search-box">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="search-icon">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input type="text" placeholder="Search orders, customers, products..." />
      </div>
      <div className="topbar-right">
        <div className="notif-wrap" ref={wrapRef}>
          <button
            type="button"
            className="icon-btn"
            title="Notifications"
            aria-label="Notifications"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {unreadCount > 0 && (
              <span className="notif-count">{unreadCount > 9 ? "9+" : unreadCount}</span>
            )}
          </button>

          {open && (
            <div className="notif-panel" role="menu" aria-label="Notifications">
              <div className="notif-panel-header">
                <strong>Notifications</strong>
                <button
                  type="button"
                  className="notif-mark-read"
                  onClick={markAllRead}
                  disabled={unreadCount === 0}
                >
                  Mark all read
                </button>
              </div>
              <div className="notif-list">
                {notifications.length === 0 ? (
                  <div className="notif-empty">No notifications</div>
                ) : (
                  notifications.map((n) => {
                    const unread = !readIds.has(n.id);
                    return (
                      <button
                        type="button"
                        key={n.id}
                        className={`notif-item ${unread ? "unread" : ""}`}
                        onClick={() => markRead(n.id)}
                      >
                        <NotifIcon color={n.color} />
                        <span className="notif-content">
                          <strong>{n.title}</strong>
                          <span>{n.message}</span>
                          <small>{n.time}</small>
                        </span>
                        {unread && <span className="notif-unread-dot" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
        <div className="user-chip">
          <img className="user-avatar" src={adminProfile} alt={name} />
          <span className="user-info">
            <strong>{name}</strong>
            <small>{email}</small>
          </span>
        </div>
      </div>
    </div>
  );
}
