
import { Link } from "react-router-dom";
import {
    Video,
    FileText,
    ArrowLeft,
    BookOpen,
    Sparkles
} from "lucide-react";

import "../../styles/info_styles/posts-guide.css";

export default function PostsGuide() {

    const contentTypes = [
        {
            id: "videos",
            title: "الفيديوهات التعليمية",
            description:
                "اكتشف مجموعة من الفيديوهات التعليمية التي تساعدك على فهم الموضوعات وتطوير مهاراتك.",
            icon: Video,
            path: "/videos",
            label: "استكشف الفيديوهات",
            className: "videos-guide",
            features: ["شروحات مرئية", "محتوى تعليمي متنوع"]
        },
        {
            id: "posts",
            title: "المنشورات",
            description:
                "اقرأ أفكار وتجارب الآخرين، وشارك معرفتك وأسئلتك مع مجتمع مداد.",
            icon: FileText,
            path: "/posts/all",
            label: "استكشف المنشورات",
            className: "posts-guide",
            features: ["مشاركة المعرفة", "النقاش وتبادل الأفكار"]
        }
    ];

    return (
        <main className="posts-guide-page" dir="rtl">

            <header className="posts-guide-header">
                <div className="posts-guide-icon">
                    <BookOpen size={27} />
                </div>

                <span className="posts-guide-eyebrow">
                    مساحة المعرفة في مداد
                </span>

                <h1>
                    ماذا تريد أن <span>تكتشف اليوم؟</span>
                </h1>

                <p>
                    اختر الطريقة التي تفضلها للتعلم ومشاركة المعرفة
                    مع مجتمع مداد.
                </p>
            </header>

            <section className="posts-guide-options">

                {contentTypes.map((item) => {
                    const Icon = item.icon;

                    return (
                        <Link
                            to={item.path}
                            key={item.id}
                            className={`guide-card ${item.className}`}
                        >
                            <div className="guide-card-top">
                                <div className="guide-card-icon">
                                    <Icon size={31} />
                                </div>

                                <span className="guide-card-arrow">
                                    <ArrowLeft size={21} />
                                </span>
                            </div>

                            <div className="guide-card-content">
                                <h2>{item.title}</h2>

                                <p>{item.description}</p>
                            </div>

                            <div className="guide-card-features">
                                {item.features.map((feature, index) => (
                                    <span key={index}>
                                        <Sparkles size={13} />
                                        {feature}
                                    </span>
                                ))}
                            </div>

                            <div className="guide-card-footer">
                                <span>{item.label}</span>
                                <ArrowLeft size={19} />
                            </div>
                        </Link>
                    );
                })}

            </section>

            <footer className="posts-guide-footer">
                <Sparkles size={16} />
                <span>
                    كل معرفة تشاركها قد تكون بداية فكرة جديدة.
                </span>
            </footer>

        </main>
    );
}
