import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { StudioProvider } from './lib/store';
import { AnnouncementBar } from './components/AnnouncementBar';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { ScrollToTopButton } from './components/ScrollToTopButton';
import { SeasonalEffects } from './components/SeasonalEffects';
import { HomePage } from './pages/HomePage';
import { AlbumsPage } from './pages/AlbumsPage';
import { AdminPage } from './pages/AdminPage';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
};

const AppShell: React.FC = () => {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith('/xpy-studio-portal');

  return (
    <>
      <ScrollToTop />
      {!isAdminRoute && <SeasonalEffects />}
      <div className="min-h-screen flex flex-col bg-navy-900 text-ivory">
        {!isAdminRoute && <AnnouncementBar />}
        {!isAdminRoute && <Header />}
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/albums" element={<AlbumsPage />} />
            {/* Separate unlisted URL for Admin Studio */}
            <Route path="/xpy-studio-portal" element={<AdminPage />} />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </div>
        {!isAdminRoute && <Footer />}
        {!isAdminRoute && <ScrollToTopButton />}
        {!isAdminRoute && <FloatingWhatsApp />}
      </div>
    </>
  );
};

export function App() {
  useEffect(() => {
    // Prevent right-click save on all images across the entire site
    const blockImgContext = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'IMG' || target.closest('.img-shield'))) {
        e.preventDefault();
      }
    };
    const blockImgDrag = (e: DragEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'IMG') {
        e.preventDefault();
      }
    };
    document.addEventListener('contextmenu', blockImgContext);
    document.addEventListener('dragstart', blockImgDrag);
    return () => {
      document.removeEventListener('contextmenu', blockImgContext);
      document.removeEventListener('dragstart', blockImgDrag);
    };
  }, []);

  return (
    <StudioProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </StudioProvider>
  );
}

export default App;
