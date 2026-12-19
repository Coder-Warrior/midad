
import { useState, useEffect, useRef, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";

import {
    Search,
    FileText,
    Image as ImageIcon,
    Edit3,
    X,
    Save,
    LoaderCircle,
    CalendarDays,
    AlertCircle,
    Heart,
    MessageCircle,
    ImagePlus,
    Trash2
} from "lucide-react";

import { supabase } from "../../supabaseClient";
import "../../styles/editing_styles/my-posts.css";

export default function MyPosts() {

    const { user_id, username, avatar_url } = useOutletContext();

    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);

    const [search, setSearch] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Edit states
    const [editingPost, setEditingPost] = useState(null);
    const [editedContent, setEditedContent] = useState("");
    const [images, setImages] = useState([]);
    const [saving, setSaving] = useState(false);

    // Delete states
    const [deletingPost, setDeletingPost] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const previewUrls = useRef([]);

    // Clear messages automatically
    useEffect(() => {
        if (!error && !success) return;

        const timeout = setTimeout(() => {
            setError("");
            setSuccess("");
        }, 3500);

        return () => clearTimeout(timeout);
    }, [error, success]);

    // Clean preview URLs when component unmounts
    useEffect(() => {
        return () => {
            previewUrls.current.forEach(url => {
                URL.revokeObjectURL(url);
            });
        };
    }, []);

    // Get a readable error message
    function getErrorMessage(error) {

        console.error(error);

        if (
            error?.code === "42501" ||
            error?.status === 401 ||
            error?.status === 403
        ) {
            return "ليس لديك صلاحية لتنفيذ هذه العملية. تأكد من تسجيل الدخول.";
        }

        if (
            error?.code === "PGRST301" ||
            error?.code === "JWT expired" ||
            error?.message?.toLowerCase().includes("jwt")
        ) {
            return "انتهت جلسة تسجيل الدخول. سجل الدخول مرة أخرى.";
        }

        if (error?.code === "23503") {
            return "تعذر تنفيذ العملية بسبب ارتباط البيانات بعناصر أخرى.";
        }

        if (error?.message?.includes("row-level security")) {
            return "تم رفض العملية بواسطة نظام الحماية. تأكد من صلاحيات حسابك.";
        }

        return "حدث خطأ غير متوقع. حاول مرة أخرى.";
    }

    // Get storage file path from its public URL
    function getImagePath(imageUrl) {
        try {
            const url = new URL(imageUrl);

            const marker = "/storage/v1/object/public/posts_images/";
            const index = url.pathname.indexOf(marker);

            if (index === -1) return null;

            return decodeURIComponent(
                url.pathname.substring(index + marker.length)
            );

        } catch (error) {
            console.error("Invalid image URL:", error);
            return null;
        }
    }

    // Load posts
    useEffect(() => {

        if (!user_id) return;

        let ignore = false;

        async function fetchPosts() {

            setLoading(true);
            setError("");

            try {

                // Get user's posts
                const { data: postsData, error: postsError } =
                    await supabase
                        .from("posts")
                        .select(`
                            id,
                            user_id,
                            content,
                            created_at,
                            post_images (
                                id,
                                image_url,
                                display_order
                            )
                        `)
                        .eq("user_id", user_id)
                        .order("created_at", { ascending: false });

                if (postsError) throw postsError;

                if (ignore) return;

                const postIds = postsData.map(post => post.id);

                // No posts available
                if (postIds.length === 0) {
                    setPosts([]);
                    setLoading(false);
                    return;
                }

                // Get likes and comments
                const [likesResult, commentsResult] = await Promise.all([

                    supabase
                        .from("post_likes")
                        .select("post_id")
                        .in("post_id", postIds),

                    supabase
                        .from("post_comments")
                        .select("post_id")
                        .in("post_id", postIds)

                ]);

                if (likesResult.error) throw likesResult.error;
                if (commentsResult.error) throw commentsResult.error;

                if (ignore) return;

                // Calculate likes count
                const likesCounts = {};

                likesResult.data.forEach(like => {
                    likesCounts[like.post_id] =
                        (likesCounts[like.post_id] || 0) + 1;
                });

                // Calculate comments count
                const commentsCounts = {};

                commentsResult.data.forEach(comment => {
                    commentsCounts[comment.post_id] =
                        (commentsCounts[comment.post_id] || 0) + 1;
                });

                // Combine everything
                const finalPosts = postsData.map(post => ({
                    ...post,
                    likes_count: likesCounts[post.id] || 0,
                    comments_count: commentsCounts[post.id] || 0
                }));

                setPosts(finalPosts);

            } catch (err) {

                if (!ignore) {
                    setError(getErrorMessage(err));
                }

            } finally {

                if (!ignore) setLoading(false);

            }
        }

        fetchPosts();

        return () => {
            ignore = true;
        };

    }, [user_id]);

    // Search posts
    const filteredPosts = useMemo(() => {

        const query = search.trim().toLowerCase();

        if (!query) return posts;

        return posts.filter(post =>
            post.content?.toLowerCase().includes(query)
        );

    }, [posts, search]);

    // Open edit modal
    function openEdit(post) {

        setEditingPost(post);
        setEditedContent(post.content || "");

        // Keep information about old images
        const oldImages = [...(post.post_images || [])]
            .sort((a, b) => a.display_order - b.display_order)
            .map(image => ({
                ...image,
                preview: image.image_url,
                isNew: false
            }));

        setImages(oldImages);

        setError("");
        setSuccess("");
    }

    // Close edit modal
    function closeEdit() {

        if (saving) return;

        images.forEach(image => {

            if (image.isNew) {
                URL.revokeObjectURL(image.preview);

                previewUrls.current = previewUrls.current.filter(
                    url => url !== image.preview
                );
            }

        });

        setEditingPost(null);
        setEditedContent("");
        setImages([]);
    }

    // Add new images
    function handleImagesChange(e) {

        const selectedFiles = Array.from(e.target.files || []);

        if (!selectedFiles.length) return;

        const remainingSlots = 4 - images.length;

        if (remainingSlots <= 0) {
            setError("لا يمكنك إضافة أكثر من 4 صور.");
            e.target.value = "";
            return;
        }

        const validImages = selectedFiles
            .filter(file => file.type.startsWith("image/"));

        if (validImages.length !== selectedFiles.length) {
            setError("يرجى اختيار ملفات صور صالحة فقط.");
        }

        if (validImages.length > remainingSlots) {
            setError(`يمكنك إضافة ${remainingSlots} صورة فقط.`);
        }

        const acceptedImages = validImages.slice(0, remainingSlots);

        const newImages = acceptedImages.map(file => {

            const preview = URL.createObjectURL(file);

            previewUrls.current.push(preview);

            return {
                id: uuidv4(),
                file,
                preview,
                isNew: true
            };

        });

        setImages(prev => [...prev, ...newImages]);

        e.target.value = "";
    }

    // Remove image from editing list
    function removeImage(imageId) {

        const image = images.find(image => image.id === imageId);

        if (!image) return;

        if (image.isNew) {

            URL.revokeObjectURL(image.preview);

            previewUrls.current = previewUrls.current.filter(
                url => url !== image.preview
            );

        }

        setImages(prev =>
            prev.filter(image => image.id !== imageId)
        );
    }

    // Check user authentication
    async function checkAuthentication() {

        const { data, error } = await supabase.auth.getUser();

        if (error || !data.user) {
            throw new Error("AUTH_REQUIRED");
        }

        if (data.user.id !== user_id) {
            throw new Error("INVALID_USER");
        }
    }

    // Save changes
    async function savePost() {

        if (saving || !editingPost) return;

        if (editedContent.trim().length < 3) {
            setError("يجب أن يحتوي المنشور على 3 أحرف على الأقل.");
            return;
        }

        if (images.length > 4) {
            setError("لا يمكنك إضافة أكثر من 4 صور.");
            return;
        }

        setSaving(true);
        setError("");
        setSuccess("");

        const uploadedFiles = [];

        // هل تم تسجيل الصور الجديدة في قاعدة البيانات؟
        let newImagesInserted = false;

        try {

            // 1. التأكد من تسجيل الدخول
            await checkAuthentication();

            // 2. تحديد الصور القديمة والجديدة والمحذوفة
            const originalImages = editingPost.post_images || [];

            const retainedImages = images.filter(image => !image.isNew);

            const newImages = images.filter(image => image.isNew);

            const removedImages = originalImages.filter(originalImage =>
                !retainedImages.some(
                    retainedImage => retainedImage.id === originalImage.id
                )
            );

            // 3. استخراج مسارات الصور المطلوب حذفها
            const pathsToDelete = removedImages.map(image =>
                getImagePath(image.image_url)
            );

            // لا نحذف سجلات قاعدة البيانات لو مش قادرين نحدد مسارات الملفات
            if (pathsToDelete.some(path => !path)) {
                throw new Error("INVALID_IMAGE_PATH");
            }

            // 4. رفع الصور الجديدة إلى Supabase Storage
            for (const image of newImages) {

                const extension = image.file.name.split('.').pop();
                const filePath = `${user_id}/${editingPost.id}/${uuidv4()}.${extension}`;

                const { data, error: uploadError } = await supabase.storage
                    .from("posts_images")
                    .upload(filePath, image.file);

                if (uploadError) throw uploadError;

                const { data: publicUrlData } = supabase.storage
                    .from("posts_images")
                    .getPublicUrl(data.path);

                uploadedFiles.push({
                    path: data.path,
                    image_url: publicUrlData.publicUrl
                });
            }

            // 5. إضافة سجلات الصور الجديدة في Database
            let insertedImages = [];

            if (uploadedFiles.length > 0) {

                const newImageRecords = uploadedFiles.map((image, index) => ({
                    post_id: editingPost.id,
                    image_url: image.image_url,
                    display_order: retainedImages.length + index + 1
                }));

                const { data, error: insertError } = await supabase
                    .from("post_images")
                    .insert(newImageRecords)
                    .select("id, image_url, display_order");

                if (insertError) throw insertError;

                insertedImages = data;
                newImagesInserted = true;
            }

            // 6. تحديث ترتيب الصور القديمة
            for (const [index, image] of retainedImages.entries()) {

                const { error: orderError } = await supabase
                    .from("post_images")
                    .update({
                        display_order: index + 1
                    })
                    .eq("id", image.id)
                    .eq("post_id", editingPost.id);

                if (orderError) throw orderError;
            }

            // 7. حذف سجلات الصور المحذوفة من Database
            if (removedImages.length > 0) {

                const removedIds = removedImages.map(image => image.id);

                const { error: deleteError } = await supabase
                    .from("post_images")
                    .delete()
                    .in("id", removedIds)
                    .eq("post_id", editingPost.id);

                if (deleteError) throw deleteError;
            }

            // 8. حذف ملفات الصور من Supabase Storage
            let storageDeleteFailed = false;

            if (pathsToDelete.length > 0) {

                const { error: storageError } = await supabase.storage
                    .from("posts_images")
                    .remove(pathsToDelete);

                if (storageError) {
                    console.error("Storage deletion error:", storageError);
                    storageDeleteFailed = true;
                }
            }

            // 9. تحديث محتوى المنشور
            const { error: updateError } = await supabase
                .from("posts")
                .update({
                    content: editedContent.trim()
                })
                .eq("id", editingPost.id)
                .eq("user_id", user_id);

            if (updateError) throw updateError;

            // 10. تجهيز الصور النهائية
            const finalImages = [
                ...retainedImages,
                ...insertedImages
            ].map((image, index) => ({
                id: image.id,
                image_url: image.image_url,
                display_order: index + 1
            }));

            // 11. تحديث الواجهة
            setPosts(prev =>
                prev.map(post =>
                    post.id === editingPost.id
                        ? {
                            ...post,
                            content: editedContent.trim(),
                            post_images: finalImages
                        }
                        : post
                )
            );

            // 12. تنظيف Preview URLs
            images.forEach(image => {

                if (image.isNew) {

                    URL.revokeObjectURL(image.preview);

                    previewUrls.current = previewUrls.current.filter(
                        url => url !== image.preview
                    );
                }

            });

            // 13. إغلاق نافذة التعديل
            setEditingPost(null);
            setEditedContent("");
            setImages([]);

            if (storageDeleteFailed) {

                setError(
                    "تم تحديث المنشور وحذف الصور من قاعدة البيانات، لكن تعذر حذف بعض الملفات من التخزين. تحقق من Storage Policies."
                );

            } else {

                setSuccess("تم تحديث المنشور وصوره بنجاح.");
            }

        } catch (err) {

            console.error("Post update error:", err);

            // حذف الملفات الجديدة من Storage فقط لو لم تُسجل في Database
            if (!newImagesInserted && uploadedFiles.length > 0) {

                const paths = uploadedFiles.map(file => file.path);

                const { error: cleanupError } = await supabase.storage
                    .from("posts_images")
                    .remove(paths);

                if (cleanupError) {
                    console.error("Upload cleanup error:", cleanupError);
                }
            }

            if (err.message === "AUTH_REQUIRED") {

                setError("انتهت جلسة تسجيل الدخول. سجل الدخول مرة أخرى.");

            } else if (err.message === "INVALID_USER") {

                setError("لا يمكنك تعديل منشور لا يخص حسابك.");

            } else if (err.message === "INVALID_IMAGE_PATH") {

                setError("تعذر تحديد مسار إحدى الصور القديمة.");

            } else {

                setError(getErrorMessage(err));
            }

        } finally {

            setSaving(false);
        }
    }

    // Open delete confirmation
    function openDeleteConfirmation(post) {
        setDeletingPost(post);
        setError("");
        setSuccess("");
    }

    // Close delete confirmation
    function closeDeleteConfirmation() {
        if (isDeleting) return;

        setDeletingPost(null);
    }

    // Delete post
    async function deletePost() {

        if (!deletingPost || isDeleting) return;

        setIsDeleting(true);
        setError("");
        setSuccess("");

        try {

            // 1. Check authentication
            await checkAuthentication();

            // 2. Get post images
            const { data: postImages, error: imagesError } =
                await supabase
                    .from("post_images")
                    .select("id, image_url")
                    .eq("post_id", deletingPost.id);

            if (imagesError) throw imagesError;

            // 3. Get storage paths
            const imagePaths = (postImages || []).map(image =>
                getImagePath(image.image_url)
            );

            if (imagePaths.some(path => !path)) {
                throw new Error("INVALID_IMAGE_PATH");
            }

            // 4. Delete post from database
            const { data: deletedPost, error: deleteError } =
                await supabase
                    .from("posts")
                    .delete()
                    .eq("id", deletingPost.id)
                    .eq("user_id", user_id)
                    .select("id")
                    .maybeSingle();

            if (deleteError) throw deleteError;

            // Make sure the post was actually deleted
            if (!deletedPost) {
                throw new Error("POST_NOT_DELETED");
            }

            // 5. Remove post from the page
            setPosts(prev =>
                prev.filter(post => post.id !== deletingPost.id)
            );

            // 6. Delete images from Supabase Storage
            let storageDeleteFailed = false;

            if (imagePaths.length > 0) {

                const { error: storageError } = await supabase
                    .storage
                    .from("posts_images")
                    .remove(imagePaths);

                if (storageError) {
                    console.error("Storage deletion error:", storageError);
                    storageDeleteFailed = true;
                }
            }

            // 7. Close confirmation
            setDeletingPost(null);

            if (storageDeleteFailed) {

                setError(
                    "تم حذف المنشور، لكن تعذر حذف بعض الصور من التخزين. تحقق من Storage Policies."
                );

            } else {

                setSuccess("تم حذف المنشور وصوره بنجاح.");
            }

        } catch (err) {

            console.error("Post deletion error:", err);

            if (err.message === "AUTH_REQUIRED") {

                setError("انتهت جلسة تسجيل الدخول. سجل الدخول مرة أخرى.");

            } else if (err.message === "INVALID_USER") {

                setError("لا يمكنك حذف منشور لا يخص حسابك.");

            } else if (err.message === "INVALID_IMAGE_PATH") {

                setError("تعذر تحديد مسار إحدى صور المنشور.");

            } else if (err.message === "POST_NOT_DELETED") {

                setError("لم يتم حذف المنشور. ربما لا تملك صلاحية حذفه.");

            } else {

                setError(getErrorMessage(err));
            }

        } finally {

            setIsDeleting(false);
        }
    }

    // Format date
    function formatDate(date) {

        return new Date(date).toLocaleDateString("ar-EG", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });
    }

    return (

        <main className="my-posts-page">

            {/* Notifications */}
            {error && (
                <div className="my-posts-message error">
                    <AlertCircle size={19} />
                    <span>{error}</span>
                    <button onClick={() => setError("")}>
                        <X size={17} />
                    </button>
                </div>
            )}

            {success && (
                <div className="my-posts-message success">
                    <Save size={19} />
                    <span>{success}</span>
                    <button onClick={() => setSuccess("")}>
                        <X size={17} />
                    </button>
                </div>
            )}

            {/* Header */}
            <header className="my-posts-header">

                <div className="my-posts-heading">

                    <div className="my-posts-heading-icon">
                        <FileText size={25} />
                    </div>

                    <div>
                        <h1>منشوراتي</h1>
                        <p>إدارة المنشورات التي شاركتها على مداد</p>
                    </div>

                </div>

                {!loading && (
                    <div className="my-posts-count">
                        {posts.length} منشور
                    </div>
                )}

            </header>

            {/* Search */}
            <div className="my-posts-search">

                <Search size={21} />

                <input
                    type="text"
                    placeholder="ابحث في منشوراتك..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                />

                {search && (
                    <button onClick={() => setSearch("")}>
                        <X size={18} />
                    </button>
                )}

            </div>

            {/* Loading */}
            {loading ? (

                <div className="my-posts-loading">
                    <LoaderCircle size={35} />
                    <p>جاري تحميل منشوراتك...</p>
                </div>

            ) : filteredPosts.length === 0 ? (

                <div className="my-posts-empty">

                    <div className="my-posts-empty-icon">
                        <FileText size={35} />
                    </div>

                    <h2>
                        {search
                            ? "لم يتم العثور على منشورات"
                            : "لم تنشر أي منشورات بعد"}
                    </h2>

                    <p>
                        {search
                            ? "جرب استخدام كلمات مختلفة."
                            : "ستظهر منشوراتك هنا بمجرد مشاركتها."}
                    </p>

                </div>

            ) : (

                <section className="my-posts-list">

                    {filteredPosts.map(post => {

                        const sortedImages = [...(post.post_images || [])]
                            .sort((a, b) => a.display_order - b.display_order);

                        return (

                            <article className="my-post-card" key={post.id}>

                                {/* Post Header */}
                                <div className="my-post-card-header">

                                    <div className="my-post-user">

                                        <img
                                            src={avatar_url || "/default-avatar.png"}
                                            alt={username}
                                        />

                                        <div>
                                            <h3>{username}</h3>

                                            <span>
                                                <CalendarDays size={13} />
                                                {formatDate(post.created_at)}
                                            </span>
                                        </div>

                                    </div>

                                    <div className="my-post-actions">

                                        <button
                                            className="my-post-edit-btn"
                                            onClick={() => openEdit(post)}
                                        >
                                            <Edit3 size={16} />
                                            تعديل
                                        </button>

                                        <button
                                            className="my-post-delete-btn"
                                            onClick={() => openDeleteConfirmation(post)}
                                        >
                                            <Trash2 size={16} />
                                            حذف
                                        </button>

                                    </div>

                                </div>

                                {/* Content */}
                                <div className="my-post-content">
                                    {post.content}
                                </div>

                                {/* Images */}
                                {sortedImages.length > 0 && (

                                    <div className={`my-post-images images-${sortedImages.length}`}>

                                        {sortedImages.map(image => (

                                            <img
                                                key={image.id}
                                                src={image.image_url}
                                                alt="Post attachment"
                                                loading="lazy"
                                            />

                                        ))}

                                    </div>

                                )}

                                {/* Statistics */}
                                <div className="my-post-stats">

                                    <div>
                                        <Heart size={17} />
                                        <span>{post.likes_count} إعجاب</span>
                                    </div>

                                    <div>
                                        <MessageCircle size={17} />
                                        <span>{post.comments_count} تعليق</span>
                                    </div>

                                    <div>
                                        <ImageIcon size={17} />
                                        <span>{sortedImages.length} صور</span>
                                    </div>

                                </div>

                            </article>

                        );

                    })}

                </section>

            )}

            {/* Delete Confirmation Modal */}
            {deletingPost && (

                <div
                    className="delete-post-overlay"
                    onMouseDown={e => {
                        if (e.target === e.currentTarget) {
                            closeDeleteConfirmation();
                        }
                    }}
                >

                    <div className="delete-post-modal">

                        <div className="delete-post-icon">
                            <Trash2 size={27} />
                        </div>

                        <h2>حذف المنشور؟</h2>

                        <p>
                            هل أنت متأكد أنك تريد حذف هذا المنشور؟
                            <br />
                            لا يمكن التراجع عن هذه العملية.
                        </p>

                        <div className="delete-post-preview">
                            {(deletingPost.content || "منشور بدون نص").length > 120
                                ? deletingPost.content.slice(0, 120) + "..."
                                : deletingPost.content || "منشور بدون نص"}
                        </div>

                        <div className="delete-post-actions">

                            <button
                                type="button"
                                className="delete-post-cancel"
                                onClick={closeDeleteConfirmation}
                                disabled={isDeleting}
                            >
                                إلغاء
                            </button>

                            <button
                                type="button"
                                className="delete-post-confirm"
                                onClick={deletePost}
                                disabled={isDeleting}
                            >

                                {isDeleting ? (
                                    <>
                                        <LoaderCircle size={17} className="saving-spinner" />
                                        جاري الحذف...
                                    </>
                                ) : (
                                    <>
                                        <Trash2 size={17} />
                                        تأكيد الحذف
                                    </>
                                )}

                            </button>

                        </div>

                    </div>

                </div>

            )}

            {/* Edit Modal */}
            {editingPost && (

                <div
                    className="my-post-edit-overlay"
                    onMouseDown={e => {
                        if (e.target === e.currentTarget) closeEdit();
                    }}
                >

                    <div className="my-post-edit-modal">

                        {/* Modal Header */}
                        <div className="my-post-edit-modal-header">

                            <div>
                                <h2>تعديل المنشور</h2>
                                <p>قم بتحديث محتوى منشورك وصوره</p>
                            </div>

                            <button
                                onClick={closeEdit}
                                disabled={saving}
                            >
                                <X size={21} />
                            </button>

                        </div>

                        {/* User Info */}
                        <div className="my-post-edit-user">

                            <img
                                src={avatar_url || "/default-avatar.png"}
                                alt={username}
                            />

                            <span>{username}</span>

                        </div>

                        {/* Content */}
                        <textarea
                            className="my-post-edit-textarea"
                            value={editedContent}
                            onChange={e => setEditedContent(e.target.value)}
                            placeholder="بماذا تفكر؟"
                            maxLength={10000}
                        />

                        <div className="my-post-edit-char-count">
                            {editedContent.length} / 10000
                        </div>

                        {/* Images */}
                        <div className="my-post-edit-images-section">

                            <div className="my-post-edit-images-header">

                                <div>
                                    <h3>صور المنشور</h3>
                                    <p>يمكنك الاحتفاظ بالصور أو حذفها أو إضافة صور جديدة.</p>
                                </div>

                                <span>{images.length} / 4</span>

                            </div>

                            {images.length > 0 && (

                                <div className="my-post-edit-images-grid">

                                    {images.map((image, index) => (

                                        <div
                                            className="my-post-edit-image"
                                            key={image.id}
                                        >

                                            <img
                                                src={image.preview}
                                                alt={`Post image ${index + 1}`}
                                            />

                                            <button
                                                type="button"
                                                onClick={() => removeImage(image.id)}
                                                disabled={saving}
                                                title="حذف الصورة"
                                            >
                                                <X size={17} />
                                            </button>

                                            {image.isNew && (
                                                <span className="new-image-label">
                                                    جديدة
                                                </span>
                                            )}

                                        </div>

                                    ))}

                                </div>

                            )}

                            {images.length < 4 && (

                                <label
                                    className="my-post-add-images"
                                    htmlFor="edit-post-images"
                                >

                                    <ImagePlus size={23} />

                                    <span>إضافة صور</span>

                                    <input
                                        type="file"
                                        id="edit-post-images"
                                        accept="image/*"
                                        multiple
                                        onChange={handleImagesChange}
                                        disabled={saving}
                                    />

                                </label>

                            )}

                        </div>

                        {/* Footer */}
                        <div className="my-post-edit-modal-footer">

                            <button
                                className="my-post-cancel-btn"
                                onClick={closeEdit}
                                disabled={saving}
                            >
                                إلغاء
                            </button>

                            <button
                                className="my-post-save-btn"
                                onClick={savePost}
                                disabled={saving || editedContent.trim().length < 3}
                            >

                                {saving ? (
                                    <LoaderCircle size={18} className="saving-spinner" />
                                ) : (
                                    <Save size={17} />
                                )}

                                {saving ? "جاري الحفظ..." : "حفظ التعديلات"}

                            </button>

                        </div>

                    </div>

                </div>

            )}

        </main>

    );
}
