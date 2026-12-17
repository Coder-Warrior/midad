import { useNavigate } from "react-router-dom";
function calculateTime(duration) {
    let minutes = 0;
    let seconds = duration % 60
    for (let i = 1; i <= duration; i++) {
        if (i % 60 == 0) {
            minutes++;
        }
    }
    return { minutes, seconds }
}

function getTheTimeSinceVideoUploading(date) {
  const uploadDate = new Date(date);
  const seconds = Math.floor((Date.now() - uploadDate.getTime()) / 1000);

  if (seconds < 60) return "الآن";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `منذ ${minutes} دقيقة`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `منذ ${days} يوم`;

  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `منذ ${weeks} أسبوع`;

  const months = Math.floor(days / 30);
  if (months < 12) return `منذ ${months} شهر`;

  const years = Math.floor(days / 365);
  return `منذ ${years} سنة`;
}

export default function VideoCard({ title, thumbnail, duration, creator, avatar, views = 500, date = '2 days ago', the_video_id }) {

    const { minutes, seconds } = calculateTime(duration)

    const uploadedSince = getTheTimeSinceVideoUploading(date)

    const navigate = useNavigate();

    return (
        <article className="video-card" onClick={() => {navigate(`/long-videos/${the_video_id}`)}}>

            {/* Thumbnail */}
            <div className="video-thumbnail">
                <img
                    src={thumbnail}
                    alt={title}
                    loading="lazy"
                />

                { minutes  && (
                <span className="video-duration">
                    {minutes}:{seconds}
                </span>
                ) || <span className="video-duration">
                    {seconds}
                </span>
                }
                <div className="thumbnail-overlay">
                    <span className="play-icon">▶</span>
                </div>
            </div>

            {/* Video Information */}
            <div className="video-info">

                <img
                    className="creator-avatar"
                    src={avatar}
                    alt={creator}
                />

                <div className="video-details">
                    <h3 className="video-title">
                        {title}
                    </h3>

                    <div className="video-meta">
                        <span className="creator-name">
                            {creator}
                        </span>

                        <span>
                            {views} · {uploadedSince}
                        </span>
                    </div>
                </div>

                <button
                    className="video-menu"
                    aria-label="More options"
                >
                    ⋮
                </button>

            </div>
        </article>
    );
}
