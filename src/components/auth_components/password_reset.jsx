import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import logo from '../../imgs/midad_secondry_logo.png';
import { supabase } from '../../supabaseClient';
import { passwordValidation } from '../../functions/validation_functions';
import Loading from '../reusable_components/loading';
import NotFound from '../reusable_components/not_found';

export default function PasswordReset() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    console.log('PASSWORD RESET LOCATION:', {
        pathname: location.pathname,
        state: location.state,
        recoveryVerified: location.state?.recoveryVerified
    });
}, [location]);

  // Check if user authorized for password reset
  useEffect(() => {
    let isMounted = true;

    const checkRecoverySession = async () => {
      console.log('CHECKING RECOVERY SESSION');
      const recoveryVerified =
        location.state?.recoveryVerified === true;
      if (!recoveryVerified) {
        navigate('/email-search', { replace: true });
        return;
      }

      try {
        const { data, error } = await supabase.auth.getSession();

        if (!isMounted) return;
        if (error || !data.session) {
          navigate('/login', { replace: true });
          return;
        }

        setIsAuthorized(true);
      } catch (e) {
        console.log(e.message)
        if (isMounted) {
          navigate('/email-search', { replace: true });
        }
      } finally {
        if (isMounted) {
          setIsChecking(false);
        }
      }
    };

    checkRecoverySession();

    return () => {
      isMounted = false;
    };
  }, [navigate, location.state]);


  const handleSubmit = async (e) => {
    e.preventDefault();

    setErrorMessage('');
    setSuccessMessage('');

    if (!isAuthorized || isLoading) {
      return;
    }

    const validationError = passwordValidation(password);

    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('كلمتا المرور غير متطابقتين');
      return;
    }

    setIsLoading(true);

    try {
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !sessionData.session) {
        setIsAuthorized(false);
        navigate('/login', { replace: true });
        return;
      }

      const { error } = await supabase.auth.updateUser({
        password
      });

      if (error) {
        if (error.message.includes('Password should contain at least')) {
          setErrorMessage('يجب أن تحتوي كلمة المرور على أحرف وأرقام');
        } else if (
          error.message.includes('New password should be different from the old password')
        ) {
          setErrorMessage('يجب أن تكون كلمة المرور الجديدة مختلفة عن القديمة');
        } else {
          setErrorMessage(error.message)
        }

      } else {
        setSuccessMessage('تم تغيير كلمة المرور بنجاح! جار تحويلك...');

        const { error: signOutError } =
          await supabase.auth.signOut({ scope: 'global' });

        if (signOutError) {
          console.log(signOutError.message);
        }

        setTimeout(() => {
          navigate('/login', { replace: true });
        }, 1000);
      }

    } catch (err) {
      setErrorMessage('حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsLoading(false);
    }
  };


  if (isChecking) {
    return <Loading />;
  }

  if (!isAuthorized) {
    return <NotFound />;
  }


  return (
    <div className="auth-page-wrapper">
      <div className="auth-bg">
        <div className="auth-shape auth-shape-1"></div>
        <div className="auth-shape auth-shape-2"></div>
        <div className="auth-shape auth-shape-3"></div>
      </div>

      <div className="auth-card">
        <div className="auth-header">
          <img src={logo} alt="شعار مداد" className="auth-logo" />
          <h2>تعيين كلمة مرور جديدة</h2>
          <p>يرجى إدخال كلمة المرور الجديدة وتأكيدها.</p>
        </div>

        {errorMessage && (
          <div className="auth-alert auth-alert-error">
            <svg viewBox="0 0 24 24" className="alert-icon">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
            </svg>
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div className="auth-alert auth-alert-success">
            <svg viewBox="0 0 24 24" className="alert-icon">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
            </svg>
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">

          {/* كلمة المرور الجديدة */}
          <div className="auth-input-group">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="كلمة المرور الجديدة"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <svg viewBox="0 0 24 24">
                  <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
                </svg>
              ) : (
                <svg viewBox="0 0 24 24">
                  <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>
                </svg>
              )}
            </button>
          </div>

          {/* تأكيد كلمة المرور */}
          <div className="auth-input-group">
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="تأكيد كلمة المرور"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isLoading}
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? (
                <svg viewBox="0 0 24 24">
                  <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/>
                </svg>
              ) : (
                <svg viewBox="0 0 24 24">
                  <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z"/>
                </svg>
              )}
            </button>
          </div>

          <button
            type="submit"
            className={`auth-submit-btn ${isLoading ? 'loading' : ''}`}
            disabled={isLoading}
          >
            {isLoading ? (
              <span className="btn-loader"></span>
            ) : (
              'حفظ كلمة المرور الجديدة'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}