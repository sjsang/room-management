import { useEffect, useState, type FormEvent } from "react";
import { Trash2, X } from "lucide-react";
import { useDeleteRoom, useSaveRoom, type Room } from "../api/rooms";
import MoneyInput from "./MoneyInput";

export default function RoomSheet({ room, onClose }: { room?: Room; onClose: () => void }) {
    const [name, setName] = useState(room?.name ?? "");
    const [price, setPrice] = useState<number | null>(room?.basePrice ?? null);
    const [note, setNote] = useState(room?.note ?? "");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const save = useSaveRoom(room?.id);
    const del = useDeleteRoom();

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    function onSubmit(e: FormEvent) {
        e.preventDefault();
        if (!name.trim() || price === null) return;
        save.mutate({
            name: name.trim(),
            basePrice: price,
            note: note.trim()
        }, { onSuccess: onClose });
    }

    function onDelete() {
        if (!room) return;
        if (!confirmDelete) {
            setConfirmDelete(true);
            return;
        }
        del.mutate(room.id, { onSuccess: onClose });
    }

    const error = save.error ?? del.error;

    return (
        <div>
            <form
                onSubmit={onSubmit}
                onClick={(e) => e.stopPropagation()}
            >
                <div>
                    <h2>{room ? "Sửa phòng" : "Thêm phòng"}</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Đóng"
                    >
                        <X className="h-6 w-6" />
                    </button>
                </div>

                <label className="block">
                    <span>Tên phòng</span>
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoFocus={!room}
                        maxLength={50}
                        placeholder="P101"
                        required
                    />
                </label>

                <label className="block">
                    <span>Giá niêm yết (đ/tháng)</span>
                    <div>
                        <MoneyInput
                            value={price}
                            onChange={setPrice}
                            placeholder="1.000.000"
                        />
                    </div>
                </label>

                <label className="block">
                    <span>Ghi chú (không bắt buộc)</span>
                    <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={500}
                        rows={2}
                    />
                </label>

                {error && <p>{error.message}</p>}

                <button
                    type="submit"
                    disabled={save.isPending || !name.trim() || price === null}
                >
                    {save.isPending ? "Đang lưu..." : "Lưu"}
                </button>

                {room &&
                    (room.status === "OCCUPIED" ? (
                        <p>Phòng đang có người thuê, không thể xóa.</p>
                    ) : (
                        <button
                            type="button"
                            onClick={onDelete}
                            disabled={del.isPending}
                        >
                            <Trash2 className="h-4 w-4" />
                            {confirmDelete ? "Bấm lần nữa để xác nhận xóa phòng" : "Xóa phòng"}
                        </button>
                    ))
                }
            </form>
        </div>
    );
}