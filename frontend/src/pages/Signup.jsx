
import { useState } from 'react';
import './Signup.css';

function Signup({ onLogin }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const handleSignup = (e) => {
        e.preventDefault();

        if (password !== confirmPassword) {
            alert('비밀번호가 일치하지 않습니다.');
            return;
        }

        // 추후 POST /api/members/signup API 연결
        const signupData = {
            username,
            password,
        };

        console.log('회원가입 요청 데이터:', signupData);
        alert('회원가입 API 연결은 추후 진행할 예정입니다.');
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
                            required
                        />

                        <input
                            type="password"
                            placeholder="비밀번호를 입력하세요"
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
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

                        <button type="submit">
                            회원가입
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
