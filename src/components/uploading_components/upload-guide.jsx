import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Video, FileText, ArrowRight } from 'lucide-react';
import '../../styles/uploading_styles/upload-guide.css'

export default function UploadGuide() {
  const navigate = useNavigate();
  const [hoveredCard, setHoveredCard] = useState(null);

  const uploadOptions = [
    {
      id: 'long-video',
      title: 'فيديو طويل',
      description: 'شارك دروساً تعليمية، مراجعات، أو محتوى مرئي متكامل.',
      icon: Video,
      color: '#397b69',
      route: '/upload-long-video'
    },
    // {
    //   id: 'short-video',
    //   title: 'فيديو قصير / ريلز',
    //   description: 'مقاطع سريعة، نصائح خاطفة، أو محتوى تفاعلي قصير.',
    //   icon: PlaySquare,
    //   color: '#e68b68', // لون الأورنج من الـ CSS الخاص بك
    //   route: '/upload/short'
    // },
    // {
    //   id: 'image',
    //   title: 'صورة',
    //   description: 'شارك رسماً بيانياً، صورة توضيحية، أو تصميماً.',
    //   icon: ImageIcon,
    //   color: '#1a5b92',
    //   route: '/upload/image'
    // },
    {
      id: 'text-post',
      title: 'منشور نصي',
      description: 'اكتب مقالاً، فكرة، أو سؤالاً للنقاش مع المجتمع.',
      icon: FileText,
      color: '#8b5cf6',
      route: '/uploading-post'
    }
  ];

  return (
    <div className="upload-guide-wrapper">
      <div className="upload-container">
        <div className="upload-header">
          <span className="upload-badge">إنشاء محتوى جديد</span>
          <h1>ماذا تريد أن تشارك اليوم؟</h1>
          <p>اختر نوع المحتوى الذي ترغب في رفعه إلى منصة مداد وابدأ في الإبداع.</p>
        </div>

        <div className="upload-options-grid">
          {uploadOptions.map((option) => {
            const Icon = option.icon;
            const isHovered = hoveredCard === option.id;
            
            return (
              <div 
                key={option.id}
                className={`upload-card ${isHovered ? 'hovered' : ''}`}
                onMouseEnter={() => setHoveredCard(option.id)}
                onMouseLeave={() => setHoveredCard(null)}
                onClick={() => navigate(option.route)}
                style={{ '--accent-color': option.color }}
              >
                <div className="upload-card-icon-wrapper" style={{ backgroundColor: `${option.color}15`, color: option.color }}>
                  <Icon size={32} />
                </div>
                
                <div className="upload-card-content">
                  <h3>{option.title}</h3>
                  <p>{option.description}</p>
                </div>

                <div className="upload-card-action">
                  <span>ابدأ الآن</span>
                  <ArrowRight size={18} className="arrow-icon" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}