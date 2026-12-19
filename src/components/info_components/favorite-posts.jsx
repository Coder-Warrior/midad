
import { useState, useEffect } from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import { supabase } from '../../supabaseClient';

import PostCard from '../reusable_components/post_card.jsx';

import {
    Bookmark,
    FileText,
    LoaderCircle,
    AlertCircle
} from 'lucide-react';

import '../../styles/info_styles/posts.css';
import '../../styles/info_styles/favorite_posts.css';

export default function FavoritePosts() {
    const location = useLocation();

    const passedUserId = location.state?.user_id;

    const [userId, setUserId] = useState(null);
    const [username, setUsername] = useState('');
    const [avatarUrl, setAvatarUrl] = useState('');

    const [posts, setPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(false);
    const [notAuthenticated, setNotAuthenticated] = useState(false);

    useEffect(() => {
        let ignore = false;

        const fetchFavoritePosts = async () => {
            setIsLoading(true);
            setError(false);

            try {
                // Get authenticated user
                const {
                    data: { user },
                    error: authError
                } = await supabase.auth.getUser();

                if (ignore) return;

                if (authError || !user) {
                    setNotAuthenticated(true);
                    setIsLoading(false);
                    return;
                }

                // Validate navigation state
                if (passedUserId && passedUserId !== user.id) {
                    setError(true);
                    setIsLoading(false);
                    return;
                }

                const currentUserId = user.id;

                setUserId(currentUserId);

                // Fetch favorites and current user profile
                const [favoritesResult, profileResult] = await Promise.all([
                    supabase
                        .from('post_favorites')
                        .select(`
                            post_id,
                            created_at,
                            posts (
                                id,
                                user_id,
                                content,
                                created_at,
                                likes_count,
                                profiles (
                                    username,
                                    avatar_url
                                ),
                                post_images (
                                    id,
                                    image_url,
                                    display_order
                                )
                            )
                        `)
                        .eq('user_id', currentUserId)
                        .order('created_at', { ascending: false }),

                    supabase
                        .from('profiles')
                        .select('username, avatar_url')
                        .eq('id', currentUserId)
                        .single()
                ]);

                if (ignore) return;

                if (favoritesResult.error) {
                    console.error(
                        'Error fetching favorite posts:',
                        favoritesResult.error.message
                    );

                    setError(true);
                    setIsLoading(false);
                    return;
                }

                if (profileResult.error) {
                    console.error(
                        'Error fetching profile:',
                        profileResult.error.message
                    );
                } else {
                    setUsername(profileResult.data.username || '');
                    setAvatarUrl(profileResult.data.avatar_url || '');
                }

                // Extract posts from favorites
                const favoritePosts = (favoritesResult.data || [])
                    .map(item => item.posts)
                    .filter(Boolean);

                setPosts(favoritePosts);

            } catch (err) {
                console.error('Unexpected error:', err);

                if (!ignore) {
                    setError(true);
                }
            } finally {
                if (!ignore) {
                    setIsLoading(false);
                }
            }
        };

        fetchFavoritePosts();

        return () => {
            ignore = true;
        };

    }, [passedUserId]);

    // Authentication
    if (notAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // Loading
    if (isLoading) {
        return (
            <div className="favorite-posts-loading">
                <LoaderCircle className="spin" size={32} />
                <p>جاري تحميل منشوراتك المفضلة...</p>
            </div>
        );
    }

    return (
        <main className="posts-page favorite-posts-page" dir="rtl">

            <header className="posts-page-header">
                <div>
                    <span className="posts-eyebrow">
                        مكتبتك الشخصية
                    </span>

                    <h1>المنشورات المفضلة</h1>

                    <p>
                        جميع المنشورات التي اخترت الاحتفاظ بها للرجوع إليها لاحقًا.
                    </p>
                </div>

                <div className="posts-header-icon">
                    <Bookmark size={27} />
                </div>
            </header>

            <section className="posts-feed">

                {error ? (
                    <div className="favorite-posts-message">
                        <AlertCircle size={35} />

                        <h3>تعذر تحميل المنشورات</h3>

                        <p>
                            حدث خطأ أثناء جلب منشوراتك المفضلة.
                            حاول تحديث الصفحة.
                        </p>
                    </div>
                ) : posts.length > 0 ? (
                    posts.map(post => (
                        <PostCard
                            key={post.id}
                            post={post}
                            user_id={userId}
                            username={username}
                            avatar_url={avatarUrl}
                            onFavoriteChange={(postId, isFavorite) => {
                                if (!isFavorite) {
                                    setPosts(prev =>
                                        prev.filter(item => item.id !== postId)
                                    );
                                }
                            }}
                        />
                    ))
                ) : (
                    <div className="favorite-posts-message">
                        <div className="favorite-posts-empty-icon">
                            <FileText size={35} />
                        </div>

                        <h3>لا توجد منشورات مفضلة</h3>

                        <p>
                            عندما تحفظ منشورًا في المفضلة،
                            ستجده هنا ويمكنك الرجوع إليه في أي وقت.
                        </p>
                    </div>
                )}

            </section>

        </main>
    );
}
