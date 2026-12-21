import React, { useState, useRef, useEffect } from 'react';
import logo from '../../imgs/midad_secondry_logo.png';
import { supabase } from '../../supabaseClient.js';
import { SignUpValidation } from '../../functions/validation_functions.js';
import { useNavigate, Link } from 'react-router-dom';
import '../../styles/auth_styles/sign-up-and-login.css'

export default function SignUp() {
   const [username, setusername] = useState('');
   const [email, setEmail] = useState('');
   const [password, setPassword] = useState('');
   const [avatarFile, setAvatarFile] = useState(null);
   const [avatarPreview, setAvatarPreview] = useState(null);
   const [errorMessage, setErrorMessage] = useState('');
   const [isSubmitting, setIsSubmitting] = useState(false);

   const fileInputRef = useRef(null);

   const navigate = useNavigate();

   // Handling Error Messaging
   useEffect(() => {
        if (errorMessage) {
            const timer = setTimeout(() => {
                setErrorMessage('');
            }, 3000);
            return () => clearTimeout(timer);
        }
   }, [errorMessage]);

   function handleAvatarChange(event) {
        const file = event.target.files[0];
        if (file) {
            setAvatarFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setAvatarPreview(reader.result);
            }
            reader.readAsDataURL(file);
        }
   }        


async function handleSubmit(e) {
    e.preventDefault();

    const validationError = SignUpValidation({
        username,
        email,
        password,
        avatarFile
    });

    if (
        validationError.username ||
        validationError.email ||
        validationError.password ||
        validationError.avatarFile
    ) {
        if (validationError.username) {
            setErrorMessage(validationError.username);
        } else if (validationError.email) {
            setErrorMessage(validationError.email);
        } else if (validationError.password) {
            setErrorMessage(validationError.password);
        } else if (validationError.avatarFile) {
            setErrorMessage(validationError.avatarFile);
        }
        return;
    }

    setIsSubmitting(true);

    const { data: authData, error: authError } =
        await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    username,
                    onboarding_completed: false
                }
            }
        });

    if (authError) {
        if (authError.message.includes("User already registered")) {
            setErrorMessage("هذا المستخدم موجود بالفعل");
        } else {
            setErrorMessage(authError.message);
        }

        setIsSubmitting(false);
        return;
    }

    if (authData?.user?.identities?.length === 0) {
        setErrorMessage("حدثت مشكلة يرجى المحاولة لاحقا");
        setIsSubmitting(false);
        return;
    }

    if (!authData?.user?.email) {
        setErrorMessage("حدثت مشكلة يرجى المحاولة لاحقا");
        setIsSubmitting(false);
        return;
    }

    localStorage.setItem(
        'auth-pending',
        JSON.stringify({
            email: authData.user.email,
            type: 'signup',
            createdAt: Date.now()
        })
    );

    setIsSubmitting(false);

    navigate('/email-verification');
}


    return (
        <div className="sign-up-page">

            <div className="sign-up-container">
                
                <div className="logo-container">
                    <img src={logo} alt="شعار مداد" />
                </div>

                <h2>إنشاء حساب</h2>
                <p className="subtitle">انضم إلى مجتمع مداد التعليمي وابدأ رحلتك</p>

                
                {errorMessage && (
                    <div className="error-message">
                        {errorMessage}
                    </div>
                )}

                <div className="avatar-upload">
                    <label htmlFor="avatar" className="avatar-preview">
                        {avatarPreview ? (
                            <img src={avatarPreview} alt="Avatar Preview" className="avatar-image" />
                        ) : (
                            <svg viewBox="0 0 24 24">
                                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                            </svg>
                        )}
                        <input 
                            type="file" 
                            id="avatar" 
                            accept="image/*" 
                            onChange={handleAvatarChange}
                            ref={fileInputRef}
                        />
                    </label>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="input-group">
                        <input 
                            type="text" 
                            placeholder="الاسم الكامل" 
                            value={username}
                            onChange={(e) => setusername(e.target.value)} 
                        />
                        <svg className="input-icon" viewBox="0 0 24 24">
                            <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                        </svg>
                    </div>

                    <div className="input-group">
                        <input 
                            type="text" 
                            placeholder="البريد الإلكتروني" 
                            value={email}
                            onChange={(e) => setEmail(e.target.value)} 
                        />
                        <svg className="input-icon" viewBox="0 0 24 24">
                            <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
                        </svg>
                    </div>

                    <div className="input-group">
                        <input 
                            type="password" 
                            placeholder="كلمة المرور" 
                            value={password}
                            onChange={(e) => setPassword(e.target.value)} 
                        />
                        <svg className="input-icon" viewBox="0 0 24 24">
                            <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/>
                        </svg>
                    </div>

                <button
                    type="submit"
                    className="submit-btn"
                    disabled={isSubmitting}
                >
                    {isSubmitting ? (
                        <span className="btn-loading">
                            <span className="spinner"></span>
                            جاري انشاء حسابك...
                        </span>
                    ) : 'انشاء حساب'}
                </button>

                </form>

                <p className="login-link">
                    لديك حساب بالفعل؟ <Link to="/login">تسجيل الدخول</Link>
                </p>
            </div>
        </div>
    );
}