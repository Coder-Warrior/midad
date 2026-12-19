import React, { useState, useRef } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { 
  ArrowRight, 
  UploadCloud, 
  X, 
  PlayCircle, 
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { loginVideoValidation } from '../../functions/validation_functions';
import { supabase } from '../../supabaseClient';
import getVideoDuration from '../../functions/medias_functions';
import { upload } from '@imagekit/react';
import { getTheFirstFrameOFTheVideo, generateToken } from '../../functions/medias_functions';
import { v4 as uuidv4 } from 'uuid';
import '../../styles/uploading_styles/long-video-upload.css'

export default function LongVideoUpload() {
  const navigate = useNavigate();
  const videoInputRef = useRef(null);
  const thumbnailInputRef = useRef(null);

  // الحالات
  const [videoFile, setVideoFile] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const { user_id } = useOutletContext();

  // حالة التقدم الجديدة
  const [uploadProgress, setUploadProgress] = useState(0);

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('video/')) {
      setVideoFile(file);
      setErrorMessage('');
    }
  };

  const handleVideoSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setVideoFile(file);
      setErrorMessage('');
    }
  };

  const handleThumbnailSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setThumbnailFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setThumbnailPreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setUploadProgress(0);

    const video_duration = await getVideoDuration(videoFile)

    const validationErrors = loginVideoValidation(videoFile, title, description, thumbnailFile, video_duration);
    const firstError = Object.values(validationErrors).find(err => err !== "");

    if (firstError) {
      setErrorMessage(firstError);
      return; 
    }

    setIsUploading(true);

    try {
  const { data: { token, signature, expire }, error: authError } = await generateToken();
  const fileEXT = videoFile.name.split('.').pop() || 'mp4';
  const finalVideoName = title + `.${fileEXT}`;

  if (authError) {
    console.log(authError.message);
    setIsUploading(false);
    return;
  }

  const video_folder_id = uuidv4();

  const videoResponse = await upload({
    file: videoFile,
    fileName: finalVideoName,
    publicKey: process.env.REACT_APP_IMAGE_KIT_PUBLICKEY,
    signature,
    token,
    expire,
    urlEndpoint: process.env.REACT_APP_IMAGE_KIT_URL_ENDPOINT,
    folder: `/long_videos/${user_id}/${video_folder_id}/`,
    useUniqueFileName: true,
    onProgress: (event) => {
      const percent = Math.round((event.loaded / event.total) * 100);
      setUploadProgress(percent);
    },
  });

  const video_url = videoResponse.url;
  const video_file_id = videoResponse.fileId;
  

  const { data: uploadingData, error: uploadingError } = await supabase
    .from('videos')
    .insert({
        user_id,
        title,
        description: description || '',
        video_url,
        video_file_id,
        video_duration: Math.floor(video_duration),
        video_folder_id
    })
    .select()
    .single();

  if (uploadingError) throw new Error(uploadingError.message);


  if (thumbnailFile) {

// تجهيز الصورة المصغرة
const thumbnail = thumbnailFile ||
    await getTheFirstFrameOFTheVideo(videoFile);

// الحصول على بيانات المصادقة
const {
    data: { token, signature, expire },
    error: authError
} = await generateToken();

if (authError) throw authError;

// رفع الصورة المصغرة
const thumbnailResponse = await upload({
    file: thumbnail,
    fileName: `${uuidv4()}_thumbnail`,
    publicKey: process.env.REACT_APP_IMAGE_KIT_PUBLICKEY,
    signature,
    token,
    expire,
    urlEndpoint: process.env.REACT_APP_IMAGE_KIT_URL_ENDPOINT,
    folder: `/long_videos/${user_id}/${video_folder_id}/`,
    useUniqueFileName: true
});

// التحقق من نجاح الرفع
if (!thumbnailResponse?.url || !thumbnailResponse?.fileId) {
    throw new Error("فشل رفع الصورة المصغرة.");
}

// حفظ بيانات الصورة المصغرة في Supabase
const { error: updatingError } = await supabase
    .from('videos')
    .update({
        video_thumbnail_url: thumbnailResponse.url,
        thumbnail_file_id: thumbnailResponse.fileId
    })
    .eq('id', uploadingData.id)
    .eq('user_id', user_id);

if (updatingError) throw updatingError;

  } else {
     const thumbnail = await getTheFirstFrameOFTheVideo(videoFile);

    const {
        data: { token, signature, expire },
        error: authError
    } = await generateToken();

    if (authError) throw authError;

    const thumbnailResponse = await upload({
        file: thumbnail,
        fileName: `${uuidv4()}_thumbnail.jpg`,
        publicKey: process.env.REACT_APP_IMAGE_KIT_PUBLICKEY,
        signature,
        token,
        expire,
        urlEndpoint: process.env.REACT_APP_IMAGE_KIT_URL_ENDPOINT,
        folder: `/long_videos/${user_id}/${video_folder_id}/`,
        useUniqueFileName: true
    });

    if (!thumbnailResponse?.url || !thumbnailResponse?.fileId) {
        throw new Error("فشل رفع الصورة المصغرة.");
    }

    const { error: updatingError } = await supabase
        .from('videos')
        .update({
            video_thumbnail_url: thumbnailResponse.url,
            thumbnail_file_id: thumbnailResponse.fileId
        })
        .eq('id', uploadingData.id)
        .eq('user_id', user_id);

    if (updatingError) throw updatingError;
  }

  setSuccessMessage('تم رفع الفيديو بنجاح! جاري تحويلك...');
  navigate('/videos', { replace: true })
} catch (error) {
  console.error(error);
  setErrorMessage(error.message || 'حدث خطأ أثناء الرفع. يرجى المحاولة مرة أخرى.');
} finally {
  setIsUploading(false);
}
};

  return (
    <div className="upload-page-wrapper">
      <button className="back-btn" onClick={() => navigate('/upload-guide')}>
        <ArrowRight size={24} />
      </button>

      <div className="long-video-container">
        
        <div className="upload-form-header">
          <h1>رفع فيديو طويل</h1>
          <p>شارك محتوى مرئي متكامل مع مجتمع مداد.</p>
        </div>

        {errorMessage && (
          <div className="upload-alert upload-alert-error">
            <AlertCircle size={20} className="alert-icon" />
            {errorMessage}
          </div>
        )}
        
        {successMessage && (
          <div className="upload-alert upload-alert-success">
            <CheckCircle2 size={20} className="alert-icon" />
            {successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="upload-form">
          
          <div className="form-main-grid">
            <div className="video-upload-section">
              <div 
                className={`drop-zone ${isDragging ? 'dragging' : ''} ${videoFile ? 'has-file' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => !videoFile && videoInputRef.current.click()}
              >
                <input 
                  type="file" 
                  accept="video/*" 
                  ref={videoInputRef} 
                  onChange={handleVideoSelect} 
                  hidden 
                />
                
                {videoFile ? (
                  <div className="file-preview">
                    <PlayCircle size={48} className="preview-icon" />
                    <span className="file-name">{videoFile.name}</span>
                    <span className="file-size">{(videoFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                    <button 
                      type="button" 
                      className="remove-file-btn"
                      onClick={(e) => { e.stopPropagation(); setVideoFile(null); }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                ) : (
                  <div className="drop-content">
                    <div className="upload-icon-wrapper">
                      <UploadCloud size={40} />
                    </div>
                    <h3>اسحب وأفلت الفيديو هنا</h3>
                    <p>أو انقر لاختيار ملف من جهازك</p>
                    <span className="file-types">MP4, WebM, OGG (بحد أقصى 2GB)</span>
                  </div>
                )}
              </div>
            </div>

            <div className="video-details-section">
              <div className="input-group">
                <label>عنوان الفيديو</label>
                <input 
                  type="text" 
                  placeholder="أدخل عنواناً جذاباً للفيديو..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="input-group">
                <label>الوصف</label>
                <textarea 
                  placeholder="اكتب وصفاً مفصلاً لمحتوى الفيديو..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows="4"
                ></textarea>
              </div>

              <div className="input-group">
                <label>الصورة المصغرة (Thumbnail)</label>
                <div 
                  className="thumbnail-upload"
                  onClick={() => thumbnailInputRef.current.click()}
                >
                  <input 
                    type="file" 
                    accept="image/*" 
                    ref={thumbnailInputRef} 
                    onChange={handleThumbnailSelect} 
                    hidden 
                  />
                  {thumbnailPreview ? (
                    <img src={thumbnailPreview} alt="Thumbnail Preview" className="thumbnail-img" />
                  ) : (
                    <div className="thumbnail-placeholder">
                      <ImageIcon size={24} />
                      <span>اختر صورة</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* شريط التقدم (يظهر فقط أثناء الرفع) */}
          {isUploading && (
            <div className="upload-progress-wrapper">
              <div className="upload-progress-header">
                <span>جاري رفع الفيديو...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="upload-progress-track">
                <div 
                  className="upload-progress-fill" 
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
            </div>
          )}

          <div className="form-footer">
            {/*<button 
              type="submit" 
              className={`publish-btn ${isUploading ? 'loading' : ''}`}
              disabled={isUploading}
            >
              {isUploading ? (
                <span className="spinner"></span>
              ) : (
                <>
                  <CheckCircle2 size={20} />
                  نشر الفيديو
                </>
              )}
            </button>*/}
            <button 
              type="submit" 
              className={`publish-btn ${isUploading ? 'loading' : ''}`}
              disabled={true}
            >
              نعتذر لكن رفع الفيديوهات سوف يتوقف مؤقتا فقط ليوم 1 يناير القادم وبعد ذلك سوف تتمكن من رفع الفيديوهات بشكل طبيعي
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}