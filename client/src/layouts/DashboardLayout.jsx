import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Button from '../components/ui/Button.jsx';
import { Bell, QrCode } from 'lucide-react';
import { studentApi } from '../services/api.js';

function navClass({ isActive }) {
  return `block min-h-[44px] rounded-full px-4 py-2.5 text-[15px] font-medium transition active:scale-[0.98] ${
    isActive
      ? 'nav-link-active'
      : 'nav-link-inactive'
  }`;
}

export default function DashboardLayout({ title, links }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationError, setNotificationError] = useState('');
  const showStudentScanButton = user?.role === 'student' && location.pathname !== '/student/scan';

  const loadNotifications = useCallback(async () => {
    if (user?.role !== 'student') return false;
    try {
      const { data } = await studentApi.notifications();
      setNotifications(Array.isArray(data?.notifications) ? data.notifications : []);
      setUnreadCount(Number.isFinite(data?.unreadCount) ? data.unreadCount : 0);
      setNotificationError('');
      return true;
    } catch (error) {
      setNotificationError(error.message);
      return false;
    }
  }, [user?.role]);

  useEffect(() => {
    if (user?.role !== 'student') return undefined;
    loadNotifications();
    const intervalId = setInterval(loadNotifications, 30000);
    return () => clearInterval(intervalId);
  }, [loadNotifications, user?.role]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleNotificationClick = async () => {
    if (notificationsOpen) {
      setNotificationsOpen(false);
      return;
    }
    setNotificationsOpen(true);
    const loaded = await loadNotifications();
    if (!loaded) return;
    try {
      await studentApi.markNotificationsRead();
      setNotifications((current) => current.map((notification) => ({ ...notification, isRead: true })));
      setUnreadCount(0);
      setNotificationError('');
    } catch (error) {
      setNotificationError(error.message);
    }
  };

  return (
    <div className="min-h-screen lg:flex">
      <aside
        id="dashboard-sidebar"
        className={`safe-area-top safe-area-bottom fixed inset-y-0 left-0 z-40 w-[min(280px,calc(100vw_-_2rem))] p-3 transition-transform lg:sticky lg:top-0 lg:h-screen lg:w-[280px] lg:shrink-0 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="glass-panel flex h-full flex-col overflow-y-auto p-4">
          <div className="px-2 pb-4 pt-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
              Government Polytechnic Ambad
            </p>
            <h1 className="mt-2 text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
            <p className="mt-4 text-sm font-medium text-slate-900">{user?.name}</p>
            <p className="mt-1 capitalize text-xs text-slate-500">{user?.role}</p>
          </div>
          <nav className="space-y-1.5 px-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={navClass}
                onClick={() => setOpen(false)}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-auto pt-4">
            <Button variant="secondary" className="w-full" onClick={handleLogout}>
              Log out
            </Button>
          </div>
        </div>
      </aside>

      {open && (
        <button
          type="button"
          aria-label="Close menu"
          className="ios-icon-btn fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="flex min-h-screen flex-1 flex-col">
        <header className="safe-area-top sticky top-0 z-20 flex items-center gap-3 bg-[#F8FAFC]/95 px-4 pb-3 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="dashboard-sidebar"
            className="ios-icon-btn glass-panel min-h-[44px] px-4 text-sm font-semibold text-slate-700 lg:hidden"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="h-6 w-6"
            >
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-900">{title}</p>
          {user?.role === 'student' ? (
            <div className="relative">
              <button
                type="button"
                onClick={handleNotificationClick}
                aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
                aria-expanded={notificationsOpen}
                aria-haspopup="true"
                className="relative flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
              >
                <Bell aria-hidden="true" className="h-5 w-5" />
                {unreadCount > 0 ? (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                ) : null}
              </button>
              {notificationsOpen ? (
                <section
                  aria-label="Notifications"
                  className="absolute right-0 top-14 z-50 max-h-[min(70vh,28rem)] w-[min(22rem,calc(100vw_-_2rem))] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-xl"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-semibold text-slate-900">Notifications</h2>
                    <button
                      type="button"
                      onClick={() => setNotificationsOpen(false)}
                      className="rounded-lg px-2 py-1 text-sm font-medium text-slate-500 hover:bg-slate-100"
                    >
                      Close
                    </button>
                  </div>
                  {notificationError ? (
                    <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{notificationError}</p>
                  ) : notifications.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-500">No notifications yet.</p>
                  ) : (
                    <ul className="mt-3 divide-y divide-slate-100">
                      {notifications.map((notification) => (
                        <li key={notification._id} className="py-3 first:pt-1">
                          <p className="text-sm font-semibold text-slate-900">{notification.title}</p>
                          {notification.subject?.name ? (
                            <p className="mt-0.5 text-xs font-medium text-indigo-700">{notification.subject.name}</p>
                          ) : null}
                          <p className="mt-1 text-sm leading-5 text-slate-600">{notification.message}</p>
                          <p className="mt-1 text-xs text-slate-400">{new Date(notification.createdAt).toLocaleString()}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ) : null}
            </div>
          ) : null}
        </header>
        <main className={`safe-area-bottom min-w-0 flex-1 px-4 pt-2 sm:px-6 lg:px-8 lg:pt-8 ${user?.role === 'student' ? 'pb-24' : 'pb-8'}`}>
          <div className="mx-auto max-w-6xl space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
      {showStudentScanButton ? (
        <Link
          to="/student/scan"
          aria-label="Scan attendance QR code"
          title="Scan QR"
          className="fixed bottom-5 left-1/2 z-40 flex h-14 w-14 -translate-x-1/2 items-center justify-center rounded-full bg-[#4F46E5] text-white shadow-lg shadow-indigo-900/25 transition hover:bg-[#4338CA] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300"
        >
          <span aria-hidden="true" className="absolute inset-0 rounded-full bg-indigo-400/40 animate-ping" />
          <QrCode aria-hidden="true" className="relative h-7 w-7" strokeWidth={2.2} />
        </Link>
      ) : null}
    </div>
  );
}
