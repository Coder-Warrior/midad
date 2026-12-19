import { useState, useRef } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { supabase } from '../../supabaseClient.js';
import logo from '../../imgs/midad_secondry_logo.png';
import defaultAvatar from '../../imgs/midad_avatar.jpg'; // مسار الصورة الافتراضية التي أنشأناها
import '../../styles/auth_styles/profile-completion.css'

export default function ProfileCompletion() {
    const navigate = useNavigate();
    const { user_id, username, email } = useOutletContext(); 
    const fileInputRef = useRef(null);

    const [avatarFile, setAvatarFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(defaultAvatar);
    const [bio, setBio] = useState('مرحبا, انا استعمل مداد!');
    const [errorMessage, setErrorMessage] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setErrorMessage('يرجى اختيار ملف صورة صالح (PNG, JPG, WEBP)');
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setErrorMessage('حجم الصورة يجب ألا يتجاوز 10 ميجابايت');
            return;
        }

        setErrorMessage('');
        setAvatarFile(file);
        setPreviewUrl(URL.createObjectURL(file));
    };

const handleCompleteProfile = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');

    try {
        let finalAvatarUrl = "https://zmfwofgdvcqniingwqtj.supabase.co/storage/v1/object/public/avatars/midad_avatar/midad_avatar.jpg";

        if (avatarFile) {
            const fileExt = avatarFile.name?.split('.').pop() || avatarFile.type.split('/')[1] || 'png';
            const filePath = `profile_avatars/${user_id}.${fileExt}`;

            const { error: uploadError } = await supabase.storage
                .from('avatars')
                .upload(filePath, avatarFile, { upsert: true });

            if (uploadError) throw uploadError; // إيقاف التنفيذ والانتقال لـ catch

            const { data: { publicUrl } } = supabase.storage
                .from('avatars')
                .getPublicUrl(filePath);

            finalAvatarUrl = publicUrl;
        }

        // 1. تحديث جدول profiles في قاعدة البيانات
        const { error: updateError } = await supabase
            .from('profiles')
            .update({ avatar_url: finalAvatarUrl, bio: bio })
            .eq('id', user_id);

        if (updateError) throw updateError;

        // 2. تحديث user_metadata في Auth (لاحظ وجود data: { ... })
        const { error: authUpdateError } = await supabase.auth.updateUser({
            data: {
                onboarding_completed: true
            }
        });

        if (authUpdateError) throw authUpdateError;

        // 3. التوجيه للصفحة الرئيسية فقط بعد نجاح كل الخطوات السابقة
        navigate('/', { replace: true });

    } catch (error) {
        setErrorMessage(error.message || 'حدث خطأ أثناء حفظ البيانات، حاول مرة أخرى');
    } finally {
        setIsSubmitting(false);
    }
};

    const handleSkip = async () => {
        setIsSubmitting(true);
        try {
            const { error } = await supabase.auth.updateUser({
                data: {
                    onboarding_completed: true
                }
            });
            if (error) throw error;
            const { data: updateData, error: updateError } = await supabase.auth.updateUser({
                data: {
                    onboarding_completed:  true
                }
            });
            if (updateError) console.log(updateError.message);
            navigate('/', { replace: true });
        } catch (error) {
            setErrorMessage(error.message);
            setIsSubmitting(false);
        }
    };

    return (
        <div className="sign-up-page">
            {/* الخلفيات الزخرفية المتحركة */}
            <div className="bg-shapes">
                <div className="shape shape-1"></div>
                <div className="shape shape-2"></div>
            </div>

            <div className="sign-up-container profile-completion-card">
                {/* شعار منصة مداد */}
                <div className="logo-container">
                    <img src={logo} alt="شعار منصة مداد" />
                </div>

                <h2>أهلاً بك، {username || 'طالبنا العزيز'}!</h2>
                <p className="subtitle">أضف لمستك الشخصية واختر صورة لحسابك في منصة مداد</p>

                {errorMessage && <div className="error-message">{errorMessage}</div>}

                <form onSubmit={handleCompleteProfile}>
                    {/* منطقة رفع الصورة الرمزية */}
                    <div className="avatar-upload">
                        <div
                            className="avatar-preview profile-avatar-large"
                            onClick={() => fileInputRef.current.click()}
                            title="اضغط لاختيار صورة"
                        >
                            <img
                                src={previewUrl}
                                alt="الصورة الشخصية"
                                className="avatar-image"
                            />
                            <div className="avatar-overlay">
                                <svg viewBox="0 0 24 24">
                                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                                </svg>
                                <span>تغيير</span>
                            </div>
                        </div>
                        <input
                            type="file"
                            ref={fileInputRef}
                            accept="image/*"
                            onChange={handleFileChange}
                        />
                    </div>

                    <div className="input-group">
                        <label style={ { position: "absolute", top: "-29px", color: "#0f3460" } }>نبذة تعريفيه عنك</label>
                        <input
                            type="text"
                            placeholder="نبذة قصيرة عنك أو مرحلتك الدراسية (اختياري)"
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            maxLength={100}
                        />
                        <svg className="input-icon" viewBox="0 0 24 24" >
                            <path d="M12 3L1 9l4 2.18v6L12 21l7-3.82v-6l2-1.09V17h2V9L12 3zm6.82 6L12 12.72 5.18 9 12 5.28 18.82 9zM17 15.99l-5 2.73-5-2.73v-3.72L12 15l5-2.73v3.72z" />
                        </svg>
                    </div>

                    {/* زر الحفظ والمتابعة */}
                    <button
                        type="submit"
                        className="submit-btn"
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? 'جاري الحفظ...' : 'حفظ ومتابعة للمنصة'}
                    </button>

                    {/* زر التخطي */}
                    <button
                        type="button"
                        className="skip-btn"
                        onClick={handleSkip}
                        disabled={isSubmitting}
                    >
                        تخطي الآن والمتابعة بالصورة الافتراضية
                    </button>
                </form>
            </div>
        </div>
    );
}
