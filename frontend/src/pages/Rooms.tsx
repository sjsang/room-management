import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { useRooms, type Room } from "../api/rooms";
import RoomSheet from "../components/RoomSheet";
import { formatVND } from "../lib/format";

type Filter = "all" | "vacant" | "occupied";

export default function Rooms() {
    const { data: rooms, isLoading, error } = useRooms();
    const [filter, setFilter] = useState<Filter>("all");
    const [sheet, setSheet] = useState<Room | "new" | null>(null);

    const counts = useMemo(() => {
        const list = rooms ?? [];
        return {
            all: list.length,
            vacant: list.filter((r) => r.status === "VACANT").length,
            occupied: list.filter((r) => r.status === "OCCUPIED").length
        };
    }, [rooms])

    const shown = useMemo(
        () =>
            (rooms ?? []).filter(
                (r) =>
                    filter === "all" ||
                    (filter === "vacant" ? r.status === "VACANT" : r.status === "OCCUPIED")
            ),
        [rooms, filter]
    );

    const filters: { key: Filter; label: string }[] = [
        { key: "all", label: `Tất cả (${counts.all})` },
        { key: "vacant", label: `Trống (${counts.vacant})` },
        { key: "occupied", label: `Đang thuê (${counts.occupied})` },
    ];

    return (
        <div>
            <h1 className="text-xl font-bold">Phòng</h1>

            <div className="mt-3 flex gap-2 overflow-x-auto py-1">
                {filters.map((f) => (
                    <button
                        key={f.key}
                        onClick={() => setFilter(f.key)}
                        className={`whitespace-nowrap rounded-full px-3 py-1.5 text-sm
                            ${filter === f.key ? 'bg-brand-600 text-white' : 'bg-white text-ink-600 shadow-sm'}
                        `}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {isLoading && <p className="mt-4 text-ink-500">Đang tải...</p>}
            {error && <p className="mt-4 text-danger-600">Không tải được danh sách phòng</p>}

            {rooms && rooms.length === 0 && (<p className="mt-6 text-center text-ink-500">Chưa có phòng nào.</p>)}
            {rooms && rooms.length > 0 && shown.length === 0 && (
                <p className="mt-6 text-center text-ink-500">Không có phòng nào trong mục này.</p>
            )}

            <ul className="mt-3 space-y-2">
                {shown.map((r) => (
                    <li key={r.id}>
                        <button
                            onClick={() => setSheet(r)}
                            className="flex w-full items-center justify-between rounded-xl p-4 text-left bg-white shadow-sm"
                        >
                            <div>
                                <div className="font-semibold">{r.name}</div>
                                <div className="text-sm text-ink-500">
                                    {r.status === "OCCUPIED" ? r.tenantName : "Chưa có người thuê"}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="font-medium">{formatVND(r.basePrice)}</div>
                                <span
                                    className={`mt-1 inline-block rounded-full px-2 py-0.5 text-xs
                                        ${r.status === "OCCUPIED" ? 'text-brand-100 text-brand-700' : 'bg-success-100 text-success-700'}
                                        `}
                                >
                                    {r.status === "OCCUPIED" ? "Đang thuê" : "Trống"}
                                </span>
                            </div>
                        </button>
                    </li>
                ))}
            </ul>

            <button
                onClick={() => setSheet("new")}
                aria-label="Thêm phòng"
                className="fixed bottom-20 right-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg"
            >
                <Plus className="h-7 w-7" />
            </button>

            {sheet && (
                <RoomSheet
                    key={sheet === "new" ? "new" : sheet.id}
                    room={sheet === "new" ? undefined : sheet}
                    onClose={() => setSheet(null)}
                />
            )}
        </div>
    );
}