import { usePlayer } from '@videojs/react/video';
import { Play, Pause, Fullscreen, Minimize, VolumeX, Volume2 } from 'lucide-react';
import { FullscreenButton, MuteButton, TimeSlider, Time } from '@videojs/react';
import { supabase } from '../../supabaseClient'
import { useEffect, useRef } from 'react';

export default function PlayerControllers({ videoId }) {

    const play = usePlayer((state) => state.play);
    const pause = usePlayer((state) => state.pause);
    const paused = usePlayer((state) => state.paused);
    const currentTimeInSeconds = usePlayer((state) => state.currentTime);
    
    const viewRegistered = useRef(false);
    
    useEffect(() => {
        if (
            currentTimeInSeconds >= 120 &&
            !viewRegistered.current
        ) {
            viewRegistered.current = true;
    
            async function tryAddingView() {
                const { error } = await supabase.rpc(
                    'register_video_view',
                    { p_video_id: videoId }
                );
    
                if (error) {
                    console.error('Error adding view:', error.message);
                    viewRegistered.current = false;
                }
            }
    
            tryAddingView();
        }
    }, [currentTimeInSeconds, videoId]);

    return (
        <div className="player-controllers">

           <button
             type="button"
             className="play-pause-button"
             onClick={() => {
               if (paused) {
                 play();
               } else {
                 pause();
               }
             }}
           >
             {paused ? <Play /> : <Pause />}
           </button>

            <MuteButton className="mute-button" 
            render={(props, state) => {
                return <button {...props} className="mute-button">
                    { state.muted ? <VolumeX /> : <Volume2 /> }
                </button>
            }}
            />
            <FullscreenButton className="fullscreen-button" 
            render={(props, state) => {
                return <button {...props} className="fullscreen-button">
                    { state.fullscreen ? <Minimize /> : <Fullscreen /> }
                </button>
            }}
            />

<TimeSlider.Root className="media-time-slider" pauseOnDrag >
    <TimeSlider.Track className="media-slider-track">
        <TimeSlider.Buffer className="media-slider-buffer" />
        <TimeSlider.Fill className="media-slider-fill" />
    </TimeSlider.Track>
    <TimeSlider.Thumb className="media-slider-thumb" />
    <TimeSlider.Value type="pointer" className="media-slider-value" />
</TimeSlider.Root>

<Time.Group className="time-group">
    <Time.Value type="current" />
    <Time.Separator className="time-separator" />
    <Time.Value type="duration" />
</Time.Group>
        </div>
    );

}