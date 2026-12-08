import { Navigate, Route, Routes } from "react-router-dom";
import RequireAuth from "./auth/RequireAuth";
import AppLayout from "./components/AppLayout";
import Login from "./pages/Login";
import Placeholder from "./pages/Placeholder";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<Placeholder title="Tổng quan" />} />
          <Route path="rooms" element={<Placeholder title="Phòng" />} />
          <Route path="readings" element={<Placeholder title="Chỉ số điện nước" />} />
          <Route path="invoices" element={<Placeholder title="Hóa đơn" />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>

    </Routes>
  )
}