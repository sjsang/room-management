type Props = {
    value: number | null;
    onChange: (v: number | null) => void;
    max?: number;
    id?: string;
    placeholder: string;
};

export default function MoneyInput({
    value,
    onChange,
    max = 100_000_000,
    id,
    placeholder
}: Props) {
    return (
        <input
            id={id}
            inputMode="numeric"
            placeholder={placeholder}
            value={value === null ? "" : value.toLocaleString("vi-VN")}
            onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "");
                onChange(digits === "" ? null : Math.min(Number(digits), max));
            }}
            className="w-full rounded-lg border border-gray-300 p-3"
        />
    );
}