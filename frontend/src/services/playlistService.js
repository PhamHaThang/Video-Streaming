import api from "../lib/api";
import config from "../config";

const playlistService = {
    create: (channelId, data) =>
        api.post(`${config.api.playlists}/channel/${channelId}`, data),
    getByChannel: (channelId, params) =>
        api.get(`${config.api.playlists}/channel/${channelId}`, { params }),
    getUserPlaylists: (channelId, params) =>
        api.get(`${config.api.playlists}/channel/${channelId}`, { params }),
    getById: (id) => api.get(`${config.api.playlists}/${id}`),
    getVideos: (id, params) =>
        api.get(`${config.api.playlists}/${id}/videos`, { params }),
    update: (id, data) => api.put(`${config.api.playlists}/${id}`, data),
    delete: (id) => api.delete(`${config.api.playlists}/${id}`),
    addVideo: (id, videoId) =>
        api.post(`${config.api.playlists}/${id}/videos/${videoId}`),
    removeVideo: (id, videoId) =>
        api.delete(`${config.api.playlists}/${id}/videos/${videoId}`),
};

export default playlistService;
