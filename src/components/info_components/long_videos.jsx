
import '../../styles/info_styles/long_videos.css';
import { useState, useEffect } from 'react';
import { useParams, useOutletContext, useNavigate } from 'react-router-dom';
import { supabase } from '../../supabaseClient';
import Loading from '../reusable_components/loading.jsx';
import NotFound from '../reusable_components/not_found.jsx';
import MidadVideoPlayer from '../special_components/video_player.jsx';
import VideoCard from '../reusable_components/long_video_card.jsx';
import { ThumbsUp, Eye, Star } from 'lucide-react';
import { AddCommentValidation } from '../../functions/validation_functions.js';
import Comment from '../reusable_components/comment.jsx';

export default function LongVideos() {
    const [videos, setVideos] = useState([]);
    const [intendedVideo, setIntendedVideo] = useState(null);
    const [loading, setIsLoading] = useState(true);

    const [user_liked, setUserLiked] = useState(false);
    const [likes_number, set_likes_number] = useState(0);
    const [views_number, set_views_number] = useState(0);
    const [likeLoading, setLikeLoading] = useState(false);
    const [newComment, setNewComment] = useState('');
    const [newCommentError, setNewCommentError] = useState('')
    const [videoComments, setVideoComments] = useState([]);
    const [userMarkedAsFavorite, setUserMarkedAsFavorite]  = useState(false);

    const { videoId } = useParams();
    const { user_id } = useOutletContext();

    const navigate = useNavigate();

    // Fetch all videos
    useEffect(() => {
        let cancelled = false;

        async function fetchVideos() {
            const { data, error } = await supabase
                .from('videos')
                .select(`
                    *,
                    profiles!videos_user_id_fkey (
                        username,
                        avatar_url
                    )
                `);

            if (cancelled) return;

            if (error) {
                console.error('Failed to fetch videos:', error.message);
                return;
            }

            setVideos(data || []);
        }

        fetchVideos();

        return () => {
            cancelled = true;
        };
    }, []);

useEffect(() => {
    let ignore = false;

    async function getIntendedVideo() {
        setIsLoading(true);

        // Reset states
        setIntendedVideo(null);
        setUserLiked(false);
        set_likes_number(0);
        set_views_number(0)
        setLikeLoading(false);
        setVideoComments([]);
        setUserMarkedAsFavorite(false);
        
        try {
            // 1. Fetch video
            const { data: videoData, error: videoError } = await supabase
                .from('videos')
                .select(`
                    *,
                    profiles!videos_user_id_fkey (
                        id,
                        username,
                        avatar_url
                    )
                `)
                .eq('id', videoId)
                .maybeSingle();

            if (ignore) return;

            if (videoError || !videoData) {
                console.error('Video not found:', videoError?.message);
                return;
            }

            setIntendedVideo(videoData);
            set_likes_number(videoData.likes_count || 0);
            set_views_number(videoData.views_count || 0)

            // 2. Fetch user's like status
            if (user_id) {
                const { data: likeData, error: likeError } = await supabase
                    .from('videos_likes')
                    .select('id')
                    .eq('video_id', videoId)
                    .eq('user_id', user_id)
                    .maybeSingle();

                if (ignore) return;

                if (likeError) {
                    console.error('Failed to fetch like status:', likeError.message);
                } else {
                    setUserLiked(!!likeData);
                }
            }

            // 3. Fetch video comments
            if (user_id) {
               const { data: commentsData, error: commentsError } = await supabase
                   .from('video_comments')
                   .select(`
                       *,
                       profiles (
                           username,
                           avatar_url
                       )
                   `)
                   .eq('video_id', videoId)
                   .order('created_at', { ascending: true });
               

                if (ignore) return;

                if (commentsError) {
                    console.error('Failed to fetch comments:', commentsError.message);
                } else {
                const rootComments = commentsData.filter(
                     comment => comment.parent_comment_id === null
                );
                 
                 const commentsWithReplies = rootComments.map(comment => ({
                     ...comment,
                     replies: commentsData.filter(
                         reply => reply.parent_comment_id === comment.id
                     )
                 }));
                 
                 setVideoComments(commentsWithReplies);
                }
            }

            // 4. Fetch favorite state
            if (user_id) {
                const { data, error } = await supabase.from('video_favorites')
                .select('*')
                .eq('video_id', videoData.id)
                .eq('user_id', user_id);

                if (ignore) return;

                if (error) {
                    console.error(`error in fetching favorite state--> `, error.message);
                }
                
                if (data.length > 0) {
                    setUserMarkedAsFavorite(true);
                }
            }

        } catch (error) {
            if (!ignore) {
                console.error('Unexpected error:', error);
            }
        } finally {
            if (!ignore) {
                setIsLoading(false);
            }
        }
    }

    getIntendedVideo();

    return () => {
        ignore = true;
    };

}, [videoId, user_id]);

    useEffect(() => {
  if (!newCommentError) return;

  const timerId = setTimeout(() => {
    setNewCommentError('');
  }, 2000);

  return () => clearTimeout(timerId);
  }, [newCommentError]);

    // Handle Like
const handleLike = async () => {
    if (likeLoading || !user_id || user_liked) return;

    setLikeLoading(true);

    const currentVideoId = videoId;

    setUserLiked(true);
    set_likes_number(prev => prev + 1);

    try {
        const { error } = await supabase
            .from('videos_likes')
            .insert({
                user_id,
                video_id: currentVideoId
            });

        if (error) throw error;

    } catch (error) {
        console.error('Error during liking:', error.message);

        if (currentVideoId === videoId) {
            setUserLiked(false);
            set_likes_number(prev => Math.max(0, prev - 1));
        }
    } finally {
        setLikeLoading(false);
    }
};

    // Handle Dislike
    
const handleDislike = async () => {
    if (likeLoading || !user_id || !user_liked) return;

    setLikeLoading(true);

    const currentVideoId = videoId;

    setUserLiked(false);
    set_likes_number(prev => Math.max(0, prev - 1));

    try {
        const { error } = await supabase
            .from('videos_likes')
            .delete()
            .eq('video_id', currentVideoId)
            .eq('user_id', user_id);

        if (error) throw error;

    } catch (error) {
        console.error('Error during disliking:', error.message);

        if (currentVideoId === videoId) {
            setUserLiked(true);
            set_likes_number(prev => prev + 1);
        }
    } finally {
        setLikeLoading(false);
    }
};

const handleNewComment = async (e) => {
    e.preventDefault();
    const addingCommentError = AddCommentValidation(newComment);
    if (addingCommentError) {
        setNewCommentError(addingCommentError)
        return;
    }

    const typed_comment = newComment;
    setNewComment('');

    const { data, error } = await supabase
        .from('video_comments')
        .insert({
            video_id: videoId,
            user_id: user_id,
            content: typed_comment
        })
        .select(`
            *,
            profiles (
                username,
                avatar_url
            )
        `)
        .single();

    if (error) {
        console.error('error in adding new comment', error.message);
        return;
    }

    setVideoComments(prevComments => [
        data,
        ...prevComments
    ]);
}

const handleFavorites = async () => {
    if (userMarkedAsFavorite) {
    const { data, error } = await supabase.from('video_favorites').delete()
    .eq('video_id', videoId)
    .eq('user_id', user_id);
    
    if (error) {
        console.log(error.message);
        return;
    }
    } else {
    const { data, error } = await supabase.from('video_favorites').insert({
        user_id,
        video_id: videoId,
    });
    if (error) {
        console.log(error.message);
        return;
    }
    }
}

    // Render
    if (loading) return <Loading />;
    if (!intendedVideo) return <NotFound />;

    return (
        <div className="long-videos-container">

            {/* Main Video Section */}
            <div className="video-section">

                <div className="video-primary-info">

                    <MidadVideoPlayer
                        key={intendedVideo.id}
                        videoUrl={intendedVideo.video_url}
                        videoId={videoId}
                    />

                    <div className="info-content">

                        <div className="video-owner-info">

                            <div className="likes-and-views" style={{ display: 'flex', gap: '10px' }}>
                                <div
                                className="likes"
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '5px'
                                }}
                            >
                                <ThumbsUp
                                    onClick={() => {
                                        if (likeLoading) return;

                                        user_liked
                                            ? handleDislike()
                                            : handleLike();
                                    }}
                                    style={{
                                        color: user_liked ? '#1a5b92' : 'black',
                                        cursor: likeLoading ? 'not-allowed' : 'pointer',
                                        opacity: likeLoading ? 0.6 : 1
                                    }}
                                    className="like-button"
                                />

                                <span>{likes_number}</span>
                            </div>

                            <div
                                className="views"
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '5px',
                                    textAlign: 'center'
                                }}
                            >
                                <Eye
                                    onClick={() => {
                                        if (likeLoading) return;

                                        user_liked
                                            ? handleDislike()
                                            : handleLike();
                                    }}
                                />

                                <span>{views_number}</span>
                            </div>
                            </div>

                            <div className="owner-avatar-and-name">
                            <button className="avatar-button" style={{ cursor: 'pointer' }} onClick={() => { navigate(`/user-profile/${intendedVideo.profiles.id}`) }}>
                                <div className="avatar">
                                <img
                                    src={intendedVideo.profiles?.avatar_url}
                                    alt="Owner Avatar"
                                />
                                <h3>
                                    {intendedVideo.profiles?.username}
                                </h3>
                                </div>
                                </button>
                                <div
                                className="favorite"
                                style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '5px',
                                    textAlign: 'center',
                                    cursor: 'pointer',
                                    marginTop: '10px'
                                }}
                            >
                                <Star
                                    onClick={() => {
                                        handleFavorites();
                                        setUserMarkedAsFavorite(prev => !prev);
                                    }}
                                    style={{ color: userMarkedAsFavorite ? '#d5d535' : '' }}
                                />

                            </div>
                            </div>

                        </div>

                        <h2>{intendedVideo.title}</h2>

                    </div>
                </div>

                {/* Video Description */}
                <div className="video-secondary-info">
                    <h2>وصف الفيديو:</h2>
                    <p>{intendedVideo.description}</p>
                </div>

                <div className="video-comments">
                    <div className="title">
                        <h3>التعليقات</h3>
                      <div className="adding-new-comment">
                          <form onSubmit={handleNewComment}>
                              <input
                                  type="text"
                                  name="comment"
                                  placeholder="اكتب تعليقك هنا..."
                                  value={newComment}
                                  onChange={(e) => setNewComment(e.target.value)}
                              />
                      
                              <input type="submit" value="أضف تعليقًا" />
                          </form>
                              { newCommentError && <p className='new-comment-error'>{newCommentError}</p> }
                      </div>
                        <div className="content">
                            {
                                videoComments.filter(comment => comment.user_id == user_id).map(comment => {
                                     return <Comment
                                     key={comment.id}
                                     avatar_url={comment.profiles?.avatar_url}
                                     username={comment.profiles?.username}
                                     comment_content={comment.content}
                                     comment_user_id={comment.user_id}
                                     comment_id={comment.id}
                                     videoId={videoId}
                                     replies={comment.replies}
                                     onDelete={(deletedId) => {
                                         setVideoComments(prev =>
                                             prev.filter(comment => comment.id !== deletedId)
                                         );
                                     }}
                                     onReply={(newReply) => {
                                         setVideoComments(prev =>
                                             prev.map(sub_comment =>
                                                 sub_comment.id === comment.id
                                                     ? {
                                                         ...sub_comment,
                                                         replies: [...(sub_comment.replies || []), newReply]
                                                     }
                                                     : sub_comment
                                             )
                                         );
                                     }}
                                 />
                                })
                            }
                            {
                                videoComments.filter(comment => comment.user_id !== user_id).map(comment => {
                                    return <Comment 
                                    avatar_url={comment.profiles.avatar_url} 
                                    username={comment.profiles.username} 
                                    comment_content={comment.content}
                                    comment_user_id={comment.user_id}
                                    comment_id={comment.id}
                                    replies={comment.replies}
                                    videoId={videoId}
                                    onReply={(newReply) => {
                                         setVideoComments(prev =>
                                             prev.map(sub_comment =>
                                                 sub_comment.id === comment.id
                                                     ? {
                                                         ...sub_comment,
                                                         replies: [...(sub_comment.replies || []), newReply]
                                                     }
                                                     : sub_comment
                                             )
                                         );
                                     }}
                                />
                                })
                            }
                        </div>
                    </div>
                </div>

            </div>

            {/* Recommended Videos */}
            <div className="secondary-section">

                <h2>قد يثير إعجابك!</h2>

                {videos
                    .filter(video => video.id !== intendedVideo.id)
                    .map(video => (
                        <VideoCard
                            key={video.id}
                            title={video.title}
                            thumbnail={video.video_thumbnail_url}
                            duration={video.video_duration}
                            creator={video.profiles?.username}
                            avatar={video.profiles?.avatar_url}
                            date={video.created_at}
                            views={video.views_count}
                            the_video_id={video.id}
                        />
                    ))}

            </div>

        </div>
    );
}
