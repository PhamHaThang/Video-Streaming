import api from "../lib/api";
import config from "../config";

const analyticsService = {
    // Channel analytics
    getChannelOverview: (channelId, days = 28) =>
        api.get(`${config.api.analytics}/channel/${channelId}/overview`, {
            params: { days },
        }),
    getSubscriberGrowth: (channelId, start, end) =>
        api.get(`${config.api.analytics}/channel/${channelId}/subscribers`, {
            params: { start, end },
        }),
    getChannelViews: (channelId, start, end) =>
        api.get(`${config.api.analytics}/channel/${channelId}/views`, {
            params: { start, end },
        }),

    // Video analytics
    getVideoOverview: (videoId, days = 28) =>
        api.get(`${config.api.analytics}/videos/${videoId}/overview`, {
            params: { days },
        }),
    getVideoViews: (videoId, start, end) =>
        api.get(`${config.api.analytics}/videos/${videoId}/views`, {
            params: { start, end },
        }),
};

export default analyticsService;
