
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import {
    Trophy,
    Heart,
    Users,
    LoaderCircle,
    AlertCircle,
    Medal
} from "lucide-react";

import { supabase } from "../supabaseClient";

import "../styles/top-contributors.css";

export default function TopContributors() {

    const { user_id } = useOutletContext();
    const navigate = useNavigate();

    const [contributors, setContributors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {

        let ignore = false;

        async function fetchContributors() {

            setLoading(true);
            setError("");

            try {

                const { data, error } = await supabase
                    .from("profiles")
                    .select(`
                        id,
                        username,
                        avatar_url,
                        contributions
                    `)
                    .order("contributions", {
                        ascending: false,
                        nullsFirst: false
                    })
                    .order("username", {
                        ascending: true
                    });

                if (error) throw error.message;

                if (!ignore) {
                    setContributors(data || []);
                }

            } catch (err) {

                console.error("Fetch contributors error:", err);

                if (!ignore) {
                    setError("تعذر تحميل قائمة المساهمين. حاول مرة أخرى.");
                }

            } finally {

                if (!ignore) {
                    setLoading(false);
                }

            }

        }

        fetchContributors();

        return () => {
            ignore = true;
        };

    }, []);

    function openProfile(id) {
        navigate(`/user-profile/${id}`);
    }

    function getRankIcon(index) {

        if (index === 0) {
            return <Trophy size={19} />;
        }

        if (index === 1) {
            return <Medal size={19} />;
        }

        if (index === 2) {
            return <Medal size={19} />;
        }

        return null;

    }

    return (

        <main className="top-contributors-page" dir="rtl">

            {/* Header */}
            <header className="contributors-header">

                <div className="contributors-heading">

                    <div className="contributors-heading-icon">
                        <Trophy size={27} />
                    </div>

                    <div>
                        <h1>أفضل المساهمين</h1>
                        <p>
                            اكتشف أعضاء مداد الأكثر حصولًا على تقدير المجتمع.
                        </p>
                    </div>

                </div>

                {!loading && !error && (
                    <div className="contributors-total">
                        <Users size={17} />
                        <span>{contributors.length} مستخدم</span>
                    </div>
                )}

            </header>

            {/* Loading */}
            {loading ? (

                <div className="contributors-state">
                    <LoaderCircle
                        size={35}
                        className="contributors-spinner"
                    />
                    <p>جاري تحميل المساهمين...</p>
                </div>

            ) : error ? (

                <div className="contributors-state error">
                    <AlertCircle size={30} />
                    <p>{error}</p>

                    <button
                        onClick={() => window.location.reload()}
                    >
                        إعادة المحاولة
                    </button>
                </div>

            ) : contributors.length === 0 ? (

                <div className="contributors-state">
                    <Users size={35} />
                    <h2>لا يوجد مساهمون بعد</h2>
                    <p>سيظهر المستخدمون هنا بمجرد حصولهم على Favorites.</p>
                </div>

            ) : (

                <section className="contributors-list">

                    {contributors.map((contributor, index) => {

                        const isCurrentUser =
                            contributor.id === user_id;

                        return (

                            <article
                                key={contributor.id}
                                className={`contributor-card ${
                                    isCurrentUser ? "current-user" : ""
                                }`}
                                onClick={() => openProfile(contributor.id)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={e => {
                                    if (
                                        e.key === "Enter" ||
                                        e.key === " "
                                    ) {
                                        e.preventDefault();
                                        openProfile(contributor.id);
                                    }
                                }}
                            >

                                {/* Rank */}
                                <div className={`contributor-rank rank-${index + 1}`}>

                                    {getRankIcon(index) || (
                                        <span>{index + 1}</span>
                                    )}

                                </div>

                                {/* Avatar */}
                                <div className="contributor-avatar">

                                    <img
                                        src={
                                            contributor.avatar_url ||
                                            "/default-avatar.png"
                                        }
                                        alt={contributor.username}
                                        loading="lazy"
                                    />

                                </div>

                                {/* User details */}
                                <div className="contributor-info">

                                    <div className="contributor-name">

                                        <h3>
                                            {contributor.username || "مستخدم مداد"}
                                        </h3>

                                        {isCurrentUser && (
                                            <span className="you-badge">
                                                أنت
                                            </span>
                                        )}

                                    </div>

                                    <span className="contributor-description">
                                        {index === 0
                                            ? "أكثر المساهمين في مداد!"
                                            : `المركز ${index + 1} في المساهمات`}
                                    </span>

                                </div>

                                {/* Favorites */}
                                <div className="contributor-favorites">

                                    <Heart size={19} />

                                    <strong>
                                        {Number(
                                            contributor.contributions || 0
                                        ).toLocaleString("en-US")}
                                    </strong>

                                    <span>Favorites</span>

                                </div>

                            </article>

                        );

                    })}

                </section>

            )}

        </main>

    );

}
