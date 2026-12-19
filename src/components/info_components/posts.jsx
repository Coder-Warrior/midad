
import { useState, useEffect } from 'react';
import { supabase } from '../../supabaseClient';
import { useOutletContext, useParams, Navigate } from 'react-router-dom';
import { LoaderCircle, FileText } from 'lucide-react';

import PostCard from '../reusable_components/post_card';
import '../../styles/info_styles/posts.css';

export default function Posts() {
    const [posts, setPosts] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);

    const { user_id, username, avatar_url } = useOutletContext();
    const { postId } = useParams()


useEffect(() => {
    let ignore = false;

    const fetchPosts = async () => {
        setIsLoading(true);
        setNotFound(false);

        const { data, error } = await supabase
            .from('posts')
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
                ),
                profiles (
                username,
                avatar_url
                )
            `)
            .order('created_at', { ascending: false });

        if (ignore) return;
        if (error) {
            console.error('Error fetching posts:', error.message);
            setIsLoading(false);
            return;
        }

        setPosts(data || []);
        setIsLoading(false);
    };

    const fetchPost = async () => {
        setIsLoading(true);
        setNotFound(false);

        const { data, error } = await supabase
            .from('posts')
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
                ),
                profiles (
                username,
                avatar_url
                )
            `)
            .eq('id', postId);

        if (ignore) return;

        if (error) {
            console.error('Error fetching one post:', error.message);
            setNotFound(true);
            setIsLoading(false);
            return;
        }

        if (!data?.length) {
            setNotFound(true);
            setIsLoading(false);
            return;
        }

        setPosts(data);
        setIsLoading(false);
    };

    if (postId === 'all') {
        fetchPosts();
    } else {
        fetchPost();
    }

    return () => {
        ignore = true;
    };

}, [postId]);


    if (isLoading) {
        return (
            <div className="posts-loading">
                <LoaderCircle size={32} className="loading-spinner" />
                <p>جاري تحميل المنشورات...</p>
            </div>
        );
    }

    if (notFound) return <Navigate to="/not-found" replace={true} />

    return (
        <main className="posts-page" dir="rtl">

            <header className="posts-page-header">
                <div>
                    <span className="posts-eyebrow">مجتمع مداد</span>
                    <h1>المنشورات</h1>
                    <p>شارك أفكارك واكتشف ما يشاركه الآخرون.</p>
                </div>

                <div className="posts-header-icon">
                    <FileText size={27} />
                </div>
            </header>

            <section className="posts-feed">
                {posts.length ? (
                    posts.map(post => (
                        <PostCard
                            key={post.id}
                            post={post}
                            user_id={user_id}
                            username={username}
                            avatar_url={avatar_url}
                        />
                    ))
                ) : (
                    <div className="posts-empty">
                        <FileText size={42} />
                        <h3>لا توجد منشورات حتى الآن</h3>
                        <p>كن أول من يشارك معرفته مع مجتمع مداد.</p>
                    </div>
                )}
            </section>

        </main>
    );
}
