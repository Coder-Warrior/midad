
import VideoCard from "../reusable_components/long_video_card";
import { useEffect, useState } from "react";
import { supabase } from "../../supabaseClient";
import '../../styles/main_page_styles/community.css'

export default function Community({ videos }) {
    useEffect(() => {
        const fetchVideos = async () => {

            const { data, error } = await supabase
            .from('videos')
            .select(`
             *,
             profiles (
                 username,
                 avatar_url
             )
          `).eq({ video_type: 'long' });

           if (error) {
            console.log(error);
            return;
           }
        }
    fetchVideos()
    }, [])

    console.log(videos)

    return (
        <main className="community">

            {/* Hero Section */}
            <section className="community-hero">

                <div className="hero-content">
                    <span className="hero-label">
                        <span className="live-dot"></span>
                        مجتمع مداد التعليمي
                    </span>

                    <h1>
                        المعرفة تبدأ بفكرة،
                        <br />
                        <span>وتكبر بالمشاركة.</span>
                    </h1>

                    <p>
                        اكتشف محتوى جديد، شارك أفكارك،
                        وتعلم من مجتمع يجمع صناع المعرفة.
                    </p>

                    <div className="hero-hadith" dir="rtl">
                    
                        <div className="hadith-decoration">
                            <span></span>
                            <i className="fa-solid fa-star-and-crescent"></i>
                            <span></span>
                        </div>
                    
                        <span className="hadith-label">
                            من هدي النبوة
                        </span>
                    
                        <blockquote className="hadith-text">
                            «إِذَا مَاتَ الْإِنْسَانُ انْقَطَعَ عَنْهُ عَمَلُهُ
                            إِلَّا مِنْ ثَلَاثَةٍ: صَدَقَةٍ جَارِيَةٍ،
                            أَوْ عِلْمٍ يُنْتَفَعُ بِهِ،
                            أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ».
                        </blockquote>
                    
                        <div className="hadith-footer">
                            <span></span>
                            رواه مسلم
                            <span></span>
                        </div>
                    
                    </div>
                </div>

                <div className="hero-decoration">
                    <div className="decoration-circle circle-one"></div>
                    <div className="decoration-circle circle-two"></div>

                    <div className="hero-symbol">
                        <span>م</span>
                        <div className="symbol-orbit orbit-one"></div>
                        <div className="symbol-orbit orbit-two"></div>
                    </div>

                    <span className="floating-tag tag-one">
                        ✦ ابدع
                    </span>

                    <span className="floating-tag tag-two">
                        شارك افكارك
                    </span>
                </div>

            </section>

            {/* Videos Section */}
            <section className="community-videos">

                <div className="section-heading">
                    <div>
                        <span className="section-eyebrow">
                            EXPLORE CONTENT
                        </span>

                        <h2>اكتشف المحتوى</h2>

                        <p>
                            أفكار وتجارب ومحتوى يستحق وقتك.
                        </p>
                    </div>

                    {/* <button className="explore-button">
                        استكشف المزيد <span>←</span>
                    </button> */}
                </div>

                {/* <div className="community-filters">
                    <button className="filter-btn active">الكل</button>
                    <button className="filter-btn">الأكثر مشاهدة</button>
                    <button className="filter-btn">الأحدث</button>
                    <button className="filter-btn">التقنية</button>
                    <button className="filter-btn">التعليم</button>
                    <button className="filter-btn">العلوم</button>
                </div> */}

                <div className="content">
                    {videos.map((_, index) => (
                        <div
                            className="community-video-item"
                            key={index}
                            style={{ "--item-index": index }}
                        >
                            <VideoCard 
                             title={_.title}
                             thumbnail={_.video_thumbnail_url}
                             duration={_.video_duration}
                             creator={_.profiles.username}
                             avatar={_.profiles.avatar_url}
                             date={_.created_at}
                             the_video_id={_.id}
/>
                        </div>
                    ))}
                </div>

            </section>

        </main>
    );
}
