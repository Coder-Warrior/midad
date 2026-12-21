import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import logo from '../../imgs/midad_secondry_logo.png';
import { supabase } from '../../supabaseClient.js';
import { LoginValidation } from '../../functions/validation_functions.js';
import '../../styles/auth_styles/login.css'

export default function Login() {
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
            if (errorMessage) {
                const timer = setTimeout(() => {
                    setErrorMessage('');
                }, 3000);
                return () => clearTimeout(timer);
            }
    }, [errorMessage]);


    const handleFormSubmission = async (e) => {
        e.preventDefault();
    
        const errors = LoginValidation(email, password);
    
        if (errors.email || errors.password) {
            if (errors.email) {
                setErrorMessage(errors.email);
                return;
            } else if (errors.password) {
                setErrorMessage(errors.password);
                return;
            }
        }
    
        setIsSubmitting(true);
    
        const { data: loginData, error: loginError } =
            await supabase.auth.signInWithPassword({
                email,
                password
            });
    
        if (loginError) {
            if (loginError.code === 'email_not_confirmed') {
    
                localStorage.setItem(
                    'auth-pending',
                    JSON.stringify({
                        email,
                        type: 'signup',
                        createdAt: Date.now()
                    })
                );
    
                navigate('/email-verification');
            } else if (
                loginError.message === 'Invalid login credentials'
            ) {
                setErrorMessage('يرجى إدخال بيانات صحيحة');
            } else {
                setErrorMessage(loginError.message);
            }
    
            setIsSubmitting(false);
            return;
        }
    
        if (loginData?.user) {
            setIsSubmitting(false);
            navigate('/');
        }
    };


    return (
        <div className="sign-up-page">

            <div className="sign-up-container login-container">
                <div className="logo-container">
                    <img src={logo} alt="شعار مداد" />
                </div>

                <h2>أهلاً بعودتك</h2>
                <p className="subtitle">سجّل دخولك لمتابعة رحلتك معنا.</p>

                {errorMessage && <div className="error-message">{errorMessage}</div>}

                <form className="login-form" onSubmit={(e) => handleFormSubmission(e)}>
                    {/* البريد الإلكتروني */}
                    <div className="input-group fade-in-item" style={{ '--delay': '0.15s' }}>
                        <input
                            type="email"
                            placeholder="البريد الإلكتروني"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                        <svg className="input-icon" viewBox="0 0 24 24">
                            <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
                        </svg>
                    </div>

                    {/* كلمة المرور */}
                    <div className="input-group fade-in-item" style={{ '--delay': '0.25s' }}>
                        <input
                            className="has-toggle"
                            type={showPassword ? 'text' : 'password'}
                            placeholder="كلمة المرور"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                        <svg className="input-icon" viewBox="0 0 24 24">
                            <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
                        </svg>
                        <button
                            type="button"
                            className="toggle-password"
                            onClick={() => setShowPassword(!showPassword)}
                        >
                            {showPassword ? (
                                <svg viewBox="0 0 24 24">
                                    <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z" />
                                </svg>
                            ) : (
                                <svg viewBox="0 0 24 24">
                                    <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
                                </svg>
                            )}
                        </button>
                    </div>

                    {/* نسيت كلمة المرور */}
                    <div className="login-options fade-in-item" style={{ '--delay': '0.35s' }}>
                        <Link to="/email-search" className="forgot-link">
                            نسيت كلمة المرور؟
                        </Link>
                    </div>

                    {/* زر الدخول */}
                    <button
                        type="submit"
                        className="submit-btn fade-in-item"
                        style={{ '--delay': '0.45s' }}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? (
                            <span className="btn-loading">
                                <span className="spinner"></span>
                                جاري تسجيل الدخول...
                            </span>
                        ) : (
                            'تسجيل الدخول'
                        )}
                    </button>
                </form>

                <div className="divider fade-in-item" style={{ '--delay': '0.55s' }}>
                    <span>أو</span>
                </div>

                <p className="login-link fade-in-item" style={{ '--delay': '0.65s' }}>
                    ليس لديك حساب؟ <Link to="/sign-up">أنشئ حساباً جديداً</Link>
                </p>
            </div>
        </div>
    );
}