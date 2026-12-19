import { useEffect, useState } from 'react';
import { useLocation, Navigate } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import VideoCard from '../reusable_components/long_video_card.jsx';
import '../../styles/info_styles/favorite_videos.css';

export default function FavoriteVideos() {
    const location = useLocation();
    const passedUserId = location.state?.user_id;

    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [removingId, setRemovingId] = useState(null);
    const [isAuthenticated, setIsAuthenticated] = useState(null);

    useEffect(() => {
        let ignore = false;

        async function getFavoriteVideos() {
            try {
                setLoading(true);
                setError('');

                // Get the currently authenticated user
                const { data: { user }, error: authError } =
                    await supabase.auth.getUser();

                if (authError) throw authError;

                if (!user) {
                    setIsAuthenticated(false);
                    return;
                }  

                setIsAuthenticated(true);

                // Make sure the passed user ID belongs to the logged-in user
                if (passedUserId && passedUserId !== user.id) {
                    throw new Error('غير مسموح لك بعرض هذه الصفحة.');
                }

                // Get the user's favorite videos
                const { data, error: favoritesError } = await supabase
                    .from('video_favorites')
                    .select(`
                        video_id,
                        created_at,
                        videos (
                            id,
                            title,
                            video_type,
                            video_thumbnail_url,
                            video_duration,
                            views_count,
                            created_at,
                            profiles!videos_user_id_fkey (
                                username,
                                avatar_url
                            )
                        )
                    `)
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false });

                if (favoritesError) throw favoritesError;

                if (ignore) return;

                // Keep long videos only
                const favoriteVideos = (data || [])
                    .filter(item =>
                        item.videos &&
                        item.videos.video_type === 'long'
                    )
                    .map(item => item.videos);

                setVideos(favoriteVideos);

            } catch (err) {
                if (!ignore) {
                    console.error('Error fetching favorite videos:', err);
                    setError(err.message || 'حدث خطأ أثناء تحميل الفيديوهات.');
                }
            } finally {
                if (!ignore) setLoading(false);
            }
        }

        getFavoriteVideos();

        return () => {
            ignore = true;
        };
    }, [passedUserId]);

    // Remove a video from favorites
    const handleRemoveFavorite = async (videoId) => {
        try {
            setRemovingId(videoId);
            setError('');

            const { data: { user }, error: authError } =
                await supabase.auth.getUser();

            if (authError) throw authError;
            if (!user) throw new Error('يجب تسجيل الدخول أولاً.');

            const { error: deleteError } = await supabase
                .from('video_favorites')
                .delete()
                .eq('user_id', user.id)
                .eq('video_id', videoId);

            if (deleteError) throw deleteError;

            // Remove the video from the page immediately
            setVideos(prev =>
                prev.filter(video => video.id !== videoId)
            );

        } catch (err) {
            console.error('Error removing favorite video:', err);
            setError(err.message || 'حدث خطأ أثناء إزالة الفيديو.');
        } finally {
            setRemovingId(null);
        }
    };

    if (isAuthenticated === false) {
        return <Navigate to="/login" replace />;
    }

    if (loading) {
        return (
            <div className="favorite-videos-loading">
                جاري تحميل الفيديوهات المحفوظة...
            </div>
        );
    }

    return (
        <main className="favorite-videos-page">

            <header className="favorite-videos-header">
                <h2>الفيديوهات المحفوظة</h2>
                <p>الفيديوهات التي أضفتها إلى المفضلة</p>
            </header>

            {error && (
                <div className="favorite-videos-error">
                    {error}
                </div>
            )}

            {videos.length === 0 ? (
                <div className="favorite-videos-empty">
                    <h3>لا توجد فيديوهات محفوظة</h3>
                    <p>الفيديوهات التي تضيفها إلى المفضلة ستظهر هنا.</p>
                </div>
            ) : (
                <div className="favorite-videos-grid">
                    {videos.map(video => (
                        <VideoCard
                            key={video.id}
                            the_video_id={video.id}
                            title={video.title}
                            thumbnail={video.video_thumbnail_url}
                            duration={video.video_duration}
                            creator={video.profiles?.username || 'مستخدم'}
                            avatar={video.profiles?.avatar_url}
                            views={video.views_count}
                            date={video.created_at}
                            onFavoriteChange={handleRemoveFavorite}
                            favoriteLoading={removingId === video.id}
                        />
                    ))}
                </div>
            )}

        </main>
    );
}