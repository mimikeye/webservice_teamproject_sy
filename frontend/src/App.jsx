
import { useState } from 'react'
import Dashboard from './pages/Dashboard'
import Inventory from './pages/Inventory'
import { mockFoods } from './data/mockFoods'
import './App.css'

function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [foods, setFoods] = useState(mockFoods)

  return (
      <div className="app-container">
        <aside className="sidebar">
          <div className="brand">
            <span className="brand-icon">🌿</span>
            <span>FreshKeep</span>
          </div>

          <nav className="sidebar-nav">
            <button
                className={`nav-item ${
                    activePage === 'dashboard' ? 'active' : ''
                }`}
                onClick={() => setActivePage('dashboard')}
            >
              <span className="nav-icon">⌂</span>
              <span>홈</span>
            </button>

            <button
                className={`nav-item ${
                    activePage === 'inventory' ? 'active' : ''
                }`}
                onClick={() => setActivePage('inventory')}
            >
              <span className="nav-icon">▣</span>
              <span>식재료 관리</span>
            </button>
          </nav>

          <div className="sidebar-bottom">
            <button className="nav-item">
              <span className="nav-icon">⚙</span>
              <span>설정</span>
            </button>
          </div>
        </aside>

        <main className="main-content">
          <header className="header">
            <div className="header-left">
              <span className="header-label">FreshKeep</span>
            </div>

            <div className="header-right">
              <button className="notification-button">♧</button>
              <div className="profile">
                <div className="profile-avatar">F</div>
                <span>사용자</span>
              </div>
            </div>
          </header>

          <section className="page-content">
            {activePage === 'dashboard' ? (
                <Dashboard foods={foods} />
            ) : (
                <Inventory foods={foods} setFoods={setFoods} />
            )}
          </section>
        </main>
      </div>
  )
}

export default App
