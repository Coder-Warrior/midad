
import { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";

import {
    UsersRound,
    MessageCircle,
    Search,
    LoaderCircle,
    UserRound,
    AlertCircle,
    RefreshCw
} from "lucide-react";

import { supabase } from "../../supabaseClient";
import "../../styles/chatting_styles/chatting-guide.css";

export default function ChattingGuide() {

    const { user_id, onlineUsers = [] } = useOutletContext();

    const [friends, setFriends] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    console.log(onlineUsers)

    // جلب الأصدقاء
    const fetchFriends = async () => {

        if (!user_id) return;

        setLoading(true);
        setError("");

        try {

            // الأشخاص الذين يتابعهم المستخدم الحالي
            const {
                data: followingData,
                error: followingError
            } = await supabase
                .from("follows")
                .select("following_id")
                .eq("follower_id", user_id);

            if (followingError) throw followingError;


            // الأشخاص الذين يتابعون المستخدم الحالي
            const {
                data: followersData,
                error: followersError
            } = await supabase
                .from("follows")
                .select("follower_id")
                .eq("following_id", user_id);

            if (followersError) throw followersError;


            const followingIds = new Set(
                followingData.map((item) => item.following_id)
            );

            // تحديد الأصدقاء من خلال المتابعة المتبادلة
            const mutualFriendIds = followersData
                .map((item) => item.follower_id)
                .filter((id) => followingIds.has(id));


            if (mutualFriendIds.length === 0) {
                setFriends([]);
                return;
            }


            // جلب بيانات الأصدقاء
            const {
                data: profilesData,
                error: profilesError
            } = await supabase
                .from("profiles")
                .select("id, username, avatar_url")
                .in("id", mutualFriendIds)
                .order("username", { ascending: true });

            if (profilesError) throw profilesError;

            setFriends(profilesData || []);

        } catch (error) {

            console.error("Error fetching friends:", error);
            setError("حدث خطأ أثناء تحميل قائمة الأصدقاء.");

        } finally {

            setLoading(false);

        }

    };


    useEffect(() => {

        fetchFriends();

    }, [user_id]);


    // البحث عن الأصدقاء
    const filteredFriends = useMemo(() => {

        return friends.filter((friend) =>
            friend.username
                ?.toLowerCase()
                .includes(searchTerm.trim().toLowerCase())
        );

    }, [friends, searchTerm]);


    return (

        <main className="chatting-guide" dir="rtl">

            <section className="chatting-guide-header">

                <div className="chatting-guide-header-icon">
                    <UsersRound size={27} />
                </div>

                <div className="chatting-guide-header-content">

                    <h1>أصدقاؤك</h1>

                    <p>
                        تواصل مع الأشخاص الذين تجمعك بهم متابعة متبادلة على مداد.
                    </p>

                </div>

                <div className="chatting-guide-count">
                    <UsersRound size={17} />
                    <span>{friends.length}</span>
                </div>

            </section>


            <section className="chatting-guide-content">

                <div className="chatting-guide-toolbar">

                    <div>
                        <h2>قائمة الأصدقاء</h2>
                        <p>الأشخاص الذين يتابعونك وتتابعهم</p>
                    </div>

                    <div className="chatting-guide-search">

                        <Search size={19} />

                        <input
                            type="text"
                            placeholder="ابحث عن صديق..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />

                    </div>

                </div>


                {loading ? (

                    <div className="chatting-guide-state">

                        <LoaderCircle
                            className="chatting-guide-loader"
                            size={35}
                        />

                        <p>جاري تحميل الأصدقاء...</p>

                    </div>

                ) : error ? (

                    <div className="chatting-guide-state">

                        <AlertCircle
                            size={38}
                            className="chatting-guide-error-icon"
                        />

                        <h3>تعذر تحميل الأصدقاء</h3>
                        <p>{error}</p>

                        <button
                            className="chatting-guide-retry"
                            onClick={fetchFriends}
                        >
                            <RefreshCw size={17} />
                            إعادة المحاولة
                        </button>

                    </div>

                ) : filteredFriends.length === 0 ? (

                    <div className="chatting-guide-state">

                        <div className="chatting-guide-empty-icon">

                            {searchTerm ? (
                                <Search size={35} />
                            ) : (
                                <UsersRound size={35} />
                            )}

                        </div>

                        <h3>
                            {searchTerm
                                ? "لم يتم العثور على صديق"
                                : "لا يوجد أصدقاء حتى الآن"}
                        </h3>

                        <p>
                            {searchTerm
                                ? "جرّب البحث باستخدام اسم آخر."
                                : "عندما تتابع شخصًا ويتابعك بالمقابل، سيظهر هنا."}
                        </p>

                    </div>

                ) : (

                    <div className="chatting-guide-grid">

                        {filteredFriends.map((friend) => {

                            // تحديد حالة الصديق
                            const isOnline = onlineUsers.some(user =>
                                user.is_online === true &&
                                (Date.now() - new Date(user.last_seen_at).getTime()) < 30000 &&
                                user.user_id === friend.id
                            );

                            return (

                                <article
                                    className="chatting-friend-card"
                                    key={friend.id}
                                >

                                    <div className="chatting-friend-info">

                                        <div className="chatting-friend-avatar">

                                            {friend.avatar_url ? (

                                                <img
                                                    src={friend.avatar_url}
                                                    alt={friend.username}
                                                />

                                            ) : (

                                                <span>
                                                    {friend.username?.charAt(0)?.toUpperCase() || (
                                                        <UserRound size={25} />
                                                    )}
                                                </span>

                                            )}

                                            {/* حالة الاتصال */}
                                            <span
                                                className={`chatting-online-dot ${
                                                    isOnline ? "online" : "offline"
                                                }`}
                                            ></span>

                                        </div>


                                        <div className="chatting-friend-details">

                                            <h3>{friend.username}</h3>

                                            <span>
                                                {isOnline
                                                    ? "متصل الآن"
                                                    : "غير متصل"}
                                            </span>

                                        </div>

                                    </div>


                                    <Link
                                        to={`/chatting/${friend.id}`}
                                        className="chatting-contact-button"
                                    >

                                        <MessageCircle size={18} />

                                        <span>
                                            تواصل مع {friend.username}
                                        </span>

                                    </Link>

                                </article>

                            );

                        })}

                    </div>

                )}

            </section>

        </main>

    );

}
