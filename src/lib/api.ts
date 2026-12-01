export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api').replace(
  /\/$/,
  '',
);

let unauthorizedHandler: ((token: string) => void) | null = null;

export function setUnauthorizedHandler(handler: ((token: string) => void) | null) {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  readonly status: number;
  readonly messages: string[];

  constructor(status: number, messages: string[]) {
    super(messages.join('\n'));
    this.status = status;
    this.messages = messages;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
};

export async function apiRequest<T>(
  path: string,
  { method = 'GET', body, token }: RequestOptions = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, [
      `No pudimos conectar con el servidor (${API_URL}). Revisa que la API esté encendida.`,
    ]);
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : undefined;

  if (!response.ok) {
    if (response.status === 401 && token) unauthorizedHandler?.(token);
    const raw = data?.message ?? response.statusText;
    throw new ApiError(response.status, Array.isArray(raw) ? raw : [String(raw)]);
  }

  return data as T;
}

export type UserProfile = {
  id: string;
  email: string;
  fullName: string;
  info: string | null;
  photoUrl?: string | null;
  avatar?: string | null;
  role: ('USER' | 'ADMIN' | 'MODERATOR')[];
  verificationStatus: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';
  isActive: boolean;
  ratingAverage?: number;
  reviewsCount: number;
  createdAt: string;
  updatedAt?: string;
  verificationRequestedAt?: string | null;
  verificationRejectionReason?: string | null;
};

export type RegisterBody = { fullName: string; email: string; password: string };
export type RegisterResponse = UserProfile & { token: string };
export type LoginResponse = { id: string; email: string; token: string };

export type GeoPoint = { lat: number; lng: number };

export type ProductCondition = 'NUEVO' | 'COMO_NUEVO' | 'USADO';

export type CreateProductBody = {
  photoUrl: string;
  title: string;
  description: string;
  category: string;
  condition: ProductCondition;
  location: GeoPoint;
  neighborhoodId: string;
  price?: number;
  acceptsBarter?: boolean;
};

export type UpdateProductBody = Partial<CreateProductBody>;

export type Product = {
  photoUrl?: string | null;
  id: string;
  sellerId?: string;
  title: string;
  description: string;
  price: number;
  acceptsBarter: boolean;
  category: string;
  condition: string;
  status?: 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'REMOVED';
  neighborhoodId: string;
  location?: GeoPoint;
  favoritesCount?: number;
  viewsCount?: number;
  createdAt?: string;
  distanceKm?: number;
};

export type ProductDetail = Product & {
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'REMOVED';
  estimatedWeightKg: number | null;
  favoritesCount: number;
  viewsCount: number;
  createdAt: string;
  seller: { id: string; fullName: string; ratingAverage: number; reviewsCount: number };
};

export type ProductSort = 'recent' | 'price_asc' | 'price_desc' | 'popular' | 'distance';

export type FeedFilters = {
  neighborhoodId?: string;
  q?: string;
  sellerId?: string;
  category?: string;
  condition?: ProductCondition;
  lat?: number;
  lng?: number;
  radius?: number;
  sort?: ProductSort;
  page?: number;
  limit?: number;
};

export const authApi = {
  register: (body: RegisterBody) =>
    apiRequest<RegisterResponse>('/user/register', { method: 'POST', body }),
  login: (email: string, password: string) =>
    apiRequest<LoginResponse>('/user/login', { method: 'POST', body: { email, password } }),
  me: (token: string) => apiRequest<UserProfile>('/user/me', { token }),
  updateMe: (token: string, body: { photoUrl?: string | null; avatar?: string | null; info?: string; fullName?: string }) =>
    apiRequest<UserProfile>('/user/me', { method: 'PATCH', token, body }),
  logout: (token: string) =>
    apiRequest<{ message: string }>('/user/logout', { method: 'POST', token }),
  requestVerification: (token: string) =>
    apiRequest<{ verificationStatus: 'PENDING' }>('/user/me/verification', {
      method: 'POST',
      token,
    }),
  changePassword: (token: string, currentPassword: string, newPassword: string) =>
    apiRequest<{ message: string }>('/user/me/password', {
      method: 'PATCH',
      token,
      body: { currentPassword, newPassword },
    }),
  changeEmail: (token: string, currentPassword: string, newEmail: string) =>
    apiRequest<UserProfile>('/user/me/email', {
      method: 'PATCH',
      token,
      body: { currentPassword, newEmail },
    }),
};

export type UserRole = UserProfile['role'][number];

export type AdminUserFilters = {
  search?: string;
  role?: UserRole;
  isActive?: boolean;
  limit?: number;
  skip?: number;
};

export type PaginatedUsers = { data: UserProfile[]; total: number; limit: number; skip: number };

export const adminApi = {
  users: (token: string, { limit = 20, ...filters }: AdminUserFilters = {}) => {
    const query = new URLSearchParams({ limit: String(limit) });
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== '') query.set(key, String(value));
    }
    return apiRequest<PaginatedUsers>(`/admin/users?${query}`, { token });
  },
  changeRoles: (token: string, id: string, roles: UserRole[]) =>
    apiRequest<UserProfile>(`/admin/users/${encodeURIComponent(id)}/role`, {
      method: 'PATCH',
      token,
      body: { roles },
    }),
  setActive: (token: string, id: string, isActive: boolean) =>
    apiRequest<UserProfile>(`/admin/users/${encodeURIComponent(id)}/active`, {
      method: 'PATCH',
      token,
      body: { isActive },
    }),
};

export const moderationApi = {
  pending: (token: string, { limit = 20, skip = 0 }: { limit?: number; skip?: number } = {}) =>
    apiRequest<PaginatedUsers>(`/moderation/verifications?limit=${limit}&skip=${skip}`, { token }),
  resolve: (token: string, userId: string, approved: boolean, reason?: string) =>
    apiRequest<UserProfile>(`/moderation/verifications/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      token,
      body: reason ? { approved, reason } : { approved },
    }),
};

export type PublicReview = {
  rating: number;
  comment: string | null;
  reviewerName: string;
  createdAt: string;
};

export type PublicProfile = {
  id: string;
  fullName: string;
  info: string | null;
  photoUrl: string | null;
  avatar?: string | null;
  verificationStatus: UserProfile['verificationStatus'];
  ratingAverage: number;
  reviewsCount: number;
  availableProductsCount: number;
  recentReviews: PublicReview[];
  memberSince: string;
};

export const userApi = {
  publicProfile: (token: string, id: string) =>
    apiRequest<PublicProfile>(`/user/${encodeURIComponent(id)}`, { token }),
};

export type Review = {
  id: string;
  transactionId: string;
  reviewer: { id: string; fullName: string };
  targetUser: { id: string; fullName: string };
  rating: number;
  comment: string | null;
  createdAt: string;
};

export const reviewApi = {
  forTransaction: (token: string, transactionId: string) =>
    apiRequest<Review[]>(`/review?transactionId=${encodeURIComponent(transactionId)}`, { token }),
  create: (token: string, transactionId: string, rating: number, comment: string | null) =>
    apiRequest<Review>('/review', {
      method: 'POST',
      token,
      body: { transactionId, rating, ...(comment ? { comment } : {}) },
    }),
  update: (token: string, id: string, rating: number, comment: string | null) =>
    apiRequest<Review>(`/review/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      token,
      body: { rating, comment },
    }),
  remove: (token: string, id: string) =>
    apiRequest<void>(`/review/${encodeURIComponent(id)}`, { method: 'DELETE', token }),
};

export const productApi = {
  feed: ({ limit = 12, ...filters }: FeedFilters = {}) => {
    const query = new URLSearchParams({ limit: String(limit) });
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined) query.set(key, String(value));
    }
    return apiRequest<{ items: Product[]; total: number }>(`/products?${query}`);
  },
  get: (id: string) => apiRequest<ProductDetail>(`/products/${encodeURIComponent(id)}`),
  create: (token: string, body: CreateProductBody) =>
    apiRequest<Product>('/products', { method: 'POST', token, body }),
  update: (token: string, id: string, body: UpdateProductBody) =>
    apiRequest<Product>(`/products/${encodeURIComponent(id)}`, { method: 'PUT', token, body }),
  mine: (token: string) => apiRequest<Product[]>('/products/mine', { token }),
  remove: (token: string, id: string) =>
    apiRequest<void>(`/products/${encodeURIComponent(id)}`, { method: 'DELETE', token }),
  favorites: (token: string) => apiRequest<Product[]>('/products/favorites', { token }),
  addFavorite: (token: string, id: string) =>
    apiRequest<{ isFavorite: boolean }>(`/products/${encodeURIComponent(id)}/favorite`, {
      method: 'PUT',
      token,
    }),
  removeFavorite: (token: string, id: string) =>
    apiRequest<{ isFavorite: boolean }>(`/products/${encodeURIComponent(id)}/favorite`, {
      method: 'DELETE',
      token,
    }),
};

export type TransactionStatus = 'PENDING' | 'AGREED_POINT' | 'COMPLETED' | 'CANCELLED';

export type TransactionUser = { id: string; fullName: string; photoUrl?: string | null; avatar?: string | null };

export type TransactionMessage = { id: string; transactionId: string; senderId: string; body: string; createdAt: string };

export type Transaction = {
  id: string;
  productId: string;
  buyerId: string;
  sellerId: string;
  status: TransactionStatus;
  message: string | null;
  safePointId?: string | null;
  scheduledTime?: string | null;
  proposedById?: string | null;
  agreedAt?: string | null;
  rejectedById?: string | null;
  rejectedAt?: string | null;
  rejectedSafePointId?: string | null;
  rejectedScheduledTime?: string | null;
  sellerConfirmedAt?: string | null;
  buyerConfirmedAt?: string | null;
  product?: Product;
  buyer?: TransactionUser;
  seller?: TransactionUser;
  createdAt?: string;
  updatedAt?: string;
};

export const transactionApi = {
  create: (token: string, productId: string, message?: string) =>
    apiRequest<Transaction>('/transactions', {
      method: 'POST',
      token,
      body: { productId, ...(message ? { message } : {}) },
    }),
  messages: (token: string, id: string) =>
    apiRequest<TransactionMessage[]>(`/transactions/${encodeURIComponent(id)}/messages`, { token }),
  sendMessage: (token: string, id: string, body: string) =>
    apiRequest<TransactionMessage>(`/transactions/${encodeURIComponent(id)}/messages`, { method: 'POST', token, body: { body } }),
  list: (token: string) => apiRequest<Transaction[]>('/transactions', { token }),
  get: (token: string, id: string) =>
    apiRequest<Transaction>(`/transactions/${encodeURIComponent(id)}`, { token }),
  proposeMeeting: (token: string, id: string, safePointId: string, scheduledTime: string) =>
    apiRequest<Transaction>(`/transactions/${encodeURIComponent(id)}/meeting-proposal`, {
      method: 'POST',
      token,
      body: { safePointId, scheduledTime },
    }),
  acceptMeeting: (token: string, id: string, safePointId: string, scheduledTime: string) =>
    apiRequest<Transaction>(`/transactions/${encodeURIComponent(id)}/meeting-proposal/accept`, {
      method: 'POST',
      token,
      body: { safePointId, scheduledTime },
    }),
  rejectMeeting: (token: string, id: string) =>
    apiRequest<Transaction>(`/transactions/${encodeURIComponent(id)}/meeting-proposal/reject`, {
      method: 'POST',
      token,
    }),
  confirmExchange: (token: string, id: string) =>
    apiRequest<Transaction>(`/transactions/${encodeURIComponent(id)}/confirm-exchange`, {
      method: 'POST',
      token,
    }),
  updateStatus: (token: string, id: string, status: 'CANCELLED') =>
    apiRequest<Transaction>(`/transactions/${encodeURIComponent(id)}/status`, {
      method: 'PUT',
      token,
      body: { status },
    }),
};
