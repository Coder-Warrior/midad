
import { useState, useEffect, useRef, useMemo } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";

import {
    Search,
    Video,
    Edit3,
    X,
    Save,
    LoaderCircle,
    CalendarDays,
    AlertCircle,
    Image as ImageIcon,
    PlayCircle,
    Trash2
} from "lucide-react";

import { supabase } from "../../supabaseClient";
import { upload } from "@imagekit/react";
import { generateToken } from "../../functions/medias_functions";
import { v4 as uuidv4 } from "uuid";

import "../../styles/editing_styles/my-videos.css";

export default function MyVideos() {

    const { user_id, username, avatar_url } = useOutletContext();
    const navigate = useNavigate();

    const [videos, setVideos] = useState([]);
    const [loading, setLoading] = useState(true);

    const [search, setSearch] = useState("");

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Edit states
    const [editingVideo, setEditingVideo] = useState(null);
    const [editedTitle, setEditedTitle] = useState("");
    const [editedDescription, setEditedDescription] = useState("");

    const [thumbnailFile, setThumbnailFile] = useState(null);
    const [thumbnailPreview, setThumbnailPreview] = useState(null);

    const [saving, setSaving] = useState(false);

    // Delete states
    const [deletingVideo, setDeletingVideo] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const previewRef = useRef(null);

    // Clear messages
    useEffect(() => {

        if (!error && !success) return;

        const timeout = setTimeout(() => {
            setError("");
            setSuccess("");
        }, 4500);

        return () => clearTimeout(timeout);

    }, [error, success]);

    // Clean preview URL
    function clearPreview() {

        if (previewRef.current) {
            URL.revokeObjectURL(previewRef.current);
            previewRef.current = null;
        }

    }

    useEffect(() => {
        return () => clearPreview();
    }, []);

    // Error handling
    function getErrorMessage(err) {

        console.error(err);

        if (err?.message === "AUTH_REQUIRED") {
            return "انتهت جلسة تسجيل الدخول. سجل الدخول مرة أخرى.";
        }

        if (err?.message === "INVALID_USER") {
            return "لا يمكنك تنفيذ هذه العملية على فيديو لا يخص حسابك.";
        }

        if (
            err?.code === "42501" ||
            err?.status === 401 ||
            err?.status === 403
        ) {
            return "ليس لديك صلاحية لتنفيذ هذه العملية.";
        }

        if (
            err?.code === "PGRST301" ||
            err?.message?.toLowerCase().includes("jwt")
        ) {
            return "انتهت جلسة تسجيل الدخول. سجل الدخول مرة أخرى.";
        }

        if (err?.code === "23503") {
            return "تعذر تنفيذ العملية بسبب ارتباط البيانات بعناصر أخرى.";
        }

        return err?.message || "حدث خطأ غير متوقع. حاول مرة أخرى.";

    }

    // Fetch videos
    useEffect(() => {

        if (!user_id) return;

        let ignore = false;

        async function fetchVideos() {

            setLoading(true);
            setError("");

            try {

                const { data, error } = await supabase
                    .from("videos")
                    .select(`
                        id,
                        user_id,
                        title,
                        description,
                        video_url,
                        video_duration,
                        video_thumbnail_url,
                        video_folder_id,
                        video_file_id,
                        thumbnail_file_id,
                        created_at,
                        profiles!videos_user_id_fkey (
                            username,
                            avatar_url
                        )
                    `)
                    .eq("user_id", user_id)
                    .order("created_at", { ascending: false });

                if (error) throw error;

                if (ignore) return;

                setVideos(data || []);

            } catch (err) {

                if (!ignore) {
                    setError(getErrorMessage(err));
                }

            } finally {

                if (!ignore) {
                    setLoading(false);
                }

            }

        }

        fetchVideos();

        return () => {
            ignore = true;
        };

    }, [user_id]);

    // Search videos
    const filteredVideos = useMemo(() => {

        const query = search.trim().toLowerCase();

        if (!query) return videos;

        return videos.filter(video => {

            const title = video.title?.toLowerCase() || "";
            const description = video.description?.toLowerCase() || "";

            return (
                title.includes(query) ||
                description.includes(query)
            );

        });

    }, [videos, search]);

    // Check authentication
    async function checkAuthentication() {

        const { data, error } = await supabase.auth.getUser();

        if (error || !data.user) {
            throw new Error("AUTH_REQUIRED");
        }

        if (data.user.id !== user_id) {
            throw new Error("INVALID_USER");
        }

    }

    // Call ImageKit deletion Edge Function
    async function deleteImageKitAssets(payload) {

        const { data, error } = await supabase.functions.invoke(
            "manage-video-assets",
            {
                body: payload
            }
        );

        if (error) {
            console.error("Edge Function error:", error);
            throw error;
        }
        if (!data?.success) {
            throw new Error(
                data?.error || "تعذر حذف ملفات ImageKit."
            );
        }

        return data;

    }

    // Open edit modal
    function openEdit(video) {

        clearPreview();

        setEditingVideo(video);

        setEditedTitle(video.title || "");
        setEditedDescription(video.description || "");

        setThumbnailFile(null);
        setThumbnailPreview(video.video_thumbnail_url || null);

        setError("");
        setSuccess("");

    }

    // Close edit modal
    function closeEdit() {

        if (saving) return;

        clearPreview();

        setEditingVideo(null);

        setEditedTitle("");
        setEditedDescription("");

        setThumbnailFile(null);
        setThumbnailPreview(null);

    }

    // Select new thumbnail
    function handleThumbnailSelect(e) {

        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            setError("يرجى اختيار ملف صورة صالح.");
            e.target.value = "";
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setError("حجم الصورة يجب ألا يتجاوز 10 MB.");
            e.target.value = "";
            return;
        }

        clearPreview();

        const preview = URL.createObjectURL(file);

        previewRef.current = preview;

        setThumbnailFile(file);
        setThumbnailPreview(preview);

        setError("");

        e.target.value = "";

    }

    // Upload thumbnail to ImageKit
    async function uploadThumbnail(video, file) {

        const {
            data: { token, signature, expire },
            error: authError
        } = await generateToken();

        if (authError) throw authError;

        const extension = file.name.split(".").pop() || "jpg";

        const thumbnailResponse = await upload({

            file,

            fileName: `${uuidv4()}_thumbnail.${extension}`,

            publicKey: process.env.REACT_APP_IMAGE_KIT_PUBLICKEY,

            signature,
            token,
            expire,

            urlEndpoint: process.env.REACT_APP_IMAGE_KIT_URL_ENDPOINT,

            folder: `/long_videos/${user_id}/${video.video_folder_id}/`,

            useUniqueFileName: true

        });

        if (!thumbnailResponse?.url || !thumbnailResponse?.fileId) {
            throw new Error(
                "تم رفع الصورة لكن لم يتم استلام بيانات الملف من ImageKit."
            );
        }

        return thumbnailResponse;

    }

    // Save changes

async function saveVideo() {
    if (saving || !editingVideo) return;

    if (editedTitle.trim().length < 3) {
        setError("يجب أن يحتوي عنوان الفيديو على 3 أحرف على الأقل.");
        return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    let uploadedThumbnail = null;

    try {
        await checkAuthentication();

        const updatedData = {
            title: editedTitle.trim(),
            description: editedDescription.trim()
        };

        const oldThumbnailFileId = editingVideo.thumbnail_file_id;

        // 1. Upload new thumbnail
        if (thumbnailFile) {
            uploadedThumbnail = await uploadThumbnail(
                editingVideo,
                thumbnailFile
            );

            updatedData.video_thumbnail_url = uploadedThumbnail.url;
            updatedData.thumbnail_file_id = uploadedThumbnail.fileId;
        }

        // 2. Update database
        const { data, error: updateError } = await supabase
            .from("videos")
            .update(updatedData)
            .eq("id", editingVideo.id)
            .eq("user_id", user_id)
            .select(`
                id,
                user_id,
                title,
                description,
                video_url,
                video_duration,
                video_thumbnail_url,
                video_folder_id,
                video_file_id,
                thumbnail_file_id,
                created_at,
                profiles!videos_user_id_fkey (
                    username,
                    avatar_url
                )
            `)
            .maybeSingle();

        if (updateError) throw updateError;

        if (!data) {
            throw new Error("لم يتم تحديث الفيديو.");
        }

        // 3. Update local state
        setVideos(prev =>
            prev.map(video =>
                video.id === editingVideo.id
                    ? { ...video, ...data }
                    : video
            )
        );

        // 4. Close modal and clear preview
        clearPreview();

        setEditingVideo(null);
        setEditedTitle("");
        setEditedDescription("");
        setThumbnailFile(null);
        setThumbnailPreview(null);

        // 5. Delete old thumbnail only after DB update succeeds
        if (
            uploadedThumbnail &&
            oldThumbnailFileId &&
            oldThumbnailFileId !== uploadedThumbnail.fileId
        ) {
            const { data: deleteData, error: deleteError } =
                await supabase.functions.invoke(
                    "manage-video-assets",
                    {
                        body: {
                            action: "delete-thumbnail",
                            videoId: editingVideo.id,
                            fileId: oldThumbnailFileId
                        }
                    }
                );

            if (deleteError || !deleteData?.success) {
                console.error(
                    "Old thumbnail deletion failed:",
                    deleteError || deleteData
                );

                setSuccess(
                    "تم تحديث الفيديو، لكن تعذر حذف الصورة القديمة من ImageKit."
                );

                return;
            }
        }

        setSuccess("تم تحديث بيانات الفيديو بنجاح.");

    } catch (err) {

        console.error("Save video error:", err);

        // If upload succeeded but DB update failed,
        // try removing the newly uploaded orphaned thumbnail.
        if (uploadedThumbnail?.fileId) {
            try {
                const { error: cleanupError } =
                    await supabase.functions.invoke(
                        "manage-video-assets",
                        {
                            body: {
                                action: "delete-thumbnail",
                                videoId: editingVideo.id,
                                fileId: uploadedThumbnail.fileId
                            }
                        }
                    );

                if (cleanupError) {
                    console.error(
                        "New thumbnail cleanup failed:",
                        cleanupError
                    );
                }
            } catch (cleanupError) {
                console.error("Thumbnail cleanup error:", cleanupError);
            }
        }

        setError(getErrorMessage(err));

    } finally {
        setSaving(false);
    }
}


    // Open delete confirmation modal
    function openDelete(video) {

        setDeletingVideo(video);
        setError("");
        setSuccess("");

    }

    // Close delete confirmation modal
    function closeDelete() {

        if (deleting) return;

        setDeletingVideo(null);

    }

    // Delete video
    async function deleteVideo() {

        if (!deletingVideo || deleting) return;

        setDeleting(true);

        setError("");
        setSuccess("");

        try {

            // 1. Verify authentication
            await checkAuthentication();

            // 2. Delete ImageKit assets
            const assetResult = await deleteImageKitAssets({
                action: "delete-video-assets",
                videoId: deletingVideo.id
            });

            // 3. Delete database record only after assets deletion succeeds
            const { data, error: deleteError } = await supabase
                .from("videos")
                .delete()
                .eq("id", deletingVideo.id)
                .eq("user_id", user_id)
                .select("id")
                .maybeSingle();

            if (deleteError) {

                throw new Error(
                    "تم حذف ملفات الفيديو من ImageKit، لكن تعذر حذف سجل الفيديو من قاعدة البيانات. أعد تحميل الصفحة وتحقق من حالة الفيديو."
                );

            }

            if (!data) {

                throw new Error(
                    "تم حذف ملفات الفيديو، لكن لم يتم حذف سجل الفيديو. تحقق من صلاحيات الحساب."
                );

            }

            // 4. Update UI immediately
            setVideos(prev =>
                prev.filter(video => video.id !== deletingVideo.id)
            );

            setDeletingVideo(null);

            const hasWarnings =
                Array.isArray(assetResult.warnings) &&
                assetResult.warnings.length > 0;

            setSuccess(
                hasWarnings
                    ? "تم حذف الفيديو، لكن بعض بيانات الملفات القديمة غير متوفرة؛ قد تبقى ملفات غير مستخدمة في ImageKit."
                    : "تم حذف الفيديو وملفاته بنجاح."
            );

        } catch (err) {

            setError(getErrorMessage(err));

        } finally {

            setDeleting(false);

        }

    }

    // Format duration
    function formatDuration(duration) {

        const totalSeconds = Math.floor(duration || 0);

        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;

        return `${minutes}:${String(seconds).padStart(2, "0")}`;

    }

    // Format date
    function formatDate(date) {

        if (!date) return "";

        return new Date(date).toLocaleDateString("ar-EG", {
            year: "numeric",
            month: "long",
            day: "numeric"
        });

    }

    return (

        <main className="my-videos-page" dir="rtl">

            {/* Messages */}
            {error && (
                <div className="my-videos-message error">
                    <AlertCircle size={19} />

                    <span>{error}</span>

                    <button onClick={() => setError("")}>
                        <X size={17} />
                    </button>
                </div>
            )}

            {success && (
                <div className="my-videos-message success">
                    <Save size={19} />

                    <span>{success}</span>

                    <button onClick={() => setSuccess("")}>
                        <X size={17} />
                    </button>
                </div>
            )}

            {/* Header */}
            <header className="my-videos-header">

                <div className="my-videos-heading">

                    <div className="my-videos-heading-icon">
                        <Video size={25} />
                    </div>

                    <div>
                        <h1>فيديوهاتي</h1>
                        <p>إدارة الفيديوهات التي شاركتها على مداد</p>
                    </div>

                </div>

                {!loading && (
                    <div className="my-videos-count">
                        {videos.length} فيديو
                    </div>
                )}

            </header>

            {/* Search */}
            <div className="my-videos-search">

                <Search size={21} />

                <input
                    type="text"
                    placeholder="ابحث عن فيديو بالعنوان أو الوصف..."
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

                <div className="my-videos-loading">
                    <LoaderCircle size={35} />
                    <p>جاري تحميل فيديوهاتك...</p>
                </div>

            ) : filteredVideos.length === 0 ? (

                <div className="my-videos-empty">

                    <div className="my-videos-empty-icon">
                        <Video size={35} />
                    </div>

                    <h2>
                        {search
                            ? "لم يتم العثور على فيديوهات"
                            : "لم ترفع أي فيديوهات بعد"}
                    </h2>

                    <p>
                        {search
                            ? "جرب البحث باستخدام كلمات مختلفة."
                            : "ستظهر فيديوهاتك هنا بمجرد مشاركتها."}
                    </p>

                </div>

            ) : (

                <section className="my-videos-list">

                    {filteredVideos.map(video => (

                        <article
                            className="my-video-card"
                            key={video.id}
                        >

                            {/* Thumbnail */}
                            <div
                                className="my-video-thumbnail"
                                onClick={() => navigate(`/long-videos/${video.id}`)}
                            >

                                <img
                                    src={
                                        video.video_thumbnail_url ||
                                        "/default-video-thumbnail.png"
                                    }
                                    alt={video.title}
                                    loading="lazy"
                                />

                                <span className="my-video-duration">
                                    {formatDuration(video.video_duration)}
                                </span>

                                <div className="my-video-play">
                                    <PlayCircle size={40} />
                                </div>

                            </div>

                            {/* Video details */}
                            <div className="my-video-details">

                                <div className="my-video-user">

                                    <img
                                        src={avatar_url || "/default-avatar.png"}
                                        alt={username}
                                    />

                                    <div>
                                        <h3>{username}</h3>

                                        <span>
                                            <CalendarDays size={13} />
                                            {formatDate(video.created_at)}
                                        </span>
                                    </div>

                                </div>

                                <h2>{video.title}</h2>

                                <p>
                                    {video.description || "لا يوجد وصف لهذا الفيديو."}
                                </p>

                                <div className="my-video-actions">

                                    <button
                                        className="my-video-watch-btn"
                                        onClick={() => navigate(`/long-videos/${video.id}`)}
                                    >
                                        <PlayCircle size={17} />
                                        مشاهدة الفيديو
                                    </button>

                                    <button
                                        className="my-video-edit-btn"
                                        onClick={() => openEdit(video)}
                                    >
                                        <Edit3 size={16} />
                                        تعديل
                                    </button>

                                    <button
                                        className="my-video-delete-btn"
                                        onClick={() => openDelete(video)}
                                    >
                                        <Trash2 size={16} />
                                        حذف
                                    </button>

                                </div>

                            </div>

                        </article>

                    ))}

                </section>

            )}

            {/* Edit Modal */}
            {editingVideo && (

                <div
                    className="my-video-edit-overlay"
                    onMouseDown={e => {
                        if (e.target === e.currentTarget) closeEdit();
                    }}
                >

                    <div className="my-video-edit-modal">

                        <div className="my-video-modal-header">

                            <div>
                                <h2>تعديل الفيديو</h2>
                                <p>حدّث عنوان الفيديو والوصف والصورة المصغرة.</p>
                            </div>

                            <button
                                onClick={closeEdit}
                                disabled={saving}
                            >
                                <X size={21} />
                            </button>

                        </div>

                        {/* Title */}
                        <div className="my-video-input-group">

                            <label>عنوان الفيديو</label>

                            <input
                                type="text"
                                value={editedTitle}
                                onChange={e => setEditedTitle(e.target.value)}
                                placeholder="عنوان الفيديو..."
                                maxLength={150}
                            />

                        </div>

                        {/* Description */}
                        <div className="my-video-input-group">

                            <label>الوصف</label>

                            <textarea
                                value={editedDescription}
                                onChange={e => setEditedDescription(e.target.value)}
                                placeholder="اكتب وصف الفيديو..."
                                rows={5}
                                maxLength={5000}
                            />

                            <span className="my-video-char-count">
                                {editedDescription.length} / 5000
                            </span>

                        </div>

                        {/* Thumbnail */}
                        <div className="my-video-thumbnail-section">

                            <label>الصورة المصغرة (Thumbnail)</label>

                            <div className="my-video-thumbnail-preview">

                                {thumbnailPreview ? (

                                    <img
                                        src={thumbnailPreview}
                                        alt="Thumbnail preview"
                                    />

                                ) : (

                                    <div className="my-video-no-thumbnail">
                                        <ImageIcon size={30} />
                                        <span>لا توجد صورة مصغرة</span>
                                    </div>

                                )}

                            </div>

                            <label
                                className="my-video-change-thumbnail"
                                htmlFor="my-video-thumbnail-input"
                            >
                                <ImageIcon size={18} />
                                تغيير الصورة

                                <input
                                    type="file"
                                    id="my-video-thumbnail-input"
                                    accept="image/*"
                                    onChange={handleThumbnailSelect}
                                    disabled={saving}
                                    hidden
                                />

                            </label>

                            {thumbnailFile && (
                                <span className="my-video-new-thumbnail">
                                    تم اختيار صورة جديدة
                                </span>
                            )}

                        </div>

                        {/* Footer */}
                        <div className="my-video-modal-footer">

                            <button
                                className="my-video-cancel-btn"
                                onClick={closeEdit}
                                disabled={saving}
                            >
                                إلغاء
                            </button>

                            <button
                                className="my-video-save-btn"
                                onClick={saveVideo}
                                disabled={saving || editedTitle.trim().length < 3}
                            >

                                {saving ? (
                                    <LoaderCircle
                                        size={18}
                                        className="my-video-spinner"
                                    />
                                ) : (
                                    <Save size={17} />
                                )}

                                {saving ? "جاري الحفظ..." : "حفظ التعديلات"}

                            </button>

                        </div>

                    </div>

                </div>

            )}

            {/* Delete Confirmation Modal */}
            {deletingVideo && (

                <div
                    className="my-video-edit-overlay my-video-delete-overlay"
                    onMouseDown={e => {
                        if (e.target === e.currentTarget) closeDelete();
                    }}
                >

                    <div className="my-video-delete-modal">

                        <div className="my-video-delete-icon">
                            <Trash2 size={27} />
                        </div>

                        <h2>حذف الفيديو؟</h2>

                        <p>
                            هل أنت متأكد من حذف
                            {" "}
                            <strong>{deletingVideo.title}</strong>؟
                            <br />
                            سيتم حذف الفيديو والصورة المصغرة من التخزين،
                            ولا يمكن التراجع عن هذه العملية.
                        </p>

                        <div className="my-video-delete-actions">

                            <button
                                className="my-video-cancel-btn"
                                onClick={closeDelete}
                                disabled={deleting}
                            >
                                إلغاء
                            </button>

                            <button
                                className="my-video-confirm-delete-btn"
                                onClick={deleteVideo}
                                disabled={deleting}
                            >

                                {deleting ? (
                                    <>
                                        <LoaderCircle
                                            size={18}
                                            className="my-video-spinner"
                                        />
                                        جاري الحذف...
                                    </>
                                ) : (
                                    <>
                                        <Trash2 size={17} />
                                        حذف الفيديو
                                    </>
                                )}

                            </button>

                        </div>

                    </div>

                </div>

            )}

        </main>

    );

}
