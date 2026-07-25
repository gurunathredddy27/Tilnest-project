type Props = {
  onCancel: () => void;
  onSaveDraft?: () => void;
  onSave: () => void;
  saving?: boolean;
  draftLabel?: string;
  saveLabel?: string;
  disabled?: boolean;
};

export default function GatewayFooter({
  onCancel,
  onSaveDraft,
  onSave,
  saving = false,
  draftLabel = "Save as Draft",
  saveLabel = "Save Entry",
  disabled = false,
}: Props) {
  return (
    <div className="flex justify-between items-center pt-4 border-t border-gray-200 mt-6">
      <button
        onClick={onCancel}
        className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
      >
        Cancel
      </button>
      <div className="flex gap-3">
        {onSaveDraft && (
          <button
            onClick={onSaveDraft}
            disabled={saving || disabled}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50"
          >
            {draftLabel}
          </button>
        )}
        <button
          onClick={onSave}
          disabled={saving || disabled}
          className="rounded-lg bg-[#007a5a] px-6 py-2 text-sm font-medium text-white hover:bg-[#00694e] disabled:opacity-50"
        >
          {saving ? "Saving..." : saveLabel}
        </button>
      </div>
    </div>
  );
}
