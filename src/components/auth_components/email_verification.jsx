
import { useState, useEffect } from 'react';
import logo from '../../imgs/midad_secondry_logo.png';
import { supabase } from '../../supabaseClient.js';
import { EmailVerificationValidation } from '../../functions/validation_functions.js';
import { useNavigate, useOutletContext } from 'react-router-dom';
import '../../styles/auth_styles/email_verification.css';

export default function EmailVerification() {
    const [verificationCode, setVerificationCode] = useState('');
    const [errorMessage, setErrorMessage] = useState('');
    const [successMessage, setSuccessMessage] = useState('');
    const [isResending, setIsResending] = useState(false);
    const [cooldown, setCooldown] = useState(0);
    const [isVerified, setIsVerified] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const navigate = useNavigate();

    const { pendingAuth } = useOutletContext();

    const email = pendingAuth.email;
    const authType = pendingAuth.type;

    const isPasswordReset = authType === 'recovery';

    useEffect(() => {
        if (!errorMessage) return;

        const timer = setTimeout(() => {
            setErrorMessage('');
        }, 3000);

        return () => clearTimeout(timer);
    }, [errorMessage]);

    // عدّاد إعادة الإرسال
    useEffect(() => {
        if (cooldown <= 0) return;

        const timer = setTimeout(
            () => setCooldown((c) => c - 1),
            1000
        );

        return () => clearTimeout(timer);
    }, [cooldown]);

    useEffect(() => {
        if (!successMessage) return;

        const timer = setTimeout(
            () => setSuccessMessage(''),
            3000
        );

        return () => clearTimeout(timer);
    }, [successMessage]);

    const handleFormSubmission = async (e) => {
        e.preventDefault();

        if (isSubmitting || isVerified) return;

        const validationError = EmailVerificationValidation(
            verificationCode
        );

        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        setIsSubmitting(true);

        try {
            const { data, error: verificationError } =
                await supabase.auth.verifyOtp({
                    email,
                    token: verificationCode,
                    type: authType
                });

            if (verificationError) {
                setErrorMessage('رمز التحقق غير صالح أو انتهت صلاحيته.');
                return;
            }

            if (authType === 'recovery' && !data.session) {
                setErrorMessage('تعذر إنشاء جلسة استعادة كلمة المرور.');
                return;
            }

            // حذف بيانات العملية بعد نجاح التحقق
            localStorage.removeItem('auth-pending');

            setIsVerified(true);
            setVerificationCode('');

            if (authType === 'signup') {
                navigate('/profile_completion', { replace: true });
            } else if (authType === 'recovery') {
                navigate('/password-reset', {
                    replace: true,
                    state: { recoveryVerified: true }
                });
            }

        } catch (error) {
            setErrorMessage(
                'حدث خطأ غير متوقع أثناء التحقق، يرجى المحاولة مرة أخرى.'
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleResend = async () => {
        if (cooldown > 0 || isResending || isVerified) return;

        setIsResending(true);

        try {
            let error;

            if (authType === 'recovery') {
                const response =
                    await supabase.auth.resetPasswordForEmail(email);

                error = response.error;

            } else if (authType === 'signup') {
                const response = await supabase.auth.resend({
                    type: 'signup',
                    email
                });

                error = response.error;
            }

            if (error) {
                setErrorMessage(
                error.message.includes('For security purposes, you can only request this after 49 seconds') ? "الرجاء الانتظار قليلا قبل اعادة لارسال" :
                'حدث خطأ أثناء إعادة إرسال الرمز، يرجى المحاولة مرة أخرى.'
                );
                return;
            }

            localStorage.setItem(
                'auth-pending',
                JSON.stringify({
                    ...pendingAuth,
                    createdAt: Date.now()
                })
            );

            setSuccessMessage(
                'تم إرسال رمز جديد إلى بريدك الإلكتروني.'
            );

            setVerificationCode('');
            setCooldown(60);

        } catch (error) {
            setErrorMessage(
                error.message.includes('For security purposes, you can only request this after 49 seconds') ? "الرجاء الانتظار قليلا قبل اعادة لارسال" :
                'حدث خطأ أثناء إعادة إرسال الرمز، يرجى المحاولة مرة أخرى.'
            );
        } finally {
            setIsResending(false);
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

                <h2>
                    {isPasswordReset
                        ? 'استعادة كلمة المرور'
                        : 'تأكيد البريد الإلكتروني'}
                </h2>

                <p className="subtitle">
                    {isPasswordReset
                        ? 'لقد أرسلنا رمزًا إلى بريدك الإلكتروني للتحقق من ملكيتك له وإعادة تعيين كلمة المرور.'
                        : 'لقد أرسلنا رمزًا إلى بريدك الإلكتروني للتأكد من ملكيتك له. يرجى إدخال الرمز المرسل.'}

                    <br />

                    <strong>
                        ملحوظة: إذا لم تجد الرمز في Inbox، يرجى تفقد Spam "الرسائل غير المرغوب فيها".
                    </strong>
                </p>

                {errorMessage && (
                    <div className="error-message">
                        {errorMessage}
                    </div>
                )}

                {successMessage && (
                    <div className="success-message">
                        {successMessage}
                    </div>
                )}

                <form
                    className="verification-form"
                    onSubmit={handleFormSubmission}
                >
                    <div className="input-group">
                        <input
                            type="text"
                            inputMode="numeric"
                            placeholder="أدخل رمز التحقق"
                            value={verificationCode}
                            onChange={(e) =>
                                setVerificationCode(e.target.value)
                            }
                            disabled={isVerified || isSubmitting}
                        />

                        <svg
                            className="input-icon"
                            viewBox="0 0 24 24"
                        >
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
                            'تم التحقق ✓'
                        ) : (
                            isPasswordReset
                                ? 'التحقق من الرمز'
                                : 'تأكيد الحساب'
                        )}
                    </button>
                </form>

                {!isVerified && (
                    <p className="login-link">
                        لم تستلم الرمز؟{' '}

                        <button
                            type="button"
                            className="resend-btn"
                            onClick={handleResend}
                            disabled={
                                cooldown > 0 ||
                                isResending
                            }
                        >
                            {isResending
                                ? 'جاري الإرسال...'
                                : cooldown > 0
                                ? `إعادة الإرسال بعد ${cooldown} ث`
                                : 'إعادة الإرسال'}
                        </button>
                    </p>
                )}
            </div>
        </div>
    );
}
