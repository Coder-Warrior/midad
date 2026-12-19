
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Users } from "lucide-react";

import { supabase } from "../../supabaseClient";

import "../../styles/info_styles/community-users.css";

export default function CommunityUsers() {

    const [users, setUsers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {

        const getUsers = async () => {

            setLoading(true);
            setError("");

            let query = supabase
                .from("profiles")
                .select("id, username, avatar_url, bio")
                .order("username", { ascending: true });

            // Search by username
            if (search.trim() !== "") {
                query = query.ilike("username", `%${search.trim()}%`);
            }

            const { data, error } = await query;

            if (error) {
                console.error(error.message);
                setError("حدث خطأ أثناء تحميل المستخدمين");
                setUsers([]);
            } else {
                setUsers(data || []);
            }

            setLoading(false);
        };

        getUsers();

    }, [search]);

    return (
        <div className="community-users-page">

            {/* Header */}
            <div className="community-users-header">

                <div>
                    <h2>مجتمع مداد</h2>
                    <p>اكتشف الطلاب الموجودين على منصة مداد وتواصل معهم.</p>
                </div>

                <div className="community-users-icon">
                    <Users size={28} />
                </div>

            </div>

            {/* Search */}
            <div className="community-users-search">

                <Search size={20} />

                <input
                    type="text"
                    placeholder="ابحث عن مستخدم..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                />

            </div>

            {/* Users */}
            <div className="community-users-content">

                {loading ? (

                    <div className="community-users-message">
                        جاري تحميل المستخدمين...
                    </div>

                ) : error ? (

                    <div className="community-users-message error">
                        {error}
                    </div>

                ) : users.length === 0 ? (

                    <div className="community-users-message">
                        لا يوجد مستخدمون مطابقون لبحثك.
                    </div>

                ) : (

                    <div className="community-users-grid">

                        {users.map((user) => (

                            <Link
                                to={`/user-profile/${user.id}`}
                                className="community-user-card"
                                key={user.id}
                            >

                                <div className="community-user-avatar">

                                    {user.avatar_url ? (
                                        <img
                                            src={user.avatar_url}
                                            alt={user.username}
                                        />
                                    ) : (
                                        <span>
                                            {user.username?.charAt(0).toUpperCase() || "?"}
                                        </span>
                                    )}

                                </div>

                                <div className="community-user-info">

                                    <h3>{user.username}</h3>

                                    <p>
                                        {user.bio || "عضو في مجتمع مداد"}
                                    </p>

                                </div>

                                <span className="community-user-view">
                                    عرض الملف الشخصي
                                </span>

                            </Link>

                        ))}

                    </div>

                )}

            </div>

        </div>
    );
}
