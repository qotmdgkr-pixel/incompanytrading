import { CATEGORY_LABELS, ListingCategory } from '../types';

const CATEGORIES: (ListingCategory | 'all')[] = [
  'all', 'electronics', 'fashion', 'books', 'furniture', 'food', 'sports', 'living', 'etc',
];

const LABELS: Record<string, string> = { all: '전체', ...CATEGORY_LABELS };

const EMOJIS: Record<string, string> = {
  all: '🏷',
  electronics: '📱',
  fashion: '👗',
  books: '📚',
  furniture: '🪑',
  food: '🍱',
  sports: '⚽',
  living: '🏠',
  etc: '📦',
};

interface Props {
  selected: string;
  onChange: (cat: string) => void;
}

export default function CategoryTabs({ selected, onChange }: Props) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
      {CATEGORIES.map((cat) => {
        const active = selected === cat;
        return (
          <button
            key={cat}
            onClick={() => onChange(cat)}
            className={`shrink-0 flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-semibold transition-all active:scale-95 ${
              active
                ? 'text-white'
                : 'bg-white text-gray-500 dark:bg-gray-800 dark:text-gray-400'
            }`}
            style={
              active
                ? { background: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)', boxShadow: '0 4px 12px rgba(239,68,68,0.30)' }
                : { boxShadow: '0 1px 6px rgba(0,0,0,0.08)' }
            }
          >
            <span>{EMOJIS[cat]}</span>
            {LABELS[cat]}
          </button>
        );
      })}
    </div>
  );
}
