
import { useState, useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { supabase } from '../supabaseClient.js';
import Loading from '../components/loading.jsx';

export default function ProtectedComponent() {

    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);

    const [avatar_url, setAvatarUrl] = useState("../imgs/midad_avatar.jpg");
    const [userData, setUserData] = useState([]);

    // قائمة المستخدمين المتصلين
    const [onlineUsers, setOnlineUsers] = useState([]);

    const ableToReset = sessionStorage.getItem('able_to_reset_password');
    const location = useLocation();


    // جلب بيانات المستخدم والجلسة
    useEffect(() => {

        const fetchSession = async () => {

            try {

                const { data: { session }, error } = await supabase.auth.getSession();

                if (error) {
                    throw error;
                }

                if (!session) {
                    setSession(null);
                    return;
                }

                const { data: qData, error: qError } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', session.user.id)
                    .single();

                if (qError) {
                    console.error('Error fetching avatar:', qError.message);
                } else if (qData) {
                    setAvatarUrl(qData.avatar_url);
                    setUserData(qData);
                }

                setSession(session);

            } catch (e) {

                setSession(null);
                console.error('Error fetching session:', e);

            } finally {

                setLoading(false);

            }

        };

        fetchSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (_event, session) => {
                setSession(session);
            }
        );

        return () => subscription.unsubscribe();

    }, []);


    // تحديث حالة المستخدم الحالي
    useEffect(() => {

        if (!session?.user?.id) return;

        const userId = session.user.id;

        const updatePresence = async (isOnline) => {

            const { error } = await supabase
                .from("user_presence")
                .upsert({
                    user_id: userId,
                    is_online: isOnline,
                    last_seen_at: new Date().toISOString()
                }, {
                    onConflict: "user_id"
                });

            if (error) {
                console.error("Presence error:", error.message);
            }

        };

        updatePresence(true);

        const interval = setInterval(() => {
            updatePresence(true);
        }, 30000);

        const handlePageHide = () => {
            updatePresence(false);
        };

        window.addEventListener("pagehide", handlePageHide);

        return () => {

            clearInterval(interval);
            window.removeEventListener("pagehide", handlePageHide);

        };

    }, [session]);


    // Realtime: متابعة جميع المستخدمين المتصلين
    useEffect(() => {

        if (!session?.user?.id) return;

        let isSubscribed = true;

        const getOnlineUsers = async () => {

            const { data, error } = await supabase
                .from("user_presence")
                .select("user_id")
                .eq("is_online", true);

            if (error) {
                console.error("Get online users error:", error.message);
                return;
            }

            if (isSubscribed) {
                setOnlineUsers(data.map(user => user.user_id));
            }

        };

        const channel = supabase
            .channel("all-users-presence")
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "user_presence"
                },
                (payload) => {

                    if (!isSubscribed) return;

                    if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {

                        const userId = payload.new.user_id;

                        if (payload.new.is_online) {

                            setOnlineUsers(currentUsers => {

                                if (currentUsers.includes(userId)) {
                                    return currentUsers;
                                }

                                return [...currentUsers, userId];

                            });

                        } else {

                            setOnlineUsers(currentUsers =>
                                currentUsers.filter(id => id !== userId)
                            );

                        }

                    }

                    if (payload.eventType === "DELETE") {

                        const userId = payload.old.user_id;

                        setOnlineUsers(currentUsers =>
                            currentUsers.filter(id => id !== userId)
                        );

                    }

                }
            )
            .subscribe(async (status) => {

                if (status === "SUBSCRIBED") {
                    await getOnlineUsers();
                }

            });

        return () => {

            isSubscribed = false;
            supabase.removeChannel(channel);

        };

    }, [session]);


    if (loading) return <Loading />;

    if (ableToReset === 'true') {
        return <Navigate to="/password-reset" replace />;
    }

    if (!session) return <Navigate to="/login" replace />;

    const isCompleted = session.user?.user_metadata?.onboarding_completed;

    if (!isCompleted && location.pathname !== '/profile-completion') {
        return <Navigate to="/profile-completion" replace />;
    }

    if (isCompleted && location.pathname === '/profile-completion') {
        return <Navigate to="/" replace />;
    }


    return (

        <Outlet context={{
            user_id: session.user.id,
            username: userData.username,
            email: session.user.user_metadata.email,
            avatar_url,
            bio: userData.bio,

            // قائمة المستخدمين المتصلين
            onlineUsers

        }} />

    );

}
