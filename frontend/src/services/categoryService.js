import api from "../lib/api";
import config from "../config";

const categoryService = {
    getAll: () => api.get(`${config.api.categories}`),
    getBySlug: (slug) => api.get(`${config.api.categories}/${slug}`),
    create: (data) => api.post(`${config.api.categories}`, data),
    update: (id, data) => api.put(`${config.api.categories}/${id}`, data),
    delete: (id) => api.delete(`${config.api.categories}/${id}`),
};

export default categoryService;
