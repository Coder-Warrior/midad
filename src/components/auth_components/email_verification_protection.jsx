
import { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient.js';
import { Navigate, Outlet } from 'react-router-dom';
import Loading from '../reusable_components/loading.jsx';

const AUTH_PENDING_KEY = 'auth-pending';
const AUTH_PENDING_DURATION = 5 * 60 * 1000;

export default function EmailVerificationProtection() {
    const [session, setSession] = useState(null);
    const [pendingAuth, setPendingAuth] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;

        const getPendingAuth = () => {
            try {
                const storedData = localStorage.getItem(AUTH_PENDING_KEY);

                if (!storedData) return null;

                const parsedData = JSON.parse(storedData);

                const isValid =
                    parsedData.email &&
                    ['signup', 'recovery'].includes(parsedData.type) &&
                    typeof parsedData.createdAt === 'number' &&
                    Date.now() - parsedData.createdAt >= 0 &&
                    Date.now() - parsedData.createdAt <= AUTH_PENDING_DURATION;

                if (!isValid) {
                    localStorage.removeItem(AUTH_PENDING_KEY);
                    return null;
                }

                return parsedData;

            } catch {
                localStorage.removeItem(AUTH_PENDING_KEY);
                return null;
            }
        };

        const fetchSession = async () => {
            const pending = getPendingAuth();

            if (!mounted) return;

            setPendingAuth(pending);

            const { data, error } = await supabase.auth.getSession();

            if (!mounted) return;

            if (error) {
                console.error('Session error:', error.message);
                setSession(null);
            } else {
                setSession(data.session);
            }

            setLoading(false);
        };

        fetchSession();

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

    if (loading) {
        return <Loading />;
    }

    if (!pendingAuth) {
        return <Navigate to="/login" replace />;
    }

    if (session && pendingAuth.type === 'signup') {
        return <Navigate to="/" replace />;
    }

    return <Outlet context={{ pendingAuth }} />;
}
