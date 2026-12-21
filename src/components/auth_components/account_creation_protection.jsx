
import { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient.js';
import { Navigate, Outlet } from 'react-router-dom';
import Loading from '../reusable_components/loading';

export default function AccountCreationProtection() {
    const [session, setSession] = useState(null);
    const [loading, setIsLoading] = useState(true);

    const [pendingAuth, setPendingAuth] = useState(null);

    useEffect(() => {
        let mounted = true;

        const fetchingSession = async () => {
            try {
                const {
                    data: { session },
                    error
                } = await supabase.auth.getSession();

                if (error) {
                    console.error(
                        'Error getting session:',
                        error.message
                    );

                    if (mounted) {
                        setSession(null);
                    }

                    return;
                }

                if (mounted) {
                    setSession(session);
                }

            } catch (error) {
                console.error(
                    'Exception getting session:',
                    error.message
                );

                if (mounted) {
                    setSession(null);
                }

            } finally {
                if (mounted) {
                    setIsLoading(false);
                }
            }
        };

        fetchingSession();

        const {
            data: { subscription }
        } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!mounted) return;

            setSession(session);
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };

    }, []);


    // قراءة بيانات عملية التحقق المعلقة
    useEffect(() => {
        try {
            const storedData = localStorage.getItem('auth-pending');

            if (!storedData) {
                setPendingAuth(null);
                return;
            }

            const parsedData = JSON.parse(storedData);

            const isValid =
                parsedData.email &&
                ['signup', 'recovery'].includes(parsedData.type) &&
                typeof parsedData.createdAt === 'number' &&
                Date.now() - parsedData.createdAt >= 0 &&
                Date.now() - parsedData.createdAt <= 5 * 60 * 1000;

            if (!isValid) {
                localStorage.removeItem('auth-pending');
                setPendingAuth(null);
                return;
            }

            setPendingAuth(parsedData);

        } catch {
            localStorage.removeItem('auth-pending');
            setPendingAuth(null);
        }

    }, []);


    if (loading) {
        return <Loading />;
    }


    // لا توجد جلسة: السماح بإنشاء الحساب أو تسجيل الدخول
    if (!session) {
        return <Outlet />;
    }


    // البريد الإلكتروني غير مؤكد
    if (!session.user.email_confirmed_at) {

        if (pendingAuth?.type === 'signup') {
            return <Navigate to="/email-verification" replace />;
        }

        return <Navigate to="/login" replace />;
    }


    return <Navigate to="/" replace />;
}
