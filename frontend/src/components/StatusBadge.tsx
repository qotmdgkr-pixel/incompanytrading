import { ListingStatus, STATUS_LABELS } from '../types';

const colors: Record<ListingStatus, string> = {
  sale: 'bg-green-100 text-green-700',
  reserved: 'bg-yellow-100 text-yellow-700',
  completed: 'bg-gray-100 text-gray-500',
  hidden: 'bg-red-100 text-red-500',
};

export default function StatusBadge({ status }: { status: ListingStatus }) {
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${colors[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
