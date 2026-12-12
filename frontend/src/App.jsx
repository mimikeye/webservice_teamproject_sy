
import { useState } from 'react';
import {
  House,
  Refrigerator,
  ShoppingBasket,
  Bell,
  LogOut,
} from 'lucide-react';

import Landing from './pages/Landing';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Shopping from './pages/Shopping';
import ExpiryAlert from './pages/ExpiryAlert';

import { mockFoods } from './data/mockFoods';
import './App.css';

function App() {
  const [activePage, setActivePage] = useState('landing');
  const [foods, setFoods] = useState(mockFoods);
  const [showExpiryAlert, setShowExpiryAlert] = useState(false);

  const navigation = [
    { id: 'dashboard', label: '홈', icon: House },
    { id: 'inventory', label: '식재료 관리', icon: Refrigerator },
    { id: 'shopping', label: '장보기', icon: ShoppingBasket },
  ];

  // 로그아웃
  const handleLogout = () => {
    setActivePage('landing');
    setShowExpiryAlert(false);
  };

  // 메인 화면
  if (activePage === 'landing') {
    return (
        <Landing
            onLogin={() => setActivePage('dashboard')}
            onSignup={() => setActivePage('signup')}
        />
    );
  }

  // 로그인 화면
  if (activePage === 'login') {
    return (
        <Landing
            initialShowLogin={true}
            onLogin={() => setActivePage('dashboard')}
            onSignup={() => setActivePage('signup')}
        />
    );
  }

  // 회원가입 화면
  if (activePage === 'signup') {
    return (
        <Signup
            onLogin={() => setActivePage('login')}
        />
    );
  }

  return (
      <div className="app-container">

        <header className="top-header">

          {/* 로고 */}
          <button
              className="brand"
              onClick={() => setActivePage('dashboard')}
              aria-label="FreshKeep 홈"
          >
            <img
                src="/images/FreshKeep_logo.png"
                alt="FreshKeep"
                className="brand-wordmark"
            />
          </button>

          {/* 상단 네비게이션 */}
          <nav className="top-navigation">
            {navigation.map(({ id, label, icon: Icon }) => (
                <button
                    key={id}
                    className={`nav-item ${activePage === id ? 'active' : ''}`}
                    onClick={() => setActivePage(id)}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{label}</span>
                </button>
            ))}
          </nav>

          {/* 우측 헤더 */}
          <div className="header-actions">

            <button
                type="button"
                className="notification-button"
                aria-label="알림"
                onClick={() => setShowExpiryAlert(true)}
            >
              <Bell size={20} strokeWidth={1.8} />
            </button>

            <span className="user-id">사용자</span>

            <button
                className="logout-button"
                onClick={handleLogout}
            >
              <LogOut size={16} />
              <span>로그아웃</span>
            </button>

          </div>
        </header>

        {/* 페이지 콘텐츠 */}
        <main className="main-content">
          <section className="page-content">

            {activePage === 'dashboard' && (
                <Dashboard foods={foods} />
            )}

            {activePage === 'inventory' && (
                <Inventory
                    foods={foods}
                    setFoods={setFoods}
                />
            )}

            {activePage === 'shopping' && (
                <Shopping foods={foods} />
            )}

          </section>
        </main>

        {/* 유통기한 알림 팝업 */}
        {showExpiryAlert && (
            <ExpiryAlert
                foods={foods}
                onClose={() => setShowExpiryAlert(false)}
                onGoInventory={() => setActivePage('inventory')}
            />
        )}

      </div>
  );
}

export default App;
