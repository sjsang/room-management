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
            <h1>Phòng</h1>

            <div>
                {filters.map((f) => (
                    <button
                        key={f.key}
                        onClick={() => setFilter(f.key)}
                    >
                        {f.label}
                    </button>
                ))}
            </div>

            {isLoading && <p>Đang tải...</p>}
            {error && <p>Không tải được danh sách phòng</p>}

            {rooms && rooms.length === 0 && (<p>Chưa có phòng nào.</p>)}
            {rooms && rooms.length > 0 && shown.length === 0 && (<p>Không có phòng nào trong mục này.</p>)}

            <ul>
                {shown.map((r) => (
                    <li key={r.id}>
                        <button
                            onClick={() => setSheet(r)}
                        >
                            <div>
                                <div>{r.name}</div>
                                <div>{r.status === "OCCUPIED" ? r.tenantName : "Chưa có người thuê"}</div>
                            </div>
                            <div>
                                <div>{formatVND(r.basePrice)}</div>
                                <span>{r.status === "OCCUPIED" ? "Đang thuê" : "Trống"}</span>
                            </div>
                        </button>
                    </li>
                ))}
            </ul>

            <button
                onClick={() => setSheet("new")}
                aria-label="Thêm phòng"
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