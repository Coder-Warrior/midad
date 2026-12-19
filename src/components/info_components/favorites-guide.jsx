
import { useNavigate, useOutletContext } from 'react-router-dom';
import { FileText, Video, Bookmark, ArrowLeft } from 'lucide-react';

import '../../styles/info_styles/favorites.css';

export default function FavoritesGuide() {
    const navigate = useNavigate();
    const { user_id } = useOutletContext();

    return (
        <main className="favorites-page" dir="rtl">

            <header className="favorites-header">
                <div className="favorites-header-content">
                    <span className="favorites-eyebrow">
                        مكتبتك الشخصية
                    </span>

                    <h1>المفضلة</h1>

                    <p>
                        كل ما حفظته من محتوى مداد، في مكان واحد
                        لتعود إليه وقتما تشاء.
                    </p>
                </div>

                <div className="favorites-header-icon">
                    <Bookmark size={32} />
                </div>
            </header>

            <section className="favorites-section">

                <div className="favorites-section-heading">
                    <h2>ماذا تريد أن تستكشف؟</h2>
                    <p>اختر نوع المحتوى الذي تريد الوصول إليه.</p>
                </div>

                <div className="favorites-options">

                    {/* Favorite Posts */}
                    <button
                        className="favorite-option posts-option"
                        onClick={() => navigate('/favorites/posts', { state: { user_id } })}
                    >
                        <div className="favorite-option-top">
                            <div className="favorite-option-icon">
                                <FileText size={27} />
                            </div>

                            <ArrowLeft size={21} className="favorite-option-arrow" />
                        </div>

                        <div className="favorite-option-info">
                            <span className="favorite-option-label">
                                المحتوى المكتوب
                            </span>

                            <h3>المنشورات المفضلة</h3>

                            <p>
                                ارجع إلى المنشورات والأفكار والمعلومات
                                التي اخترت الاحتفاظ بها.
                            </p>
                        </div>

                        <div className="favorite-option-footer">
                            <span>استكشف منشوراتك</span>
                            <ArrowLeft size={16} />
                        </div>
                    </button>

                    {/* Favorite Videos */}
                    <button
                        className="favorite-option videos-option"
                        onClick={() => navigate('/favorites/videos', { state: { user_id } })}
                    >
                        <div className="favorite-option-top">
                            <div className="favorite-option-icon">
                                <Video size={27} />
                            </div>

                            <ArrowLeft size={21} className="favorite-option-arrow" />
                        </div>

                        <div className="favorite-option-info">
                            <span className="favorite-option-label">
                                المحتوى المرئي
                            </span>

                            <h3>الفيديوهات المفضلة</h3>

                            <p>
                                اكتشف الفيديوهات التعليمية التي حفظتها
                                ويمكنك مشاهدتها مرة أخرى.
                            </p>
                        </div>

                        <div className="favorite-option-footer">
                            <span>استكشف فيديوهاتك</span>
                            <ArrowLeft size={16} />
                        </div>
                    </button>

                </div>
            </section>

            <footer className="favorites-tip">
                <Bookmark size={19} />

                <p>
                    المحتوى الذي تضيفه إلى المفضلة يظل متاحًا
                    لك للرجوع إليه بسهولة.
                </p>
            </footer>

        </main>
    );
}
