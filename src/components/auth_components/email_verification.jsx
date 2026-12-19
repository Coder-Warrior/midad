import React, { useState, useEffect } from 'react';
import logo from '../../imgs/midad_secondry_logo.png';
import { supabase } from '../../supabaseClient.js';
import { EmailVerificationValidation } from '../../functions/validation_functions.js';
import { useLocation } from 'react-router-dom';
import '../../styles/auth_styles/email_verification.css'

export default function EmailVerification() {
    const [verificationCode, setVerificationCode] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [isResending, setIsResending] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [isVerified, setIsVerified] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const location = useLocation();

    const pendingPasswordReset = Boolean(
        sessionStorage.getItem('pending-password-reset')
    );

    const pendingVerification = Boolean(
        sessionStorage.getItem('pending-email-verification')
    );

    const email_alternate = sessionStorage.getItem('pending-email-verification')    

    const email = location.state?.email || email_alternate || '';

    useEffect(() => {
            if (errorMessage) {
                const timer = setTimeout(() => {
                    setErrorMessage('');
                }, 3000);
                return () => clearTimeout(timer);
            }
    }, [errorMessage]);

    // عدّاد إعادة الإرسال
    useEffect(() => {
        if (cooldown <= 0) return;
        const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
        return () => clearTimeout(timer);
    }, [cooldown]);
    
    // إخفاء رسالة النجاح تلقائياً
    useEffect(() => {
        if (successMessage) {
            const timer = setTimeout(() => setSuccessMessage(''), 3000);
            return () => clearTimeout(timer);
        }
    }, [successMessage]);

    const handleFormSubmission = async (e) => {
        e.preventDefault();
        const validationError = EmailVerificationValidation(verificationCode);
        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        setIsSubmitting(true); 

        if (pendingVerification) {
        const { error: verificationError } = await supabase.auth.verifyOtp({
            email,
            token: verificationCode,
            type: 'signup'
        });

         if (verificationError) {
            setErrorMessage("رمز غير صالح");
            setIsSubmitting(false); 
         } else {
            sessionStorage.removeItem(
                'pending-email-verification'
            );

            console.log('user verified successfully');
            setIsVerified(true);
            setIsSubmitting(false); 
         }
        } else if (pendingPasswordReset) {
            const { error: verificationError } = await supabase.auth.verifyOtp({
                email,
                token: verificationCode,
                type: 'recovery'
            });

            if (verificationError) {
            setErrorMessage("رمز غير صالح");
            setIsSubmitting(false); 
            } else {
            console.log('user verified successfully');
            setIsVerified(true);
            setIsSubmitting(false); 
             sessionStorage.removeItem(
                 'pending-email-verification'
             );
             sessionStorage.removeItem(
                 'pending-password-reset'
             );
            sessionStorage.setItem('able_to_reset_password', 'true');
            }
        }


    }

    const handleResend = async () => {
    if (cooldown > 0 || isResending) return;
    if (isVerified) {
        setErrorMessage('تم التحقق من الحساب بالفعل.');
        setIsVerified(true);
        return;
    }

    if (!email) {
        setErrorMessage('البريد الإلكتروني غير موجود، يرجى العودة وإعادة التسجيل.');
        return;
    }

    setIsResending(true);
    if (pendingPasswordReset) {
     const { error } = await supabase.auth.resetPasswordForEmail(email, {});
     setIsResending(false);
  
      if (error) {
          setErrorMessage(error.message);
      } else {
          setSuccessMessage('تم إرسال رمز جديد إلى بريدك الإلكتروني.');
          setCooldown(60);
      }   
    } else {
      const { error } = await supabase.auth.resend({
          type: 'signup',
          email,
      });
      setIsResending(false);
  
      if (error) {
          setErrorMessage(error.message);
      } else {
          setSuccessMessage('تم إرسال رمز جديد إلى بريدك الإلكتروني.');
          setCooldown(60);
      }   
    }
};

    return (
        <div className="sign-up-page">
            <div className="bg-shapes">
                <div className="shape shape-1"></div>
                <div className="shape shape-2"></div>
            </div>

            <div className="sign-up-container verification-container">
                <div className="logo-container">
                    <img src={logo} alt="شعار مداد" />
                </div>

                <h2>تأكيد البريد الإلكتروني</h2>
                <p className="subtitle">
                    لقد ارسلنا رمز الى هذا البريد الالكتروني للتأكد من ملكيتك له اذا كنت انت صاحب البريد الرجاء ادخال الرمز المرسل <br/>
                    <strong>ملحوظة اذا لم تجد الرمز المرسل في ال inbox الرجاء تفقد ال spam "الرساءل الغير مرغوب فيها"</strong>
                </p>

                {errorMessage && <div className="error-message">{errorMessage}</div>}
                {successMessage && <div className="success-message">{successMessage}</div>}

                <form className="verification-form" onSubmit={(e) => handleFormSubmission(e)}>
                    <div className="input-group">
                        <input 
                            type="number" 
                            placeholder="أدخل رمز التحقق" 
                            value={verificationCode}
                            onChange={(e) => setVerificationCode(e.target.value)} 
                        />
                        <svg className="input-icon" viewBox="0 0 24 24">
                            <path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/>
                        </svg>
                    </div>

                <button
                    type="submit"
                    className="submit-btn"
                    disabled={isSubmitting || isVerified}
                >
                    {isSubmitting ? (
                        <span className="btn-loading">
                            <span className="spinner"></span>
                            جاري التحقق...
                        </span>
                    ) : isVerified ? (
                        'تم التأكيد ✓'
                    ) : (
                        'تأكيد الحساب'
                    )}
                </button>
                </form>

            <p className="login-link">
                لم تستلم الرمز؟{' '}
                <button
                    type="button"
                    className="resend-btn"
                    onClick={handleResend}
                    disabled={cooldown > 0 || isResending}
                >
                    {isResending
                        ? 'جاري الإرسال...'
                        : cooldown > 0
                        ? `إعادة الإرسال بعد ${cooldown} ث`
                        : 'إعادة الإرسال'}
                </button>
            </p>
            </div>
        </div>
    );
}