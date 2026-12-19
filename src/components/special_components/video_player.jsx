import {
  VideoPlayer,
  VideoSkin,
  Video,
} from "@videojs/react/video";
import PlayerControllers from "./player_controllers.jsx";
import '../../styles/special_styles/video-player.css';

export default function MidadVideoPlayer({ videoUrl, videoId }) {

  return (
     <VideoPlayer>
      <VideoSkin  className="video-skin">
        <Video
          src={videoUrl}
          playsInline
          preload="auto"
          className="intended-video"
        >
        </Video>
      <PlayerControllers videoId={videoId} />
      </VideoSkin>
    </VideoPlayer>
  );
}