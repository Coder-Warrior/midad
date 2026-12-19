
import { useNavigate } from "react-router-dom";
import { FileText, Video, ChevronLeft, Settings2 } from "lucide-react";
import "../../styles/editing_styles/my-uploads-management-guide.css";

export default function MyUploadsManagementGuide() {
    const navigate = useNavigate();

    const sections = [
        {
            id: "posts",
            title: "منشوراتي",
            description: "اعرض جميع المنشورات التي شاركتها على مداد، وتحكم فيها بالتعديل أو الحذف.",
            icon: FileText,
            path: "/my-posts",
            label: "إدارة المنشورات"
        },
        {
            id: "videos",
            title: "فيديوهاتي",
            description: "اعرض الفيديوهات التي قمت برفعها، وتحكم في محتواها وإدارتها.",
            icon: Video,
            path: "/my-videos",
            label: "إدارة الفيديوهات"
        }
    ];

    return (
        <main className="upload-management-guide">

            <header className="upload-guide-header">
                <div className="upload-guide-header-icon">
                    <Settings2 size={25} />
                </div>

                <div>
                    <h1>إدارة المحتوى الخاص بك</h1>
                    <p>
                        تحكم في المحتوى الذي شاركته على مداد.
                        يمكنك تعديل منشوراتك أو فيديوهاتك أو حذفها.
                    </p>
                </div>
            </header>

            <section className="upload-guide-options">

                {sections.map((section) => {
                    const Icon = section.icon;

                    return (
                        <article
                            className="upload-guide-card"
                            key={section.id}
                            onClick={() => navigate(section.path)}
                        >
                            <div className={`upload-guide-card-icon ${section.id}`}>
                                <Icon size={30} strokeWidth={1.8} />
                            </div>

                            <div className="upload-guide-card-content">
                                <h2>{section.title}</h2>
                                <p>{section.description}</p>
                            </div>

                            <div className="upload-guide-card-footer">
                                <span>{section.label}</span>
                                <ChevronLeft size={19} />
                            </div>
                        </article>
                    );
                })}

            </section>

            <footer className="upload-guide-footer">
                <p>
                    <Settings2 size={16} />
                    يمكنك إدارة المحتوى الذي قمت بنشره فقط.
                </p>
            </footer>

        </main>
    );
}
