
import { useState, useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { supabase } from '../supabaseClient.js';
import Loading from '../components/loading.jsx';

export default function ProtectedComponent() {

    const [session, setSession] = useState(null);
    const [loading, setLoading] = useState(true);

    const [avatar_url, setAvatarUrl] = useState("../imgs/midad_avatar.jpg");
    const [userData, setUserData] = useState({});

    // قائمة المستخدمين المتصلين
    const [onlineUsers, setOnlineUsers] = useState([]);

    const ableToReset = sessionStorage.getItem('able_to_reset_password');
    const location = useLocation();


    // جلب بيانات المستخدم والجلسة
    useEffect(() => {

        const fetchSession = async () => {

            try {

                const { data: { session }, error } = await supabase.auth.getSession();

                if (error) throw error;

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
                    console.error('Error fetching profile:', qError.message);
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
            (_event, newSession) => {
                setSession(newSession);
            }
        );

        return () => subscription.unsubscribe();

    }, []);


    // تحديث حالة المستخدم الحالي
    useEffect(() => {

        if (!session?.user?.id) return;

        const userId = session.user.id;

        let isActive = true;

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


        // عند دخول المستخدم
        updatePresence(true);


        // عند مغادرة الصفحة أو إغلاقها
        const handlePageHide = () => {

            updatePresence(false);

        };


        // عند العودة إلى الموقع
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

            isActive = false;

            window.removeEventListener("pagehide", handlePageHide);

            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );

        };

    }, [session]);


    // جلب المستخدمين المتصلين من قاعدة البيانات
    useEffect(() => {

        if (!session?.user?.id) return;

        let isSubscribed = true;

        const getOnlineUsers = async () => {

            // تجاهل المستخدمين الذين لم يحدثوا آخر ظهور خلال 90 ثانية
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
                setOnlineUsers(data);
            }

        };


        // جلب الحالة عند بداية الاشتراك
        getOnlineUsers();


        // إعادة فحص الجدول كل 30 ثانية
        const interval = setInterval(() => {
            getOnlineUsers();
        }, 30000);


        // متابعة تغييرات الجدول لحظيًا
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

                            if (user.is_online) {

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
