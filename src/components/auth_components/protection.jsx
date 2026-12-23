
import { useState, useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { supabase } from '../../supabaseClient.js';
import Loading from '../reusable_components/loading.jsx';

export default function ProtectedComponent() {

    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);
    const [profileLoading, setProfileLoading] = useState(true);

    const [avatar_url, setAvatarUrl] = useState("../imgs/midad_avatar.jpg");
    const [userData, setUserData] = useState({});

    const [onlineUsers, setOnlineUsers] = useState([]);

    const location = useLocation();

    const updateProfileData = (updatedData) => {
    if (!updatedData) return;

    setUserData(updatedData);

    setAvatarUrl(
        updatedData.avatar_url || "../imgs/midad_avatar.jpg"
    );
};

    // استعادة الجلسة ومتابعة تغييرات Authentication
    useEffect(() => {

        let mounted = true;

        const {
            data: { subscription }
        } = supabase.auth.onAuthStateChange(
            (_event, newSession) => {

                if (!mounted) return;

                setSession(newSession);
                setLoading(false);

            }
        );


        const getInitialSession = async () => {

            try {

                const {
                    data: { session: currentSession },
                    error
                } = await supabase.auth.getSession();

                if (error) throw error;

                if (mounted) {
                    setSession(currentSession);
                    setLoading(false);
                }

            } catch (error) {

                console.error("Session error:", error);

                if (mounted) {
                    setSession(null);
                    setLoading(false);
                }

            }

        };

        getInitialSession();


        return () => {

            mounted = false;
            subscription.unsubscribe();

        };

    }, []);


    // تحميل بيانات المستخدم عند وجود جلسة
    useEffect(() => {

        let isActive = true;

        const fetchProfile = async () => {

            if (!session?.user?.id) {

                setUserData({});
                setAvatarUrl("../imgs/midad_avatar.jpg");
                setProfileLoading(false);

                return;

            }

            setProfileLoading(true);

            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .single();

            if (!isActive) return;

            if (error) {

                console.error("Profile error:", error.message);

                setUserData({});
                setAvatarUrl("../imgs/midad_avatar.jpg");

            } else {

                setUserData(data);
                setAvatarUrl(data.avatar_url || "../imgs/midad_avatar.jpg");

            }

            setProfileLoading(false);

        };

        fetchProfile();


        return () => {
            isActive = false;
        };

    }, [session?.user?.id]);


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


        // عند الدخول
        updatePresence(true);


        // عند مغادرة الصفحة
        const handlePageHide = () => {
            updatePresence(false);
        };


        // عند العودة للموقع
        const handleVisibilityChange = () => {

            if (document.visibilityState === "visible") {
                updatePresence(true);
            }

        };


        window.addEventListener("pagehide", handlePageHide);

        document.addEventListener(
            "visibilitychange",
            handleVisibilityChange
        );


        return () => {

            window.removeEventListener("pagehide", handlePageHide);

            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );

        };

    }, [session?.user?.id]);


    // جلب المستخدمين المتصلين
    useEffect(() => {

        if (!session?.user?.id) {

            setOnlineUsers([]);
            return;

        }

        let isSubscribed = true;


        const getOnlineUsers = async () => {

            const lastSeenLimit = new Date(
                Date.now() - 90000
            ).toISOString();

            const { data, error } = await supabase
                .from("user_presence")
                .select("user_id, last_seen_at, is_online")
                .eq("is_online", true)
                .gte("last_seen_at", lastSeenLimit);

            if (error) {

                console.error("Get online users error:", error.message);
                return;

            }

            if (isSubscribed) {
                setOnlineUsers(data || []);
            }

        };


        getOnlineUsers();


        // إعادة الفحص كل 30 ثانية
        const interval = setInterval(() => {
            getOnlineUsers();
        }, 30000);


        // متابعة التغييرات لحظيًا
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

                    if (
                        payload.eventType === "INSERT" ||
                        payload.eventType === "UPDATE"
                    ) {

                        const user = payload.new;

                        setOnlineUsers(currentUsers => {

                            if (
                                user.is_online &&
                                Date.now() - new Date(user.last_seen_at).getTime() < 90000
                            ) {

                                const exists = currentUsers.some(
                                    item => item.user_id === user.user_id
                                );

                                if (exists) {

                                    return currentUsers.map(item =>
                                        item.user_id === user.user_id
                                            ? user
                                            : item
                                    );

                                }

                                return [...currentUsers, user];

                            }

                            return currentUsers.filter(
                                item => item.user_id !== user.user_id
                            );

                        });

                    }


                    if (payload.eventType === "DELETE") {

                        const userId = payload.old.user_id;

                        setOnlineUsers(currentUsers =>
                            currentUsers.filter(
                                item => item.user_id !== userId
                            )
                        );

                    }

                }

            )
            .subscribe((status) => {

                if (status === "SUBSCRIBED") {
                    getOnlineUsers();
                }

                if (status === "CHANNEL_ERROR") {
                    console.error("Presence Realtime channel error");
                }

            });


        return () => {

            isSubscribed = false;

            clearInterval(interval);

            supabase.removeChannel(channel);

        };

    }, [session?.user?.id]);


    // انتظار تحميل الجلسة
    if (loading) return <Loading />;


    // المستخدم غير مسجل
    if (!session) {
        return <Navigate to="/login" replace />;
    }

    if (!session.user.email_confirmed_at) {
    const pendingAuth = JSON.parse(
        localStorage.getItem('auth-pending') || 'null'
    );

    if (pendingAuth?.type === 'signup') {
        return <Navigate to="/email-verification" replace />;
    }

    return <Navigate to="/login" replace />;
}


    // انتظار بيانات المستخدم
    if (profileLoading) return <Loading />;


    // التحقق من إكمال بيانات الحساب
    const isCompleted = session.user?.user_metadata?.onboarding_completed;

    if (isCompleted === false && location.pathname !== '/profile-completion') {

        return <Navigate to="/profile-completion" replace />;

    }

    if (isCompleted && location.pathname === '/profile-completion') {

        return <Navigate to="/" replace />;

    }


    return (

        <Outlet context={{

            user_id: session.user.id,
            username: userData.username,
            email: session.user.email,
            avatar_url,
            bio: userData.bio,
            onlineUsers,
            updateProfileData

        }} />

    );

}
