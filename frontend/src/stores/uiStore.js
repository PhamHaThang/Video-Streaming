import { create } from 'zustand';

export const useUIStore = create((set) => ({
  sidebarOpen: window.innerWidth >= 1024,
  isMobile: window.innerWidth < 1024,
  uploadModalOpen: false,

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  closeSidebar: () => set({ sidebarOpen: false }),
  openSidebar: () => set({ sidebarOpen: true }),

  setMobile: (isMobile) => set({ isMobile, sidebarOpen: isMobile ? false : true }),
  setUploadModalOpen: (open) => set({ uploadModalOpen: open }),
}));
