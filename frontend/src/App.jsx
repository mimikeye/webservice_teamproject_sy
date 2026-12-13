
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

import './App.css';

const API_BASE_URL = 'http://localhost:8080';

function App() {
  const [activePage, setActivePage] = useState('landing');
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [showExpiryAlert, setShowExpiryAlert] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // 현재 로그인한 사용자 이름
  const [username, setUsername] = useState('');

  const navigation = [
    { id: 'dashboard', label: '홈', icon: House },
    { id: 'inventory', label: '식재료 관리', icon: Refrigerator },
    { id: 'shopping', label: '장보기', icon: ShoppingBasket },
  ];

  // 로그인 성공 후 백엔드 데이터 불러오기
  const loadInitialData = async (userData) => {
    setIsLoading(true);

    try {
      if (!userData?.username) {
        throw new Error('로그인 사용자 정보를 확인하지 못했습니다.');
      }

      const [foodsResponse, categoriesResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/api/foods`, {
          method: 'GET',
          credentials: 'include',
        }),
        fetch(`${API_BASE_URL}/api/categories`, {
          method: 'GET',
          credentials: 'include',
        }),
      ]);

      if (!foodsResponse.ok) {
        throw new Error('식재료 목록을 불러오지 못했습니다.');
      }

      if (!categoriesResponse.ok) {
        throw new Error('카테고리 목록을 불러오지 못했습니다.');
      }

      const foodsData = await foodsResponse.json();
      const categoriesData = await categoriesResponse.json();

      setFoods(foodsData);
      setCategories(categoriesData);

      // 실제 로그인한 사용자 이름 저장
      setUsername(userData.username);

      setActivePage('dashboard');

    } catch (error) {
      console.error('초기 데이터 조회 오류:', error);
      alert(error.message || '데이터를 불러오지 못했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  // 로그아웃
  const handleLogout = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/members/logout`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('로그아웃에 실패했습니다.');
      }

      setFoods([]);
      setCategories([]);
      setUsername('');
      setShowExpiryAlert(false);
      setActivePage('landing');

    } catch (error) {
      console.error('로그아웃 오류:', error);
      alert(error.message || '로그아웃에 실패했습니다.');
    }
  };

  // 메인 화면
  if (activePage === 'landing') {
    return (
        <Landing
            onLogin={loadInitialData}
            onSignup={() => setActivePage('signup')}
        />
    );
  }

  // 로그인 화면
  if (activePage === 'login') {
    return (
        <Landing
            initialShowLogin={true}
            onLogin={loadInitialData}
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

  // 데이터 불러오는 중
  if (isLoading) {
    return (
        <div className="app-container">
          <main className="main-content">
            <section className="page-content">
              데이터를 불러오는 중입니다.
            </section>
          </main>
        </div>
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

            {/* 실제 로그인한 사용자 이름 */}
            <span className="user-id">
                        {username}
                    </span>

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
                <Dashboard
                    foods={foods}
                    username={username}
                    onGoInventory={() => setActivePage('inventory')}
                />
            )}

            {activePage === 'inventory' && (
                <Inventory
                    foods={foods}
                    setFoods={setFoods}
                    categories={categories}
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
                onGoInventory={() => {
                  setShowExpiryAlert(false);
                  setActivePage('inventory');
                }}
            />
        )}

      </div>
  );
}

export default App;
