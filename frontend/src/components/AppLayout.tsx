import { Link, NavLink, Outlet } from "react-router-dom";
import { useLogout, useMe } from "../auth/useAuth";
import {
    LayoutDashboard,
    DoorOpen,
    Zap,
    Receipt,
    LogOut,
    Settings,
    type LucideIcon
} from "lucide-react";

const tabs: { to: string; label: string; icon: LucideIcon; end: boolean }[] = [
    { to: "/", label: "Tổng quan", icon: LayoutDashboard, end: true },
    { to: "/rooms", label: "Phòng", icon: DoorOpen, end: false },
    { to: "/readings", label: "Chỉ số", icon: Zap, end: false },
    { to: "/invoices", label: "Hóa đơn", icon: Receipt, end: false },
]

export default function AppLayout() {
    const { data: user } = useMe();
    const logout = useLogout();

    return (
        <div className="min-h-dvh bg-ink-50 pb-20">
            <header className="flex justify-between items-center bg-white shadow-sm px-4 py-3">
                <span className="font-semibold">{user?.fullName ?? user?.phone}</span>
                <div className="flex items-center gap-4">
                    <Link
                        to="/settings"
                        aria-label="Cài đặt"
                        className="text-ink-500"
                    >
                        <Settings className="h-5 w-5" />
                    </Link>

                    <button
                        onClick={() => logout.mutate()}
                        className="text-sm text-ink-500 flex items-center gap-1"
                    >
                        <LogOut className="h-4 w-4" />
                        Đăng xuất
                    </button>
                </div>
            </header>

            <main className="p-4">
                <Outlet />
            </main>

            <nav className="fixed bottom-0 inset-x-0 flex border-t border-t-ink-100 bg-white">
                {tabs.map(({ to, label, icon: Icon, end }) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={end}
                        className={({ isActive }) =>
                            `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs 
                        ${isActive ? 'font-semibold text-brand-600' : 'text-ink-500'}`}
                    >
                        <Icon className="h-6 w-6" aria-hidden="true" />
                        {label}
                    </NavLink>
                ))}
            </nav>
        </div>
    )
}