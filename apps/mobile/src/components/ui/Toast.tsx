import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

interface ToastContextValue {
  /** Shows a short confirmation over the current screen. */
  show: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VISIBLE_MS = 2600;

/**
 * The maquette's confirmation strip: a dark bar over the bottom of the
 * screen, gone a couple of seconds later.
 *
 * An `Alert` would do the same job but demands a tap to dismiss, which is
 * a lot of ceremony for telling someone that the thing they just did
 * worked.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((next: string) => {
    setMessage(next);
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setMessage(null), VISIBLE_MS);
  }, []);

  useEffect(() => () => (timeout.current ? clearTimeout(timeout.current) : undefined), []);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {message && (
        <View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          className="absolute inset-x-5 bottom-28 flex-row items-center gap-3 rounded-lg bg-foreground px-4 py-3.5"
        >
          <View className="h-2 w-2 rounded-full bg-accent" />
          <Text className="flex-1 text-[13px] font-semibold text-background">{message}</Text>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext);
  if (!value) throw new Error('useToast must be used inside <ToastProvider>');
  return value;
}
