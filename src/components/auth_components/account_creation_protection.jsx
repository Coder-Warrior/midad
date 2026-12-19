import { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient.js';
import { Navigate, Outlet } from 'react-router-dom';
import Loading from '../reusable_components/loading';

export default function AccountCreationProtection() {
    const [session, setSession] = useState(null);
    const [loading, setIsLoading] = useState(true);

    const pendingVerification = Boolean(
        sessionStorage.getItem('pending-email-verification')
    );
    const pendingPasswordReset = Boolean(
        sessionStorage.getItem('pending-password-reset')
    );

    const ableToReset = sessionStorage.getItem('able_to_reset_password');


    useEffect(() => {
        const fetchingSession = async () => {
            try {
                const { data: { session }, error } = await supabase.auth.getSession();

                if (error) {
                    console.error('error in trying to get session', error.code);
                    setIsLoading(false);
                    return;
                }

                setSession(session);
                setIsLoading(false);

            } catch (e) {
                console.error('exception in trying to get session', e.code);
                setIsLoading(false);
            } finally {
                setIsLoading(false);
            }
        };

        fetchingSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            setSession(session);
        });

        return () => subscription.unsubscribe();

    }, []);

    if (loading) {
        return <Loading />
    } 

    if (ableToReset) {
        return <Navigate to="/password-reset" replace />;
    }

    if (!session) {
        if (pendingVerification || pendingPasswordReset) {
           return <Navigate to="email-verification" />;
        }
        return <Outlet></Outlet>;
    } 

    if (session) {
        return <Navigate to="/" replace />
    }

    if (session) {
        return <Navigate to="/" replace />
    }

    return <Outlet></Outlet>;
}