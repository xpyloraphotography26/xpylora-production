import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { StudioProvider } from './lib/store';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { AlbumsPage } from './pages/AlbumsPage';
import { AdminPage } from './pages/AdminPage';

export function App() {
  return (
    <StudioProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-navy-900 text-ivory">
          <Header />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/albums" element={<AlbumsPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </div>
          <Footer />
        </div>
      </BrowserRouter>
    </StudioProvider>
  );
}

export default App;
