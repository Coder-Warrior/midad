
import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';

import { supabase } from '../../supabaseClient'; // استخدم نفس مسار Supabase الموجود عندك
import VideoCard from '../reusable_components/long_video_card';

import '../../styles/info_styles/videos.css';
import '../../styles/info_styles/long_videos.css';

export default function Videos() {
    const [videos, setVideos] = useState([]);
    const [search, setSearch] = useState('');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let ignore = false;

        async function fetchVideos() {
            setIsLoading(true);
            setError('');

            const { data, error } = await supabase
                .from('videos')
                .select('*, profiles!videos_user_id_fkey(username, avatar_url)')
                .eq('video_type', 'long')
                .order('likes_count', { ascending: false })
                .order('created_at', { ascending: false });

            if (ignore) return;

            if (error) {
                console.error('Error fetching videos:', error.message);
                setError('حدث خطأ أثناء تحميل الفيديوهات.');
                setVideos([]);
            } else {
                setVideos(data || []);
            }

            setIsLoading(false);
        }

        fetchVideos();

        return () => {
            ignore = true;
        };
    }, []);

    // Filter videos by title
    const filteredVideos = videos.filter((video) =>
        video.title?.toLowerCase().includes(search.trim().toLowerCase())
    );

    return (
        <main className="videos-page" dir="rtl">

            <header className="videos-header">
                <div className="videos-heading">
                    <span className="videos-eyebrow">مداد للفيديوهات</span>
                    <h1>اكتشف الفيديوهات</h1>
                    <p>شاهد وشارك المعرفة مع مجتمع مداد.</p>
                </div>

                <div className="videos-search">
                    <Search size={21} />

                    <input
                        type="search"
                        placeholder="ابحث عن فيديو..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />

                </div>
            </header>

            <section className="videos-content">

                <div className="videos-section-heading">
                    <h2>الفيديوهات</h2>
                    {!isLoading && !error && (
                        <span>{filteredVideos.length} فيديو</span>
                    )}
                </div>

                {isLoading && (
                    <div className="videos-message">
                        جاري تحميل الفيديوهات...
                    </div>
                )}

                {!isLoading && error && (
                    <div className="videos-message videos-error">
                        {error}
                    </div>
                )}

                {!isLoading && !error && filteredVideos.length === 0 && (
                    <div className="videos-message">
                        {search
                            ? 'لم يتم العثور على فيديو بهذا الاسم.'
                            : 'لا توجد فيديوهات حتى الآن.'}
                    </div>
                )}

                {!isLoading && !error && filteredVideos.length > 0 && (
                    <div className="videos-grid">
                        {filteredVideos.map((video) => (
                            <VideoCard
                                key={video.id}
                                the_video_id={video.id}
                                title={video.title}
                                thumbnail={video.video_thumbnail_url}
                                duration={video.video_duration}
                                creator={video.profiles?.username || 'مستخدم مداد'}
                                avatar={video.profiles?.avatar_url}
                                date={video.created_at}
                            />
                        ))}
                    </div>
                )}

            </section>
        </main>
    );
}
