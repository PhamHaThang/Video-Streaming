import api from "../lib/api";
import config from "../config";

const commentService = {
    create: (data) => api.post(`${config.api.comments}`, data),
    getByVideo: (videoId, params) => {
        const { limit, sort, size, ...rest } = params || {};
        const finalLimit = limit ?? size ?? 20;
        const finalSort = sort ?? "newest";
        return api.get(`${config.api.comments}/video/${videoId}`, {
            params: { ...rest, limit: finalLimit, sort: finalSort },
        });
    },
    getReplies: (commentId, params) => {
        const { limit, size, ...rest } = params || {};
        const finalLimit = limit ?? size ?? 20;
        return api.get(`${config.api.comments}/${commentId}/replies`, {
            params: { ...rest, limit: finalLimit },
        });
    },
    update: (id, data) => api.put(`${config.api.comments}/${id}`, data),
    delete: (id) => api.delete(`${config.api.comments}/${id}`),
    pin: (id, videoId) =>
        api.post(`${config.api.comments}/${id}/pin`, null, {
            params: { videoId },
        }),
    heart: (id) => api.post(`${config.api.comments}/${id}/heart`),
    count: (videoId) => api.get(`${config.api.comments}/count/${videoId}`),
    // Aliases
    pinComment: (id, videoId) =>
        api.post(`${config.api.comments}/${id}/pin`, null, { params: { videoId } }),
    deleteComment: (id) => api.delete(`${config.api.comments}/${id}`),
    updateComment: (id, data) => api.put(`${config.api.comments}/${id}`, data),
};

export default commentService;
