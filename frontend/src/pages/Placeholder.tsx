export default function Placeholder({ title }: { title: string }) {
    return (
        <div>
            <h1 className="text-xl font-bold">{title}</h1>
            <p className="mt-2 text-gray-500">Đang triển khai</p>
        </div>
    );
}