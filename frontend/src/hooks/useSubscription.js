import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../stores/authStore";
import { subscriptionService } from "../services/otherServices";
import toast from "react-hot-toast";

/** Returns the query key for a given channelId */
export const subscriptionStatusKey = (channelId) => ["subscription-status", channelId];

/**
 * Check whether the current user is subscribed to a channel,
 * and expose subscribe / unsubscribe mutations.
 *
 * @param {string | undefined} channelId
 * @returns {{
 *   isSubscribed: boolean,
 *   isLoading: boolean,
 *   subscribe: () => void,
 *   unsubscribe: () => void,
 *   toggle: () => void,
 *   isPending: boolean,
 * }}
 */
export function useSubscription(channelId) {
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: isSubscribed = false, isLoading } = useQuery({
    queryKey: subscriptionStatusKey(channelId),
    queryFn: () => subscriptionService.getStatus(channelId),
    select: (res) => {
      const d = res.data?.data;
      // Backend may return plain boolean OR { subscribed: true }
      if (typeof d === "boolean") return d;
      return d?.subscribed ?? d?.isSubscribed ?? false;
    },
    enabled: !!channelId && isAuthenticated,
  });

  const mutation = useMutation({
    mutationFn: (forceValue) => {
      const shouldSub = forceValue !== undefined ? forceValue : !isSubscribed;
      return shouldSub
        ? subscriptionService.subscribe(channelId)
        : subscriptionService.unsubscribe(channelId);
    },
    onSuccess: (_data, forceValue) => {
      const willBeSubscribed = forceValue !== undefined ? forceValue : !isSubscribed;
      // Invalidate the local status and the channel detail so subscriber count refreshes
      queryClient.invalidateQueries({ queryKey: subscriptionStatusKey(channelId) });
      queryClient.invalidateQueries({ queryKey: ["channel", channelId] });
      toast.success(willBeSubscribed ? "Đã đăng ký kênh" : "Đã hủy đăng ký");
    },
    onError: () => toast.error("Có lỗi xảy ra, thử lại sau"),
  });

  return {
    isSubscribed,
    isLoading,
    subscribe:   () => mutation.mutate(true),
    unsubscribe: () => mutation.mutate(false),
    toggle:      () => mutation.mutate(undefined),
    isPending:   mutation.isPending,
  };
}
