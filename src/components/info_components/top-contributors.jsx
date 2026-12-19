
import { useEffect, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";

import {
    Trophy,
    Star,
    Users,
    LoaderCircle,
    AlertCircle,
    Medal,
    Search,
    Award
} from "lucide-react";

import { supabase } from "../../supabaseClient";

import "../../styles/info_styles/top-contributors.css";

export default function TopContributors() {

    const { user_id } = useOutletContext();
    const navigate = useNavigate();

    const [contributors, setContributors] = useState([]);
    const [search, setSearch] = useState("");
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

                if (error) throw error;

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

    // Search users
    const filteredContributors = contributors.filter((contributor) => {

        return contributor.username
            ?.toLowerCase()
            .includes(search.trim().toLowerCase());

    });

    // Find current user's global rank
    const myRank = contributors.findIndex(
        (contributor) => contributor.id === user_id
    );

    const currentUser = myRank !== -1
        ? contributors[myRank]
        : null;

    function openProfile(id) {
        navigate(`/user-profile/${id}`);
    }

    function getRankIcon(index) {

        if (index === 0) {
            return <Trophy size={19} />;
        }

        if (index === 1 || index === 2) {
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
                    <p>سيظهر المستخدمون هنا بمجرد حصولهم على Contributions.</p>
                </div>

            ) : (

                <>

                    {/* Search */}
                    <div className="contributors-search">

                        <Search size={20} />

                        <input
                            type="text"
                            placeholder="ابحث عن مستخدم..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                    </div>

                    {/* Contributors list */}
                    {filteredContributors.length === 0 ? (

                        <div className="contributors-state">
                            <Users size={35} />
                            <h2>لم يتم العثور على المستخدم</h2>
                            <p>جرب البحث باستخدام اسم مستخدم آخر.</p>
                        </div>

                    ) : (

                        <section className="contributors-list">

                            {filteredContributors.map((contributor) => {

                                // Original rank in the complete list
                                const index = contributors.findIndex(
                                    (user) => user.id === contributor.id
                                );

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
                                                alt={contributor.username || "مستخدم مداد"}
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

                                            <Star size={19} />

                                            <strong>
                                                {Number(
                                                    contributor.contributions || 0
                                                ).toLocaleString("en-US")}
                                            </strong>

                                            <span>Contributions</span>

                                        </div>

                                    </article>

                                );

                            })}

                        </section>

                    )}

                    {/* Current user's global rank */}
                    <section className="my-contributor-rank">

                        <div className="my-rank-heading">

                            <div className="my-rank-icon">
                                <Award size={23} />
                            </div>

                            <div>
                                <h2>ترتيبك في مداد</h2>
                                <p>
                                    موقعك بين جميع مستخدمي المنصة.
                                </p>
                            </div>

                        </div>

                        {currentUser ? (

                            <div
                                className="my-rank-content"
                                onClick={() => openProfile(currentUser.id)}
                            >

                                <div className="mainy" style={{ display: 'flex', justifyContent: 'space-between', width: '80%' }}>

                                <div className="my-rank-user">

                                    <img
                                        src={
                                            currentUser.avatar_url ||
                                            "/default-avatar.png"
                                        }
                                        alt={currentUser.username || "أنت"}
                                    />

                                    <div>
                                        <strong>
                                            {currentUser.username || "مستخدم مداد"}
                                        </strong>

                                        <span>ترتيبك الحالي بين المساهمين</span>
                                    </div>

                                </div>
                                
                                <div className="my-rank-contributions">
                                    <Star size={17} />

                                    <strong>
                                        {Number(
                                            currentUser.contributions || 0
                                        ).toLocaleString("en-US")}
                                    </strong>
                                </div>

                                </div>

                                <div className="my-rank-number">
                                    <span>#{myRank + 1}</span>
                                    <small>من {contributors.length}</small>
                                </div>

                            </div>

                        ) : (

                            <p className="my-rank-unavailable">
                                لم نتمكن من العثور على ترتيب حسابك.
                            </p>

                        )}

                    </section>

                </>

            )}

        </main>

    );

}
