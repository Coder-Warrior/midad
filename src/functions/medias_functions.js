import { supabase } from "../supabaseClient";

export default function getVideoDuration(file) {
  return new Promise((resolve, reject) => {
    // التأكد من أن الملف هو فيديو
    if (!file || !file.type.startsWith('video/')) {
      return reject(new Error('الملف المرفق ليس فيديو صالحاً.'));
    }

    const video = document.createElement('video');
    video.preload = 'metadata'; // نطلب فقط البيانات الوصفية لتوفير النطاق الترددي

    // عند تحميل البيانات الوصفية بنجاح
    video.onloadedmetadata = () => {
      // تحرير الذاكرة
      window.URL.revokeObjectURL(video.src);
      
      // إرجاع المدة بالثواني (أو 0 إذا كانت غير متاحة)
      resolve(video.duration || 0); 
    };

    // في حالة حدوث خطأ أثناء تحميل الفيديو
    video.onerror = () => {
      window.URL.revokeObjectURL(video.src);
      reject(new Error('تعذر قراءة بيانات الفيديو.'));
    };

    // إنشاء رابط مؤقت للملف وتحميله في الذاكرة
    video.src = URL.createObjectURL(file);
  });
}

export async function generateToken() {
    const { data, error } = await supabase.functions.invoke('imagekit-auth', {
    body: { name: 'Functions' },
  });
  return { data, error }
}

export const getTheFirstFrameOFTheVideo = (videoFile) => {
  return new Promise((resolve, reject) => {
  const videoURL = URL.createObjectURL(videoFile);
  const video = document.createElement('video');
  
  video.src = videoURL;
  video.muted = true;
  video.playsInline = true;
  video.preload = 'metadata';

  video.addEventListener('loadeddata', () => {
    video.currentTime = 0.1;
  }, { once: true });

  video.addEventListener('seeked', () => {
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      URL.revokeObjectURL(videoURL);
      if (!blob) {
        reject(new Error('Failed to create thumbnail blob'));
        return;
      }

      const thumbnail = new File([blob], 'thumbnail.jpg', {
        type: 'image/jpeg'
      });

      resolve(thumbnail);

    }, 'image/jpeg', 0.8)
  }, { once: true });
  })
}