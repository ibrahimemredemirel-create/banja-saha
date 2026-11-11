import React, { useState, useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  ListFilter,
  FileBarChart2,
  FileCheck,
  Smartphone,
  Settings,
  LogOut,
  Download,
  Sun,
  Moon,
  X,
  Share,
  CheckCircle2
} from 'lucide-react';
import { useData } from '../context/DataContext';

export const BanjaLogoFull = () => (
  <img
    src="/banja-logo.png"
    alt="banja."
    style={{
      height: '54px',
      width: 'auto',
      display: 'block',
      objectFit: 'contain',
      marginLeft: '-4px'
    }}
  />
);

export const BanjaIconSmall = () => (
  <img
    src="/banja-icon.png"
    alt="b."
    style={{
      height: '34px',
      width: 'auto',
      display: 'block',
      objectFit: 'contain'
    }}
  />
);

const Layout = () => {
  const { logout, cloudStatus } = useData();
  const [installPrompt, setInstallPrompt] = useState(() => window.__deferredPwaPrompt || null);
  const [isStandalone, setIsStandalone] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  });
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [activePlatformTab, setActivePlatformTab] = useState(() => {
    if (typeof navigator === 'undefined') return 'android';
    const ua = navigator.userAgent || '';
    if (/iPad|iPhone|iPod/.test(ua)) return 'ios';
    return 'android';
  });
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('banja_theme') || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('banja_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    const onAvailable = () => setInstallPrompt(window.__deferredPwaPrompt || null);
    window.addEventListener('pwa-install-available', onAvailable);
    return () => window.removeEventListener('pwa-install-available', onAvailable);
  }, []);

  const handleInstallApp = async () => {
    const promptEvent = installPrompt || window.__deferredPwaPrompt;
    if (promptEvent) {
      promptEvent.prompt();
      await promptEvent.userChoice;
      window.__deferredPwaPrompt = null;
      setInstallPrompt(null);
    } else {
      setShowInstallModal(true);
    }
  };

  return (
    <div className="app-container">
      <div className="sidebar">
        <div className="brand-container">
          <BanjaLogoFull />
          <div style={{
            marginTop: '0.25rem',
            paddingLeft: '0.25rem',
            fontSize: '0.92rem',
            fontWeight: 700,
            color: 'var(--text-main)',
            letterSpacing: '0.02em',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem'
          }}>
            <span>Banja Saha</span>
            <span style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              backgroundColor: '#c8ff29',
              display: 'inline-block'
            }} />
          </div>
        </div>

        <div className="brand-subcard">
          <div className="brand-avatar">BS</div>
          <div style={{ overflow: 'hidden' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-main)' }}>
              Banja Saha Ekibi
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textOverflow: 'ellipsis', overflow: 'hidden' }}>
              {cloudStatus === 'synced' ? 'Bulut Veritabanı Aktif' : 'Satış & Tesis Operasyon'}
            </div>
          </div>
        </div>
        
        <NavLink 
          to="/" 
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          end
        >
          <LayoutDashboard size={18} />
          Dashboard
        </NavLink>
        
        <NavLink 
          to="/new-facility" 
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          <PlusCircle size={18} />
          Tesis Kayıt
        </NavLink>

        <NavLink 
          to="/manage-facilities" 
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          <ListFilter size={18} />
          Kayıt Listesi
        </NavLink>

        <NavLink 
          to="/facility-report" 
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          <FileBarChart2 size={18} />
          Tesis Bazlı Rapor
        </NavLink>

        <NavLink 
          to="/contracts" 
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          <FileCheck size={18} />
          Sözleşmeli Tesisler
        </NavLink>

        <NavLink 
          to="/visit-entry" 
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          <Smartphone size={18} />
          Ziyaret Giriş
        </NavLink>

        <NavLink 
          to="/settings" 
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          <Settings size={18} />
          Ayarlar
        </NavLink>

        {!isStandalone && (
          <button
            type="button"
            onClick={handleInstallApp}
            className="sidebar-link"
            style={{
              background: 'rgba(182, 255, 0, 0.14)',
              borderColor: 'rgba(182, 255, 0, 0.45)',
              color: 'var(--accent-lime)',
              cursor: 'pointer',
              fontWeight: 700,
              width: '100%',
              textAlign: 'left'
            }}
            title="Tam ekran mobil uygulama olarak yükle"
          >
            <Download size={18} />
            Uygulamayı Yükle
          </button>
        )}

        {/* Açık / Koyu Tema Değiştirme Butonu */}
        <button
          type="button"
          onClick={toggleTheme}
          className="sidebar-link"
          style={{
            marginTop: 'auto',
            background: 'none',
            cursor: 'pointer',
            color: 'var(--text-main)',
            width: '100%',
            textAlign: 'left',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: '0.85rem'
          }}
          title={theme === 'dark' ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
        >
          {theme === 'dark' ? (
            <>
              <Sun size={18} color="#f59e0b" />
              <span>Açık Tema</span>
            </>
          ) : (
            <>
              <Moon size={18} color="#0284c7" />
              <span>Koyu Tema</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={logout}
          className="sidebar-link"
          style={{
            marginTop: '0.2rem',
            background: 'none',
            cursor: 'pointer',
            color: 'var(--danger)',
            width: '100%',
            textAlign: 'left'
          }}
          title="Sistemden Çıkış Yap"
        >
          <LogOut size={18} />
          Çıkış Yap
        </button>
      </div>

      <div className="main-content">
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
          <Outlet />
        </div>
      </div>

      {showInstallModal && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem'
          }}
          onClick={() => setShowInstallModal(false)}
        >
          <div
            style={{
              backgroundColor: 'var(--card-bg)',
              border: '1px solid var(--border-color)',
              borderRadius: '16px',
              maxWidth: '520px',
              width: '100%',
              padding: '1.5rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.4)',
              color: 'var(--text-main)'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(182, 255, 0, 0.15)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-lime)'
                }}>
                  <Download size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>Mobil Uygulamayı Yükle</h3>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Adres çubuğu ve tarayıcı butonları olmadan tam ekran kullanım
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '4px'
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Platform Seçim Sekmeleri */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem' }}>
              <button
                type="button"
                onClick={() => setActivePlatformTab('ios')}
                style={{
                  flex: 1,
                  padding: '0.6rem 0.8rem',
                  borderRadius: '8px',
                  border: activePlatformTab === 'ios' ? '1px solid var(--primary-color)' : '1px solid var(--border-color)',
                  backgroundColor: activePlatformTab === 'ios' ? 'rgba(0, 210, 255, 0.12)' : 'var(--card-sub-bg)',
                  color: activePlatformTab === 'ios' ? 'var(--primary-color)' : 'var(--text-muted)',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                🍎 iOS (iPhone / Safari)
              </button>
              <button
                type="button"
                onClick={() => setActivePlatformTab('android')}
                style={{
                  flex: 1,
                  padding: '0.6rem 0.8rem',
                  borderRadius: '8px',
                  border: activePlatformTab === 'android' ? '1px solid var(--accent-lime)' : '1px solid var(--border-color)',
                  backgroundColor: activePlatformTab === 'android' ? 'rgba(182, 255, 0, 0.12)' : 'var(--card-sub-bg)',
                  color: activePlatformTab === 'android' ? 'var(--accent-lime)' : 'var(--text-muted)',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                🤖 Android (Samsung / Chrome)
              </button>
            </div>

            {/* iOS Rehberi */}
            {activePlatformTab === 'ios' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.86rem' }}>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{
                    width: '24px', height: '24px', borderRadius: '50%',
                    backgroundColor: 'var(--primary-color)', color: '#000',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, fontSize: '0.78rem', flexShrink: 0, marginTop: '2px'
                  }}>1</div>
                  <div>
                    Safari tarayıcısında ekranın altındaki <strong>Paylaş</strong> simgesine (kareden yukarı ok çıkan simge <Share size={14} style={{ display: 'inline', verticalAlign: 'middle' }} />) dokunun.
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{
                    width: '24px', height: '24px', borderRadius: '50%',
                    backgroundColor: 'var(--primary-color)', color: '#000',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, fontSize: '0.78rem', flexShrink: 0, marginTop: '2px'
                  }}>2</div>
                  <div>
                    Açılan menüde aşağı kaydırıp <strong>"Ana Ekrana Ekle"</strong> (Add to Home Screen) seçeneğine dokunun.
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{
                    width: '24px', height: '24px', borderRadius: '50%',
                    backgroundColor: 'var(--primary-color)', color: '#000',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, fontSize: '0.78rem', flexShrink: 0, marginTop: '2px'
                  }}>3</div>
                  <div>
                    Sağ üst köşedeki <strong>"Ekle"</strong> butonuna dokunun. Uygulama ana ekranınıza ikon olarak gelecektir.
                  </div>
                </div>

                <div style={{
                  padding: '0.75rem',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(0, 210, 255, 0.08)',
                  border: '1px solid rgba(0, 210, 255, 0.25)',
                  fontSize: '0.8rem',
                  color: 'var(--primary-color)',
                  marginTop: '0.25rem'
                }}>
                  💡 <strong>İpucu:</strong> Ana ekrandaki ikona tıkladığınızda Safari adres çubuğu ve alt butonlar tamamen gizlenir, tam bir mobil uygulama deneyimi başlar.
                </div>
              </div>
            )}

            {/* Android Rehberi */}
            {activePlatformTab === 'android' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.86rem' }}>
                <div style={{
                  padding: '0.75rem',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(182, 255, 0, 0.08)',
                  border: '1px solid rgba(182, 255, 0, 0.25)',
                  fontSize: '0.8rem',
                  color: 'var(--accent-lime)'
                }}>
                  ⚠️ <strong>Samsung Internet Kullanıcıları İçin Önemli:</strong> "Kayıtlı Sayfalar" veya yer imi olarak değil, doğrudan <strong>"Uygulama olarak ekle"</strong> seçilmelidir!
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{
                    width: '24px', height: '24px', borderRadius: '50%',
                    backgroundColor: 'var(--accent-lime)', color: '#000',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, fontSize: '0.78rem', flexShrink: 0, marginTop: '2px'
                  }}>1</div>
                  <div>
                    <strong>Samsung Internet:</strong> Alt sağdaki <strong>☰ (3 Çizgi)</strong> menüsüne dokunun → <strong>"Sayfayı buraya ekle"</strong> → <strong>"Uygulama ekranı"</strong> (veya adres çubuğundaki indirme simgesine) dokunun.
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{
                    width: '24px', height: '24px', borderRadius: '50%',
                    backgroundColor: 'var(--accent-lime)', color: '#000',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, fontSize: '0.78rem', flexShrink: 0, marginTop: '2px'
                  }}>2</div>
                  <div>
                    <strong>Google Chrome:</strong> Sağ üstteki <strong>⋮ (3 Nokta)</strong> menüsüne dokunun → <strong>"Uygulamayı Yükle"</strong> (veya "Ana Ekrana Ekle") seçeneğine dokunun.
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{
                    width: '24px', height: '24px', borderRadius: '50%',
                    backgroundColor: 'var(--accent-lime)', color: '#000',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 700, fontSize: '0.78rem', flexShrink: 0, marginTop: '2px'
                  }}>3</div>
                  <div>
                    Gelen onay kutusunda <strong>"Yükle"</strong> butonuna basın. Uygulama telefonunuzun uygulamalar listesine APK gibi tam ekran yerleşir.
                  </div>
                </div>
              </div>
            )}

            <div style={{ marginTop: '1.4rem', textAlign: 'right' }}>
              <button
                type="button"
                onClick={() => setShowInstallModal(false)}
                className="btn btn-primary"
                style={{ padding: '0.5rem 1.25rem', fontSize: '0.85rem' }}
              >
                Anladım
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layout;
