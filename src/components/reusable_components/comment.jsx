import { useOutletContext } from "react-router-dom"
import { Trash, Edit, X, MessageCircle } from "lucide-react";
import { useState, useEffect } from 'react';
import { AddCommentValidation } from '../../functions/validation_functions';
import { supabase } from "../../supabaseClient";
import '../../styles/reusable_styles/comment.css'

export default function Comment({ avatar_url, username, comment_content, comment_id, comment_user_id='', videoId, replies, onDelete, onReply }) {
    const { user_id } = useOutletContext();
    const [newComment, setNewComment] = useState(comment_content);
    const [replyingCommentContent, setReplyingCommentContent] = useState('');
    const [newCommentError, setNewCommentError] = useState('');
    const [replyingCommentError, setReplyingCommentError] = useState('')
    const [display, setDisplay] = useState('none');
    const [commentDeletingDisplay, setCommentDeletingDisplay] = useState('none');
    const [commentReplyingDisplay, setcommentReplyingDisplay] = useState('none');
    const [updatingComment, setUpdatingComment] = useState(false);
    const [deletingComment, setDeletingComment] = useState(false);
    const [replyingComment, setReplyingComment] = useState(false);
    const [displayed_comment, setDisplayedComment] = useState(comment_content)
    const [showReplies, setShowReplies] = useState(false);

    useEffect(() => {
        const timerId = setTimeout(() => {
            setReplyingCommentError('');
        }, 2000);
        return () => clearTimeout(timerId);
    }, [replyingCommentError]);

    useEffect(() => {
        const timerId = setTimeout(() => {
            setNewCommentError('');
        }, 2000);
        return () => clearTimeout(timerId);
    }, [newCommentError]);

    const handleUpdatingComment = async (e) => {
        e.preventDefault();
        const updError = AddCommentValidation(newComment);
        if (updError) {
            setNewCommentError(updError)
        } else if (newComment === displayed_comment) {
            setNewCommentError("يجب ان يكون التعليق الجديد مختلف عن القديم");
            return;
        }

        setUpdatingComment(true);

        const { data, error } = await supabase.from('video_comments').update({ content: newComment }).eq('id', comment_id);
        if (error) {
            console.error(`error in updaing comment`, error.message);
            setNewCommentError('حدث خطأ ما, حاول مجددا')
            return;
        }


        setDisplay('none');
        setDisplayedComment(newComment);
        setUpdatingComment(false);

    }

const handleCommentDeleting = async () => {
    setDeletingComment(true);

    const { error } = await supabase
        .from('video_comments')
        .delete()
        .eq('id', comment_id);

    if (error) {
        console.error('Error in deleting comment:', error.message);
        setDeletingComment(false);
        setCommentDeletingDisplay('none');
        return;
    }

    onDelete(comment_id);

    setDeletingComment(false);
    setCommentDeletingDisplay('none');
};

const handleCommentReplying = async (e) => {
    e.preventDefault();

    // Validate reply
    const errors = AddCommentValidation(replyingCommentContent);

    if (errors) {
        setReplyingCommentError(errors);
        setReplyingComment(false);
        return;
    }

    setReplyingComment(true);
    setReplyingCommentError('');
    const { data, error } = await supabase
        .from('video_comments')
        .insert({
            video_id: videoId,
            user_id,
            content: replyingCommentContent.trim(),
            parent_comment_id: comment_id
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
        setReplyingCommentError('حدث خطأ أثناء إضافة الرد.');
        console.error(`error in adding reply`, error)
        setReplyingComment(false);
        return;
    }

    onReply(data)

    setReplyingCommentContent('');
    setcommentReplyingDisplay('none');
    setReplyingComment(false);
};

    return <>
    <div className="comment">
            <div className="comment-creator-info">
                <div className="creator-info" style={ { textAlign: "center" } }>
                 <img src={avatar_url} alt="" />
                 <p>{username}</p>
                </div>
                {
                comment_user_id == user_id ? <div className="decisions">
 
                      <Trash onClick={() => setCommentDeletingDisplay('flex')} />
                      <Edit onClick = {() => {setDisplay('flex')}} />

                </div> : <></>
                }
            </div>
            <div className="comment-content">
               <button
                   className="reply-comment-btn"
                   onClick={() => setcommentReplyingDisplay('flex')}
               >
                   <MessageCircle size={15} />
                   <span>رد</span>
               </button>
                <p>{displayed_comment}</p>
            </div>
        {/* Replies Section */}
        {replies?.length > 0 && (
            <div className="comment-replies-section">
        
                <button
                    className="toggle-replies-btn"
                    onClick={() => setShowReplies(prev => !prev)}
                >
                    {showReplies
                        ? 'إخفاء الردود'
                        : `عرض الردود (${replies.length})`
                    }
                </button>
        
                {showReplies && (
                    <div className="comment-replies-list">
        
                        {replies.map(reply => (
                            <div className="comment-reply" key={reply.id}>
        
                                <div className="reply-creator-info">
                                    <img
                                        src={reply.profiles?.avatar_url || '/default-avatar.png'}
                                        alt=""
                                    />
        
                                    <p>
                                        {reply.profiles?.username || 'مستخدم'}
                                    </p>
                                </div>
        
                                <p className="reply-content">
                                    {reply.content}
                                </p>
        
                            </div>
                        ))}
        
                    </div>
                )}
        
            </div>
        )}
        </div>
        <div className="comment-editing" style={{ display: display }}>
            <h2>عدل تعليقك</h2>
            <X style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                color: 'white',
                cursor: 'pointer'
            }} size={20} onClick={() => !updatingComment ? setDisplay('none') : ''}></X>
            <form onSubmit={!updatingComment ? handleUpdatingComment : (e) => e.preventDefault()}>
                <input type="text" name="new_comment" value={newComment} onChange={(e) => {setNewComment(e.target.value)}} placeholder="اكتب تعليقا جديدا" />
                <input type="submit" value="عدل التعليق" />
                {updatingComment && <svg width="50" height="50" viewBox="0 0 50 50" role="status" aria-label="Loading" style={{ width: '100%', textAlign: "center" }}>
                 <circle cx="25" cy="25" r="20" fill="none" stroke="#e0e0e0" stroke-width="5" />
                 <path fill="none" stroke="#3498db" stroke-width="5" stroke-linecap="round" d="M25 5 A20 20 0 0 1 45 25">
                   <animateTransform
                     attributeName="transform"
                     type="rotate"
                     from="0 25 25"
                     to="360 25 25"
                     dur="1s"
                     repeatCount="indefinite" />
                 </path>
               </svg>}
                {newCommentError && <div className="new-comment-error">
                    <p>{newCommentError}</p>
                </div>}
            </form>
        </div>
        <div className="comment-deleting" style={{ display: commentDeletingDisplay }}>
            <h2>هل انت متأكد انك تريد حذف التعليق؟</h2>
            <button disabled={deletingComment} onClick={handleCommentDeleting}>حذف التعليق</button>
            {deletingComment && <svg width="50" height="50" viewBox="0 0 50 50" role="status" aria-label="Loading" style={{ width: '100%', textAlign: "center" }}>
                 <circle cx="25" cy="25" r="20" fill="none" stroke="#e0e0e0" stroke-width="5" />
                 <path fill="none" stroke="#3498db" stroke-width="5" stroke-linecap="round" d="M25 5 A20 20 0 0 1 45 25">
                   <animateTransform
                     attributeName="transform"
                     type="rotate"
                     from="0 25 25"
                     to="360 25 25"
                     dur="1s"
                     repeatCount="indefinite" />
                 </path>
               </svg>}
            <X style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                color: 'white',
                cursor: 'pointer'
            }} size={20} onClick={() => !deletingComment ? setCommentDeletingDisplay('none') : ''}></X>
        </div>
        <div className="comment-replying" style={{display: commentReplyingDisplay}} >
            <h2>رد على التعليق</h2>
            <X style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                color: 'white',
                cursor: 'pointer'
            }} size={20} onClick={() => !replyingComment ? setcommentReplyingDisplay('none') : ''}></X>
            <form onSubmit={!replyingComment ? handleCommentReplying : (e) => e.preventDefault()}>
                <input type="text" name="new_comment" value={replyingCommentContent} onChange={(e) => {setReplyingCommentContent(e.target.value)}} placeholder="رد على التعليق" />
                <input type="submit" value="رد على التعليق" />
                {replyingComment && <svg width="50" height="50" viewBox="0 0 50 50" role="status" aria-label="Loading" style={{ width: '100%', textAlign: "center" }}>
                 <circle cx="25" cy="25" r="20" fill="none" stroke="#e0e0e0" stroke-width="5" />
                 <path fill="none" stroke="#3498db" stroke-width="5" stroke-linecap="round" d="M25 5 A20 20 0 0 1 45 25">
                   <animateTransform
                     attributeName="transform"
                     type="rotate"
                     from="0 25 25"
                     to="360 25 25"
                     dur="1s"
                     repeatCount="indefinite" />
                 </path>
               </svg>}
                {replyingCommentError && <div className="new-comment-error">
                    <p>{replyingCommentError}</p>
                </div>}
            </form>
        </div>
        </>
}