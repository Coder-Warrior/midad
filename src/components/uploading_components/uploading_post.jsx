
import {
    ImagePlus,
    Globe2,
    Send,
    X,
    AlertCircle
} from "lucide-react";

import { useState, useEffect, useRef } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { validatePostUploadingCredentials } from "../../functions/validation_functions";
import { supabase } from "../../supabaseClient";
import { v4 as uuidv4 } from "uuid";

import "../../styles/uploading_styles/uploading-post.css";

export default function UploadingPost() {
    const [error, setError] = useState("");
    const [images, setImages] = useState([]);
    const [postContent, setPostContent] = useState("");
    const [isUploading, setIsUploading] = useState(false);

    const { user_id, username, avatar_url } = useOutletContext();

    const navigate = useNavigate();

    const previewUrls = useRef([]);

    useEffect(() => {
        const timeOutId = setTimeout(() => {
            setError("");
        }, 2000);

        return () => clearTimeout(timeOutId);
    }, [error]);

    // Revoke all remaining preview URLs when component unmounts
    useEffect(() => {
        return () => {
            previewUrls.current.forEach(url => {
                URL.revokeObjectURL(url);
            });
        };
    }, []);

    const handleImagesChange = (e) => {
        const selectedFiles = Array.from(e.target.files || []);

        if (!selectedFiles.length) return;

        const remainingSlots = 4 - images.length;

        if (selectedFiles.length > remainingSlots) {
            setError(
                remainingSlots === 0
                    ? "لا يمكنك إضافة أكثر من 4 صور."
                    : `يمكنك إضافة ${remainingSlots} صورة فقط. الحد الأقصى 4 صور.`
            );
        }

        const validImages = selectedFiles
            .filter(file => file.type.startsWith("image/"))
            .slice(0, remainingSlots);

        if (validImages.length !== selectedFiles.length && !error) {
            setError("يرجى اختيار ملفات صور صالحة فقط.");
        }

        const newImages = validImages.map(file => {
            const preview = URL.createObjectURL(file);

            previewUrls.current.push(preview);

            return {
                file,
                preview,
                id: uuidv4()
            };
        });

        setImages(prev => [...prev, ...newImages]);

        e.target.value = "";
    };

    const handleImageRemove = (imageId) => {
        const imageToRemove = images.find(image => image.id === imageId);

        if (!imageToRemove) return;

        URL.revokeObjectURL(imageToRemove.preview);

        previewUrls.current = previewUrls.current.filter(
            url => url !== imageToRemove.preview
        );

        setImages(prev => prev.filter(image => image.id !== imageId));
    };


const handlePostUploading = async () => {
    const errors = validatePostUploadingCredentials(
        postContent,
        images.map(image => image.file)
    );

    if (errors.content || errors.images) {
        setError(errors.content || errors.images);
        return;
    }

    setIsUploading(true);

    // 1. Create the post once
    const { data: postData, error: postError } = await supabase
        .from('posts')
        .insert({
            user_id,
            content: postContent,
        })
        .select('*')
        .single();

    if (postError) {
        console.error(postError.message);
        setError("حدث خطأ أثناء إنشاء المنشور.");
        return;
    }

    // 2. Upload images
    const uploadedImages = [];

    for (const [index, image] of images.entries()) {
        const extension = image.file.name.split('.').pop();
        const filePath = `${user_id}/${postData.id}/${uuidv4()}.${extension}`;

        const { data: storageData, error: storageError } =
            await supabase.storage
                .from('posts_images')
                .upload(filePath, image.file);

        if (storageError) {
            console.error(storageError.message);
            continue;
        }

        // 3. Get public URL
        const { data: publicUrlData } = supabase.storage
            .from('posts_images')
            .getPublicUrl(storageData.path);

        uploadedImages.push({
            post_id: postData.id,
            image_url: publicUrlData.publicUrl,
            display_order: index + 1
        });
    }

    // 4. Insert image records
    if (uploadedImages.length > 0) {
        const { error: imagesError } = await supabase
            .from('post_images')
            .insert(uploadedImages);

        if (imagesError) {
            console.error(imagesError.message);
            setError("تم إنشاء المنشور، لكن حدث خطأ أثناء حفظ بيانات الصور.");
            setIsUploading(false);
            return;
        }
    }

    console.log("Post uploaded successfully!");
    setIsUploading(false);
    navigate('/', { replace: true })
};


    return (
        <div className="uploading-post-container">

            {error && (
                <div className="post-error">
                    <AlertCircle size={20} />

                    <div className="post-error-content">
                        <strong>حدث خطأ!</strong>
                        <p>{error}</p>
                    </div>
                </div>
            )}

            <div className="uploading-post-card">

                {/* Header */}
                <div className="uploading-post-header">
                    <div>
                        <h2>إنشاء منشور</h2>
                        <p>شارك أفكارك ومعرفتك مع مجتمع مداد</p>
                    </div>
                </div>

                {/* User Info */}
                <div className="uploading-post-user">
                    <img src={avatar_url} alt="User avatar" />

                    <div className="uploading-post-user-info">
                        <h3>{username}</h3>

                        <button type="button" className="post-audience-btn">
                            <Globe2 size={14} />
                            الجميع
                        </button>
                    </div>
                </div>

                {/* Post Content */}
                <div className="uploading-post-content">
                    <textarea
                        placeholder="بماذا تفكر؟ شارك شيئًا مفيدًا..."
                        rows="5"
                        value={postContent}
                        onChange={e => setPostContent(e.target.value)}
                    />
                </div>

                {/* Images Upload */}
                <div className="post-images-upload">

                    <div className="post-images-upload-header">
                        <div>
                            <h3>الصور</h3>
                            <p>يمكنك إرفاق حتى 4 صور بمنشورك</p>
                        </div>

                        <ImagePlus size={22} />
                    </div>

                    {/* Selected Images */}
                    {images.length > 0 && (
                        <div className="selected-post-images">

                            <div className="selected-images-heading">
                                <span>الصور المختارة</span>

                                <span className="selected-images-count">
                                    {images.length} / 4
                                </span>
                            </div>

                            <div className="selected-images-grid">
                                {images.map((image, index) => (
                                    <div
                                        className="selected-image-item"
                                        key={image.id}
                                    >
                                        <img
                                            src={image.preview}
                                            alt={`Selected image ${index + 1}`}
                                        />

                                        <button
                                            type="button"
                                            className="remove-selected-image"
                                            onClick={() => handleImageRemove(image.id)}
                                            aria-label="إزالة الصورة"
                                            title="إزالة الصورة"
                                        >
                                            <X size={17} />
                                        </button>

                                        <span className="selected-image-number">
                                            {index + 1}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Upload Dropzone */}
                    {images.length < 4 && (
                        <label
                            htmlFor="post-images"
                            className="post-images-dropzone"
                        >
                            <div className="post-images-icon">
                                <ImagePlus size={30} />
                            </div>

                            <h4>
                                {images.length > 0
                                    ? "أضف المزيد من الصور"
                                    : "أضف صورًا إلى منشورك"}
                            </h4>

                            <p>اضغط لاختيار الصور من جهازك</p>

                            <span>
                                PNG, JPG, JPEG — الحد الأقصى 4 صور
                            </span>

                            <input
                                type="file"
                                id="post-images"
                                accept="image/*"
                                multiple
                                onChange={handleImagesChange}
                            />
                        </label>
                    )}

                </div>

                {/* Submit */}
                <div className="uploading-post-footer">
                    <button
                        type="button"
                        className="publish-post-btn"
                        onClick={handlePostUploading}
                    >
                    {!isUploading && <Send size={18} />}
                    {isUploading ? <svg width="50" height="50" viewBox="0 0 50 50" role="status" aria-label="Loading" style={{ width: '100%', textAlign: "center" }}>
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
               </svg> : 'نشر المنشور'
               }
                    </button>
                </div>

            </div>
        </div>
    );
}
