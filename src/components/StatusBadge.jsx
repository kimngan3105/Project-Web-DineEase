import { STATUS_LABEL, STATUS_STYLE } from "../utils/orderStatus.js";

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[status] || "bg-stone-200 text-stone-700"}`}
    >
      {STATUS_LABEL[status] || status}
    </span>
  );
}
