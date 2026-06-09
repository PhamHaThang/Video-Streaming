import { useQuery } from "@tanstack/react-query";
import channelService from "../services/channelService";
import { useAuthStore } from "../stores/authStore";
import { STALE_TIME_MEDIUM } from "../lib/utils";

/** Shared query key */
export const MY_CHANNEL_QUERY_KEY = ["my-channel"];

/**
 * Fetch the currently-logged-in user's channel.
 *
 * Handles the enabled-guard (isAuthenticated) internally so callers
 * don't have to repeat it.
 *
 * @returns {{ channel, isLoading, isError }}
 *   channel: object | undefined — the channel data shape from the API
 */
export function useMyChannel() {
  const { isAuthenticated, user } = useAuthStore();

  const { data: channel, isLoading, isError } = useQuery({
    queryKey: MY_CHANNEL_QUERY_KEY,
    queryFn: () => channelService.getMyChannel(),
    select: (res) => res.data?.data,
    enabled: isAuthenticated && !!user,
    staleTime: STALE_TIME_MEDIUM,
    retry: 1,
  });

  return { channel, isLoading, isError };
}
