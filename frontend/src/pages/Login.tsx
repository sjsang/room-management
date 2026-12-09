import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { useLogin, useMe } from "../auth/useAuth";

export default function Login() {
    const { data: user, isLoading } = useMe();
    const login = useLogin();
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");

    if (isLoading) return null;
    if (user) return <Navigate to="/" replace />

    function onSubmit(e: FormEvent) {
        e.preventDefault();
        login.mutate({ phone, password });
    }

    return (
        <div className="min-h-dvh flex items-center justify-center bg-gray-50">
            <form
                onSubmit={onSubmit}
                className="space-y-4"
            >
                <h1 className="text-center text-2xl font-bold">Quản lý nhà trọ</h1>

                <label className="block">
                    <span className="text-sm text-gray-600">Số điện thoại</span>
                    <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="username"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0912 345 678"
                        className="w-full mt-1 border border-gray-300 rounded-lg p-3"
                        required
                    />
                </label>

                <label className="block">
                    <span className="text-sm text-gray-600">Mật khẩu</span>
                    <input
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full mt-1 border border-gray-300 rounded-lg p-3"
                        required
                    />
                </label>

                {login.error && <p className="text-sm text-red-600">{login.error.message}</p>}

                <button
                    type="submit"
                    disabled={login.isPending}
                    className="w-full rounded-lg bg-blue-600 p-3 text-white disabled:opacity-60"
                >
                    {login.isPending ? "Đang đăng nhập..." : "Đăng nhập"}
                </button>
            </form>
        </div>
    )
}