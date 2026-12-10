import { useEffect, useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { useProperty, useSaveProperty } from "../api/property";
import { BANKS } from "../lib/banks";

const empty = { name: "", address: "", bankBin: "", bankAccount: "", bankAccountName: "" };

export default function Settings() {
    const { data, isLoading, error } = useProperty();
    const save = useSaveProperty();
    const [form, setForm] = useState(empty);
    const [localError, setLocalError] = useState("");

    useEffect(() => {
        if (data) {
            setForm({
                name: data.name,
                address: data.address ?? "",
                bankBin: data.bankBin ?? "",
                bankAccount: data.bankAccount ?? "",
                bankAccountName: data.bankAccountName ?? "",
            });
        }
    }, [data]);

    function set(key: keyof typeof empty, value: string) {
        setForm((f) => ({ ...f, [key]: value }));
        setLocalError("");
        save.reset;
    }

    function onSubmit(e: FormEvent) {
        e.preventDefault();
        if (!form.name.trim()) {
            setLocalError("Nhập tên nhà trọ");
            return;
        }
        if (!!form.bankBin !== !!form.bankAccount.trim()) {
            setLocalError("Cần chọn ngân hàng và nhập số tài khoản (hoặc để trống cả hai)");
            return;
        }
        save.mutate({
            name: form.name.trim(),
            address: form.address.trim(),
            bankBin: form.bankBin,
            bankAccount: form.bankAccount.trim(),
            bankAccountName: form.bankAccountName.trim(),
        });
    }

    if (isLoading) return <p>Đang tải...</p>;
    if (error) return <p>Không tải được thông tin nhà trọ</p>;

    const input = "mt-1 w-full rounded-lg border border-ink-300 p-3 text-base";

    return (
        <form
            onSubmit={onSubmit}
            className="space-y-4"
        >
            <h1 className="text-xl font-bold">Cài đặt nhà trọ</h1>

            <label className="block">
                <span className="text-sm text-ink-600">Tên nhà trọ</span>
                <input
                    value={form.name}
                    onChange={(e) => set("name", e.target.value)}
                    maxLength={100}
                    className={input}
                    required
                />
            </label>

            <label className="block">
                <span className="text-sm text-ink-600">Địa chỉ</span>
                <input
                    value={form.address}
                    onChange={(e) => set("address", e.target.value)}
                    maxLength={200}
                    className={input}
                />
            </label>

            <fieldset className="rounded-xl bg-white p-4 shadow-sm">
                <legend className="px-1 text-sm font-semibold">Tài khoản nhận tiền</legend>

                <div className="space-y-4">
                    <label className="block">
                        <span className="text-sm text-ink-600">Ngân hàng</span>
                        <select
                            value={form.bankBin}
                            onChange={(e) => set("bankBin", e.target.value)}
                            className={input}
                        >
                            <option value="">- Chưa chọn -</option>
                            {BANKS.map((b) => (
                                <option key={b.bin} value={b.bin}>{b.name}</option>
                            ))}
                        </select>
                    </label>

                    <label className="block">
                        <span className="text-sm text-ink-600">Số tài khoản</span>
                        <input
                            inputMode="numeric"
                            value={form.bankAccount}
                            onChange={(e) => set("bankAccount", e.target.value.replace(/\D/g, ""))}
                            maxLength={19}
                            className={input}
                        />
                    </label>

                    <label className="block">
                        <span className="text-sm text-ink-600">Tên chủ tài khoản</span>
                        <input
                            value={form.bankAccountName}
                            onChange={(e) => set("bankAccountName", e.target.value)}
                            maxLength={100}
                            placeholder="NGUYEN VAN A"
                            className={input}
                        />
                    </label>
                </div>
            </fieldset>

            {(localError || save.error) && (
                <p className="text-sm text-danger-600">{localError || save.error?.message}</p>
            )}
            {save.isSuccess && (
                <p className="flex items-center gap-1 text-sm text-success-700">
                    <Check className="h-4 w-4" /> Đã lưu
                </p>
            )}

            <button
                type="submit"
                disabled={save.isPending}
                className="w-full rounded-lg bg-brand-600 text-white p-3 font-semibold disabled:opacity-50"
            >
                {save.isError ? "Đang lưu..." : "Lưu"}
            </button>
        </form>
    );
}