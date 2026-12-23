
import { useEffect, useRef, useState } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";

import {
  Camera,
  UserRound,
  Mail,
  AtSign,
  Edit3,
  ImagePlus,
  Save,
  X,
  FileText,
  AlertCircle,
  CheckCircle
} from "lucide-react";

import { supabase } from "../../supabaseClient";
import "../../styles/editing_styles/profile.css";

export default function Profile() {
  const {
    user_id,
    username,
    email,
    avatar_url,
    bio,
    updateProfileData
  } = useOutletContext();

  const editFormRef = useRef(null);

  // Current profile data
  const [currentUsername, setCurrentUsername] = useState(username || "");
  const [currentBio, setCurrentBio] = useState(bio || "");
  const [currentAvatar, setCurrentAvatar] = useState(avatar_url || "");

  // New profile data
  const [pictureFile, setPictureFile] = useState(null);
  const [picturePreview, setPicturePreview] = useState(null);

  const [newUsername, setNewUsername] = useState(username || "");
  const [newBio, setNewBio] = useState(bio || "");

  // Form states
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const navigate = useNavigate();

  // Scroll to edit form
  const handleEditProfile = () => {
    editFormRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  };

  // Generate image preview
  useEffect(() => {
    if (!pictureFile) {
      setPicturePreview(null);
      return;
    }

    const reader = new FileReader();

    reader.onloadend = () => {
      setPicturePreview(reader.result);
    };

    reader.readAsDataURL(pictureFile);

  }, [pictureFile]);

  // Cancel editing
  const handleCancel = () => {
    setNewUsername(currentUsername);
    setNewBio(currentBio);

    setPictureFile(null);
    setPicturePreview(null);

    setErrorMessage("");
    setSuccessMessage("");
  };

  // Update profile
  const handleProfileUpdate = async (e) => {
    e.preventDefault();

    if (isSaving) return;

    setErrorMessage("");
    setSuccessMessage("");

    // Validate username
    if (!newUsername.trim()) {
      setErrorMessage("الاسم لا يمكن أن يكون فارغاً.");
      return;
    }

    // Validate image
    if (pictureFile) {
      if (!pictureFile.type.startsWith("image/")) {
        setErrorMessage("الملف المحدد ليس صورة صالحة.");
        return;
      }

      if (pictureFile.size > 10 * 1024 * 1024) {
        setErrorMessage("حجم الصورة يجب ألا يتجاوز 10 ميجابايت.");
        return;
      }
    }

    // Checking changes
    if (
      newUsername === currentUsername &&
      newBio === currentBio &&
      !pictureFile
    ) {
      setErrorMessage("البيانات لم تتغير");
      return;
    }

    setIsSaving(true);

    let uploadedPath = null;
    let oldAvatarPath = null;

    try {

      // Get old avatar path
      if (pictureFile && currentAvatar) {
        const oldUrl = new URL(currentAvatar);

        const bucketPath = oldUrl.pathname.split("/avatars/")[1];

        if (bucketPath?.startsWith("profile_avatars/")) {
          oldAvatarPath = decodeURIComponent(bucketPath);
        }
      }

      // Keep current avatar if no new image was selected
      let updatedAvatarUrl = currentAvatar;

      // Upload new profile picture
      if (pictureFile) {

        const fileExtension = pictureFile.name.split(".").pop().toLowerCase();

        const fileName = `${user_id}-${uuidv4()}.${fileExtension}`;

        uploadedPath = `profile_avatars/${fileName}`;

        const { error: uploadError } = await supabase
          .storage
          .from("avatars")
          .upload(uploadedPath, pictureFile, {
            contentType: pictureFile.type,
            upsert: false
          });

        if (uploadError) {
          throw new Error(uploadError.message);
        }

        // Get public image URL
        const { data: publicUrlData } = supabase
          .storage
          .from("avatars")
          .getPublicUrl(uploadedPath);

        updatedAvatarUrl = publicUrlData.publicUrl;
      }

      // Update profile information
      const { data, error: updateError } = await supabase
        .from("profiles")
        .update({
          username: newUsername.trim(),
          bio: newBio.trim(),
          avatar_url: updatedAvatarUrl
        })
        .eq("id", user_id)
        .select()
        .maybeSingle();

      if (updateError) {
        throw new Error(updateError.message);
      }

      // Delete old avatar after successful database update
      if (oldAvatarPath) {

        const { error: deleteError } = await supabase
          .storage
          .from("avatars")
          .remove([oldAvatarPath]);

        if (deleteError) {
          console.error(
            "Error deleting old avatar:",
            deleteError.message
          );
        }
      }

     // Update local profile data
     setCurrentUsername(newUsername.trim());
     setCurrentBio(newBio.trim());
     setCurrentAvatar(updatedAvatarUrl);
     
     setNewUsername(newUsername.trim());
     setNewBio(newBio.trim());
     
     // Update parent profile state
     updateProfileData(data);

      // Reset image selection
      setPictureFile(null);
      setPicturePreview(null);

      setSuccessMessage("تم تحديث الملف الشخصي بنجاح.");

      navigate("/", { replace: true });

    } catch (error) {

      console.error("Profile update error:", error.message);

      // Remove newly uploaded image if database update failed
      if (uploadedPath) {

        const { error: cleanupError } = await supabase
          .storage
          .from("avatars")
          .remove([uploadedPath]);

        if (cleanupError) {
          console.error(
            "Error removing uploaded image:",
            cleanupError.message
          );
        }
      }

      setErrorMessage(
        "حدث خطأ أثناء تحديث الملف الشخصي. " + error.message
      );

    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="profile-page">

      {/* Page Header */}
      <div className="profile-page-header">
        <div>
          <h1>الملف الشخصي</h1>
          <p>إدارة معلوماتك الشخصية وحسابك على مداد.</p>
        </div>
      </div>

      {/* Profile Main Card */}
      <div className="profile-main-card">

        <div className="profile-cover"></div>

        <div className="profile-main-content">

          <div className="profile-avatar-container">
            <img
              src={currentAvatar || "/default-avatar.png"}
              alt="Profile"
              className="profile-avatar"
            />

            <button
              type="button"
              className="change-avatar-button"
              onClick={handleEditProfile}
              aria-label="تعديل الصورة الشخصية"
            >
              <Camera size={17} />
            </button>
          </div>

          <div className="profile-user-info">
            <h2>{currentUsername || "مستخدم مداد"}</h2>

            <p>
              <AtSign size={15} />
              {currentUsername || "username"}
            </p>
          </div>

          <button
            type="button"
            className="edit-profile-button"
            onClick={handleEditProfile}
          >
            <Edit3 size={16} />
            تعديل الملف الشخصي
          </button>

        </div>

        <div className="profile-bio">
          <h3>
            <FileText size={17} />
            نبذة عني
          </h3>

          <p>
            {currentBio || "لم تتم إضافة نبذة شخصية حتى الآن."}
          </p>
        </div>

      </div>

      {/* Edit Profile Section */}
      <div
        className="profile-section"
        ref={editFormRef}
        id="edit-profile"
      >

        <div className="profile-section-header">
          <div>
            <h2>تعديل المعلومات الشخصية</h2>
            <p>يمكنك تحديث بياناتك الشخصية في أي وقت.</p>
          </div>
        </div>

        <div className="profile-edit-card">

          <form
            id="profile-form"
            className="profile-form"
            onSubmit={handleProfileUpdate}
          >

            {/* Error Message */}
            {errorMessage && (
              <div
                className="profile-error-message"
                role="alert"
              >
                <AlertCircle size={19} />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Success Message */}
            {successMessage && (
              <div className="profile-success-message">
                <CheckCircle size={19} />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Avatar Editing */}
            <div className="edit-avatar-section">

              <div className="edit-avatar-preview">
                <img
                  src={
                    picturePreview ||
                    currentAvatar ||
                    "/default-avatar.png"
                  }
                  alt="Avatar"
                />
              </div>

              <div className="edit-avatar-info">
                <h3>الصورة الشخصية</h3>

                <p>
                  اختر صورة تعبر عنك وتظهر للآخرين في مداد.
                </p>

                <label
                  htmlFor="profile-avatar"
                  className="upload-avatar-button"
                >
                  <ImagePlus size={16} />
                  تغيير الصورة
                </label>

                <input
                  type="file"
                  id="profile-avatar"
                  name="avatar"
                  accept="image/*"
                  onChange={(e) => {
                    setPictureFile(e.target.files[0] || null);
                    setErrorMessage("");
                    setSuccessMessage("");
                  }}
                  hidden
                />
              </div>

            </div>

            <div className="profile-form-divider"></div>

            {/* Username */}
            <div className="profile-form-group">

              <label htmlFor="profile-username">
                الاسم
              </label>

              <div className="profile-input-container">
                <UserRound size={18} />

                <input
                  id="profile-username"
                  name="username"
                  type="text"
                  value={newUsername}
                  placeholder="أدخل اسمك"
                  autoComplete="name"
                  onChange={(e) => {
                    setNewUsername(e.target.value);
                    setErrorMessage("");
                    setSuccessMessage("");
                  }}
                />
              </div>

            </div>

            {/* Bio */}
            <div className="profile-form-group">

              <label htmlFor="profile-bio">
                النبذة الشخصية
              </label>

              <textarea
                id="profile-bio"
                name="bio"
                placeholder="اكتب نبذة قصيرة عن نفسك..."
                rows="4"
                value={newBio}
                onChange={(e) => {
                  setNewBio(e.target.value);
                  setErrorMessage("");
                  setSuccessMessage("");
                }}
              ></textarea>

            </div>

            {/* Email */}
            <div className="profile-form-group">

              <label htmlFor="profile-email">
                البريد الإلكتروني
              </label>

              <div className="profile-input-container disabled-input">
                <Mail size={18} />

                <input
                  id="profile-email"
                  name="email"
                  type="email"
                  value={email || ""}
                  disabled
                />
              </div>

              <small>
                لا يمكن تعديل البريد الإلكتروني من هذه الصفحة.
              </small>

            </div>

            {/* Buttons */}
            <div className="profile-form-actions">

              <button
                type="submit"
                className="save-profile-button"
                disabled={isSaving}
              >
                <Save size={17} />

                {isSaving ? "جارٍ الحفظ..." : "حفظ التغييرات"}
              </button>

              <button
                type="button"
                className="cancel-profile-button"
                onClick={handleCancel}
                disabled={isSaving}
              >
                <X size={17} />
                إلغاء
              </button>

            </div>

          </form>

        </div>

      </div>

    </div>
  );
}
