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
        <div
            className="fixed inset-0 z-50 flex items-end bg-black/40"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
        >
            <form
                onSubmit={onSubmit}
                onClick={(e) => e.stopPropagation()}
                className="max-h-[90dvh] w-full space-y-4 overflow-y-auto rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
            >
                <div className="flex justify-between items-center">
                    <h2 className="text-lg font-bold">{room ? "Sửa phòng" : "Thêm phòng"}</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Đóng"
                        className="p-1 text-ink-500"
                    >
                        <X className="h-6 w-6" />
                    </button>
                </div>

                <label className="block">
                    <span className="text-sm text-ink-600">Tên phòng</span>
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoFocus={!room}
                        maxLength={50}
                        placeholder="P101"
                        className="mt-1 w-full rounded-lg border border-ink-300 p-3"
                        required
                    />
                </label>

                <label className="block">
                    <span className="text-sm text-ink-600">Giá niêm yết (đ/tháng)</span>
                    <div>
                        <MoneyInput
                            value={price}
                            onChange={setPrice}
                            placeholder="1.000.000"
                        />
                    </div>
                </label>

                <label className="block">
                    <span className="text-sm text-ink-600">Ghi chú (không bắt buộc)</span>
                    <textarea
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        maxLength={500}
                        rows={2}
                        className="mt-1 w-full rounded-lg border border-ink-300 p-3"
                    />
                </label>

                {error && <p className="text-sm text-danger-600">{error.message}</p>}

                <button
                    type="submit"
                    disabled={save.isPending || !name.trim() || price === null}
                    className="mt-1 w-full rounded-lg bg-brand-600 text-white p-3 font-semibold disabled:opacity-50"
                >
                    {save.isPending ? "Đang lưu..." : "Lưu"}
                </button>

                {room &&
                    (room.status === "OCCUPIED" ? (
                        <p className="text-center text-sm text-ink-400">Phòng đang có người thuê, không thể xóa.</p>
                    ) : (
                        <button
                            type="button"
                            onClick={onDelete}
                            disabled={del.isPending}
                            className="w-full flex justify-center items-center gap-1 p-2 text-sm text-danger-600"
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