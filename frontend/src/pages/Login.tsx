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
        <div>
            <form onSubmit={onSubmit}>
                <h1>Quản lý nhà trọ</h1>

                <label>
                    <span>Số điện thoại</span>
                    <input
                        type="tel"
                        inputMode="tel"
                        autoComplete="username"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0912 345 678"
                        required
                    />
                </label>

                <label>
                    <span>Mật khẩu</span>
                    <input
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                </label>

                {login.error && <p>{login.error.message}</p>}

                <button
                    type="submit"
                    disabled={login.isPending}
                >
                    {login.isPending ? "Đang đăng nhập..." : "Đăng nhập"}
                </button>
            </form>
        </div>
    )
}