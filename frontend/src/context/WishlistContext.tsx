import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const WISHLIST_STORAGE_KEY = "evently_wishlist_ids_v1";
const WAITLIST_STORAGE_KEY = "evently_waitlist_v1";

export interface WaitlistEntry {
  eventId: string;
  eventName: string;
  email: string;
  createdAt: string;
}

interface WishlistContextValue {
  wishlistIds: string[];
  wishlistSet: Set<string>;
  isWishlisted: (eventId: string) => boolean;
  toggleWishlist: (eventId: string) => void;
  waitlistEntries: WaitlistEntry[];
  isWaitlisted: (eventId: string) => boolean;
  joinWaitlist: (entry: {
    eventId: string;
    eventName: string;
    email: string;
  }) => void;
  leaveWaitlist: (eventId: string) => void;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(
  undefined
);

function readStoredList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readStoredList<string>(WISHLIST_STORAGE_KEY)
  );
  const [waitlistEntries, setWaitlistEntries] = useState<WaitlistEntry[]>(() =>
    readStoredList<WaitlistEntry>(WAITLIST_STORAGE_KEY)
  );

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota / restricted context errors.
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(WAITLIST_STORAGE_KEY, JSON.stringify(waitlistEntries));
    } catch {
      // Ignore storage quota / restricted context errors.
    }
  }, [waitlistEntries]);

  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);

  const isWishlisted = useCallback(
    (eventId: string) => wishlistSet.has(eventId),
    [wishlistSet]
  );

  const toggleWishlist = useCallback((eventId: string) => {
    setWishlistIds((prev) =>
      prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId]
    );
  }, []);

  const isWaitlisted = useCallback(
    (eventId: string) =>
      waitlistEntries.some((entry) => entry.eventId === eventId),
    [waitlistEntries]
  );

  const joinWaitlist = useCallback(
    ({
      eventId,
      eventName,
      email,
    }: {
      eventId: string;
      eventName: string;
      email: string;
    }) => {
      const normalizedEmail = email.trim();
      if (!normalizedEmail) return;
      setWaitlistEntries((prev) => {
        const filtered = prev.filter((item) => item.eventId !== eventId);
        return [
          ...filtered,
          {
            eventId,
            eventName,
            email: normalizedEmail,
            createdAt: new Date().toISOString(),
          },
        ];
      });
    },
    []
  );

  const leaveWaitlist = useCallback((eventId: string) => {
    setWaitlistEntries((prev) =>
      prev.filter((item) => item.eventId !== eventId)
    );
  }, []);

  const value = useMemo(
    () => ({
      wishlistIds,
      wishlistSet,
      isWishlisted,
      toggleWishlist,
      waitlistEntries,
      isWaitlisted,
      joinWaitlist,
      leaveWaitlist,
    }),
    [
      wishlistIds,
      wishlistSet,
      isWishlisted,
      toggleWishlist,
      waitlistEntries,
      isWaitlisted,
      joinWaitlist,
      leaveWaitlist,
    ]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) {
    throw new Error("useWishlist must be used within WishlistProvider");
  }
  return ctx;
}
