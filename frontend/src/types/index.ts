export interface Division { id: string; name: string; }
export interface Team { id: string; name: string; divisionId: string; division?: Division; }

export interface User {
  id: string;
  email: string;
  name: string;
  nickname?: string;
  profileImageUrl?: string;
  divisionId?: string;
  teamId?: string;
  divisionName?: string;
  teamName?: string;
  roleName?: string;
  division?: Division;
  team?: Team;
  isAdmin?: boolean;
  createdAt: string;
}

export type ListingStatus = 'sale' | 'reserved' | 'completed' | 'hidden';
export type ListingType = 'sale' | 'share';
export type ListingCategory =
  | 'electronics' | 'fashion' | 'books' | 'furniture'
  | 'food' | 'sports' | 'living' | 'etc';

export interface ListingImage {
  id: string;
  url: string;
  order: number;
  isRepresentative: boolean;
}

export interface Listing {
  id: string;
  userId: string;
  user: User;
  title: string;
  description?: string;
  price: number;
  negotiatePrice: boolean;
  type: ListingType;
  category: ListingCategory;
  status: ListingStatus;
  location?: string;
  viewCount: number;
  images: ListingImage[];
  favoriteCount?: number;
  isFavorited?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MessageType = 'text' | 'image' | 'system';

export interface Message {
  id: string;
  roomId: string;
  senderId?: string;
  sender?: User;
  type: MessageType;
  content: string;
  readAt?: string;
  createdAt: string;
}

export interface ChatRoom {
  id: string;
  listingId: string;
  listing: Listing;
  sellerId: string;
  seller: User;
  buyerId: string;
  buyer: User;
  lastMessage?: Message;
  unreadCount?: number;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  targetUrl?: string;
  readAt?: string;
  createdAt: string;
}

export interface Review {
  id: string;
  listingId: string;
  listing?: Listing;
  reviewerId: string;
  reviewer?: User;
  revieweeId: string;
  reviewee?: User;
  rating: number;
  tags: string[];
  comment?: string;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  targetType: 'listing' | 'message' | 'user';
  targetId: string;
  reason: string;
  detail?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface Notice {
  id: string;
  adminId: string;
  title: string;
  content: string;
  isBanner: boolean;
  publishedFrom?: string;
  publishedUntil?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationSetting {
  newMessage: boolean;
  favoriteStatusChange: boolean;
  newChatOnMyListing: boolean;
  reviewRequest: boolean;
  notice: boolean;
}

export type OfferStatus = 'pending' | 'accepted' | 'rejected';

export interface PriceOffer {
  id: string;
  listingId: string;
  listing?: Listing;
  buyerId: string;
  buyer?: User;
  price: number;
  status: OfferStatus;
  message?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavedLocation {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
}

export const CATEGORY_LABELS: Record<ListingCategory, string> = {
  electronics: '전자기기',
  fashion: '의류·잡화',
  books: '도서·문구',
  furniture: '가구·인테리어',
  food: '식품·음료',
  sports: '스포츠·취미',
  living: '생활용품',
  etc: '기타',
};

export const STATUS_LABELS: Record<ListingStatus, string> = {
  sale: '판매중',
  reserved: '예약중',
  completed: '거래완료',
  hidden: '숨김',
};

export const REVIEW_TAGS = [
  '응답이 빨라요', '시간 약속을 잘 지켜요', '친절해요', '거래가 편했어요',
  '물건 상태가 설명과 같아요', '가격이 합리적이에요', '다음에도 거래하고 싶어요',
];

export const REPORT_REASONS = {
  listing: ['허위매물', '금지물품', '도배·스팸', '욕설·혐오', '기타'],
  message: ['욕설·혐오', '사기 의심', '스팸', '기타'],
  user: ['사기', '비매너', '기타'],
};
