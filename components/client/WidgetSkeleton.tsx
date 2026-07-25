export default function WidgetSkeleton() {
  return (
    <div className="bg-white border border-[#007a5a] rounded-lg p-4 animate-pulse">
      <div className="h-4 bg-gray-200 rounded w-1/3 mb-4" />
      <div className="h-24 bg-gray-100 rounded mb-3" />
      <div className="h-3 bg-gray-200 rounded w-2/3" />
    </div>
  );
}