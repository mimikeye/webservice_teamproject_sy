
import { useState } from 'react';
import {
  House,
  Refrigerator,
  ShoppingBasket,
  Bell,
  LogOut,
} from 'lucide-react';

import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import { mockFoods } from './data/mockFoods';
import './App.css';

function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [foods, setFoods] = useState(mockFoods);

  const navigation = [
    { id: 'dashboard', label: '홈', icon: House },
    { id: 'inventory', label: '식재료 관리', icon: Refrigerator },
    { id: 'shopping', label: '장보기', icon: ShoppingBasket },
  ];

  return (
      <div className="app-container">
        <header className="top-header">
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

          <div className="header-actions">
            <button
                className="notification-button"
                aria-label="알림"
            >
              <Bell size={20} strokeWidth={1.8} />
            </button>

            <span className="user-id">사용자</span>

            <button className="logout-button">
              <LogOut size={16} />
              <span>로그아웃</span>
            </button>
          </div>
        </header>

        <main className="main-content">
          <section className="page-content">
            {activePage === 'dashboard' && (
                <Dashboard foods={foods} />
            )}

            {activePage === 'inventory' && (
                <Inventory foods={foods} setFoods={setFoods} />
            )}

            {activePage === 'shopping' && (
                <div className="placeholder-page">
                  장보기 페이지를 준비하고 있어요.
                </div>
            )}
          </section>
        </main>
      </div>
  );
}

export default App;
