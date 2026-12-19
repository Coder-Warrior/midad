
import { useEffect, useState } from "react";
import { useParams, Link, useOutletContext } from "react-router-dom";

import {
    UserRound,
    Users,
    UserPlus,
    FileText,
    Video,
    Search,
    CalendarDays,
    Heart,
    LoaderCircle,
    ArrowLeft,
    UserMinus,
    MessageCircle,
    Loader
} from "lucide-react";

import { supabase } from "../../supabaseClient";
import "../../styles/info_styles/user-profile.css";

export default function UserProfile() {
    const { id } = useParams();
    const { user_id } = useOutletContext();

    // Profile data
    const [profile, setProfile] = useState(null);
    const [isFollowing, setIsFollowing] = useState(false);
    const [isFollowedByUser, setIsFollowedByUser] = useState(false);
    const [isFollowLoading, setIsFollowLoading] = useState(false);

    // User content
    const [posts, setPosts] = useState([]);
    const [videos, setVideos] = useState([]);

    // Page states
    const [activeTab, setActiveTab] = useState("posts");
    const [searchTerm, setSearchTerm] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    // Get profile and content using the ID in the URL
    useEffect(() => {
        let isMounted = true;

        const fetchUserProfile = async () => {
            setIsLoading(true);
            setErrorMessage("");

            // Reset old data when the profile ID changes
            setProfile(null);
            setPosts([]);
            setVideos([]);
            setSearchTerm("");
            setActiveTab("posts");
            setIsFollowing(false);
            setIsFollowedByUser(false);

            try {
                // Get user profile
                const { data: profileData, error: profileError } =
                    await supabase
                        .from("profiles")
                        .select("id, username, avatar_url, bio, contributions, followers_count, following_count")
                        .eq("id", id)
                        .maybeSingle();

                if (profileError) throw profileError;

                if (!profileData) {
                    if (isMounted) {
                        setErrorMessage("هذا المستخدم غير موجود.");
                    }
                    return;
                }

                // Get user's posts
                const { data: postsData, error: postsError } =
                    await supabase
                        .from("posts")
                        .select(`
                            id,
                            user_id,
                            content,
                            created_at,
                            likes_count,
                            post_images (
                                id,
                                image_url,
                                display_order
                            )
                        `)
                        .eq("user_id", id)
                        .order("created_at", { ascending: false });

                if (postsError) throw postsError;

                // Get user's videos
                const { data: videosData, error: videosError } =
                    await supabase
                        .from("videos")
                        .select(`
                            id,
                            user_id,
                            title,
                            description,
                            video_url,
                            video_duration,
                            video_thumbnail_url,
                            created_at
                        `)
                        .eq("user_id", id)
                        .order("created_at", { ascending: false });

                if (videosError) throw videosError;

                if (isMounted) {
                    setProfile(profileData);
                    setPosts(postsData || []);
                    setVideos(videosData || []);
                }

                // Check whether I follow this user
                const { data: myFollow, error: myFollowError } = await supabase
                    .from("follows")
                    .select("id")
                    .eq("follower_id", user_id)
                    .eq("following_id", id)
                    .maybeSingle();

                if (myFollowError) throw myFollowError;

                // Check whether this user follows me
                const { data: theirFollow, error: theirFollowError } = await supabase
                    .from("follows")
                    .select("id")
                    .eq("follower_id", id)
                    .eq("following_id", user_id)
                    .maybeSingle();

                if (theirFollowError) throw theirFollowError;

                if (isMounted) {
                    setIsFollowing(!!myFollow);
                    setIsFollowedByUser(!!theirFollow);
                }

            } catch (error) {
                console.error("Error fetching user profile:", error);

                if (isMounted) {
                    setErrorMessage("حدث خطأ أثناء تحميل الملف الشخصي.");
                }

            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        fetchUserProfile();

        return () => {
            isMounted = false;
        };

    }, [user_id, id]);

    // Search inside the active tab
    const filteredPosts = posts.filter((post) =>
        (post.content || "")
            .toLowerCase()
            .includes(searchTerm.toLowerCase())
    );

    const filteredVideos = videos.filter((video) => {
        const title = (video.title || "").toLowerCase();
        const description = (video.description || "").toLowerCase();
        const search = searchTerm.toLowerCase();

        return title.includes(search) || description.includes(search);
    });

    // Format date
    const formatDate = (date) => {
        return new Date(date).toLocaleDateString("ar-EG", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    };

    // Format video duration
    const formatDuration = (duration) => {
        const totalSeconds = Number(duration) || 0;
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        return `${minutes}:${String(seconds).padStart(2, "0")}`;
    };

    // Follow or unfollow the profile owner
    const handleFollow = async () => {
        if (isFollowLoading || user_id === id) return;

        setIsFollowLoading(true);

        try {
            if (!isFollowing) {
                // Create a follow relationship
                const { error } = await supabase
                    .from("follows")
                    .insert({
                        follower_id: user_id,
                        following_id: id
                    });

                if (error) throw error;

                setIsFollowing(true);

                setProfile((currentProfile) => ({
                    ...currentProfile,
                    followers_count: (currentProfile.followers_count || 0) + 1
                }));
            } else {
                // Remove the follow relationship
                const { error } = await supabase
                    .from("follows")
                    .delete()
                    .eq("follower_id", user_id)
                    .eq("following_id", id);

                if (error) throw error;

                setIsFollowing(false);

                setProfile((currentProfile) => ({
                    ...currentProfile,
                    followers_count: Math.max(
                        (currentProfile.followers_count || 0) - 1,
                        0
                    )
                }));
            }
        } catch (error) {
            console.error("Error changing follow status:", error);
        } finally {
            setIsFollowLoading(false);
        }
    };

    if (isLoading) {
        return (
            <div className="user-profile-status">
                <LoaderCircle className="user-profile-loader" size={35} />
                <p>جارٍ تحميل الملف الشخصي...</p>
            </div>
        );
    }

    if (errorMessage || !profile) {
        return (
            <div className="user-profile-status">
                <UserRound size={45} />
                <h2>{errorMessage || "هذا المستخدم غير موجود."}</h2>
                <Link to="/" className="user-profile-back">
                    <ArrowLeft size={17} />
                    العودة للرئيسية
                </Link>
            </div>
        );
    }

    return (
        <div className="user-profile-page">

            {/* Profile Header */}
            <section className="public-profile-card">

                <div className="public-profile-cover"></div>

                <div className="public-profile-main">

                    <div className="public-profile-avatar">
                        <img
                            src={profile.avatar_url || "/default-avatar.png"}
                            alt={profile.username}
                        />
                    </div>

                    <div className="public-profile-info">
                        <h1>{profile.username || "مستخدم مداد"}</h1>

                        <p className="public-profile-username">
                            <UserRound size={15} />
                            {profile.username || "username"}
                        </p>

                        <p className="public-profile-bio">
                            {profile.bio || "لم تتم إضافة نبذة شخصية حتى الآن."}
                        </p>
                    </div>

                    {/* Follow and message buttons are hidden on my own profile */}
                    {user_id !== id && (
                        <div className="public-profile-actions">
                            {!isFollowing && (
                                <button
                                    type="button"
                                    className="public-follow-button"
                                    onClick={handleFollow}
                                    disabled={isFollowLoading}
                                >
                                    <UserPlus size={17} />
                                    {
                                    isFollowLoading ? <Loader size={17}/> : <>
                                    { isFollowedByUser ? "متابعة بالمثل" : "متابعة" }
                                    </>
                                    }
                                </button>
                            )}

                            {isFollowing && (
                                <>
                                    {
                                        isFollowLoading ? <></> : isFollowedByUser && (
                                                        <Link
                                                            to={`/chatting/${id}`}
                                                            className="public-message-button"
                                                        >
                                                            <MessageCircle size={17} />
                                                            رسالة
                                                        </Link>
                                                  )
                                
                                    }

                                    <button
                                        type="button"
                                        className="public-follow-button"
                                        onClick={handleFollow}
                                        disabled={isFollowLoading}
                                    >
                                    { isFollowLoading ? <Loader size={17} /> : <>
                                        <UserMinus size={17} />
                                        إلغاء المتابعة
                                    </> }
                                    </button>
                                </>
                            )}
                        </div>
                    )}

                </div>

                {/* Profile Statistics */}
                <div className="public-profile-stats">

                    <div className="public-stat-item">
                        <Users size={20} />
                        <div>
                            <strong>{profile.followers_count || 0}</strong>
                            <span>المتابعون</span>
                        </div>
                    </div>

                    <div className="public-stat-item">
                        <UserPlus size={20} />
                        <div>
                            <strong>{profile.following_count || 0}</strong>
                            <span>يتابع</span>
                        </div>
                    </div>

                    <div className="public-stat-item">
                        <FileText size={20} />
                        <div>
                            <strong>{profile.contributions || 0}</strong>
                            <span>المساهمات</span>
                        </div>
                    </div>

                </div>

            </section>

            {/* User Content */}
            <section className="user-content-section">

                <div className="user-content-heading">
                    <div>
                        <h2>محتوى المستخدم</h2>
                        <p>استكشف المنشورات والفيديوهات التي شاركها على مداد.</p>
                    </div>
                </div>

                {/* Tabs */}
                <div className="user-content-tabs">

                    <button
                        type="button"
                        className={activeTab === "posts" ? "active" : ""}
                        onClick={() => {
                            setActiveTab("posts");
                            setSearchTerm("");
                        }}
                    >
                        <FileText size={18} />
                        المنشورات
                        <span>{posts.length}</span>
                    </button>

                    <button
                        type="button"
                        className={activeTab === "videos" ? "active" : ""}
                        onClick={() => {
                            setActiveTab("videos");
                            setSearchTerm("");
                        }}
                    >
                        <Video size={18} />
                        الفيديوهات
                        <span>{videos.length}</span>
                    </button>

                </div>

                {/* Search */}
                <div className="user-content-search">
                    <Search size={19} />

                    <input
                        type="search"
                        placeholder={
                            activeTab === "posts"
                                ? "ابحث في منشورات المستخدم..."
                                : "ابحث في عناوين ووصف الفيديوهات..."
                        }
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                {/* Posts */}
                {activeTab === "posts" && (
                    <div className="public-posts-grid">

                        {filteredPosts.length > 0 ? (
                            filteredPosts.map((post) => (
                                <Link
                                    to={`/posts/${post.id}`}
                                    className="public-post-card"
                                    key={post.id}
                                >
                                    {post.post_images?.length > 0 && (
                                        <div className="public-post-images">
                                            {post.post_images
                                                .slice()
                                                .sort((a, b) =>
                                                    a.display_order - b.display_order
                                                )
                                                .slice(0, 3)
                                                .map((image) => (
                                                    <img
                                                        key={image.id}
                                                        src={image.image_url}
                                                        alt="Post"
                                                    />
                                                ))}
                                        </div>
                                    )}

                                    <div className="public-post-content">
                                        <p>
                                            {post.content || "منشور بدون نص"}
                                        </p>

                                        <div className="public-post-meta">
                                            <span>
                                                <CalendarDays size={14} />
                                                {formatDate(post.created_at)}
                                            </span>

                                            <span>
                                                <Heart size={14} />
                                                {post.likes_count || 0}
                                            </span>
                                        </div>
                                    </div>
                                </Link>
                            ))
                        ) : (
                            <div className="user-content-empty">
                                <FileText size={35} />
                                <h3>
                                    {searchTerm
                                        ? "لا توجد نتائج مطابقة"
                                        : "لا توجد منشورات حتى الآن"}
                                </h3>
                                <p>
                                    {searchTerm
                                        ? "جرب استخدام كلمات بحث مختلفة."
                                        : "لم يشارك هذا المستخدم أي منشورات بعد."}
                                </p>
                            </div>
                        )}

                    </div>
                )}

                {/* Videos */}
                {activeTab === "videos" && (
                    <div className="public-videos-grid">

                        {filteredVideos.length > 0 ? (
                            filteredVideos.map((video) => (
                                <Link
                                    to={`/long-videos/${video.id}`}
                                    className="public-video-card"
                                    key={video.id}
                                >
                                    <div className="public-video-thumbnail">
                                        <img
                                            src={
                                                video.video_thumbnail_url ||
                                                "/default-video.png"
                                            }
                                            alt={video.title}
                                        />

                                        <span className="public-video-duration">
                                            {formatDuration(video.video_duration)}
                                        </span>

                                        <div className="public-video-play">
                                            <Video size={24} />
                                        </div>
                                    </div>

                                    <div className="public-video-info">
                                        <h3>{video.title || "بدون عنوان"}</h3>

                                        <p>
                                            {video.description || "لا يوجد وصف للفيديو."}
                                        </p>

                                        <span className="public-video-date">
                                            <CalendarDays size={14} />
                                            {formatDate(video.created_at)}
                                        </span>
                                    </div>
                                </Link>
                            ))
                        ) : (
                            <div className="user-content-empty">
                                <Video size={35} />
                                <h3>
                                    {searchTerm
                                        ? "لا توجد نتائج مطابقة"
                                        : "لا توجد فيديوهات حتى الآن"}
                                </h3>
                                <p>
                                    {searchTerm
                                        ? "جرب استخدام كلمات بحث مختلفة."
                                        : "لم يشارك هذا المستخدم أي فيديوهات بعد."}
                                </p>
                            </div>
                        )}

                    </div>
                )}

            </section>

        </div>
    );
}
