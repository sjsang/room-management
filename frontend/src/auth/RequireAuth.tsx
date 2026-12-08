import { Navigate, Outlet } from "react-router-dom";
import { useMe } from "./useAuth";

export default function RequireAuth() {
    const { data: user, isLoading } = useMe();
    if (isLoading)
        return <div className="p-6 text-gray-500">Đang tải...</div>;
    if (!user)
        return <Navigate to="/login" replace />;
    return <Outlet />;
}