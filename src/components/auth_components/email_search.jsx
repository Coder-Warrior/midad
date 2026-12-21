import React, { useState, useEffect } from 'react';
import logo from '../../imgs/midad_secondry_logo.png';
import { supabase } from '../../supabaseClient';
import { Link, useNavigate } from 'react-router-dom';
import '../../styles/auth_styles/email_search.css'

export default function EmailSearch() {
  const [email, setEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  // حالة جديدة للتحكم في وقت الانتظار (Anti-Spam)
  const [cooldown, setCooldown] = useState(0);

  const navigate = useNavigate();

  // دالة لبدء العداد التنازلي
  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

const handleSearch = async (e) => {
    e.preventDefault();

    if (isLoading) return;

    setErrorMessage('');
    setSuccessMessage('');

    const normalizedEmail = email.trim().toLowerCase();

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

    if (!emailRegex.test(normalizedEmail)) {
        setErrorMessage('يرجى إدخال بريد إلكتروني صالح');
        return;
    }

    setIsLoading(true);

    try {
        const { error } = await supabase.auth.resetPasswordForEmail(
            normalizedEmail
        );

        if (error) {
            setErrorMessage(error.message);
            return;
        }

        // حفظ بيانات عملية استعادة كلمة المرور
        localStorage.setItem(
            'auth-pending',
            JSON.stringify({
                email: normalizedEmail,
                type: 'recovery',
                createdAt: Date.now()
            })
        );

        navigate('/email-verification');

    } catch (error) {
        setErrorMessage('حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.');
    } finally {
        setIsLoading(false);
    }
};

  return (
    <div className="auth-page-wrapper">
      {/* خلفية متحركة عصرية */}
      <div className="auth-bg">
        <div className="auth-shape auth-shape-1"></div>
        <div className="auth-shape auth-shape-2"></div>
        <div className="auth-shape auth-shape-3"></div>
      </div>

      <div className="auth-card">
        <div className="auth-header">
          <img src={logo} alt="شعار مداد" className="auth-logo" />
          <h2>نسيت كلمة المرور؟</h2>
          <p>لا تقلق، أدخل بريدك الإلكتروني وسنرسل لك كوداً لإعادة تعيينها.</p>
        </div>

        {/* رسائل النجاح والخطأ */}
        {errorMessage && (
          <div className="auth-alert auth-alert-error">
            <svg viewBox="0 0 24 24" className="alert-icon"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
            {errorMessage}
          </div>
        )}
        
        {successMessage && (
          <div className="auth-alert auth-alert-success">
            <svg viewBox="0 0 24 24" className="alert-icon"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSearch} className="auth-form">
          <div className="auth-input-group">
            <input
              type="text"
              placeholder="البريد الإلكتروني المسجل"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading || cooldown > 0} // تعطيل أثناء التحميل أو الانتظار
            />
            <svg className="auth-input-icon" viewBox="0 0 24 24">
              <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
            </svg>
          </div>

          <button 
            type="submit" 
            className={`auth-submit-btn ${(isLoading || cooldown > 0) ? 'loading' : ''}`}
            disabled={isLoading || cooldown > 0} // تعطيل الزر
          >
            {isLoading ? (
              <span className="btn-loader"></span>
            ) : cooldown > 0 ? (
              `يرجى الانتظار (${cooldown}) ثانية`
            ) : (
              'إرسال كود الاستعادة'
            )}
          </button>
        </form>

        <div className="auth-footer">
          <Link to="/login" className="auth-link">
            <svg viewBox="0 0 24 24" className="link-icon"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
            العودة لتسجيل الدخول
          </Link>
        </div>
      </div>
    </div>
  );
}