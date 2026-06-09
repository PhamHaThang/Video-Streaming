import api from "../lib/api";
import config from "../config";

const videoService = {
    getVideos: (params) => api.get(`${config.api.videos}`, { params }),
    getVideo: (id) => api.get(`${config.api.videos}/${id}`),
    getVideosByIds: (ids) => api.post(`${config.api.videos}/batch`, { ids }),
    getTrending: (params) =>
        api.get(`${config.api.videos}/trending`, { params }),
    getSubscriptionFeed: (params) =>
        api.get(`${config.api.videos}/feed/subscriptions`, { params }),
    getMyVideos: (params) => api.get(`${config.api.videos}/me`, { params }),
    getByChannel: (channelId, params) =>
        api.get(`${config.api.videos}/channel/${channelId}`, { params }),
    getByCategory: (slug, params) =>
        api.get(`${config.api.videos}/category/${slug}`, { params }),
    upload: (formData, onUploadProgress, channelId) =>
        api.post(`${config.api.videos}`, formData, {
            timeout: 300000,
            onUploadProgress,
            headers: channelId ? { "X-Channel-Id": channelId } : {},
        }),
    update: (id, data) => api.put(`${config.api.videos}/${id}`, data),
    updateThumbnail: (id, file) => {
        const formData = new FormData();
        formData.append("thumbnail", file);
        return api.put(`${config.api.videos}/${id}/thumbnail`, formData, {
            headers: { "Content-Type": "multipart/form-data" },
        });
    },
    delete: (id) => api.delete(`${config.api.videos}/${id}`),
};

export default videoService;
