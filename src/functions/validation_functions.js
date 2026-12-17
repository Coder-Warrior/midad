import getVideoDuration from './medias_functions.js';
export function SignUpValidation(formData) {
  const errors = { username: "", email: "", password: "", avatarFile: "" };

  // 1. اسم المستخدم
  const username = formData.username?.trim() || "";
  if (!username) {
    errors.username = "اسم المستخدم مطلوب";
  } else if (username.length < 2) {
    errors.username = "يجب أن يكون اسم المستخدم حرفين على الأقل";
  } else if (username.length > 30) {
    errors.username = "يجب ألا يتجاوز اسم المستخدم 30 حرفاً";
  } else if (!/^[a-zA-Z0-9_\u0600-\u06FF ]+$/.test(username)) {
    errors.username = "يمكن أن يحتوي اسم المستخدم على أحرف وأرقام وشرطة سفلية ومسافات فقط";
}

  // 2. البريد الإلكتروني
  const email = formData.email?.trim() || "";
  if (!email) {
    errors.email = "البريد الإلكتروني مطلوب";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "تنسيق البريد الإلكتروني غير صحيح";
  }

  // 3. كلمة المرور
  const password = formData.password || "";
  if (!password) {
    errors.password = "كلمة المرور مطلوبة";
  } else if (password.length < 8) {
    errors.password = "يجب أن تكون كلمة المرور 8 أحرف على الأقل";
  } else if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
    errors.password = "يجب أن تحتوي كلمة المرور على أحرف وأرقام";
  }

  // 4. ملف الصورة الرمزية (اختياري، لكن إذا تم اختياره يجب التحقق منه)
  const file = formData.avatarFile;
  if (file) {
    const maxSize = 10 * 1024 * 1024; // 4MB
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];

    if (!allowedTypes.includes(file.type)) {
      errors.avatarFile = "يُسمح فقط بصور JPG أو PNG أو WebP أو GIF";
    } else if (file.size > maxSize) {
      errors.avatarFile = "يجب ألا يتجاوز حجم الصورة 10 ميجابايت";
    }
  }

  return errors;
}

export function EmailVerificationValidation(code) {
  let error = "" ;

  if (!code) {
    error = "رمز التحقق مطلوب";
  } else if (code.length !== 6) {
    error = "يجب أن يكون رمز التحقق 6 أرقام";
  } else if (Number.isInteger(Number(code)) === false) {
    error = "يجب أن يحتوي رمز التحقق على أرقام صحيحه فقط";
  }

  return error;
}

export function LoginValidation(email, password) {
  let errors = { email: "", password: "" };

  const trimmedEmail = email?.trim() || "";
  if (!trimmedEmail) {
    errors.email = "البريد الإلكتروني مطلوب";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
    errors.email = "تنسيق البريد الإلكتروني غير صحيح";
  }

  if (!password) {
    errors.password = "كلمة المرور مطلوبة";
  } else if (password.length < 8) {
    errors.password = "يجب أن تكون كلمة المرور 8 أحرف على الأقل";
  }
  return errors;
}

export function passwordValidation(password) {
  const hasMinLength = password.length >= 8;
  const hasDigit = /\d/.test(password);

  if (!hasMinLength) return "يجب ان تحتوي كلمة المرور على 8 احرف على الاقل" ;
  if (!hasDigit) return "يجب ان تحتوي كلمة المرور على ارقام";

  return "";
}

export function loginVideoValidation(videoFile, title, description, thumbnailFile, video_duration) {
  // كائن الأخطاء الذي سيتم إرجاعه
  const errors = {
    videoFile: "",
    title: "",
    description: "",
    thumbnailFile: "",
    duration: ""
  };

  // 1. التحقق من ملف الفيديو
  if (!videoFile) {
    errors.videoFile = "يرجى اختيار ملف فيديو للرفع.";
  } else {
    // التحقق من نوع الملف
    const allowedVideoTypes = ['video/mp4', 'video/webm', 'video/ogg'];
    if (!allowedVideoTypes.includes(videoFile.type)) {
      errors.videoFile = "صيغة الفيديو غير مدعومة. يرجى استخدام MP4, WebM, أو OGG.";
    }
    const maxVideoSize = 99 * 1024 * 1024; // 2GB in bytes
    if (videoFile.size > maxVideoSize) {
      errors.videoFile = "حجم الفيديو كبير جداً. الحد الأقصى المسموح به هو 100 ميجابايت.";
    }
  }

  // 2. التحقق من العنوان
  const cleanTitle = title ? title.trim() : "";
  if (!cleanTitle) {
    errors.title = "عنوان الفيديو مطلوب.";
  } else if (cleanTitle.length < 5) {
    errors.title = "يجب أن يكون العنوان 5 أحرف على الأقل.";
  } else if (cleanTitle.length > 100) {
    errors.title = "يجب ألا يتجاوز العنوان 100 حرف.";
  }

  // 3. التحقق من الوصف (اختياري، لكن إذا وُجد يجب ألا يكون طويلاً جداً)
  const cleanDesc = description ? description.trim() : "";
  if (cleanDesc.length > 2000) {
    errors.description = "الوصف طويل جداً. الحد الأقصى 2000 حرف.";
  }

  if (thumbnailFile) {
    const allowedImageTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedImageTypes.includes(thumbnailFile.type)) {
      errors.thumbnailFile = "صيغة الصورة غير مدعومة. يرجى استخدام JPG, PNG, أو WebP.";
    }
    const maxImageSize = 10 * 1024 * 1024;
    if (thumbnailFile.size > maxImageSize) {
      errors.thumbnailFile = "حجم الصورة كبير جداً. الحد الأقصى 10 ميجابايت.";
    }
  }

  if (video_duration > 480) {
    errors.duration = "يجب الا تتعدى مدة الفيديو ال 8 دقاءق"
  } else if (video_duration < 150) {
    errors.duration = "يجب الا تقل مدة الفيديو عن دقيقتين ونصف"
  }

  return errors;
}

export function AddCommentValidation(comment) {

  const cleanComment = comment?.trim() || "";

  if (!cleanComment) {
    return "لا يمكن إضافة تعليق فارغ.";
  } else if (cleanComment.length > 2000) {
    return "يجب ألا يتجاوز التعليق 2000 حرف.";
  }

  return '';
}

export function validatePostUploadingCredentials(content, images) {
    const errors = {
        content: "",
        images: ""
    };
    // Validate post content
    if (!content || !content.trim()) {
        errors.content = "يجب كتابة محتوى المنشور.";
    } else if (content.trim().length < 3) {
        errors.content = "محتوى المنشور قصير جدًا.";
    }

    // Validate images
    if (images && images.length > 4) {
        errors.images = "الحد الأقصى المسموح به هو 4 صور.";
    } else if (images) {
        const invalidImage = Array.from(images).some(
            image => !image.type.startsWith("image/")
        );

        if (invalidImage) {
            errors.images = "يرجى اختيار ملفات صور صالحة فقط.";
        }
    }

    return errors;
}