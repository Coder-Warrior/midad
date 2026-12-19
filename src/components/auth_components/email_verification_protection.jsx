
import { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient.js';
import { Navigate, Outlet } from 'react-router-dom';
import Loading from '../reusable_components/loading.jsx';

export default function EmailVerificationProtection() {
    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);

    const ableToReset = sessionStorage.getItem('able_to_reset_password');

    useEffect(() => {

        let mounted = true;

        const fetchSession = async () => {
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
            setSession(session);
            setLoading(false);
        });

        return () => {
            mounted = false;
            subscription.unsubscribe();
        };
    }, []);

    if (loading) {
        return <Loading />;
    }

    const pendingVerification = Boolean(
        sessionStorage.getItem('pending-email-verification')
    );
    const pendingPasswordReset = Boolean(
        sessionStorage.getItem('pending-password-reset')
    );

    if (ableToReset) {
        return <Navigate to="/password-reset" replace />;
    }

    if (!session) {
        if (pendingVerification || pendingPasswordReset) {
           return <Outlet />;
        }
        return <Navigate to="/login" replace />;
    } 

    if (session) {
        return <Navigate to="/" replace />
    }

}
