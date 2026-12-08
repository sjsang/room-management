import { useQuery } from "@tanstack/react-query";

type Health = { ok: boolean; userCount: number; time: string };

export default function App() {
  const { data, isLoading, error } = useQuery<Health>({
    queryKey: ["health"],
    queryFn: async () => {
      const res = await fetch("/api/health");
      if (!res.ok) throw new Error("API lỗi");
      return res.json();
    },
  });

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">Quản lý nhà trọ</h1>
      {isLoading && <p>Đang kiểm tra kết nối...</p>}
      {error && <p className="text-red-600">Không gọi được API</p>}
      {data && (
        <p className="text-green-700">
          Kết nối OK · {data.userCount} chủ trọ · {data.time}
        </p>
      )}
    </div>
  );
}