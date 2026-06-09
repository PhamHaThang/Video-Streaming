import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../stores/authStore";
import reactionService from "../services/reactionService";
import toast from "react-hot-toast";

/** Returns the query key for a given videoId */
export const watchLaterStatusKey = (videoId) => ["watch-later-status", videoId];

/**
 * Check whether a video is in the current user's Watch Later list,
 * and expose add / remove / toggle helpers with optimistic update.
 *
 * @param {string | undefined} videoId
 * @returns {{
 *   isSaved: boolean,
 *   isLoading: boolean,
 *   toggle: () => void,
 *   isPending: boolean,
 * }}
 */
export function useWatchLater(videoId) {
  const { isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: isSaved = false, isLoading } = useQuery({
    queryKey: watchLaterStatusKey(videoId),
    queryFn: () =>
      reactionService.checkWatchLater(videoId).then((res) => {
        const val = res.data?.data;
        return val === true || val === "true";
      }),
    enabled: isAuthenticated && !!videoId,
    staleTime: 60_000,
  });

  const mutation = useMutation({
    mutationFn: () =>
      isSaved
        ? reactionService.removeWatchLater(videoId)
        : reactionService.addWatchLater(videoId),
    // Optimistic update
    onMutate: async () => {
      const prev = isSaved;
      await queryClient.cancelQueries({ queryKey: watchLaterStatusKey(videoId) });
      queryClient.setQueryData(watchLaterStatusKey(videoId), !prev);
      return { prev };
    },
    onSuccess: (_data, _vars, context) => {
      // Refresh the full watch-later list if cached
      queryClient.invalidateQueries({ queryKey: ["watch-later"] });
      toast.success(context.prev ? "Đã bỏ lưu khỏi xem sau" : "Đã lưu vào xem sau");
    },
    onError: (_err, _vars, context) => {
      // Rollback
      if (context) {
        queryClient.setQueryData(watchLaterStatusKey(videoId), context.prev);
      }
      toast.error("Không thể thực hiện, thử lại sau");
    },
  });

  return {
    isSaved,
    isLoading,
    toggle:    () => mutation.mutate(),
    isPending: mutation.isPending,
  };
}
