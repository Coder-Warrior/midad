
import { useState, useEffect } from 'react';

import {
    Heart,
    MessageCircle,
    Send,
    MoreHorizontal,
    Trash,
    Edit,
    X,
    Check,
    AlertCircle,
    LoaderCircle,
    ChevronDown,
    ChevronUp,
    Star
} from 'lucide-react';

import { supabase } from '../../supabaseClient';
import { useNavigate } from 'react-router-dom';

export default function PostCard({
    post,
    user_id,
    username,
    avatar_url
}) {

    const [liked, setLiked] = useState(false);
    const [likesCount, setLikesCount] = useState(post.likes_count ?? 0);
    const [likeLoading, setLikeLoading] = useState(false);

    const [showComment, setShowComment] = useState(false);
    const [comment, setComment] = useState('');
    const [postingComment, setPostingComment] = useState(false);

    const [loading, setLoading] = useState(true);
    const [comments, setComments] = useState([]);

    // Expanded replies
    const [expandedReplies, setExpandedReplies] = useState([]);

    // Edit comment states
    const [editingCommentId, setEditingCommentId] = useState(null);
    const [updatedComment, setUpdatedComment] = useState('');
    const [commentUpdatingError, setCommentUpdatingError] = useState('');
    const [updatingComment, setUpdatingComment] = useState(false);

    // Delete comment states
    const [deletingCommentId, setDeletingCommentId] = useState(null);
    const [commentDeletingError, setCommentDeletingError] = useState('');
    const [deletingComment, setDeletingComment] = useState(false);

    // Reply states
    const [replyingCommentId, setReplyingCommentId] = useState(null);
    const [replyContent, setReplyContent] = useState('');
    const [postingReply, setPostingReply] = useState(false);

    const [showImage, setShowImage] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);

    const [userMarkedAsFavorite, setUserMarkedAsFavorite]  = useState(false);
    
    const postImages = [...(post.post_images || [])].sort(
        (a, b) => a.display_order - b.display_order
    );

    const navigate = useNavigate();

    // Fetch post likes and comments and favorite state
    useEffect(() => {
        let ignore = false;

        const initializePost = async () => {
            setLoading(true);
            setLiked(false);
            setLikesCount(post.likes_count ?? 0);
            setComments([]);
            setExpandedReplies([]);
            setUserMarkedAsFavorite(false);

            try {
                const [likesResult, commentsResult, favResult] = await Promise.all([
                    supabase
                        .from('post_likes')
                        .select('id')
                        .eq('post_id', post.id)
                        .eq('user_id', user_id),

                    supabase
                        .from('post_comments')
                        .select(`
                            *,
                            profiles (
                                username,
                                avatar_url
                            )
                        `)
                        .eq('post_id', post.id)
                        .order('created_at', { ascending: true }),

                    supabase
                        .from('post_favorites')
                        .select('*')
                        .eq('post_id', post.id)
                        .eq('user_id', user_id)
                ]);

                if (ignore) return;

                if (likesResult.error) {
                    console.error(
                        'Error in checking like status:',
                        likesResult.error.message
                    );
                } else {
                    setLiked((likesResult.data || []).length > 0);
                }

                if (commentsResult.error) {
                    console.error(
                        'Error in fetching comments:',
                        commentsResult.error.message
                    );
                } else {
                    setComments(commentsResult.data || []);
                }

                if (favResult.error) {
                    console.error(`error in fetching FavResult--> `, favResult.error.message);
                }

                if (favResult.data.length > 0) {
                    setUserMarkedAsFavorite(true);
                }

            } catch (error) {
                console.error('Error initializing post:', error);

            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        };

        initializePost();

        return () => {
            ignore = true;
        };

    }, [post.id, post.likes_count, user_id]);

    const handleImageDisplay = (imageUrl) => {
    setSelectedImage(imageUrl);
    setShowImage(true);
};

const handleImageClose = () => {
    setShowImage(false);
    setSelectedImage(null);
};

    // Like post
    const handleLike = async () => {
        if (likeLoading) return;

        setLikeLoading(true);

        const { error } = await supabase
            .from('post_likes')
            .insert({
                post_id: post.id,
                user_id
            });

        if (error) {
            console.error('Error in making like:', error.message);
            setLikeLoading(false);
            return;
        }

        setLiked(true);
        setLikesCount(prev => prev + 1);
        setLikeLoading(false);
    };


    // Dislike post
    const handleDisLike = async () => {
        if (likeLoading) return;

        setLikeLoading(true);

        const { data, error } = await supabase
            .from('post_likes')
            .delete()
            .eq('post_id', post.id)
            .eq('user_id', user_id)
            .select('id')
            .maybeSingle();

        if (error) {
            console.error('Error in deleting Like:', error.message);
            setLikeLoading(false);
            return;
        }

        if (!data) {
            console.error('Like was not found or could not be deleted.');
            setLikeLoading(false);
            return;
        }

        setLiked(false);
        setLikesCount(prev => Math.max(0, prev - 1));
        setLikeLoading(false);
    };


    // Format date
    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('ar-EG', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };


    // Toggle replies visibility
    const toggleReplies = (commentId) => {
        setExpandedReplies(prev =>
            prev.includes(commentId)
                ? prev.filter(id => id !== commentId)
                : [...prev, commentId]
        );
    };


    // Add comment
    const handleCommentPosting = async (e) => {
        e.preventDefault();

        if (!comment.trim() || postingComment) return;

        setPostingComment(true);

        const { data, error } = await supabase
            .from('post_comments')
            .insert({
                post_id: post.id,
                user_id,
                content: comment.trim()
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
            console.error('Error in posting comment:', error.message);
            setPostingComment(false);
            return;
        }

        setComments(prev => [...prev, data]);
        setComment('');
        setPostingComment(false);
    };


    // Update comment
    const handleCommentUpdating = async (commentId, originalValue) => {
        if (updatingComment) return;

        const newContent = updatedComment.trim();

        setCommentUpdatingError('');

        if (newContent === originalValue) {
            setCommentUpdatingError('يجب أن يكون التعليق مختلفًا عن القديم.');
            return;
        }

        if (newContent.length < 3) {
            setCommentUpdatingError('يجب كتابة تعليق مكون من 3 أحرف على الأقل.');
            return;
        }

        setUpdatingComment(true);

        const { data, error } = await supabase
            .from('post_comments')
            .update({
                content: newContent
            })
            .eq('id', commentId)
            .eq('user_id', user_id)
            .select(`
                *,
                profiles (
                    username,
                    avatar_url
                )
            `)
            .maybeSingle();

        if (error) {
            console.error('Error in updating comment:', error.message);
            setCommentUpdatingError('حدث خطأ أثناء تحديث التعليق.');
            setUpdatingComment(false);
            return;
        }

        if (!data) {
            setCommentUpdatingError(
                'لم يتم العثور على التعليق أو لا تملك صلاحية تعديله.'
            );
            setUpdatingComment(false);
            return;
        }

        setComments(prev =>
            prev.map(item =>
                item.id === commentId
                    ? { ...item, ...data }
                    : item
            )
        );

        setUpdatingComment(false);
        setEditingCommentId(null);
        setUpdatedComment('');
    };


    // Confirm comment deletion
    const confirmCommentDeletion = async () => {
        if (!deletingCommentId || deletingComment) return;

        setDeletingComment(true);
        setCommentDeletingError('');

        const { data, error } = await supabase
            .from('post_comments')
            .delete()
            .eq('id', deletingCommentId)
            .eq('user_id', user_id)
            .select('id')
            .maybeSingle();

        if (error) {
            console.error('Error in deleting comment:', error.message);
            setCommentDeletingError('حدث خطأ أثناء حذف التعليق.');
            setDeletingComment(false);
            return;
        }

        if (!data) {
            setCommentDeletingError(
                'لم يتم العثور على التعليق أو لا تملك صلاحية حذفه.'
            );
            setDeletingComment(false);
            return;
        }

        // Remove the comment and its replies from local state
        setComments(prev =>
            prev.filter(item =>
                item.id !== deletingCommentId &&
                item.parent_comment_id !== deletingCommentId
            )
        );

        setExpandedReplies(prev =>
            prev.filter(id => id !== deletingCommentId)
        );

        setDeletingCommentId(null);
        setDeletingComment(false);
    };


    // Add reply
    const handleReplyPosting = async (e, commentID) => {
        e.preventDefault();

        const trimmedReply = replyContent.trim();

        if (trimmedReply.length < 3 || postingReply) return;

        setPostingReply(true);

        const { data, error } = await supabase
            .from('post_comments')
            .insert({
                post_id: post.id,
                user_id,
                content: trimmedReply,
                parent_comment_id: commentID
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
            console.error('Error posting reply:', error.message);
            setPostingReply(false);
            return;
        }

        setComments(prev => [...prev, data]);

        // Automatically expand replies after adding a new reply
        setExpandedReplies(prev =>
            prev.includes(commentID) ? prev : [...prev, commentID]
        );

        setReplyContent('');
        setReplyingCommentId(null);
        setPostingReply(false);
    };

    const handleFavorites = async () => {
    if (userMarkedAsFavorite) {
    const { data, error } = await supabase.from('post_favorites').delete()
    .eq('post_id', post.id)
    .eq('user_id', user_id);
    if (error) {
        console.log(error.message);
        return;
    }
    } else {
    const { data, error } = await supabase.from('post_favorites').insert({
        user_id,
        post_id: post.id,
    });
    if (error) {
        console.log(error.message);
        return;
    }
    }
}

    return (
        loading ? (
            <div className="post-loading">
                <LoaderCircle className="spin" size={28} />
            </div>
        ) : (
            <article className="post-card">

                {/* Post Header */}
                <header className="post-card-header">

                    <div className="post-author">

                        <button className="avatar-button" style={{ cursor: 'pointer' }} onClick={() => {navigate(`/user-profile/${post.user_id}`)}}>
                        <div className="post-avatar">
                            {avatar_url ? (
                                <img src={post.profiles.avatar_url} alt={username} />
                            ) : (
                                <span>{username?.charAt(0) || '?'}</span>
                            )}
                        </div>
                        </button>

                        <div className="post-author-info">
                            <h3>{post.profiles.username || 'مستخدم مداد'}</h3>
                            <span>{formatDate(post.created_at)}</span>
                        </div>

                    </div>

                    <button
                        className="post-more-button"
                        type="button"
                        aria-label="المزيد"
                    >
                        <MoreHorizontal size={22} />
                    </button>

                </header>


                {/* Post Content */}
                <div className="post-content">
                    <p>{post.content}</p>
                </div>


                {/* Post Images */}
                {postImages.length > 0 && (
                    <div className={`post-images-grid images-${postImages.length}`}>
                        {postImages.map((image, index) => (
                            <div className="post-image" key={image.id}>

                                <img
                                    src={image.image_url}
                                    alt={`صورة المنشور ${index + 1}`}
                                    loading="lazy"
                                    onClick={() => handleImageDisplay(image.image_url)}
                                    style={{ cursor: 'pointer' }}
                                />

                                {index === 3 && postImages.length > 4 && (
                                    <div className="post-more-images">
                                        +{postImages.length - 4}
                                    </div>
                                )}

                            </div>
                        ))}
                    </div>
                )}


                {/* Post Actions */}
                <div className="post-actions">

                    <div className="post-action-group">

                        <button
                            type="button"
                            className={`post-action ${liked ? 'liked' : ''}`}
                            onClick={!liked ? handleLike : handleDisLike}
                            disabled={likeLoading}
                        >
                            <Heart
                                size={20}
                                fill={liked ? 'currentColor' : 'none'}
                            />
                            <span>إعجاب</span>
                        </button>

                        <span className="post-likes-count">
                            {likesCount > 0 ? likesCount : ''}
                        </span>

                        <button
                            type="button"
                            className={`post-action ${showComment ? 'active' : ''}`}
                            onClick={() => setShowComment(prev => !prev)}
                        >
                            <MessageCircle size={20} />
                            <span>تعليق</span>
                            <span className="post-comment-count">
                                {comments.length}
                            </span>
                        </button>

                        <button
                            type="button"
                            className={`post-action ${showComment ? 'active' : ''}`}
                            onClick={() => {
                                handleFavorites();
                                setUserMarkedAsFavorite(prev => !prev);
                            }}
                        >
                            <Star size={20} style={{ color: userMarkedAsFavorite ? '#d5d535' : '' }} />
                        </button>

                    </div>

                    <span className="post-action-user">
                        {post.user_id === user_id ? 'منشورك' : 'منشور'}
                    </span>

                </div>


                {/* Comment Input */}
                {showComment && (
                    <form
                        className="post-comment-form"
                        onSubmit={handleCommentPosting}
                    >

                        <div className="post-comment-avatar">
                            {avatar_url ? (
                                <img src={avatar_url} alt={username} />
                            ) : (
                                <span>{username?.charAt(0) || '?'}</span>
                            )}
                        </div>

                        <input
                            type="text"
                            placeholder="اكتب تعليقًا..."
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                        />

                        <button
                            type="submit"
                            disabled={postingComment || !comment.trim()}
                            aria-label="إرسال التعليق"
                        >
                            {postingComment ? (
                                <LoaderCircle className="spin" size={22} />
                            ) : (
                                <Send size={19} />
                            )}
                        </button>

                    </form>
                )}


                {/* Comments Section */}
                {showComment && (
                    <section className="post-comments-section">

                        <div className="post-comments-header">
                            <h3>التعليقات</h3>
                            <span>{comments.length} تعليق</span>
                        </div>

                        <div className="post-comments-list">

                            {comments.filter(
                                item => item.parent_comment_id === null
                            ).length === 0 ? (

                                <div className="post-no-comments">
                                    <MessageCircle size={30} />
                                    <p>لا توجد تعليقات حتى الآن.</p>
                                    <span>كن أول من يشارك رأيه!</span>
                                </div>

                            ) : (

                                comments
                                    .filter(item => item.parent_comment_id === null)
                                    .map(item => {

                                        const replies = comments.filter(
                                            reply => reply.parent_comment_id === item.id
                                        );

                                        const isExpanded = expandedReplies.includes(item.id);

                                        return (
                                            <div
                                                className="post-comment-item"
                                                key={item.id}
                                            >

                                                <div className="post-comment-avatar">
                                                    {item.profiles?.avatar_url ? (
                                                        <img
                                                            src={item.profiles.avatar_url}
                                                            alt={item.profiles.username}
                                                        />
                                                    ) : (
                                                        <span>
                                                            {item.profiles?.username?.charAt(0) || '?'}
                                                        </span>
                                                    )}
                                                </div>


                                                <div className="post-comment-body">

                                                    <div className="post-comment-bubble">

                                                        <h4>
                                                            {item.profiles?.username || 'مستخدم مداد'}
                                                        </h4>

                                                        <p>{item.content}</p>

                                                    </div>

                                                    <div className="post-comment-meta">
                                                        <span>
                                                            {formatDate(item.created_at)}
                                                        </span>
                                                    </div>

                                                </div>


                                                {/* Comment Actions */}
                                                <div className="comment-actions">

                                                    {/* Edit and Delete: comment owner only */}
                                                    {item.user_id === user_id && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                className="edit-button"
                                                                onClick={() => {
                                                                    setEditingCommentId(item.id);
                                                                    setUpdatedComment(item.content);
                                                                    setCommentUpdatingError('');
                                                                }}
                                                                aria-label="تعديل التعليق"
                                                            >
                                                                <Edit size={17} />
                                                            </button>

                                                            <button
                                                                type="button"
                                                                className="delete-button"
                                                                onClick={() => setDeletingCommentId(item.id)}
                                                                aria-label="حذف التعليق"
                                                            >
                                                                <Trash size={17} />
                                                            </button>
                                                        </>
                                                    )}

                                                    {/* Reply: available to everyone */}
                                                    <button
                                                        type="button"
                                                        className="reply-button"
                                                        onClick={() => {
                                                            setReplyingCommentId(item.id);
                                                            setReplyContent('');
                                                        }}
                                                        aria-label="الرد على التعليق"
                                                    >
                                                        <MessageCircle size={17} />
                                                        <span>رد</span>
                                                    </button>

                                                </div>


                                                {/* Show / Hide Replies */}
                                                {replies.length > 0 && (
                                                    <button
                                                        type="button"
                                                        className="toggle-replies-button"
                                                        onClick={() => toggleReplies(item.id)}
                                                    >
                                                        {isExpanded ? (
                                                            <>
                                                                <ChevronUp size={17} />
                                                                <span>إخفاء الردود</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <ChevronDown size={17} />
                                                                <span>عرض الردود ({replies.length})</span>
                                                            </>
                                                        )}
                                                    </button>
                                                )}


                                                {/* Replies List */}
                                                {isExpanded && replies.length > 0 && (
                                                    <div className="comment-replies">

                                                        {replies.map(reply => (
                                                            <div
                                                                className="comment-reply-item"
                                                                key={reply.id}
                                                            >

                                                                <div className="reply-avatar">
                                                                    {reply.profiles?.avatar_url ? (
                                                                        <img
                                                                            src={reply.profiles.avatar_url}
                                                                            alt={reply.profiles.username}
                                                                        />
                                                                    ) : (
                                                                        <span>
                                                                            {reply.profiles?.username?.charAt(0) || '?'}
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                <div className="reply-content">

                                                                    <h4>
                                                                        {reply.profiles?.username || 'مستخدم مداد'}
                                                                    </h4>

                                                                    <p>{reply.content}</p>

                                                                    <span className="reply-date">
                                                                        {formatDate(reply.created_at)}
                                                                    </span>

                                                                </div>

                                                            </div>
                                                        ))}

                                                    </div>
                                                )}


                                                {/* Reply Modal */}
                                                {replyingCommentId === item.id && (
                                                    <div className="reply-modal-overlay" dir="rtl">

                                                        <div className="reply-modal">

                                                            <div className="reply-modal-header">
                                                                <h3>الرد على التعليق</h3>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setReplyingCommentId(null);
                                                                        setReplyContent('');
                                                                    }}
                                                                >
                                                                    <X size={21} />
                                                                </button>
                                                            </div>

                                                            <p className="reply-modal-to">
                                                                الرد على {item.profiles?.username || 'مستخدم مداد'}
                                                            </p>

                                                            <textarea
                                                                placeholder="اكتب ردك هنا..."
                                                                value={replyContent}
                                                                onChange={(e) => setReplyContent(e.target.value)}
                                                                rows={4}
                                                                autoFocus
                                                            />

                                                            <div className="reply-modal-actions">

                                                                <button
                                                                    type="button"
                                                                    className="reply-submit"
                                                                    disabled={postingReply || replyContent.trim().length < 3}
                                                                    onClick={(e) => handleReplyPosting(e, item.id)}
                                                                >
                                                                    {postingReply ? (
                                                                        <LoaderCircle className="spin" size={19} />
                                                                    ) : (
                                                                        <>
                                                                            <Send size={17} />
                                                                            إرسال الرد
                                                                        </>
                                                                    )}
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="reply-cancel"
                                                                    onClick={() => {
                                                                        setReplyingCommentId(null);
                                                                        setReplyContent('');
                                                                    }}
                                                                >
                                                                    إلغاء
                                                                </button>

                                                            </div>

                                                        </div>

                                                    </div>
                                                )}


                                                {/* Edit Comment Modal */}
                                                {editingCommentId === item.id && (
                                                    <div className="edit-div-overlay">

                                                        <div className="edit-div" dir="rtl">

                                                            <div className="edit-div-header">
                                                                <h3>تعديل التعليق</h3>

                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        setEditingCommentId(null);
                                                                        setCommentUpdatingError('');
                                                                    }}
                                                                >
                                                                    <X size={20} />
                                                                </button>
                                                            </div>

                                                            <div className="edit-div-content">

                                                                <label htmlFor={`edit-comment-${item.id}`}>
                                                                    محتوى التعليق
                                                                </label>

                                                                <textarea
                                                                    id={`edit-comment-${item.id}`}
                                                                    placeholder="اكتب تعليقك الجديد..."
                                                                    value={updatedComment}
                                                                    onChange={(e) => {
                                                                        setUpdatedComment(e.target.value);
                                                                        setCommentUpdatingError('');
                                                                    }}
                                                                />

                                                            </div>

                                                            {commentUpdatingError && (
                                                                <div className="comment-updatingerror" dir="rtl">

                                                                    <div className="comment-updatingerror-icon">
                                                                        <AlertCircle size={21} />
                                                                    </div>

                                                                    <div className="comment-updatingerror-content">
                                                                        <h4>فشل تحديث التعليق</h4>
                                                                        <p>{commentUpdatingError}</p>
                                                                    </div>

                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setCommentUpdatingError('')}
                                                                        aria-label="إغلاق"
                                                                    >
                                                                        <X size={18} />
                                                                    </button>

                                                                </div>
                                                            )}

                                                            <div className="edit-div-actions">

                                                                <button
                                                                    type="button"
                                                                    className="edit-cancel-btn"
                                                                    disabled={updatingComment}
                                                                    onClick={() => {
                                                                        setEditingCommentId(null);
                                                                        setCommentUpdatingError('');
                                                                    }}
                                                                >
                                                                    إلغاء
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="edit-save-btn"
                                                                    disabled={updatingComment}
                                                                    onClick={() => handleCommentUpdating(item.id, item.content)}
                                                                >
                                                                    {updatingComment ? (
                                                                        <LoaderCircle className="spin" size={20} />
                                                                    ) : (
                                                                        <>
                                                                            <Check size={18} />
                                                                            <span>تعديل التعليق</span>
                                                                        </>
                                                                    )}
                                                                </button>

                                                            </div>

                                                        </div>

                                                    </div>
                                                )}


                                                {/* Delete Comment Modal */}
                                                {deletingCommentId === item.id && (
                                                    <div className="delete-div-overlay">

                                                        <div className="delete-div" dir="rtl">

                                                            <div className="delete-div-icon">
                                                                <AlertCircle size={30} />
                                                            </div>

                                                            <div className="delete-div-content">
                                                                <h3>حذف التعليق</h3>
                                                                <p>
                                                                    هل أنت متأكد أنك تريد حذف هذا التعليق؟
                                                                    لا يمكن التراجع عن هذا الإجراء.
                                                                </p>
                                                            </div>

                                                            {commentDeletingError && (
                                                                <div className="comment-deleting-error">
                                                                    <AlertCircle size={18} />
                                                                    <p>{commentDeletingError}</p>
                                                                </div>
                                                            )}

                                                            <div className="delete-div-actions">

                                                                <button
                                                                    type="button"
                                                                    className="delete-confirm-btn"
                                                                    onClick={confirmCommentDeletion}
                                                                    disabled={deletingComment}
                                                                >
                                                                    {deletingComment ? (
                                                                        <LoaderCircle className="spin" size={19} />
                                                                    ) : (
                                                                        <>
                                                                            <Trash size={17} />
                                                                            <span>حذف التعليق</span>
                                                                        </>
                                                                    )}
                                                                </button>

                                                                <button
                                                                    type="button"
                                                                    className="delete-cancel-btn"
                                                                    disabled={deletingComment}
                                                                    onClick={() => {
                                                                        setDeletingCommentId(null);
                                                                        setCommentDeletingError('');
                                                                    }}
                                                                >
                                                                    <X size={17} />
                                                                    <span>إلغاء</span>
                                                                </button>

                                                            </div>

                                                        </div>

                                                    </div>
                                                )}

                                            </div>
                                        );
                                    })
                            )}

                        </div>

                    </section>
                )}

                {
                    showImage && selectedImage && (
                        <div
                            className="image-display-container"
                            onClick={handleImageClose}
                        >
                            <button
                                className="image-display-close"
                                onClick={handleImageClose}
                                aria-label="Close image preview"
                            >
                                &times;
                            </button>
                
                            <img
                                src={selectedImage}
                                alt="Post preview"
                                className="image-display-preview"
                                onClick={(e) => e.stopPropagation()}
                            />
                        </div>
                    )
                }

            </article>
        )
    );
}
