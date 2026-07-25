type Props = {
  title: string;
  description: string;
  buttonText: string;
};

export default function EmptyStateWidget({
  title,
  description,
  buttonText,
}: Props) {
  return (
    <div className="bg-white border rounded-lg p-6 h-full flex flex-col items-center justify-center text-center">
      <div className="text-4xl mb-3">📊</div>

      <h3 className="font-semibold text-[#0f2f4a]">
        {title}
      </h3>

      <p className="text-sm text-gray-500 mt-2 max-w-[260px]">
        {description}
      </p>

      <button className="mt-4 bg-[#007a5a] text-white rounded-md px-4 py-2 text-xs">
        {buttonText}
      </button>
    </div>
  );
}