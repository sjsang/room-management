import { NavLink, Outlet } from "react-router-dom";
import { useLogout, useMe } from "../auth/useAuth";

const tabs = [
    { to: "/", label: "Tổng quan", icon: "", end: true },
    { to: "/rooms", label: "Phòng", icon: "", end: false },
    { to: "/readings", label: "Chỉ số", icon: "", end: false },
    { to: "/invoices", label: "Hóa đơn", icon: "", end: false },
]

export default function AppLayout() {
    const { data: user } = useMe();
    const logout = useLogout();

    return (
        <div>
            <header>
                <span>{user?.fullName ?? user?.phone}</span>
                <button
                    onClick={() => logout.mutate()}
                >
                    Đăng xuất
                </button>
            </header>

            <main>
                <Outlet />
            </main>

            <nav>
                {tabs.map((t) => (
                    <NavLink
                        key={t.to}
                        to={t.to}
                        end={t.end}
                    >
                        <span>{t.icon}</span>
                        {t.label}
                    </NavLink>
                ))}
            </nav>
        </div>
    )
}