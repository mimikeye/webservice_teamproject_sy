import { useState } from 'react';
import { API_BASE_URL } from '../config';
import './Landing.css';

function Landing({ onLogin, onSignup, initialShowLogin = false }) {
    const [showLogin, setShowLogin] = useState(initialShowLogin);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();

        setIsSubmitting(true);

        try {
            const loginData = new URLSearchParams();
            loginData.append('username', username.trim());
            loginData.append('password', password);

            const response = await fetch(`${API_BASE_URL}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                credentials: 'include',
                body: loginData.toString(),
            });

            const contentType = response.headers.get('content-type') || '';
            const responseText = await response.text();

            console.log('[FreshKeep 로그인 응답]', {
                status: response.status,
                url: response.url,
                redirected: response.redirected,
                contentType,
                body: responseText.slice(0, 300),
            });

            // 로그인 실패 또는 HTML 응답 확인
            if (
                !response.ok ||
                !contentType.includes('application/json') ||
                !response.url.includes('/api/members/me')
            ) {
                if (
                    response.redirected &&
                    response.url.includes('/login')
                ) {
                    throw new Error('아이디 또는 비밀번호를 확인해 주세요.');
                }

                throw new Error(
                    `로그인 응답을 확인할 수 없습니다. (HTTP ${response.status})`
                );
            }

            // JSON 응답 확인
            let userData;

            try {
                userData = JSON.parse(responseText);
            } catch (error) {
                console.error('JSON 파싱 오류:', error);
                throw new Error('서버 응답 형식이 올바르지 않습니다.');
            }

            if (!userData.username) {
                throw new Error('로그인 사용자 정보를 확인할 수 없습니다.');
            }

            console.log('로그인 성공:', userData);

            onLogin(userData);

        } catch (error) {
            console.error('로그인 오류:', error);
            alert(error.message || '로그인에 실패했습니다.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className={`landing-page ${showLogin ? 'show-login' : ''}`}>

            {/* 왼쪽 냉장고 */}
            <div className="landing-fridge">
                <div className="fridge-top">
                    <div className="fridge-handle" />
                </div>
                <div className="fridge-bottom" />
            </div>

            {/* 오른쪽 식재료 */}
            <div className="landing-ingredients">
                <img src="/images/tomato.png" alt="" className="landing-food tomato" />
                <img src="/images/broccoli.png" alt="" className="landing-food broccoli" />
                <img src="/images/apple.png" alt="" className="landing-food apple" />
                <img src="/images/carrot.png" alt="" className="landing-food carrot" />
                <img src="/images/cheese.png" alt="" className="landing-food cheese" />
                <img src="/images/onion.png" alt="" className="landing-food onion" />
            </div>

            {/* 메인 콘텐츠 */}
            <section className="landing-content">

                {/* 로고 */}
                <img
                    src="/images/FreshKeep_logo.png"
                    alt="FreshKeep"
                    className="landing-logo"
                />

                {!showLogin ? (
                    /* 메인 화면 */
                    <div className="landing-home-actions">
                        <p className="landing-description">
                            신선한 식재료, 더 스마트한 관리
                        </p>

                        <div className="landing-buttons">
                            <button
                                className="landing-login-button"
                                onClick={() => setShowLogin(true)}
                            >
                                로그인
                            </button>

                            <button
                                className="landing-signup-button"
                                onClick={onSignup}
                            >
                                회원가입 <span>›</span>
                            </button>
                        </div>
                    </div>
                ) : (
                    /* 로그인 화면 */
                    <section className="login-panel">

                        <form className="login-form" onSubmit={handleLogin}>
                            <input
                                type="text"
                                placeholder="아이디를 입력하세요"
                                autoComplete="username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                required
                            />

                            <input
                                type="password"
                                placeholder="비밀번호를 입력하세요"
                                autoComplete="current-password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />

                            <button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? '로그인 중...' : '로그인'}
                            </button>
                        </form>

                        <p className="login-signup">
                            계정이 없으신가요?
                            <button
                                type="button"
                                onClick={onSignup}
                            >
                                회원가입 <span>›</span>
                            </button>
                        </p>
                    </section>
                )}
            </section>

            {/* 하단 물결 */}
            <div className="landing-wave landing-wave-left" />
            <div className="landing-wave landing-wave-right" />

        </main>
    );
}

export default Landing;
