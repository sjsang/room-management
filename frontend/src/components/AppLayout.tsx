import { NavLink, Outlet } from "react-router-dom";
import { useLogout, useMe } from "../auth/useAuth";

import {
    LayoutDashboard,
    DoorOpen,
    Zap,
    Receipt,
    LogOut
} from "lucide-react";

const tabs = [
    { to: "/", label: "Tổng quan", icon: LayoutDashboard, end: true },
    { to: "/rooms", label: "Phòng", icon: DoorOpen, end: false },
    { to: "/readings", label: "Chỉ số", icon: Zap, end: false },
    { to: "/invoices", label: "Hóa đơn", icon: Receipt, end: false },
]

export default function AppLayout() {
    const { data: user } = useMe();
    const logout = useLogout();

    return (
        <div className="min-h-dvh bg-gray-50 pb-20">
            <header className="flex justify-between items-center bg-white shadow-sm px-4 py-3">
                <span className="font-semibold">{user?.fullName ?? user?.phone}</span>
                <button
                    onClick={() => logout.mutate()}
                    className="text-sm text-gray-500 flex items-center gap-1"
                >
                    <LogOut className="h-4 w-4" />
                    Đăng xuất
                </button>
            </header>

            <main className="p-4">
                <Outlet />
            </main>

            <nav className="fixed bottom-0 inset-x-0 flex border-t bg-white">
                {tabs.map((t) => (
                    <NavLink
                        key={t.to}
                        to={t.to}
                        end={t.end}
                        className={({ isActive }) =>
                            `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs 
                        ${isActive ? 'font-semibold text-blue-600' : 'text-gray-500'}`}
                    >
                        <t.icon />
                        {t.label}
                    </NavLink>
                ))}
            </nav>
        </div>
    )
}