import { useState } from 'react';
import { API_BASE_URL } from '../config';
import './Signup.css';

function Signup({ onLogin }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSignup = async (e) => {
        e.preventDefault();

        if (username.length < 4 || username.length > 20) {
            alert('아이디는 4~20자로 입력해 주세요.');
            return;
        }

        if (password.length < 8) {
            alert('비밀번호는 8자 이상 입력해 주세요.');
            return;
        }

        if (password !== confirmPassword) {
            alert('비밀번호가 일치하지 않습니다.');
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await fetch(
                `${API_BASE_URL}/api/members/signup`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    credentials: 'include',
                    body: JSON.stringify({
                        username,
                        password,
                    }),
                }
            );

            if (!response.ok) {
                const errorText = await response.text();
                let errorMessage = '회원가입에 실패했습니다.';

                if (errorText) {
                    try {
                        const errorData = JSON.parse(errorText);
                        errorMessage =
                            errorData.message ||
                            errorData.detail ||
                            errorMessage;
                    } catch {
                        errorMessage = errorText;
                    }
                }

                throw new Error(errorMessage);
            }

            alert('회원가입이 완료되었습니다. 로그인해 주세요.');
            onLogin();

        } catch (error) {
            console.error('회원가입 오류:', error);
            alert(error.message || '서버와 연결할 수 없습니다.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="signup-page">

            {/* 오른쪽 식재료 */}
            <div className="signup-ingredients">
                <img src="/images/tomato.png" alt="" className="signup-food tomato" />
                <img src="/images/broccoli.png" alt="" className="signup-food broccoli" />
                <img src="/images/apple.png" alt="" className="signup-food apple" />
                <img src="/images/carrot.png" alt="" className="signup-food carrot" />
                <img src="/images/cheese.png" alt="" className="signup-food cheese" />
                <img src="/images/onion.png" alt="" className="signup-food onion" />
            </div>

            {/* 회원가입 콘텐츠 */}
            <section className="signup-content">

                <img
                    src="/images/FreshKeep_logo.png"
                    alt="FreshKeep"
                    className="signup-logo"
                />

                <section className="signup-panel">

                    <form className="signup-form" onSubmit={handleSignup}>

                        <input
                            type="text"
                            placeholder="아이디를 입력하세요"
                            autoComplete="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            minLength={4}
                            maxLength={20}
                            required
                        />

                        <input
                            type="password"
                            placeholder="비밀번호를 입력하세요"
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            minLength={8}
                            required
                        />

                        <input
                            type="password"
                            placeholder="비밀번호를 다시 입력하세요"
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />

                        <button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? '가입 중...' : '회원가입'}
                        </button>
                    </form>

                    <p className="signup-login">
                        이미 계정이 있으신가요?
                        <button type="button" onClick={onLogin}>
                            로그인 <span>›</span>
                        </button>
                    </p>
                </section>
            </section>

            {/* 하단 물결 */}
            <div className="signup-wave signup-wave-left" />
            <div className="signup-wave signup-wave-right" />

        </main>
    );
}

export default Signup;
